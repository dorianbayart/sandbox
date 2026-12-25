/**
 * size: { width, height } in world units, or null to fill the screen.
 * walls: [{ x, y, length, vertical }]. x and y are the centre, by share of the width and of the height of the field,
 * length is a share of its smaller side. They stop bodies and projectiles, and nothing spawns on them.
 * Leave more than the width of a boss between two of them. The text said on arrival is in src/i18n.
 */
export const MAPS = {
  field: { size: null, walls: [] },
  ruins: {
    size: null,
    walls: [
      { x: 0.27, y: 0.26, length: 0.26 },
      { x: 0.76, y: 0.34, length: 0.26, vertical: true },
      { x: 0.73, y: 0.74, length: 0.26 },
      { x: 0.24, y: 0.66, length: 0.26, vertical: true },
    ],
  },
};
