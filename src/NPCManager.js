/**
 * NPCManager.js
 *
 * Owns the full list of NPCs in the world.
 * Responsible for:
 *   - Updating all NPCs each frame
 *   - Detecting which NPC (if any) the player is close enough to interact with
 *   - Triggering dialogue start/end
 *
 * ── How to add an NPC ────────────────────────────────────────────────────
 *
 * Call add() at the bottom of this file inside createNPCManager().
 * The full definition object is documented on NPC.constructor in NPC.js.
 *
 * Sprite keys must match entries in ASSET_MANIFEST in assets.js.
 * All Tiny Swords units follow the same sprite sheet format:
 *   - 192×192 px per frame, frames left-to-right in a single horizontal strip.
 *   - Idle sheets:  8 frames  (1536×192)
 *   - Run sheets:   6 frames  (1152×192)
 *   - Monk run:     4 frames   (768×192)
 *   - Archer idle:  6 frames  (1152×192)
 *
 * ── Interaction radius ───────────────────────────────────────────────────
 *
 * interactRadius is in world-space pixels. At TILE_SCALE=2, one tile = 128px.
 * A radius of 100 means the player must be within ~0.8 tiles to interact.
 * Increase it if interaction feels too fiddly.
 */

import { NPC, NPC_STATE } from './NPC.js';

export class NPCManager {
  /**
   * @param {import('./config.js').DERIVED} derived
   */
  constructor(derived) {
    this._drv = derived;

    /** @type {NPC[]} */
    this._npcs = [];

    /** The NPC currently in dialogue, or null. */
    this._activeNPC = null;
  }

  // ── Public API ─────────────────────────────────────────────────────────

  /**
   * add(def)
   * Register a new NPC. Call this inside createNPCManager() below.
   *
   * @param {object} def - See NPC.constructor for full field list.
   */
  add(def) {
    this._npcs.push(new NPC(def, this._drv));
  }

  /** Read-only access to the NPC list (for Renderer). */
  get npcs() { return this._npcs; }

  /** The NPC currently in dialogue (null if none). */
  get activeNPC() { return this._activeNPC; }

  /**
   * update(dt)
   * Advance all NPC states. Call once per game tick.
   *
   * @param {number} dt
   */
  update(dt) {
    for (const npc of this._npcs) {
      npc.update(dt);
    }
  }

  /**
   * getNearbyNPC(playerX, playerY)
   *
   * Returns the closest NPC within interact radius, or null.
   * Used by Game.js to decide whether to show the "press Space" prompt
   * and to pass to interact().
   *
   * @param {number} playerX
   * @param {number} playerY
   * @returns {NPC|null}
   */
  getNearbyNPC(playerX, playerY) {
    let closest     = null;
    let closestDist = Infinity;

    for (const npc of this._npcs) {
      if (npc.state === NPC_STATE.TALKING) continue; // already in dialogue

      const dx   = playerX - npc.x;
      const dy   = playerY - npc.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist <= npc.interactRadius && dist < closestDist) {
        closest     = npc;
        closestDist = dist;
      }
    }

    return closest;
  }

  /**
   * beginInteraction(npc, playerX)
   *
   * Freezes the NPC and marks it as the active dialogue participant.
   * Called by Game.js when the player presses the interact key.
   *
   * @param {NPC}    npc
   * @param {number} playerX
   */
  beginInteraction(npc, playerX) {
    this._activeNPC = npc;
    npc.beginDialogue(playerX);
  }

  /**
   * endInteraction()
   *
   * Resumes the active NPC's patrol and clears the active reference.
   * Called by DialogueController when the last line is dismissed.
   */
  endInteraction() {
    if (this._activeNPC) {
      this._activeNPC.endDialogue();
      this._activeNPC = null;
    }
  }
}

// ── NPC definitions ────────────────────────────────────────────────────────
//
// This is the single place you add, remove, or configure NPCs.
//
// Sprite keys (e.g. 'npc_warrior_idle') must be added to ASSET_MANIFEST
// in assets.js with the correct file path.
//
// Waypoints are tile { col, row } positions. The NPC walks between them
// in order, looping back to the first when it reaches the last.

export function createNPCManager(derived) {
  const manager = new NPCManager(derived);

  // ── Example NPC: a roaming warrior ──────────────────────────────────────
  manager.add({
    id: 'warrior_1',

    // Sprite sheets — keys must match ASSET_MANIFEST in assets.js
    idleSprite: 'npc_warrior_idle',
    runSprite:  'npc_warrior_run',

    // Frame counts for this unit type (Red Warrior)
    idleFrames: 8,
    runFrames:  6,

    // All Tiny Swords units use 192×192 native px per frame
    frameW: 192,
    frameH: 192,

    animFps: 10,

    // Patrol path — tile positions walked in order, then looped
    waypoints: [
      { col: 5, row: 5 },
      { col: 5, row: 9 },
      { col: 12, row: 9 },
      { col: 12, row: 5 },
    ],

    speed:            1,   // tiles per second
    waypointPauseMs:  800,   // ms to idle at each waypoint

    // Short lines shown randomly above the NPC's head while walking
    idleQuotes: [
      'Fine day for a patrol!',
      'All quiet on the walls.',
      'Stay sharp, soldier.',
    ],
    idleQuoteIntervalMs: 5000, // average ms between idle bubbles

    // Full dialogue shown when the player interacts (Space to advance)
    dialogue: [
      'Ah, a visitor! Welcome to Thornwick.',
      'We don\'t get many travellers this far north.',
      'If you\'re looking for work, speak to the blacksmith.',
      'Safe travels, friend.',
    ],

    // World-pixel radius for interaction (at TILE_SCALE=2, 1 tile = 128px)
    interactRadius: 110,
  });

  return manager;
}
