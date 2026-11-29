// Ember Clash — keyboard input for two players on one keyboard, plus mouse clicks
// on the title screen. Each player has a mapping of logical actions to physical
// keys; the game reads "held" for movement/block and "pressed" (edge-triggered,
// with a short input buffer) for attacks, so a tap a few frames early still comes out.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', down: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', sweep: 'KeyV', special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', down: 'ArrowDown',
  jab: 'KeyK', kick: 'KeyL', sweep: 'Comma', special: 'Semicolon',
};

/** Frames an attack press stays buffered waiting for its turn to come out. */
export const BUFFER_FRAMES = 8;

export class Keyboard {
  constructor() {
    this.held = new Set();
    this.pressed = new Map(); // code -> frame the press happened on
    this.frame = 0;
    this.onKeyDown = (e) => {
      if (e.repeat) return;
      this.held.add(e.code);
      this.pressed.set(e.code, this.frame);
      // Keep arrows/space from scrolling the page while fighting.
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    };
    this.onKeyUp = (e) => this.held.delete(e.code);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  /** Advance one simulation frame; forget presses older than the buffer. */
  tick() {
    this.frame += 1;
    for (const [code, at] of this.pressed) {
      if (this.frame - at > BUFFER_FRAMES) this.pressed.delete(code);
    }
  }

  isHeld(code) { return this.held.has(code); }

  /** True once, while the press is still inside its buffer window. */
  wasPressed(code) { return this.pressed.has(code); }

  consume(code) { this.pressed.delete(code); }

  /** Read one player's logical inputs for this frame. */
  readPlayer(mapping) {
    const out = {
      left: this.isHeld(mapping.left),
      right: this.isHeld(mapping.right),
      jump: this.wasPressed(mapping.jump),
      down: this.isHeld(mapping.down),
      jab: this.wasPressed(mapping.jab),
      kick: this.wasPressed(mapping.kick),
      sweep: this.wasPressed(mapping.sweep),
      special: this.wasPressed(mapping.special),
    };
    if (out.jump) this.consume(mapping.jump);
    for (const action of ['jab', 'kick', 'sweep', 'special']) {
      if (out[action]) this.consume(mapping[action]);
    }
    return out;
  }
}
