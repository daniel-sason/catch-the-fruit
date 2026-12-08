// Mouse, touch and keyboard input for the basket.
// Uses KeyboardEvent.code so A/D/P/M work on any keyboard layout (including Hebrew).

const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);

export class Input {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ onPause?: () => void, onMute?: () => void }} handlers
   */
  constructor(canvas, handlers = {}) {
    this.canvas = canvas;
    this.handlers = handlers;
    this.enabled = false;
    /** Target x in CSS pixels from the last mouse/touch, or null. */
    this.pointerX = null;
    this.left = false;
    this.right = false;

    canvas.addEventListener('pointermove', (e) => this.#onPointer(e));
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') canvas.setPointerCapture?.(e.pointerId);
      this.#onPointer(e);
    });
    window.addEventListener('keydown', (e) => this.#onKey(e, true));
    window.addEventListener('keyup', (e) => this.#onKey(e, false));
    window.addEventListener('blur', () => this.releaseKeys());
  }

  /** -1 (left), 0 or 1 (right) from the keyboard. */
  get dir() {
    return (this.right ? 1 : 0) - (this.left ? 1 : 0);
  }

  releaseKeys() {
    this.left = false;
    this.right = false;
  }

  reset() {
    this.releaseKeys();
    this.pointerX = null;
  }

  #onPointer(e) {
    if (!this.enabled) return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointerX = e.clientX - rect.left;
  }

  #onKey(e, down) {
    if (LEFT_KEYS.has(e.code)) {
      this.left = down;
    } else if (RIGHT_KEYS.has(e.code)) {
      this.right = down;
    } else if (down && !e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) {
      if (this.enabled) this.handlers.onPause?.();
      return;
    } else if (down && !e.repeat && e.code === 'KeyM') {
      if (e.target instanceof HTMLInputElement) return; // typing a nickname
      this.handlers.onMute?.();
      return;
    } else {
      return;
    }
    if (this.enabled) {
      e.preventDefault(); // keep arrows from scrolling the page
      if (down) this.pointerX = null; // keyboard takes over from the mouse
    }
  }
}
