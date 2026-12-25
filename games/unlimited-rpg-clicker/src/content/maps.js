/**
 * size: { width, height } in world units, or null to fill the screen.
 * walls: [{ x, y, length, vertical }]. x and y are the centre, by share of the width and of the height of the field,
 * length is a share of its smaller side. They stop bodies and projectiles, and nothing spawns on them.
 * Leave the width of a boss (76) around each of them, and the centre free: the tank starts there.
 */
const FIELD = { size: null, walls: [] };

const WALLED = [
  // Two sides
  { size: null, walls: [{ x: 0.28, y: 0.5, length: 0.3, vertical: true }, { x: 0.72, y: 0.5, length: 0.3, vertical: true }] },
  // Triangle
  { size: null, walls: [{ x: 0.5, y: 0.25, length: 0.36 }, { x: 0.28, y: 0.68, length: 0.22 }, { x: 0.72, y: 0.68, length: 0.22 }] },
  // Pinwheel
  {
    size: null,
    walls: [
      { x: 0.27, y: 0.26, length: 0.26 },
      { x: 0.76, y: 0.34, length: 0.26, vertical: true },
      { x: 0.73, y: 0.74, length: 0.26 },
      { x: 0.24, y: 0.66, length: 0.26, vertical: true },
    ],
  },
  // Corridor
  { size: null, walls: [{ x: 0.35, y: 0.31, length: 0.44 }, { x: 0.65, y: 0.69, length: 0.44 }] },
  // Pillars
  { size: null, walls: [0.22, 0.5, 0.78].flatMap((x) => [0.27, 0.73].map((y) => ({ x, y, length: 0.09 }))) },
];

export const MAPS = [FIELD, ...WALLED];

const STAGES_PER_MAP = 10;

/** The open field first, then other walls every ten stages, in a loop. */
export const mapAt = (stage) => {
  const rank = Math.floor((stage - 1) / STAGES_PER_MAP);
  return rank ? WALLED[(rank - 1) % WALLED.length] : FIELD;
};
