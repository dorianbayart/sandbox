// Races run to the end in one go, out of sight: the other tracks of a generation, and the
// validation. A Web Worker runs them (js/worker.js), or the trainer itself when there is none
// (in Node, for instance): same code, same results.
import { Race } from './race.js';
import { Network } from './network.js';

function runRace(seed, shape, genomes, rays, steps, difficulty) {
    const race = new Race(seed, genomes.map(genome => new Network(shape, genome)), rays, steps, difficulty);
    while (!race.done) race.tick();
    return race;
}

// job: { type: "race", seed, shape, genomes, rays, steps, difficulty } → { scores, steps }
//   or { type: "validation", seeds, shape, genome, rays, steps, difficulty } → { score }
export function runJob(job) {
    const { shape, rays, steps, difficulty } = job;
    if (job.type === "race") {
        const race = runRace(job.seed, shape, job.genomes, rays, steps, difficulty);
        return { scores: Float64Array.from(race.cars, car => car.bestD), steps: race.step };
    }
    let sum = 0;
    for (const seed of job.seeds) sum += runRace(seed, shape, [job.genome], rays, steps, difficulty).cars[0].bestD;
    return { score: sum / job.seeds.length };
}
