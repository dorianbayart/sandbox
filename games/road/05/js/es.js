// Evolution strategy (the method of OpenAI, 2017): one network, the mean, is moved step by
// step. Each generation tries small random variations around it, in pairs (+noise and -noise),
// then moves the mean towards the variations that did well and away from those that did badly:
// an estimate of the gradient, without backpropagation. Every try counts, the bad ones too.
import { gaussian } from './rng.js';

const ADAM_BETA1 = 0.9;           // Adam: the step follows a running average of the gradient…
const ADAM_BETA2 = 0.999;         // …scaled by a running average of its size
const ADAM_EPSILON = 1e-8;
const WEIGHT_DECAY = 0.005;       // Pulls the parameters slightly towards 0: no runaway weights

export class EvolutionStrategy {
    // sigma: size of the variations; learningRate: size of the step of the mean
    constructor(theta, { populationSize, sigma, learningRate }) {
        this.theta = Float64Array.from(theta);
        this.size = populationSize;
        this.sigma = sigma;
        this.learningRate = learningRate;
        this.pairs = Math.floor((populationSize - 1) / 2);
        this.m = new Float64Array(theta.length);
        this.v = new Float64Array(theta.length);
        this.t = 0;
        this.noise = [];
    }

    // The genomes to race: the mean first, then each pair mean + sigma·noise, mean - sigma·noise
    // (with an even population, one more copy of the mean fills the last place)
    population() {
        const n = this.theta.length;
        this.noise = [];
        const genomes = [Float64Array.from(this.theta)];
        for (let p = 0; p < this.pairs; p++) {
            const noise = new Float64Array(n);
            const plus = new Float64Array(n), minus = new Float64Array(n);
            for (let j = 0; j < n; j++) {
                noise[j] = gaussian();
                plus[j] = this.theta[j] + this.sigma * noise[j];
                minus[j] = this.theta[j] - this.sigma * noise[j];
            }
            this.noise.push(noise);
            genomes.push(plus, minus);
        }
        while (genomes.length < this.size) genomes.push(Float64Array.from(this.theta));
        return genomes;
    }

    // fitness: one value per genome of population(), in the same order
    update(fitness) {
        const n = this.theta.length, count = 2 * this.pairs;
        if (count === 0) return;
        // Ranks instead of raw distances, from -0.5 (worst) to 0.5 (best): one lucky track
        // cannot pull the mean too far
        const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => fitness[1 + a] - fitness[1 + b]);
        const rank = new Float64Array(count);
        order.forEach((member, r) => { rank[member] = count > 1 ? r / (count - 1) - 0.5 : 0; });

        const gradient = new Float64Array(n);
        for (let p = 0; p < this.pairs; p++) {
            const weight = rank[2 * p] - rank[2 * p + 1];   // Did +noise do better than -noise?
            if (weight === 0) continue;
            const noise = this.noise[p];
            for (let j = 0; j < n; j++) gradient[j] += weight * noise[j];
        }
        this.t++;
        const scale = 1 / (count * this.sigma);
        const c1 = 1 - ADAM_BETA1 ** this.t, c2 = 1 - ADAM_BETA2 ** this.t;
        for (let j = 0; j < n; j++) {
            const g = gradient[j] * scale - WEIGHT_DECAY * this.theta[j];
            this.m[j] = ADAM_BETA1 * this.m[j] + (1 - ADAM_BETA1) * g;
            this.v[j] = ADAM_BETA2 * this.v[j] + (1 - ADAM_BETA2) * g * g;
            this.theta[j] += this.learningRate * (this.m[j] / c1) / (Math.sqrt(this.v[j] / c2) + ADAM_EPSILON);
        }
    }
}
