/**
 * assets.js
 *
 * Two responsibilities:
 *   1. ASSET_MANIFEST — maps semantic keys to local asset paths.
 *      All paths are relative to index.html (the project root).
 *      To relocate your assets folder, update the paths here only.
 *
 *   2. loadAssets() — resolves the manifest into { key: HTMLImageElement }.
 *      Returns a Promise so the game waits for every image before starting.
 *
 * Nothing else in the codebase references file paths directly.
 */

// ── Asset paths ────────────────────────────────────────────────────────────
//
// Folder layout expected on disk (relative to index.html):
//
//   assets/
//     tileset/
//       Tilemap_color1.png      ← the main grass autotile sheet
//     units/
//       blue-pawn/
//         Pawn_Idle.png
//         Pawn_Run.png
//
// The tileset is a single 576×384 PNG containing a 9×6 grid of 64×64 tiles.
// Individual tiles are extracted at draw time using drawImage source offsets —
// we do NOT pre-slice them into separate files.

export const ASSET_MANIFEST = {
  // Grass tileset sprite sheet (full sheet — tiles extracted in TileMap.js)
  // Paths are relative to index.html at the project root.
  // Your assets live inside src/assets/, hence the src/ prefix here.
  tileset:   'src/assets/Terrain/Tileset/Tilemap_color1.png',

  // Player sprite sheets
  pawn_idle: 'src/assets/Units/Blue Units/Pawn/Pawn_Idle.png',
  pawn_run:  'src/assets/Units/Blue Units/Pawn/Pawn_Run.png',

  // Buildings — single static PNGs, no sprite sheet / no frames.
  // Add further buildings here as the world grows.
  house_AboutMe: 'src/assets/Buildings/Red Buildings/House1.png',
  house_Experience: 'src/assets/Buildings/Red Buildings/Castle.png',

  // NPC sprite sheets
  // Key naming convention: npc_<unit>_<animation>
  // Match these keys to the idleSprite / runSprite fields in NPCManager.js.
  // All Tiny Swords units use 192×192 px per frame.
  npc_warrior_idle: 'src/assets/Units/Red Units/Warrior/Warrior_Idle.png',
  npc_warrior_run:  'src/assets/Units/Red Units/Warrior/Warrior_Run.png',

  // Add more NPC sprites below as you define more characters, e.g.:
  // npc_monk_idle:    'src/assets/Units/Blue Units/Monk/Idle.png',
  // npc_monk_run:     'src/assets/Units/Blue Units/Monk/Run.png',
  // npc_archer_idle:  'src/assets/Units/Yellow Units/Archer/Archer_Idle.png',
  // npc_archer_run:   'src/assets/Units/Yellow Units/Archer/Archer_Run.png',
};

// ── Loader ─────────────────────────────────────────────────────────────────

/**
 * loadAssets(manifest)
 *
 * Accepts the manifest object above (or any { key: path } map).
 * Returns a Promise<{ key: HTMLImageElement }> that resolves once
 * every image has fully loaded.
 *
 * Rejects with a descriptive Error if any single image fails —
 * better to crash loudly than silently render broken tiles.
 *
 * @param {Record<string, string>} manifest
 * @returns {Promise<Record<string, HTMLImageElement>>}
 */
export function loadAssets(manifest) {
  const entries = Object.entries(manifest);

  const promises = entries.map(([key, path]) =>
    new Promise((resolve, reject) => {
      const img = new Image();

      img.onload = () => resolve([key, img]);

      img.onerror = () => reject(
        new Error(
          `[AssetLoader] Failed to load "${key}" from "${path}". ` +
          `Check the path in ASSET_MANIFEST and that the file exists. ` +
          `Remember: ES modules require a local server (not file://).`
        )
      );

      img.src = path;
    })
  );

  return Promise.all(promises).then(Object.fromEntries);
}
