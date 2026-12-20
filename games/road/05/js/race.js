// One race: a road and its traffic from a seed, and cars driven by networks, all starting
// together. They drive through each other: each car's result depends only on its brain.
// In training (crashSeconds > 0), a crash does not put a car out: it waits that long, then starts
// again from standstill in the middle of the road, as a driver loses time, not the race, after
// going off. Out for good only when stalled or too slow. Without it (validation, tests), a crash
// is the end.
// Race training (heatSize > 1): the cars are drawn into heats of that size, each heat on a
// staggered grid. The cars of a heat see each other; they drive through the cars of the other
// heats, which share the road and the traffic. A crash there costs HEAT_CRASH_SECONDS (a contact
// between two rivals: both cars). At every step, each car of a heat gets its place (input "position"), and its score
// adds a bonus for the places it held all race long (see heatScore).
// An optional ghost (the champion) drives the same race for comparison: it is not one of
// the cars, and the race does not wait for it.
import { Road } from './road.js';
import { Traffic } from './traffic.js';
import { Car, RAY_FAR, CAR_WIDTH, CAR_LENGTH, STEPS_PER_SECOND, drivingSteps } from './car.js';
import { carPolygon } from './geometry.js';
import { hashSeed, mulberry32 } from './rng.js';

export const GRID_ROW_GAP = 90;     // Distance between two rows of a grid (a car is 50 px long)
export const RANK_BONUS = 3000;     // Race training: leading the whole race is worth 3,000 px more than being last all along
export const HEAT_CRASH_SECONDS = 3; // Race training: a crash costs 3 s stopped

// Score of a car in a heat: the distance reached, plus RANK_BONUS × its average place over the
// whole race length (1 = always first, 0 = always last). The steps after the race stopped
// (every car out for good) count as last: waiting on the pole for the others to go out earns nothing.
export function heatScore(car) {
    return car.bestD + RANK_BONUS * (car.raceSteps ? car.rankSum / car.raceSteps : 0);
}

// Places in a heat, by distance reached; a car out for good (stalled, too slow) counts as last.
// Sets each car's position input (1 first … -1 last) and `beaten`, the share of the heat it is
// ahead of (1 first … 0 last).
function rankHeat(heat) {
    const out = car => !car.alive && !(car.penalty > 0) ? 1 : 0;
    const order = heat.slice().sort((a, b) => out(a) - out(b) || b.bestD - a.bestD);
    const last = order.length - 1;
    order.forEach((car, place) => {
        const beaten = out(car) ? 0 : last > 0 ? (last - place) / last : 1;
        car.position = 2 * beaten - 1;
        car.beaten = beaten;
    });
}

// Staggered grid, one car per row as in Formula 1: place 0 (the pole) in the middle lane, the
// next ones alternately right and left of it (two cars side by side would touch at once: the
// AIs weave a little). Puts the car there.
export function placeOnGrid(car, road, place) {
    const lanes = road.laneCount, k = place % lanes;
    const lane = Math.floor(lanes / 2) + (k % 2 ? 1 : -1) * Math.ceil(k / 2);
    car.x = road.laneX(lane, 0);
    car.y = place * GRID_ROW_GAP;
    car.bestD = car.distance;
    car.polygon = carPolygon(car.x, car.y, 0, CAR_WIDTH, CAR_LENGTH);
}

export class Race {
    // driving: wheel, pedals, decision time and grip (see DEFAULT_DRIVING in car.js)
    // crashSeconds: a crash costs that long stopped instead of ending the race (0: out; in heats, HEAT_CRASH_SECONDS)
    constructor(seed, networks, fanCount, maxSteps, difficulty, ghostNetwork = null, driving = {}, heatSize = 0, crashSeconds = 0) {
        const steps = drivingSteps(driving);
        this.road = new Road(seed, difficulty);
        this.traffic = new Traffic(this.road, hashSeed(seed, 7), steps.maxSideways, steps.gripSpeedLoss);
        this.cars = networks.map(network => new Car(network, fanCount, this.road.laneX(2, 0), steps));
        this.ghost = ghostNetwork ? new Car(ghostNetwork, fanCount, this.road.laneX(2, 0), steps) : null;
        const restartSteps = Math.round(crashSeconds * STEPS_PER_SECOND);
        for (const car of this.ghost ? this.cars.concat(this.ghost) : this.cars) car.restartSteps = restartSteps;
        if (heatSize > 1) {
            // Heats and grid places drawn from the seed: other rivals and places on every track
            const order = this.cars.map((_, i) => i);
            const rand = mulberry32(hashSeed(seed, 11));
            for (let i = order.length - 1; i > 0; i--) {
                const j = Math.floor(rand() * (i + 1));
                [order[i], order[j]] = [order[j], order[i]];
            }
            for (let start = 0; start < order.length; start += heatSize) {
                const heat = order.slice(start, start + heatSize).map(i => this.cars[i]);
                heat.forEach((car, place) => {
                    placeOnGrid(car, this.road, place);
                    car.heat = heat;
                    car.restartSteps = Math.round(HEAT_CRASH_SECONDS * STEPS_PER_SECOND);
                    car.rankSum = 0;
                    car.raceSteps = maxSteps;
                });
                rankHeat(heat);
                this.heats = (this.heats || []).concat([heat]);
            }
        }
        this.maxSteps = maxSteps;
        this.step = 0;
        this.done = false;
    }

    // One fixed simulation step; sets `done` when every car is out or the time is up
    tick() {
        if (this.done) return;
        let minD = Infinity, maxD = -Infinity, alive = 0;
        for (const car of this.cars) {
            if (!car.alive && !(car.penalty > 0)) continue;
            alive++;
            minD = Math.min(minD, car.distance);
            maxD = Math.max(maxD, car.distance);
        }
        if (alive === 0 || this.step >= this.maxSteps) {
            this.done = true;
            return;
        }
        const ghost = this.ghost && (this.ghost.alive || this.ghost.penalty > 0) ? this.ghost : null;
        if (ghost) {
            minD = Math.min(minD, ghost.distance);
            maxD = Math.max(maxD, ghost.distance);
        }

        // Traffic moves on its own; only the cars around the population (and ahead of the
        // leader, for the display) are handed to the sensors
        this.traffic.step();
        this.traffic.collect(minD - 300, maxD + RAY_FAR + 300);
        for (const car of this.cars) car.step(this.road, this.traffic, car.heat);
        if (ghost) ghost.step(this.road, this.traffic);
        if (this.heats) {
            for (const heat of this.heats) {
                rankHeat(heat);
                for (const car of heat) car.rankSum += car.beaten;
            }
        }
        this.step++;
    }
}
