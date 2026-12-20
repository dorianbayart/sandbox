// Races run to the end in one go, out of sight: the other tracks of a generation, and the
// validation. A Web Worker runs them (js/worker.js), or the trainer itself when there is none
// (in Node, for instance): same code, same results.
import { Race, heatScore } from './race.js';
import { Network } from './network.js';

function runRace(seed, shape, genomes, rays, steps, difficulty, driving, heatSize, crashSeconds = 0) {
    const race = new Race(seed, genomes.map(genome => new Network(shape, genome)), rays, steps, difficulty, null, driving, heatSize, crashSeconds);
    while (!race.done) race.tick();
    return race;
}

// job: { type: "race", seed, shape, genomes, rays, steps, difficulty, driving, heatSize, crashSeconds } → { scores, steps }
//   or { type: "validation", seeds, shape, genome, rays, steps, difficulty, driving } → { score, finished }
// Scores: the distance reached alone; in a heat, plus the bonus for the places held (heatScore).
// In training, a crash costs time (crashSeconds, see Race). Validation: the network alone on each track,
// out at the first crash as in a race between AIs: the average distance, and the share of the
// tracks it finished (still on the road at the end)
export function runJob(job) {
    const { shape, rays, steps, difficulty, driving, heatSize = 0 } = job;
    if (job.type === "race") {
        const race = runRace(job.seed, shape, job.genomes, rays, steps, difficulty, driving, heatSize, job.crashSeconds);
        return { scores: Float64Array.from(race.cars, car => car.heat ? heatScore(car) : car.bestD), steps: race.step };
    }
    let sum = 0, finished = 0;
    for (const seed of job.seeds) {
        const car = runRace(seed, shape, [job.genome], rays, steps, difficulty, driving, 0).cars[0];
        sum += car.bestD;
        if (car.alive) finished++;
    }
    return { score: sum / job.seeds.length, finished: finished / job.seeds.length };
}
