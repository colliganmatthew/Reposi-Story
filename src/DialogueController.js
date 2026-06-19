/**
 * DialogueController.js
 *
 * Owns the state of an active extended dialogue sequence.
 *
 * Responsibilities:
 *   - Track which line of the dialogue we're currently on.
 *   - Expose the current line for Renderer to display in the dialogue box.
 *   - Advance to the next line when the player presses the interact key.
 *   - Signal completion when the last line is dismissed.
 *   - Call a callback (provided by NPCManager) when dialogue ends.
 *
 * This is intentionally separate from NPC.js because the dialogue display
 * logic (box layout, line wrapping, "press Space" prompt) belongs to
 * rendering concerns coordinated from a higher level, while NPC.js only
 * needs to know its own walking/frozen state.
 *
 * ── Lifecycle ────────────────────────────────────────────────────────────
 *
 *   Game.js detects interact keypress → calls begin(lines, onComplete)
 *   Player presses interact again    → advance() moves to next line
 *   Final line dismissed             → onComplete() fires, isActive = false
 */

export class DialogueController {
  constructor() {
    /** True while a dialogue sequence is open. */
    this.isActive = false;

    /** The line currently displayed. */
    this.currentLine = '';

    /** Index of current line within _lines. */
    this._lineIndex = 0;

    /** All lines for the current conversation. */
    this._lines = [];

    /** Called when the last line is dismissed. */
    this._onComplete = null;
  }

  // ── Public API ─────────────────────────────────────────────────────────

  /**
   * begin(lines, onComplete)
   *
   * Starts a new dialogue sequence.
   *
   * @param {string[]} lines       - Ordered list of lines to display.
   * @param {Function} onComplete  - Called with no arguments when finished.
   */
  begin(lines, onComplete) {
    if (!lines.length) {
      onComplete?.();
      return;
    }

    this._lines      = lines;
    this._lineIndex  = 0;
    this._onComplete = onComplete;
    this.isActive    = true;
    this.currentLine = lines[0];
  }

  /**
   * advance()
   *
   * Called when the player presses the interact key while dialogue is open.
   * Moves to the next line, or closes dialogue if on the last line.
   */
  advance() {
    if (!this.isActive) return;

    this._lineIndex++;

    if (this._lineIndex >= this._lines.length) {
      // Last line dismissed — end dialogue
      this.isActive    = false;
      this.currentLine = '';
      this._lines      = [];
      this._onComplete?.();
      this._onComplete = null;
    } else {
      this.currentLine = this._lines[this._lineIndex];
    }
  }

  /**
   * isOnLastLine()
   * Used by Renderer to show "Press Space to close" vs "Press Space to continue".
   *
   * @returns {boolean}
   */
  isOnLastLine() {
    return this._lineIndex >= this._lines.length - 1;
  }
}
