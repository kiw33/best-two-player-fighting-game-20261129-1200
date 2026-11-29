// Keyboard and mouse input for two players on one keyboard, plus the menu
// buttons the mouse can click. Keys are read by `code` (layout-independent)
// and held in sets the fighter logic polls once per fixed step.

export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  kick: 'KeyG',
  heavy: 'KeyH',
  special: 'KeyT',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'KeyJ',
  kick: 'KeyK',
  heavy: 'KeyL',
  special: 'KeyU',
};

/**
 * The live input state. `held` is the set of codes down right now;
 * `pressed` is the set that went down since the last fixed step was read
 * (edge-triggered, so a tap is never eaten by a slow frame).
 */
export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicked = false;
    this.onFirstGesture = null;
    this._gestured = false;
  }

  attach(target) {
    target.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
      this._gesture();
    });
    target.addEventListener('keyup', (e) => this.held.delete(e.code));
    target.addEventListener('blur', () => {
      this.held.clear();
      this.pressed.clear();
    });
  }

  attachMouse(canvas) {
    const toGame = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * 1280,
        y: ((e.clientY - rect.top) / rect.height) * 720,
      };
    };
    canvas.addEventListener('mousemove', (e) => {
      const p = toGame(e);
      this.mouseX = p.x;
      this.mouseY = p.y;
    });
    canvas.addEventListener('mousedown', (e) => {
      const p = toGame(e);
      this.mouseX = p.x;
      this.mouseY = p.y;
      this.clicked = true;
      this._gesture();
    });
  }

  _gesture() {
    if (!this._gestured) {
      this._gestured = true;
      if (this.onFirstGesture) this.onFirstGesture();
    }
  }

  /** True while the key is held down. */
  down(code) {
    return this.held.has(code);
  }

  /** True only on the step right after the key went down. */
  hit(code) {
    return this.pressed.has(code);
  }

  /** Which way a player is pushing: -1 left, 0 still, +1 right. */
  axis(keys) {
    const left = this.down(keys.left) ? -1 : 0;
    const right = this.down(keys.right) ? 1 : 0;
    return left + right;
  }

  /** Holding toward the opponent blocks; holding away walks back. The
   * fighter module decides which side is "toward". */
  blocking(keys) {
    return this.down(keys.block);
  }

  /** Clear the edge-triggered set after a fixed step has read it. */
  endStep() {
    this.pressed.clear();
    this.clicked = false;
  }
}
