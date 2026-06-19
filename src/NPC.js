/**
 * NPC.js
 *
 * Owns the complete state of one NPC character.
 *
 * ── State machine ────────────────────────────────────────────────────────
 *
 *   WALKING  →  (player interacts)  →  TALKING
 *   TALKING  →  (dialogue finishes) →  WALKING
 *
 * While WALKING the NPC moves between waypoints and occasionally shows
 * a short idle chat bubble above their head.
 *
 * While TALKING the NPC freezes in place, faces the player, and the
 * DialogueController takes over to display the full dialogue sequence.
 *
 * ── Defining an NPC ──────────────────────────────────────────────────────
 *
 * NPCs are created via NPCManager.add() in NPCManager.js.
 * All configurable fields are listed in the @param block of the constructor.
 *
 * ── Sprite conventions ───────────────────────────────────────────────────
 *
 * Sprites are horizontal strips of equal-width frames (same as the player).
 * The NPC definition supplies separate keys for idle and run sheets, and the
 * frame counts for each. Renderer uses the same drawImage slice logic as
 * for the player.
 *
 * ── Path walking ─────────────────────────────────────────────────────────
 *
 * waypoints is an array of { col, row } tile positions.
 * The NPC walks to waypoint[0], then waypoint[1], ..., then loops back.
 * waypointPauseMs controls how long it idles at each waypoint before moving.
 */

export const NPC_STATE = {
  WALKING: 'WALKING',
  TALKING: 'TALKING',
};

export class NPC {
  /**
   * @param {object} def                   - NPC definition (set once, never mutated)
   * @param {string} def.id                - Unique identifier string
   * @param {string} def.idleSprite        - Asset key for idle sprite sheet
   * @param {string} def.runSprite         - Asset key for run/walk sprite sheet
   * @param {number} def.idleFrames        - Frame count in idle sheet
   * @param {number} def.runFrames         - Frame count in run sheet
   * @param {number} def.frameW            - Native frame width in pixels (e.g. 192)
   * @param {number} def.frameH            - Native frame height in pixels (e.g. 192)
   * @param {number} def.animFps           - Animation frames per second
   * @param {Array<{col:number,row:number}>} def.waypoints - Tile positions to patrol
   * @param {number} def.speed             - Walk speed in tiles per second
   * @param {number} def.waypointPauseMs   - Ms to idle at each waypoint before moving
   * @param {string[]} def.idleQuotes      - Short lines shown randomly while walking
   * @param {number}   def.idleQuoteIntervalMs - Average ms between idle bubbles
   * @param {string[]} def.dialogue        - Full dialogue lines shown on interaction
   * @param {number}   def.interactRadius  - World-pixel radius within which player can interact
   * @param {import('./config.js').DERIVED} derived
   */
  constructor(def, derived) {
    this._def = def;
    this._drv = derived;

    const ts = derived.TILE_SIZE;

    // Start at the first waypoint
    this.x = def.waypoints[0].col * ts + ts / 2;
    this.y = def.waypoints[0].row * ts + ts / 2;

    /** @type {'WALKING'|'TALKING'} */
    this.state  = NPC_STATE.WALKING;
    this.facing = 1;
    this.moving = false;

    // ── Path state ────────────────────────────────────────────────────────
    this._waypointIndex = 0;
    this._pauseTimer    = 0; // ms remaining at current waypoint pause

    // ── Animation ─────────────────────────────────────────────────────────
    this.animFrame   = 0;
    this._animAccum  = 0;
    this._frameDurMs = 1000 / def.animFps;

    // ── Idle speech bubble ────────────────────────────────────────────────
    // bubble: null when hidden, { text, remainingMs } when visible
    this.bubble      = null;
    this._bubbleTimer = this._nextBubbleDelay();
  }

  // ── Public read-only accessors ─────────────────────────────────────────

  get id()              { return this._def.id; }
  get idleSprite()      { return this._def.idleSprite; }
  get runSprite()       { return this._def.runSprite; }
  get idleFrames()      { return this._def.idleFrames; }
  get runFrames()       { return this._def.runFrames; }
  get frameW()          { return this._def.frameW; }
  get frameH()          { return this._def.frameH; }
  get interactRadius()  { return this._def.interactRadius; }
  get dialogue()        { return this._def.dialogue; }

  // ── Public methods ─────────────────────────────────────────────────────

  /**
   * update(dt)
   * Called every frame while the NPC is in WALKING state.
   * TALKING state is frozen — Game.js skips update() during dialogue.
   *
   * @param {number} dt - Delta time in ms
   */
  update(dt) {
    if (this.state === NPC_STATE.TALKING) {
      // Frozen during dialogue — only animate idle
      this.moving = false;
      this._tickAnimation(dt);
      return;
    }

    this._tickMovement(dt);
    this._tickIdleBubble(dt);
    this._tickAnimation(dt);
  }

  /**
   * beginDialogue(playerX)
   * Called by NPCManager when the player interacts.
   * Freezes the NPC and makes it face the player.
   *
   * @param {number} playerX - Player world-space X, used to set facing direction
   */
  beginDialogue(playerX) {
    this.state   = NPC_STATE.TALKING;
    this.moving  = false;
    this.bubble  = null;          // hide any idle bubble
    this.facing  = playerX < this.x ? -1 : 1; // face toward player
    this.animFrame = 0;
  }

  /**
   * endDialogue()
   * Called by DialogueController when the final dialogue line is dismissed.
   * Resumes normal path walking.
   */
  endDialogue() {
    this.state       = NPC_STATE.WALKING;
    this._pauseTimer = 500; // brief pause before resuming movement
    this._bubbleTimer = this._nextBubbleDelay();
  }

  // ── Private ────────────────────────────────────────────────────────────

  /** Pick a random delay before the next idle bubble appears. */
  _nextBubbleDelay() {
    const base = this._def.idleQuoteIntervalMs;
    // Randomise ±40% so NPCs don't all speak at the same time
    return base * 0.6 + Math.random() * base * 0.8;
  }

  _tickMovement(dt) {
    const ts = this._drv.TILE_SIZE;

    // ── Waypoint pause ────────────────────────────────────────────────────
    if (this._pauseTimer > 0) {
      this._pauseTimer -= dt;
      this.moving = false;
      return;
    }

    // ── Move toward current waypoint ──────────────────────────────────────
    const wp      = this._def.waypoints[this._waypointIndex];
    const targetX = wp.col * ts + ts / 2;
    const targetY = wp.row * ts + ts / 2;

    const dx   = targetX - this.x;
    const dy   = targetY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    const pxPerMs = (this._def.speed * ts) / 1000;
    const step    = pxPerMs * dt;

    if (dist <= step) {
      // Arrived at waypoint — snap and advance to next
      this.x = targetX;
      this.y = targetY;
      this._waypointIndex = (this._waypointIndex + 1) % this._def.waypoints.length;
      this._pauseTimer    = this._def.waypointPauseMs;
      this.moving = false;
    } else {
      this.x += (dx / dist) * step;
      this.y += (dy / dist) * step;
      this.moving = true;
      if (Math.abs(dx) > 1) this.facing = dx > 0 ? 1 : -1;
    }
  }

  _tickIdleBubble(dt) {
    if (!this._def.idleQuotes.length) return;

    // Count down to next bubble appearance
    if (this.bubble === null) {
      this._bubbleTimer -= dt;
      if (this._bubbleTimer <= 0) {
        const quote = this._def.idleQuotes[
          Math.floor(Math.random() * this._def.idleQuotes.length)
        ];
        this.bubble = { text: quote, remainingMs: 2800 };
        this._bubbleTimer = this._nextBubbleDelay();
      }
    } else {
      // Count down visible duration
      this.bubble.remainingMs -= dt;
      if (this.bubble.remainingMs <= 0) this.bubble = null;
    }
  }

  _tickAnimation(dt) {
    this._animAccum += dt;
    const totalFrames = this.moving ? this._def.runFrames : this._def.idleFrames;
    while (this._animAccum >= this._frameDurMs) {
      this.animFrame  = (this.animFrame + 1) % totalFrames;
      this._animAccum -= this._frameDurMs;
    }
  }
}
