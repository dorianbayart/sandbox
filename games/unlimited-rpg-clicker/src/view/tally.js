const WINDOW = 0.3; // seconds
const NEAR = 14; // world units

/** Many weapons, many hits: one number per enemy for a while, that adds them up, instead of a pile of them. */
export class Tally {
  running = new WeakMap(); // enemy -> { label, amount, crit, until }
  time = 0;

  update(dt) {
    this.time += dt;
  }

  /** `write(total, label)` shows the total, on the label it returned the last time if there is one. */
  add({ enemy, amount, crit }, write) {
    const last = this.running.get(enemy);
    const isRunning = last && this.time < last.until;
    const total = isRunning ? { ...last, amount: last.amount + amount, crit: last.crit || crit } : { amount, crit, until: this.time + WINDOW };
    total.label = write(total, isRunning ? last.label : null);
    this.running.set(enemy, total);
  }
}

/** Is there already an explosion there, that has just started and is as large? */
export const isCovered = (rings, { x, y, radius }, isFresh) =>
  rings.some((ring) => isFresh(ring) && ring.radius >= radius * 0.9 && Math.hypot(ring.x - x, ring.y - y) < NEAR);
