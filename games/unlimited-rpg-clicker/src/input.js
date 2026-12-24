const DRAG_START = 12; // px before a touch becomes a drag
const STICK_RADIUS = 48; // px for full speed
const ARRIVAL = 40; // world units over which the tank slows down near the mouse
const FINGER_REACH = 26; // px around an enemy
const MOUSE_REACH = 12;

const KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

const limit = (x, y) => {
  const length = Math.max(1, Math.hypot(x, y));
  return { x: x / length, y: y / length };
};

/**
 * Turns pointers and keys into two things: taps (`onTap(point, reach)`, in world units)
 * and a direction for the tank (`direction(tank)`).
 *
 * Driving: by touch, a joystick appears under the thumb, wherever it lands, so the tank
 * never has to be under the finger; a short touch is still a tap, and a second finger can
 * tap while the first one drives. The mouse is simply followed. Keys take over until the mouse moves.
 */
export class Input {
  constructor(element, camera, onTap) {
    this.element = element;
    this.camera = camera;
    this.onTap = onTap;
    this.driving = false; // set by the mode
    this.keys = new Set();
    this.stick = null; // { id, x, y, dx, dy, dragged }
    this.mouse = null;

    this.knob = document.createElement('i');
    this.base = document.createElement('div');
    this.base.className = 'joystick';
    this.base.hidden = true;
    this.base.append(this.knob);
    element.append(this.base);

    element.addEventListener('pointerdown', (event) => this.down(event));
    element.addEventListener('pointermove', (event) => this.move(event));
    element.addEventListener('pointerup', (event) => this.up(event));
    element.addEventListener('pointercancel', (event) => this.release(event));
    element.addEventListener('contextmenu', (event) => event.preventDefault());
    addEventListener('keydown', (event) => this.keyDown(event));
    addEventListener('keyup', (event) => this.keys.delete(event.code));
    addEventListener('blur', () => this.reset());
  }

  reset(driving = this.driving) {
    this.driving = driving;
    this.keys.clear();
    this.stick = null;
    this.mouse = null;
    this.base.hidden = true;
  }

  direction(tank) {
    if (!this.driving) return { x: 0, y: 0 };
    if (this.stick?.dragged) return limit(this.stick.dx / STICK_RADIUS, this.stick.dy / STICK_RADIUS);
    if (this.keys.size) {
      const [x, y] = [...this.keys].reduce(([x, y], code) => [x + KEYS[code][0], y + KEYS[code][1]], [0, 0]);
      return limit(x, y);
    }
    if (!this.mouse) return { x: 0, y: 0 };
    const target = this.camera.toWorld(this.mouse);
    return limit((target.x - tank.x) / ARRIVAL, (target.y - tank.y) / ARRIVAL);
  }

  position({ clientX, clientY }) {
    const { left, top } = this.element.getBoundingClientRect();
    return { x: clientX - left, y: clientY - top };
  }

  tap(point, isMouse) {
    this.onTap(this.camera.toWorld(point), (isMouse ? MOUSE_REACH : FINGER_REACH) / this.camera.scale);
  }

  down(event) {
    if (event.button > 0) return;
    const point = this.position(event);
    const isMouse = event.pointerType === 'mouse';
    if (this.driving && !isMouse && !this.stick) {
      this.stick = { id: event.pointerId, ...point, dx: 0, dy: 0, dragged: false };
      this.element.setPointerCapture(event.pointerId);
      return; // tap or drag? Known later
    }
    if (isMouse) this.mouse = point;
    this.tap(point, isMouse);
  }

  move(event) {
    const point = this.position(event);
    if (event.pointerType === 'mouse') {
      this.mouse = point;
      this.keys.clear();
      return;
    }
    const { stick } = this;
    if (stick?.id !== event.pointerId) return;
    stick.dx = point.x - stick.x;
    stick.dy = point.y - stick.y;
    stick.dragged ||= Math.hypot(stick.dx, stick.dy) > DRAG_START;
    if (stick.dragged) this.drawStick();
  }

  up(event) {
    const { stick } = this;
    if (stick?.id === event.pointerId && !stick.dragged) this.tap(stick, false);
    this.release(event);
  }

  release({ pointerId }) {
    if (this.stick?.id !== pointerId) return;
    this.stick = null;
    this.base.hidden = true;
  }

  drawStick() {
    const { x, y, dx, dy } = this.stick;
    const knob = limit(dx / STICK_RADIUS, dy / STICK_RADIUS);
    this.base.hidden = false;
    this.base.style.translate = `${x}px ${y}px`;
    this.knob.style.translate = `${knob.x * STICK_RADIUS}px ${knob.y * STICK_RADIUS}px`;
  }

  keyDown(event) {
    if (!this.driving || event.ctrlKey || event.metaKey || event.altKey) return;
    if (KEYS[event.code]) {
      this.keys.add(event.code);
      this.mouse = null;
      event.preventDefault();
    } else if (event.code === 'Space' && !event.repeat && !event.target.closest('button, a, dialog')) {
      this.tap({ x: 0, y: 0 }, false);
      event.preventDefault();
    }
  }
}
