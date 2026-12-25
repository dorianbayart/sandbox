import { distance, nearest } from './math.js';
import { constrain, isClear, obstacleAt, turningPoints } from './world.js';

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
  constrain(world, body);
  for (let i = 0; i < SETTLING && obstacleAt(world, body, radius); i++) constrain(world, body);
  return body;
};

/** For a target in a gap too narrow for the body: the closest turning point it can get to. */
const closestApproach = ({ points, lengths }, visible, target) =>
  nearest(points.filter((_, to) => visible.some((from) => lengths[from][to] < Infinity)), target);

/**
 * The shortest way of a round body to a target: { next, length }, `next` being the point to go to now.
 * Without a way to it, the length is infinite and `next` leads as close as possible.
 */
export const route = (world, body, target) => {
  if (!world.obstacles.length) return { next: target, length: distance(body, target) };

  const { radius } = body;
  const goal = standingPlace(world, target, radius);
  if (isClear(world, body, goal, radius)) return { next: goal, length: distance(body, goal) };

  const start = standingPlace(world, body, radius);
  const graph = graphOf(world, radius);
  const { points } = graph;
  const toGoal = lengthsTo(world, graph, goal);
  const lengthBy = (i) => distance(start, points[i]) + toGoal[i];
  const visible = [...points.keys()].filter((i) => distance(start, points[i]) > REACHED && isClear(world, start, points[i], radius));
  const best = visible.reduce((a, b) => (lengthBy(b) < lengthBy(a) ? b : a), visible[0]);
  if (visible.length && lengthBy(best) < Infinity) return { next: points[best], length: lengthBy(best) };

  const approach = closestApproach(graph, visible, target);
  const isThere = !approach || distance(start, target) <= distance(approach, target) + REACHED;
  return { next: isThere ? target : route(world, body, approach).next, length: Infinity };
};

/** Can `from` hit `to` with this type of projectile, without a wall in the way? */
export const hasLineOfFire = (world, from, to, { radius }) => isClear(world, from, to, radius + 1);
