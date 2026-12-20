// A race between AIs: brains of different trainings (or of the same one) on one road, from a
// grid, to a finish line. Unlike in training, the cars see each other and any contact between
// two of them puts both out. Each brain drives the car it learnt with (its own wheel, pedals,
// grip…) and knows its place (input "position"). The traffic is optional.
import { Road } from './road.js';
import { Traffic } from './traffic.js';
import { Car, RAY_FAR, drivingSteps } from './car.js';
import { placeOnGrid } from './race.js';
import { Network } from './network.js';
import { hashSeed } from './rng.js';

// No traffic: the same interface as Traffic, empty
const NO_TRAFFIC = { cars: [], active: [], step() {}, collect() {}, opacity: () => 1 };

export class GrandPrix {
    // entrants: [{ name, color, shape, genome, rays, driving }], the pole position first
    // options: { difficulty, finish (px), traffic (boolean), maxSteps }
    constructor(seed, entrants, { difficulty = "progressive", finish = 8000, traffic = true, maxSteps = 3 * 60 * 60 } = {}) {
        this.seed = seed;
        this.road = new Road(seed, difficulty);
        const steps = drivingSteps();
        this.traffic = traffic ? new Traffic(this.road, hashSeed(seed, 7), steps.maxSideways, steps.gripSpeedLoss) : NO_TRAFFIC;
        this.finish = finish;
        this.maxSteps = maxSteps;
        this.step = 0;
        this.done = false;
        this.ghost = null;
        this.cars = entrants.map((entrant, place) => {
            const car = new Car(new Network(entrant.shape, Float64Array.from(entrant.genome)), entrant.rays,
                0, drivingSteps(entrant.driving));
            placeOnGrid(car, this.road, place);
            car.entrant = entrant;
            car.color = entrant.color;
            car.finishStep = null;        // Step at which it crossed the line
            return car;
        });
        this.racing = this.cars.slice();  // On the road: neither out nor past the line
        this.finished = [];               // Past the line: they drive on, out of the race (no rivals)
        this.setPositions();
    }

    // Position input of each car: 1 in the lead … -1 last (see RACE_INPUTS)
    setPositions() {
        const order = this.ranking(), last = order.length - 1;
        order.forEach((car, place) => { car.position = last > 0 ? 1 - 2 * place / last : 1; });
    }

    tick() {
        if (this.done) return;
        this.finished = this.finished.filter(car => car.alive);
        this.racing = this.racing.filter(car => car.alive && car.finishStep === null);
        if (this.racing.length === 0 || this.step >= this.maxSteps) {
            this.done = true;
            return;
        }
        let minD = Infinity, maxD = -Infinity;
        for (const car of this.racing) {
            minD = Math.min(minD, car.distance);
            maxD = Math.max(maxD, car.distance);
        }
        this.traffic.step();
        this.traffic.collect(minD - 300, maxD + RAY_FAR + 300);
        for (const car of this.racing) {
            car.step(this.road, this.traffic, this.racing);
            if (car.alive && car.distance >= this.finish) {
                car.finishStep = this.step + 1;
                this.finished.push(car);
            }
        }
        for (const car of this.finished) if (car.finishStep <= this.step) car.step(this.road, this.traffic);
        this.setPositions();
        this.step++;
    }

    // Finished cars by time, then the cars still racing by distance, then the cars out by distance
    ranking() {
        const group = car => car.finishStep !== null ? 0 : car.alive ? 1 : 2;
        return this.cars.slice().sort((a, b) => group(a) - group(b) ||
            (group(a) === 0 ? a.finishStep - b.finishStep : b.bestD - a.bestD));
    }

    // The car to follow: the first one still on the road, else the winner
    leader() {
        return this.ranking().find(car => car.alive && car.finishStep === null) || this.ranking()[0] || null;
    }
}
