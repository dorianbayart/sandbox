import { distance } from './math.js';
import { constrain, isClear, turningPoints } from './world.js';

const MARGIN = 2;
const REACHED = 0.01;
const SETTLING = 8; // pushes needed to get out from between a wall and the edge

const graphs = new WeakMap(); // world -> radius -> graph

/** The turning points of a body, and the shortest way between each pair of them (Floyd-Warshall). */
const createGraph = (world, radius) => {
  const points = turningPoints(world, radius, MARGIN);
  const lengths = points.map((a) => points.map((b) => (isClear(world, a, b, radius) ? distance(a, b) : Infinity)));
  for (const middle of points.keys()) {
    for (const from of points.keys()) {
      for (const to of points.keys()) {
        lengths[from][to] = Math.min(lengths[from][to], lengths[from][middle] + lengths[middle][to]);
      }
    }
  }
  return { points, lengths };
};

const graphOf = (world, radius) => {
  if (!graphs.has(world)) graphs.set(world, new Map());
  const sizes = graphs.get(world);
  if (!sizes.has(radius)) sizes.set(radius, createGraph(world, radius));
  return sizes.get(radius);
};

/** Length of the way from each turning point to `goal`. Remembered, because many enemies go to the same tank. */
const lengthsTo = (world, graph, goal) => {
  if (graph.goal?.x !== goal.x || graph.goal?.y !== goal.y) {
    const ends = graph.points.map((point) => (isClear(world, point, goal, goal.radius) ? distance(point, goal) : Infinity));
    graph.goal = goal;
    graph.toGoal = graph.lengths.map((row) => Math.min(...row.map((length, i) => length + ends[i])));
  }
  return graph.toGoal;
};

/** The closest place where a body of this size fits: a big one cannot stand where a small one hugs a wall. */
const standingPlace = (world, { x, y }, radius) => {
  const body = { x, y, radius };
  for (let i = 0; i < SETTLING; i++) constrain(world, body);
  return body;
};

/**
 * The shortest way of a round body to a target: { next, length }, `next` being the point to go to now.
 * Without anything in between it is the target itself, and so it is when there is no way.
 */
export const route = (world, body, target) => {
  const { radius } = body;
  if (isClear(world, body, target, radius)) return { next: target, length: distance(body, target) };

  const goal = standingPlace(world, target, radius);
  if (isClear(world, body, goal, radius)) return { next: goal, length: distance(body, goal) };

  const graph = graphOf(world, radius);
  const toGoal = lengthsTo(world, graph, goal);
  let best = { next: target, length: Infinity };
  graph.points.forEach((point, i) => {
    const start = distance(body, point);
    const length = start + toGoal[i];
    if (length < best.length && start > REACHED && isClear(world, body, point, radius)) best = { next: point, length };
  });
  return best;
};

/** Can `from` hit `to` with this type of projectile, without a wall in the way? */
export const hasLineOfFire = (world, from, to, { radius }) => isClear(world, from, to, radius + 1);
