/**
 * InputHandler.js
 *
 * Maintains the live set of currently-held keys and converts them
 * into a normalised direction vector each frame.
 *
 * Rules:
 *  - This is the ONLY place in the codebase that reads KeyboardEvents.
 *  - It exposes getDirection() → { x, y } with integer values in [-1, 0, 1].
 *  - Diagonal normalisation is the caller's responsibility (done in Player).
 *  - Keys are cleared on window blur so no keys get "stuck" when tabbing away.
 */

/** Keys that would normally scroll the browser window. We prevent that. */
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export class InputHandler {
  constructor() {
    /** @type {Set<string>} */
    this._held = new Set();

    this._onKeyDown = (e) => {
      if (SCROLL_KEYS.has(e.key)) e.preventDefault();
      this._held.add(e.key);
    };

    this._onKeyUp   = (e) => this._held.delete(e.key);
    this._onBlur    = ()  => this._held.clear();

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup',   this._onKeyUp);
    window.addEventListener('blur',    this._onBlur);
  }

  /**
   * Returns the current movement direction as raw axis values.
   * Both x and y are integers in { -1, 0, 1 }.
   * Diagonal (e.g. right+down) returns { x: 1, y: 1 } — unnormalised.
   * Player.update() normalises the vector before applying speed.
   *
   * @returns {{ x: number, y: number }}
   */
  getDirection() {
    const h = this._held;
    return {
      x: (h.has('ArrowRight') || h.has('d') || h.has('D') ? 1 : 0)
       - (h.has('ArrowLeft')  || h.has('a') || h.has('A') ? 1 : 0),
      y: (h.has('ArrowDown')  || h.has('s') || h.has('S') ? 1 : 0)
       - (h.has('ArrowUp')    || h.has('w') || h.has('W') ? 1 : 0),
    };
  }

  /**
   * Call this when the game is being torn down to avoid memory leaks.
   * (Useful later when adding a menu/game-over screen that rebuilds Game.)
   */
  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup',   this._onKeyUp);
    window.removeEventListener('blur',    this._onBlur);
  }
}
