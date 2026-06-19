/**
 * main.js
 *
 * Entry point. Imported by index.html as type="module".
 *
 * Responsibilities:
 *   - Get the canvas element.
 *   - Instantiate and start the Game.
 *   - Handle top-level errors (asset load failures, etc.)
 *     so they surface visibly rather than silently in the console.
 *
 * This file should stay minimal — all logic belongs in Game.js or below.
 */

import { Game } from './Game.js';

const canvas = document.getElementById('gameCanvas');

const game = new Game(canvas);

game.start().catch((err) => {
  // Surface errors in the browser rather than only in the console.
  // Useful during development when asset paths are wrong.
  console.error('[Thornwick] Failed to start:', err);
  document.body.style.cssText = `
    display: flex; align-items: center; justify-content: center;
    height: 100vh; background: #1a0a0a;
    color: #ff6b6b; font-family: monospace; font-size: 14px;
    white-space: pre; padding: 2rem;
  `;
  document.body.textContent = `Failed to start Thornwick Village\n\n${err.message}`;
});
