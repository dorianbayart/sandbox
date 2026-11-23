// Training loop, independent of the display. A generation = the whole population races on the
// same tracks and traffic; its fitness is the average distance reached. Track 1 is the one shown,
// one call to tick() = one fixed step of it; the other tracks run at once out of sight (in Web
// Workers when there are some, see jobs.js). The generation ends when all of them are done.
// Then a learning method builds the next generation:
// - "ga", genetic algorithm: the best ones are kept, the others are mutated children of good ones;
// - "es", evolution strategy: one mean network moves towards the variations that did well (es.js).
// Validation: the best network of each generation (the mean, for "es") also drives alone on
// fixed tracks never used for training. That score tells how well it drives anywhere, not just
// on lucky tracks, and it picks the champion.
import { Race } from './race.js';
import { Network } from './network.js';
import { nextGeneration, populationFrom } from './genetics.js';
import { EvolutionStrategy } from './es.js';
import { runJob } from './jobs.js';
import { hashSeed } from './rng.js';
import { networkShape, rayLayout, closingRays, CUT_IN_INPUTS } from './car.js';

export const VALIDATION_TRACKS = 10;   // One car only: cheap, and a champion picked on 10 tracks owes little to luck
const VALIDATION_SEED = 20261120;      // Same validation tracks for every training: scores compare

export class Trainer {
    // config: { method: "ga" | "es", hidden: [8, 6], rays, memory, populationSize, tracksPerGeneration,
    //           sameTracks, episodeSteps, seed, difficulty,
    //           ga: elites, changesPerChild, sigmaStart, sigmaDecay, sigmaMin; es: esSigma, esLearningRate }
    // The difficulty may change during the training: it applies from the next generation.
    // runner: runs a job (see jobs.js) and returns its result, or a promise of it (Web Workers)
    constructor(config, importedGenome = null, runner = null) {
        this.config = { method: "ga", ...config };
        this.run = runner ? job => runner.run(job) : runJob;
        this.shape = networkShape(config.rays, config.hidden, config.memory); // Rays, speed, closing speeds, cut-ins, memory → pedals, steering, memory
        this.paramCount = Network.paramCount(this.shape);
        // Chance for each parameter to change, so that a child gets about `changesPerChild` changes
        this.mutationRate = Math.min(1, (config.changesPerChild || 1) / this.paramCount);

        this.generation = 1;
        const start = () => Network.randomGenome(this.shape, Math.random, this.cutInInputs());
        if (this.config.method === "es") {
            this.es = new EvolutionStrategy(importedGenome || start(), {
                populationSize: config.populationSize, sigma: config.esSigma, learningRate: config.esLearningRate,
            });
            this.genomes = this.es.population();
        } else {
            this.genomes = importedGenome
                ? populationFrom(importedGenome, config.populationSize, this.mutationRate, this.mutationSigma)
                : Array.from({ length: config.populationSize }, start);
        }

        this.history = [];      // { generation, best, mean, validation, sigma } per generation
        this.champions = {};    // Per difficulty, the best validation score: { genome, fitness, generation, difficulty }
        this.totalSteps = 0;
        this.stopped = false;
        this.listeners = [];
        this.startGeneration();
    }

    // The champion of the current difficulty: scores on different difficulties don't compare
    get champion() {
        return this.champions[this.config.difficulty] || null;
    }

    // Cut-in inputs (after the rays, the speed and the closing speeds): their weights start at 0
    // (see Network.randomGenome)
    cutInInputs() {
        const first = rayLayout(this.config.rays).angles.length + 1 + closingRays(this.config.rays).length;
        return CUT_IN_INPUTS.map((_, i) => first + i);
    }

    // Size of the changes this generation. Genetic algorithm: big steps first, then finer and
    // finer, never below the minimum. Evolution strategy: the size of the variations
    get mutationSigma() {
        if (this.config.method === "es") return this.config.esSigma;
        const { sigmaStart, sigmaDecay, sigmaMin } = this.config;
        return Math.max(sigmaMin, sigmaStart * (1 - sigmaDecay) ** (this.generation - 1));
    }

    // Called at the end of each generation and of each validation
    onUpdate(listener) {
        this.listeners.push(listener);
    }

    notify() {
        this.listeners.forEach(listener => listener());
    }

    // A new training replaces this one: results still to come are dropped
    stop() {
        this.stopped = true;
    }

    // Calls `use` with the result of a job, now or when the worker answers
    whenDone(result, use) {
        if (result && typeof result.then === "function") result.then(value => { if (!this.stopped) use(value); });
        else use(result);
    }

    trackSeed(trackIndex) {
        const { seed, sameTracks } = this.config;
        return sameTracks ? hashSeed(seed, trackIndex) : hashSeed(seed, this.generation, trackIndex);
    }

    job(extra) {
        const { rays, episodeSteps: steps, difficulty } = this.config;
        return { shape: this.shape, rays, steps, difficulty, ...extra };
    }

    // Tracks 2…N go out of sight at once; track 1 is the race shown
    startGeneration() {
        const tracks = this.config.tracksPerGeneration;
        this.fitnessSum = new Float64Array(this.genomes.length);
        this.tracksDone = 0;
        const generation = this.generation;
        for (let t = 1; t < tracks; t++) {
            this.whenDone(this.run(this.job({ type: "race", seed: this.trackSeed(t), genomes: this.genomes })), result => {
                if (this.generation === generation) this.addScores(result.scores);
            });
        }
        this.startShownRace();
    }

    addScores(scores) {
        for (let i = 0; i < scores.length; i++) this.fitnessSum[i] += scores[i];
        this.tracksDone++;
    }

    startShownRace() {
        const networks = this.genomes.map(genome => new Network(this.shape, genome));
        // The champion of this difficulty drives the race too, to compare with the generation
        const champion = this.champion;
        this.race = new Race(this.trackSeed(0), networks, this.config.rays, this.config.episodeSteps,
            this.config.difficulty, champion ? new Network(this.shape, champion.genome) : null);
        this.ghostGeneration = champion ? champion.generation : null;
        // Gold: the elites (genetic algorithm), or the mean network (evolution strategy)
        this.race.cars.forEach((car, i) => {
            car.isElite = this.config.method === "es" ? i === 0 : i < this.config.elites && this.generation > 1;
        });
    }

    // What the display shows
    get road() { return this.race.road; }
    get traffic() { return this.race.traffic; }
    get cars() { return this.race.cars; }
    get step() { return this.race.step; }
    get ghost() { return this.race.ghost; }

    // The race shown is over, the hidden ones are still running
    get waiting() {
        return this.race.done && this.tracksDone < this.config.tracksPerGeneration;
    }

    tick() {
        if (!this.race.done) {
            this.race.tick();
            this.totalSteps++;
            if (this.race.done) this.addScores(Float64Array.from(this.race.cars, car => car.bestD));
        }
        if (this.race.done && this.tracksDone >= this.config.tracksPerGeneration) this.endGeneration();
    }

    endGeneration() {
        const tracks = this.config.tracksPerGeneration;
        const fitnesses = Array.from(this.fitnessSum, sum => sum / tracks);
        const best = Math.max(...fitnesses);
        const mean = fitnesses.reduce((a, b) => a + b, 0) / fitnesses.length;
        this.history.push({ generation: this.generation, best, mean, validation: null, sigma: this.mutationSigma });

        if (this.config.method === "es") {
            this.es.update(fitnesses);
            this.validate(Float64Array.from(this.es.theta));   // The mean after this generation's step
            this.genomes = this.es.population();
        } else {
            const population = this.genomes.map((genome, i) => ({ genome, fitness: fitnesses[i] }));
            this.validate(Float64Array.from(this.genomes[fitnesses.indexOf(best)]));
            this.genomes = nextGeneration(population, {
                size: this.config.populationSize,
                elites: this.config.elites,
                mutationRate: this.mutationRate,
                mutationSigma: this.mutationSigma,
            });
        }
        this.generation++;
        this.notify();
        this.startGeneration();
    }

    validate(genome) {
        const generation = this.generation, difficulty = this.config.difficulty;
        const seeds = Array.from({ length: VALIDATION_TRACKS }, (_, i) => hashSeed(VALIDATION_SEED, i));
        this.whenDone(this.run(this.job({ type: "validation", seeds, genome, difficulty })), result => {
            this.endValidation(generation, genome, result.score, difficulty);
        });
    }

    endValidation(generation, genome, score, difficulty) {
        const entry = this.history.find(h => h.generation === generation);
        if (entry) entry.validation = score;
        const best = this.champions[difficulty];
        if (!best || score > best.fitness) {
            this.champions[difficulty] = { genome, fitness: score, generation, difficulty };
        }
        this.notify();
    }

    // The car to follow: the furthest one still alive, or the furthest one
    leader() {
        let best = null;
        for (const car of this.race.cars) {
            if (!best || (car.alive && !best.alive) || (car.alive === best.alive && car.distance > best.distance)) best = car;
        }
        return best;
    }

    aliveCount() {
        return this.race.cars.reduce((n, car) => n + (car.alive ? 1 : 0), 0);
    }
}
