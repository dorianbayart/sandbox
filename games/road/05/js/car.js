// An AI car: sensors → network → throttle, brake, steering → physics → judged by the distance reached.
// The middle rays also give how fast what they see gets closer, from one step to the next.
// Two more inputs read the indicators of the traffic, like a driver who sees the car in front
// about to change lane: is a car about to cut into its lane, from the left, from the right?
// Memory: the network may have a few extra outputs, fed back as inputs at the next step. Nothing
// tells it what to keep there: evolution finds out (a trend, "I am overtaking", a timer…).
import { carPolygon, segmentHit, polygonsIntersect } from './geometry.js';
import { SEGMENT } from './road.js';

export const CAR_WIDTH = 30;
export const CAR_LENGTH = 50;
export const MAX_SPEED = 5;           // px per step
// Sensors: one fan of rays in front (see RAY_SHAPES: by default, arcs that bend around the
// path the car follows), plus short straight rays on the sides and behind.
export const RAY_SPREAD = Math.PI * 2 / 3;  // 120° from the leftmost ray to the rightmost one
export const RAY_NEAR = 220;                // Length of the outer rays of the fan
export const RAY_FAR = 880;                 // Length of the middle ray
const RAY_CONCENTRATION = 1.7;              // > 1: rays closer together in the middle
// Bump this when the physics, sensors or inputs change: brains are only valid in the simulation that trained them
export const PHYSICS_VERSION = "lab05-22";

// Network outputs, then the memory outputs
export const OUTPUTS = ["throttle", "brake", "wheel speed"];

// Short rays on each side and behind, outside the fan, on both sides:
// - 90° and 120°: the blind spots, e.g. a traffic car alongside or catching up while the
//   AI slows down. They reach the far side of the next lane, no further: longer, they would
//   mostly see the road border, which the fan already sees.
// - 160° and 175°: behind, to reverse safely and see traffic coming up the same lane.
const DEG = Math.PI / 180;
export const SIDE_RAY_ANGLES = [90 * DEG, 120 * DEG, 160 * DEG, 175 * DEG];
export const SIDE_RAY_LENGTHS = [70, 85, 100, 150];

// Shape of the front fan. A ray may be curved: it leaves the car at its angle and bends with
// a constant curvature (1 / radius, > 0 to the right), like the path of a car holding its
// wheel still. A ray that bends like the road ahead goes far: the rays read the bends.
// Each shape gives, for a ray at t (-1 = leftmost, 0 = middle, 1 = rightmost), its angle,
// length and curvature. `followsTurn`: the curvatures are added to the curve the car is
// following now (the fan turns with the car's path, like the headlights that turn).
export const RAY_SHAPES = {
    // The straight fan: rays closer together in the middle (RAY_CONCENTRATION), long in the
    // middle, short on the sides
    straight: { followsTurn: false, ray: t => {
        const side = Math.sign(t) * Math.abs(t) ** RAY_CONCENTRATION;   // Still -1 … 1, denser near 0
        const centre = 1 - Math.abs(side);                              // 1 in the middle, 0 on the sides
        return { angle: side * RAY_SPREAD / 2, length: RAY_NEAR + (RAY_FAR - RAY_NEAR) * centre * centre, curvature: 0 };
    } },
    // All rays leave straight ahead and bend more and more towards the sides: radii of about
    // 1,800 px (easy bends), 450 px (medium) and 200 px (tight) with 7 rays
    arcs: { followsTurn: false, ray: t => {
        const a = Math.abs(t);
        return { angle: 0, length: 300 + 580 * (1 - a) ** 1.5, curvature: Math.sign(t) * a * a / 200 };
    } },
    // The straight fan, narrower (90°), each ray bent towards its side: the more to the side,
    // the tighter (radii of about 2,700, 680 and 300 px with 7 rays)
    bent: { followsTurn: false, ray: t => {
        const side = Math.sign(t) * Math.abs(t) ** RAY_CONCENTRATION;
        const centre = 1 - Math.abs(side);
        return { angle: side * Math.PI / 4, length: RAY_NEAR + (RAY_FAR - RAY_NEAR) * centre * centre,
            curvature: Math.sign(t) * t * t / 300 };
    } },
    // Like `arcs`, around the path the car follows now: the middle ray shows how far it can
    // go on its current course
    path: { followsTurn: true, ray: t => RAY_SHAPES.arcs.ray(t) },
};
export const RAY_SHAPE = "path";      // Chosen after a test of the 4 shapes (README, Things to try)
const ARC_STEP = 0.15;      // A curved ray is cut in straight pieces that turn by at most this (rad)

// Angle (relative to the car, from left to right), length and curvature of each ray: the side
// rays on the left, the fan of `fanCount` rays, then the side rays on the right
export function rayLayout(fanCount, shape = RAY_SHAPE) {
    const angles = [], lengths = [], curvatures = [];
    for (let i = SIDE_RAY_ANGLES.length - 1; i >= 0; i--) {
        angles.push(-SIDE_RAY_ANGLES[i]);
        lengths.push(SIDE_RAY_LENGTHS[i]);
        curvatures.push(0);
    }
    for (let k = 0; k < fanCount; k++) {
        const t = fanCount === 1 ? 0 : -1 + 2 * k / (fanCount - 1);     // -1 … 1
        const ray = RAY_SHAPES[shape].ray(t);
        angles.push(ray.angle);
        lengths.push(ray.length);
        curvatures.push(ray.curvature);
    }
    SIDE_RAY_ANGLES.forEach((angle, i) => {
        angles.push(angle);
        lengths.push(SIDE_RAY_LENGTHS[i]);
        curvatures.push(0);
    });
    return { angles: Float64Array.from(angles), lengths: Float64Array.from(lengths),
        curvatures: Float64Array.from(curvatures), followsTurn: RAY_SHAPES[shape].followsTurn };
}

// Point at distance s along a ray leaving (x, y) in direction a (0 = up) with curvature k
export function arcPoint(x, y, a, k, s) {
    if (Math.abs(k * s) < 1e-6) return [x + Math.sin(a) * s, y - Math.cos(a) * s];
    const b = a + k * s;
    return [x + (Math.cos(a) - Math.cos(b)) / k, y - (Math.sin(b) - Math.sin(a)) / k];
}

// Straight pieces a ray is cut into
export function arcPieces(k, length) {
    return Math.max(1, Math.ceil(Math.abs(k) * length / ARC_STEP));
}

// Cut-in inputs, left then right: a traffic car in the next lane, alongside or up to
// CUT_IN_RANGE ahead, with its indicator towards the AI's lane (or already moving into it).
// The value is how close it is: 1 alongside, 0 at CUT_IN_RANGE or no such car.
export const CUT_IN_INPUTS = ["cut-in left", "cut-in right"];
const CUT_IN_RANGE = 500;

// Closing speed, like a driver who sees the car in front grow: the middle rays of the fan
// compare the distance they see now with the one they saw at the previous step (a short
// memory of the sight). Value: (previous - current distance) / max speed, from -1 (moving
// away fast) to 1 (closing fast); 0 when nothing is seen now or at the previous step.
export const CLOSING_RAYS = 3;
export function closingRays(fanCount) {
    const n = Math.min(CLOSING_RAYS, fanCount);
    const first = SIDE_RAY_ANGLES.length + Math.floor((fanCount - n) / 2);
    return Array.from({ length: n }, (_, i) => first + i);
}

// What each ray hits: 1 for a car, 0 for the road border or nothing. With the distance alone,
// a car and the border look the same; a driver tells them apart at once.
export const SEES_CAR_TYPE = true;

export const STEPS_PER_SECOND = 60;  // One simulation step = 1/60 s
// Scale: the car is 50 px long, a real one about 4.5 m
export const PX_PER_METRE = CAR_LENGTH / 4.5;
export const G = 9.81 * PX_PER_METRE / STEPS_PER_SECOND ** 2;   // 1 g in px per step²

// Driving, like in a real car (settings of a training, see DEFAULT_DRIVING):
// - the network turns the steering wheel like hands do: it says how fast to turn it, from -1
//   (to the left as fast as the hands can: full right to full left in `steeringTime`) to 1
//   (to the right), 0 = holding the wheel still. The wheel stops at full lock. With
//   `steeringTime` 0, the hands are instant: the output is then where the wheel is. The
//   hands are precise for small moves and coarse for big ones, like ours: the output goes
//   through a progressive curve, output × |output| (0.5 turns the wheel at a quarter of the
//   top speed, 1 at the top speed). A human player gets the same curve. The arms and the
//   wheel have a mass: the hands take `handTime` to go from still to the top speed (and as
//   long to stop), so turning the wheel back the other way takes a moment. The network feels
//   how fast its hands move (an input, like a driver feels his arms);
// - it says where it wants the pedals, and they move there at a limited speed (feet take
//   time). The network also sees where the wheel and the pedals are (3 inputs);
// - it decides only every `decisionTime` (like a reaction time); in between, the hands keep
//   turning the wheel at the decided speed and the pedals keep moving towards the decision;
// - turning: the wheel at full lock (-1 or 1) turns the front wheels by MAX_WHEEL_ANGLE, and
//   the car follows a circle of radius WHEELBASE / tan(wheel angle) (bicycle model): 52 px at
//   full lock, about 5 m. The faster it goes, the faster it turns on that circle: at high
//   speed, a small move of the wheel turns the car a lot more;
// - the front tyres push sideways as soon as the wheel moves, but the body takes
//   `responseTime` to follow (it must start to turn): about 2/3 of a move of the wheel is
//   followed after that time, all of it after 3 times as long. A quick back and forth of the
//   wheel barely changes the course;
// - turning costs speed, even with grip to spare: to push sideways, a tyre rolls a little
//   askew (up to CORNER_SLIP at the grip limit), which brakes the car. The cost grows with the
//   square of the push of the front tyres: a smooth turn costs less than the same turn made of
//   jerks, and sawing at the wheel brakes without turning;
// - grip: the tyres hold `grip` (in g), shared between speeding up or braking and turning
//   (friction circle): braking hard leaves little grip to turn. Turning pushes the car
//   sideways (speed² / radius); beyond what is left, the front slides: the car turns less
//   than the wheel asks, goes wide (understeer) and the sliding tyres scrub speed. In a
//   tight bend, it must slow down before. The traffic obeys the same grip;
// - the grip fades with speed (`gripSpeedLoss` of it is gone at top speed) and once a tyre
//   slides (`gripSlideLoss` of it is gone when the wheel asks twice the grip or more): turning
//   the wheel further past the limit makes the car turn less, not more;
// - engine and brakes of a real car: see ENGINE, BRAKES and COAST.
export const CONTROL_INPUTS = ["wheel", "hands", "throttle pedal", "brake pedal"];
// What a driver feels in the seat and hears from the tyres (3 inputs), at the last step:
// - sideways: how hard the car turns, in g (positive = to the right: the driver is pushed to
//   the left), from -2 to 2;
// - forward: speeding up (positive) or braking (negative), in g, from -2 to 2;
// - slip: how much more turn the wheel asks than the grip holds (0 = none, 1 = twice as much
//   or more): the tyres squeal, the car goes wide.
export const FEEL_INPUTS = ["sideways g", "forward g", "slip"];
// Place in the race (1 input): 1 in the lead, -1 last, evenly in between; 1 when alone on the
// road. Lets the network learn that a better place pays (see heatScore in race.js).
export const RACE_INPUTS = ["position"];
export const DEFAULT_DRIVING = {
    steeringTime: 1,        // Seconds for the wheel from full left to full right (2.5 turns: about 900°/s)
    handTime: 0.15,         // Seconds for the hands from still to their top speed (arms and wheel have a mass)
    pedalTime: 0.2,         // Seconds to press a pedal fully, or to release it
    decisionTime: 0.1,      // Seconds between two decisions of the network
    responseTime: 0.15,     // Seconds for the car to follow the wheel (about 2/3 of the way)
    grip: 1,                // Sideways acceleration the tyres hold, in g (0 = no limit)
    gripSpeedLoss: 0.1,     // Share of the grip gone at top speed (less the slower)
    gripSlideLoss: 0.2,     // Share of the grip gone once the front slides fully (asking twice the grip)
};
const WHEELBASE = 30;
const MAX_WHEEL_ANGLE = 30 * DEG;

// Driving settings in simulation units (per step)
export function drivingSteps(driving = {}) {
    const { steeringTime, handTime, pedalTime, decisionTime, responseTime, grip, gripSpeedLoss, gripSlideLoss } = { ...DEFAULT_DRIVING, ...driving };
    return {
        steeringRate: steeringTime > 0 ? 2 / (steeringTime * STEPS_PER_SECOND) : Infinity,
        // Change of the hands' speed per step, in shares of their top speed (Infinity: no mass)
        handRate: handTime > 0 ? 1 / (handTime * STEPS_PER_SECOND) : Infinity,
        pedalRate: pedalTime > 0 ? 1 / (pedalTime * STEPS_PER_SECOND) : Infinity,
        decisionSteps: Math.max(1, Math.round(decisionTime * STEPS_PER_SECOND)),
        maxSideways: grip > 0 ? grip * G : Infinity,
        // Share of the gap to the wheel the car closes at each step (1 = follows it at once)
        response: responseTime > 0 ? 1 - Math.exp(-1 / (responseTime * STEPS_PER_SECOND)) : 1,
        gripSpeedLoss: Math.max(0, Math.min(0.9, gripSpeedLoss)),
        gripSlideLoss: Math.max(0, Math.min(0.9, gripSlideLoss)),
    };
}

// Network inputs: every ray, the speed, the closing speeds, the two cut-in inputs, what each
// ray hits, the wheel and the pedals, what the driver feels, then the memory fed back from
// the previous decision
export function inputCount(fanCount, memory = 0) {
    const rays = fanCount + 2 * SIDE_RAY_ANGLES.length;
    return rays + 1 + closingRays(fanCount).length + CUT_IN_INPUTS.length + (SEES_CAR_TYPE ? rays : 0) +
        CONTROL_INPUTS.length + FEEL_INPUTS.length + RACE_INPUTS.length + memory;
}

// Network shape for these sensors, hidden layers and memory
export function networkShape(fanCount, hidden, memory) {
    return [inputCount(fanCount, memory), ...hidden, OUTPUTS.length + memory];
}

// Speeding up and braking, like a real car (top speed MAX_SPEED ≈ 97 km/h at this scale):
const ENGINE = 0.45 * G;     // Full throttle from standstill (0 to 97 km/h in about 9.5 s)…
const ENGINE_FADE = 0.5;     // …half of it left at top speed (the engine's power is limited)
const BRAKES = 1 * G;        // Full brake, within the grip (97 km/h to a stop in about 34 m)
const COAST = 0.1 * G;       // Pedals released: rolling, air and engine braking
const SCRUB = 0.1;           // Front sliding: slows down by up to SCRUB × grip more, the more it slides
                             // (with CORNER_SLIP, about 0.2 g asking twice the grip, as a real car)
const CORNER_SLIP = 0.1;     // Angle (rad, about 6°) a tyre rolls askew at the grip limit: turning
                             // at sideways push a slows down by a × CORNER_SLIP × a / grip
const REVERSE_SPEED = MAX_SPEED / 3;
// Lenient on purpose: slowing down to get round a group of cars must stay possible. The race
// has a fixed length, so a slow car already scores less; these rules only stop parked cars.
const STALL_STEPS = 180;     // No progress for 3s: eliminated
const GRACE_STEPS = 60;      // Time to speed up before the speed is judged
const SLOW_WINDOW = 300;     // Speed averaged over ~5s…
const SLOW_RATIO = 0.15;     // …must stay above 15% of the max speed

export class Car {
    // driving: see drivingSteps
    constructor(network, fanCount, x, driving = drivingSteps()) {
        this.network = network;
        this.driving = driving;
        this.wanted = new Float64Array(OUTPUTS.length); // Last decision: throttle, brake, wheel speed
        this.sliding = false;     // Turning more than the grip allows
        this.feel = new Float64Array(FEEL_INPUTS.length);   // Sideways g, forward g, slip (see FEEL_INPUTS)
        this.memorySize = network.shape[network.shape.length - 1] - OUTPUTS.length;
        const layout = rayLayout(fanCount);
        this.rayCount = layout.angles.length;
        this.rayAngles = layout.angles;
        this.rayLengths = layout.lengths;
        this.rayCurvatures = layout.curvatures;
        this.raysFollowTurn = layout.followsTurn;
        this.x = x;
        this.y = 0;
        this.heading = 0;
        this.speed = 0;
        this.throttle = 0;        // Pedals, from 0 (released) to 1 (fully pressed)
        this.brake = 0;
        this.steering = 0;        // Wheel, from -1 (full left) to 1 (full right)
        this.hands = 0;           // Speed of the hands on the wheel, in shares of their top speed (> 0: to the right)
        this.turn = 0;            // Curvature the car follows: it catches up with the wheel (see responseTime)
        this.alive = true;
        this.deathCause = null;
        this.age = 0;
        this.bestD = 0;           // Fitness: furthest distance reached
        this.lastProgress = 0;
        this.avgSpeed = MAX_SPEED; // Starts optimistic, so a new car has time to speed up
        this.position = 1;        // Place in the race, see RACE_INPUTS (set by the race)
        this.restartSteps = 0;    // Training: steps stopped after a crash, then the car starts again (0: out at the first crash)
        this.penalty = 0;         // Steps left before it starts again
        this.crashes = 0;
        this.closingRays = closingRays(fanCount);
        this.seen = new Float64Array(this.rayCount).fill(NaN); // Distance seen by each ray at the previous step (NaN = nothing)
        this.cutInStart = this.rayCount + 1 + this.closingRays.length;
        this.carTypeStart = this.cutInStart + CUT_IN_INPUTS.length;
        this.controlStart = this.carTypeStart + (SEES_CAR_TYPE ? this.rayCount : 0);
        this.feelStart = this.controlStart + CONTROL_INPUTS.length;
        this.raceStart = this.feelStart + FEEL_INPUTS.length;
        this.memoryStart = this.raceStart + RACE_INPUTS.length;
        this.inputs = new Float64Array(this.memoryStart + this.memorySize);
        this.rayHits = new Float64Array(this.rayCount); // Hit fraction of each ray (1 = nothing seen)
        this.polygon = carPolygon(x, 0, 0, CAR_WIDTH, CAR_LENGTH);
    }

    get distance() {
        return -this.y;
    }

    rayAngle(k) {
        return this.heading + this.rayAngles[k];
    }

    rayLength(k) {
        return this.rayLengths[k];
    }

    // Only the fan bends with the car's path (see RAY_SHAPES), not the short side rays
    rayCurvature(k) {
        const fan = k >= SIDE_RAY_ANGLES.length && k < this.rayCount - SIDE_RAY_ANGLES.length;
        return this.rayCurvatures[k] + (this.raysFollowTurn && fan ? this.turn : 0);
    }

    // Where ray k is at distance s from the car
    rayPoint(k, s) {
        return arcPoint(this.x, this.y, this.rayAngle(k), this.rayCurvature(k), s);
    }

    // rivals: the AI cars of a race between AIs (see GrandPrix), this one included or not: they
    // see each other and must not touch (none in training, where the cars drive through each other)
    step(road, traffic, rivals = NO_RIVALS) {
        if (!this.alive) {
            if (this.penalty > 0 && --this.penalty === 0) this.respawn(road, traffic, rivals);
            return;
        }

        const { steeringRate, handRate, pedalRate, decisionSteps } = this.driving;
        if (this.age % decisionSteps === 0) {
            this.sense(road, traffic, rivals);
            const out = this.network.forward(this.inputs);
            this.wanted[0] = Math.max(0, out[0]);   // Negative pedal = released
            this.wanted[1] = Math.max(0, out[1]);
            this.wanted[2] = out[2] * Math.abs(out[2]);   // Wheel speed, progressive (see OUTPUTS)
            // Memory: written now, read back at the next decision
            for (let m = 0; m < this.memorySize; m++) this.inputs[this.memoryStart + m] = out[OUTPUTS.length + m];
        }
        // The hands turn the wheel, the pedals move towards the last decision
        this.throttle = approach(this.throttle, this.wanted[0], pedalRate);
        this.brake = approach(this.brake, this.wanted[1], pedalRate);
        if (steeringRate === Infinity) {
            this.steering = this.wanted[2];
        } else {
            // The hands speed up or slow down towards the decided speed; the wheel stops them at full lock
            this.hands = approach(this.hands, this.wanted[2], handRate);
            const steering = this.steering + this.hands * steeringRate;
            if (Math.abs(steering) >= 1) this.hands = 0;
            this.steering = Math.max(-1, Math.min(1, steering));
        }
        this.move();
        this.polygon = carPolygon(this.x, this.y, this.heading, CAR_WIDTH, CAR_LENGTH);

        this.age++;
        this.avgSpeed += (this.speed - this.avgSpeed) / SLOW_WINDOW;
        if (this.distance > this.bestD + 0.5) {
            this.bestD = this.distance;
            this.lastProgress = this.age;
        }

        if (this.polygon.some(p => road.isOffRoad(p.x, p.y))) this.die("road");
        else if (this.hitsTraffic(traffic)) this.die("traffic");
        else if (this.hitsRival(rivals)) this.die("car");
        else if (this.age - this.lastProgress > STALL_STEPS) this.die("stall");
        else if (this.age > GRACE_STEPS && this.avgSpeed < SLOW_RATIO * MAX_SPEED) this.die("slow");
    }

    get poly() {             // Same name as the traffic cars' outline, for the rays of the rivals
        return this.polygon;
    }

    die(cause) {
        this.alive = false;
        this.deathCause = cause;
        if (this.restartSteps > 0 && (cause === "road" || cause === "traffic" || cause === "car")) {
            this.penalty = this.restartSteps;
            this.crashes++;
        }
    }

    // After a crash in training: stopped in the middle of the road, where it crashed, as soon as
    // the spot is clear (else it waits one more step)
    respawn(road, traffic, rivals) {
        const d = this.distance;
        const x = road.centerX(d), clear = o => !(Math.abs(o.x - x) < road.laneWidth(d) &&
            o.y - this.y > -2 * CAR_LENGTH && o.y - this.y < RESPAWN_CLEAR_BEHIND);
        if (!traffic.active.every(clear) || !rivals.every(r => r === this || !r.alive || clear(r))) {
            this.penalty = 1;
            return;
        }
        this.x = x;
        this.heading = road.heading(d);
        this.speed = this.throttle = this.brake = this.steering = this.hands = this.turn = 0;
        this.wanted.fill(0);
        this.feel.fill(0);
        this.alive = true;
        this.deathCause = null;
        this.lastProgress = this.age;
        this.avgSpeed = MAX_SPEED;
        this.seen.fill(NaN);
        this.polygon = carPolygon(this.x, this.y, this.heading, CAR_WIDTH, CAR_LENGTH);
    }

    // Inputs: how close an obstacle is on each ray (0 = nothing, 1 = touching), the speed, then
    // the cut-in inputs (see CUT_IN_RANGE)
    sense(road, traffic, rivals) {
        const near = traffic.active.filter(t => Math.abs(t.y - this.y) < RAY_FAR + CAR_LENGTH);
        // The rivals look like any car to the rays; they have no indicators (no cut-in input)
        let obstacles = near;
        if (rivals.length) {
            obstacles = near.slice();
            for (const r of rivals) {
                if (r !== this && r.alive && Math.abs(r.y - this.y) < RAY_FAR + CAR_LENGTH) obstacles.push(r);
            }
        }

        for (let k = 0; k < this.rayCount; k++) {
            // A curved ray is followed piece by piece, up to the first piece that hits something
            const a = this.rayAngle(k), length = this.rayLengths[k], curvature = this.rayCurvature(k);
            const pieces = arcPieces(curvature, length);
            let hit = 1, isCar = 0, x0 = this.x, y0 = this.y;
            for (let piece = 0; piece < pieces && hit === 1; piece++) {
                const [ex, ey] = arcPoint(this.x, this.y, a, curvature, length * (piece + 1) / pieces);
                const t = this.castPiece(road, obstacles, x0, y0, ex, ey);
                if (t < 1) {
                    hit = (piece + t) / pieces;
                    isCar = this.pieceHitsCar;
                }
                x0 = ex;
                y0 = ey;
            }
            this.rayHits[k] = hit;
            this.inputs[k] = 1 - hit;
            if (SEES_CAR_TYPE) this.inputs[this.carTypeStart + k] = isCar;
        }
        this.inputs[this.rayCount] = this.speed / MAX_SPEED;
        this.senseClosing();
        this.senseCutIns(road, near);
        this.inputs[this.controlStart] = this.steering;
        this.inputs[this.controlStart + 1] = this.hands;
        this.inputs[this.controlStart + 2] = this.throttle;
        this.inputs[this.controlStart + 3] = this.brake;
        for (let k = 0; k < FEEL_INPUTS.length; k++) this.inputs[this.feelStart + k] = this.feel[k];
        this.inputs[this.raceStart] = this.position;
    }

    // What a straight piece of ray from (x0, y0) to (ex, ey) hits first: the fraction of the
    // piece (1 = nothing); `pieceHitsCar` says if it is a car
    castPiece(road, obstacles, x0, y0, ex, ey) {
        let hit = 1, isCar = 0;
        const rayMinX = Math.min(x0, ex), rayMaxX = Math.max(x0, ex);

        // Road borders: only the segments between both ends, and only those that reach the
        // piece sideways (most rays stay far from the borders)
        const first = Math.floor(Math.min(-y0, -ey) / SEGMENT);
        const last = Math.floor(Math.max(-y0, -ey) / SEGMENT);
        for (let i = first; i <= last; i++) {
            const { left, right } = road.segment(i);
            if (Math.max(left[0], left[2]) >= rayMinX) {
                const tl = segmentHit(x0, y0, ex, ey, left[0], left[1], left[2], left[3]);
                if (tl >= 0 && tl < hit) hit = tl, isCar = 0;
            }
            if (Math.min(right[0], right[2]) <= rayMaxX) {
                const tr = segmentHit(x0, y0, ex, ey, right[0], right[1], right[2], right[3]);
                if (tr >= 0 && tr < hit) hit = tr, isCar = 0;
            }
        }

        // Cars: only those near the piece's bounding box
        const minX = rayMinX - CAR_LENGTH, maxX = rayMaxX + CAR_LENGTH;
        const minY = Math.min(y0, ey) - CAR_LENGTH, maxY = Math.max(y0, ey) + CAR_LENGTH;
        for (const t of obstacles) {
            if (t.x < minX || t.x > maxX || t.y < minY || t.y > maxY) continue;
            const p = t.poly;
            for (let j = 0; j < 4; j++) {
                const a1 = p[j], b1 = p[(j + 1) % 4];
                const th = segmentHit(x0, y0, ex, ey, a1.x, a1.y, b1.x, b1.y);
                if (th >= 0 && th < hit) hit = th, isCar = 1;
            }
        }
        this.pieceHitsCar = isCar;
        return hit;
    }

    // Closing speed on the middle rays (see CLOSING_RAYS)
    senseClosing() {
        for (let i = 0; i < this.closingRays.length; i++) {
            const k = this.closingRays[i];
            const now = this.rayHits[k] < 1 ? this.rayHits[k] * this.rayLengths[k] : NaN;
            const before = this.seen[k];
            // Per step, while the previous look was one decision ago
            const closing = Number.isNaN(now) || Number.isNaN(before) ? 0 : (before - now) / (MAX_SPEED * this.driving.decisionSteps);
            this.inputs[this.rayCount + 1 + i] = Math.max(-1, Math.min(1, closing));
            this.seen[k] = now;
        }
    }

    // Traffic cars about to come into the AI's lane, from each side
    senseCutIns(road, near) {
        const d = this.distance;
        const lane = (this.x - road.centerX(d)) / road.laneWidth(d) + road.laneCount / 2; // Lane k: k…k+1
        let left = 0, right = 0;
        for (const t of near) {
            const ahead = t.d - d;
            if (ahead < -CAR_LENGTH || ahead > CUT_IN_RANGE) continue;
            const offset = t.lane + 0.5 - lane;                  // Lanes, > 0 = on the right
            if (Math.abs(offset) < 0.4 || Math.abs(offset) > 1.6) continue;
            const towards = -Math.sign(offset);                  // Side it must move to, to come into the lane
            const moving = t.lane !== t.targetLane && Math.sign(t.targetLane - t.lane) === towards;
            if (t.signal !== towards && !moving) continue;
            const closeness = 1 - Math.max(0, ahead) / CUT_IN_RANGE;
            if (offset < 0) left = Math.max(left, closeness);
            else right = Math.max(right, closeness);
        }
        this.inputs[this.cutInStart] = left;
        this.inputs[this.cutInStart + 1] = right;
    }

    // Throttle and brake count from 0 to 1 (negative outputs = pedal released). Moving
    // forward, the brake slows down to a stop; stopped, holding the brake drives backwards,
    // and then the throttle is the one that brakes. The wheel sets the turning radius, within
    // the grip.
    move() {
        const { throttle, brake } = this;
        let speed = this.speed;
        // What the tyres hold at this speed (Infinity: no limit)
        const grip = this.driving.maxSideways * (1 - this.driving.gripSpeedLoss * Math.min(1, Math.abs(speed) / MAX_SPEED));
        // Speeding up or braking (forward; when reversing, the brake drives and the throttle brakes)
        const forward = speed > 0 || (speed === 0 && throttle >= brake);
        const drive = forward ? throttle : brake, stop = forward ? brake : throttle;
        const top = forward ? MAX_SPEED : REVERSE_SPEED;
        let push = drive * ENGINE * (1 - ENGINE_FADE * Math.abs(speed) / top) - stop * BRAKES;
        push = Math.max(-grip, Math.min(grip, push));          // The tyres transmit no more than the grip
        speed = forward ? Math.max(0, speed + push) : Math.min(0, speed - push);
        const coast = COAST * (1 - 0.7 * drive);                // Most of it is engine braking: less with the throttle on
        speed = speed > 0 ? Math.max(0, speed - coast) : Math.min(0, speed + coast);
        speed = Math.max(-REVERSE_SPEED, Math.min(MAX_SPEED, speed));

        // Curvature (1 / turning radius) asked by the wheel. The sideways push speed² × curvature
        // must stay within the grip left by speeding up or braking; beyond that, the front
        // tyres slide, hold less (gripSlideLoss), the car goes wide and they scrub speed
        let front = Math.tan(this.steering * MAX_WHEEL_ANGLE) / WHEELBASE;
        const sideways = Math.sqrt(Math.max(0, grip * grip - push * push));
        const held = sideways / (speed * speed);
        this.sliding = Math.abs(front) > held;
        let excess = 0;
        if (this.sliding) {
            excess = Math.min(1, Math.abs(front) / held - 1);
            front = Math.sign(front) * held * (1 - this.driving.gripSlideLoss * excess);
            const scrub = SCRUB * grip * excess;
            speed = speed > 0 ? Math.max(0, speed - scrub) : Math.min(0, speed + scrub);
        }
        // Turning costs speed: the front tyres roll a little askew (see CORNER_SLIP)
        const frontPush = speed * speed * Math.abs(front);
        const corner = frontPush * CORNER_SLIP * frontPush / (Number.isFinite(grip) ? grip : G);
        speed = speed > 0 ? Math.max(0, speed - corner) : Math.min(0, speed + corner);
        // The body follows the front tyres with a delay (see responseTime)
        this.turn += (front - this.turn) * this.driving.response;
        const curvature = Math.max(-held, Math.min(held, this.turn));
        // What the driver feels (see FEEL_INPUTS); forward = change of speed in the direction of travel
        const clampG = value => Math.max(-2, Math.min(2, value / G));
        this.feel[0] = clampG(speed * speed * curvature);
        this.feel[1] = clampG((Math.abs(speed) - Math.abs(this.speed)));
        this.feel[2] = excess;
        this.speed = speed;
        // Distance travelled × curvature (driving backwards turns the other way, by itself)
        this.heading += speed * curvature;

        this.x += Math.sin(this.heading) * this.speed;
        this.y -= Math.cos(this.heading) * this.speed;
    }

    // Any contact eliminates the AI, whoever runs into whom: it must avoid every collision,
    // including traffic coming from behind (keep up with it, or move aside)
    hitsTraffic(traffic) {
        for (const t of traffic.active) {
            if (Math.abs(t.y - this.y) < CAR_LENGTH && Math.abs(t.x - this.x) < CAR_LENGTH &&
                polygonsIntersect(this.polygon, t.poly)) return true;
        }
        return false;
    }

    // Two AIs touching: both are out (a crash, whoever runs into whom)
    hitsRival(rivals) {
        for (const r of rivals) {
            if (r !== this && r.alive && Math.abs(r.y - this.y) < CAR_LENGTH && Math.abs(r.x - this.x) < CAR_LENGTH &&
                polygonsIntersect(this.polygon, r.polygon)) {
                r.die("car");
                return true;
            }
        }
        return false;
    }
}

const NO_RIVALS = [];
const RESPAWN_CLEAR_BEHIND = 400;   // After a crash, the car starts again only with no car up to 400 px behind it

// Moves `value` towards `target`, by `rate` at most
function approach(value, target, rate) {
    return value + Math.max(-rate, Math.min(rate, target - value));
}
