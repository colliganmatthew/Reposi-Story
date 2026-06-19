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
    /** @type {Set<string>} Currently held keys. */
    this._held = new Set();

    /**
     * Keys pressed since the last call to flushJustPressed().
     * Used for single-fire actions (interact, advance dialogue)
     * that should not repeat while the key is held.
     * @type {Set<string>}
     */
    this._justPressed = new Set();

    this._onKeyDown = (e) => {
      if (SCROLL_KEYS.has(e.key)) e.preventDefault();
      if (!this._held.has(e.key)) {
        // Only register as "just pressed" on the initial keydown,
        // not on the browser's key-repeat events.
        this._justPressed.add(e.key);
      }
      this._held.add(e.key);
    };

    this._onKeyUp   = (e) => this._held.delete(e.key);
    this._onBlur    = ()  => { this._held.clear(); this._justPressed.clear(); };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup',   this._onKeyUp);
    window.addEventListener('blur',    this._onBlur);
  }

  /**
   * getDirection()
   * Returns the current movement direction as raw axis values.
   * Both x and y are integers in { -1, 0, 1 }.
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
   * wasJustPressed(key)
   *
   * Returns true if the given key was pressed this frame (initial press only,
   * not held). Automatically consumed — returns false on subsequent frames
   * until the key is released and pressed again.
   *
   * Use this for single-fire actions: interacting with NPCs, advancing
   * dialogue, etc. Do NOT use getDirection() for these — it fires every frame.
   *
   * @param {string} key - e.g. ' ' for Space, 'Enter', 'e', etc.
   * @returns {boolean}
   */
  wasJustPressed(key) {
    return this._justPressed.has(key);
  }

  /**
   * flushJustPressed()
   *
   * Clears the just-pressed set. Call once per game tick AFTER all systems
   * have had a chance to query wasJustPressed(). This ensures every system
   * sees the press exactly once per physical keypress.
   */
  flushJustPressed() {
    this._justPressed.clear();
  }

  /**
   * destroy()
   * Remove event listeners. Call when tearing down the game.
   */
  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup',   this._onKeyUp);
    window.removeEventListener('blur',    this._onBlur);
  }
}
