/**
 * Renderer.js
 *
 * The only module that holds a CanvasRenderingContext2D reference.
 * drawFrame() reads game state and paints the screen — it never mutates state.
 *
 * Responsibilities:
 *   - Resize the canvas to fill the window.
 *   - Draw the tilemap (with frustum culling).
 *   - Draw world objects, NPCs, and the player (depth sorted).
 *   - Draw NPC speech bubbles and the interact prompt.
 *   - Draw the dialogue box when a conversation is active.
 *
 * All tile source coordinates come from TileMap.getSourceRect() —
 * Renderer does not hardcode any sprite sheet positions.
 */

export class Renderer {
  constructor(canvas, config, derived) {
    this._canvas = canvas;
    this._ctx    = canvas.getContext('2d');
    this._cfg    = config;
    this._drv    = derived;
    this._ctx.imageSmoothingEnabled = false;
  }

  resize(w, h) {
    this._canvas.width  = w;
    this._canvas.height = h;
    this._ctx.imageSmoothingEnabled = false;
  }

  /**
   * drawFrame(tileMap, world, npcManager, dialogue, images, player, camera, nearbyNPC)
   *
   * Draw order:
   *   1. Tilemap                    (always furthest back)
   *   2. Objects + NPCs + player    (depth sorted by feet Y)
   *   3. Speech bubbles             (always above sprites)
   *   4. Interact prompt            (screen-space UI)
   *   5. Dialogue box               (screen-space UI, topmost)
   */
  drawFrame(tileMap, world, npcManager, dialogue, images, player, camera, nearbyNPC) {
    const { _ctx: ctx, _cfg: cfg, _drv: drv } = this;
    const ts = drv.TILE_SIZE;

    // ── 1. Clear ─────────────────────────────────────────────────────────
    ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);

    // ── 2. Tilemap ───────────────────────────────────────────────────────
    const tilesetImg = images['tileset'];

    for (let r = 0; r < tileMap.rows; r++) {
      for (let c = 0; c < tileMap.cols; c++) {
        const tileType = tileMap.get(c, r);
        if (!tileType || !tilesetImg) continue;

        const { sx, sy } = camera.worldToScreen(c * ts, r * ts);
        if (sx + ts < 0 || sy + ts < 0) continue;
        if (sx > this._canvas.width || sy > this._canvas.height) continue;

        const rect = tileMap.getSourceRect(tileType);
        if (!rect) continue;
        const [srcX, srcY, srcW, srcH] = rect;
        ctx.drawImage(tilesetImg, srcX, srcY, srcW, srcH, sx, sy, ts, ts);
      }
    }

    // ── 3. Depth-sorted sprites ───────────────────────────────────────────
    // Everything with a world-space Y position is sorted together so a player
    // walking behind a building or NPC renders correctly.
    const renderables = [];

    for (const obj of world.objects) {
      const feetY = (obj.depthRow + 1) * ts;
      renderables.push({ type: 'object', obj, feetY });
    }

    for (const npc of npcManager.npcs) {
      renderables.push({ type: 'npc', npc, feetY: npc.y });
    }

    renderables.push({ type: 'player', feetY: player.y });
    renderables.sort((a, b) => a.feetY - b.feetY);

    for (const item of renderables) {
      if (item.type === 'object') {
        this._drawWorldObject(item.obj, images, camera, ts, cfg);
      } else if (item.type === 'npc') {
        this._drawNPC(item.npc, images, camera, ts, cfg);
      } else {
        this._drawPlayer(player, images, camera, ts, cfg);
      }
    }

    // ── 4. Speech bubbles (always above sprites) ──────────────────────────
    for (const npc of npcManager.npcs) {
      if (npc.bubble) {
        const { sx, sy } = camera.worldToScreen(npc.x, npc.y);
        const renderSize  = ts * cfg.PLAYER_RENDER_SCALE;
        this._drawSpeechBubble(ctx, npc.bubble.text, sx, sy - renderSize - 4);
      }
    }

    // ── 5. Interact prompt ────────────────────────────────────────────────
    if (nearbyNPC && !dialogue.isActive) {
      this._drawInteractPrompt(ctx, camera, nearbyNPC, ts, cfg);
    }

    // ── 6. Dialogue box ───────────────────────────────────────────────────
    if (dialogue.isActive) {
      this._drawDialogueBox(ctx, dialogue);
    }
  }

  // ── Private: world objects ──────────────────────────────────────────────

  _drawWorldObject(obj, images, camera, ts, cfg) {
    const img = images[obj.spriteKey];
    if (!img) return;

    const scale   = ts / cfg.TILE_PX;
    const renderW = obj.spriteNativeW * scale;
    const renderH = obj.spriteNativeH * scale;

    const { sx, sy } = camera.worldToScreen(obj.anchorCol * ts, obj.anchorRow * ts);

    if (sx + renderW < 0 || sy + renderH < 0) return;
    if (sx > this._canvas.width || sy > this._canvas.height) return;

    this._ctx.drawImage(img, sx, sy, renderW, renderH);
  }

  // ── Private: unit sprites ───────────────────────────────────────────────
  // NPCs and the player share the same 192x192-per-frame horizontal strip
  // format, so both use the same core drawing logic.

  _drawNPC(npc, images, camera, ts, cfg) {
    const img = images[npc.moving ? npc.runSprite : npc.idleSprite];
    if (!img) return;

    const renderSize = ts * cfg.PLAYER_RENDER_SCALE;
    const { sx, sy } = camera.worldToScreen(npc.x, npc.y);

    this._ctx.save();
    if (npc.facing === -1) {
      this._ctx.translate(sx, sy);
      this._ctx.scale(-1, 1);
      this._ctx.drawImage(
        img,
        npc.animFrame * npc.frameW, 0, npc.frameW, npc.frameH,
        -renderSize / 2, -renderSize, renderSize, renderSize
      );
    } else {
      this._ctx.drawImage(
        img,
        npc.animFrame * npc.frameW, 0, npc.frameW, npc.frameH,
        sx - renderSize / 2, sy - renderSize, renderSize, renderSize
      );
    }
    this._ctx.restore();
  }

  _drawPlayer(player, images, camera, ts, cfg) {
    const img = images[player.moving ? 'pawn_run' : 'pawn_idle'];
    if (!img) return;

    const renderSize = ts * cfg.PLAYER_RENDER_SCALE;
    const { sx, sy } = camera.worldToScreen(player.x, player.y);

    this._ctx.save();
    if (player.facing === -1) {
      this._ctx.translate(sx, sy);
      this._ctx.scale(-1, 1);
      this._ctx.drawImage(
        img,
        player.animFrame * cfg.PLAYER_FRAME_W, 0, cfg.PLAYER_FRAME_W, cfg.PLAYER_FRAME_H,
        -renderSize / 2, -renderSize, renderSize, renderSize
      );
    } else {
      this._ctx.drawImage(
        img,
        player.animFrame * cfg.PLAYER_FRAME_W, 0, cfg.PLAYER_FRAME_W, cfg.PLAYER_FRAME_H,
        sx - renderSize / 2, sy - renderSize, renderSize, renderSize
      );
    }
    this._ctx.restore();
  }

  // ── Private: UI elements ────────────────────────────────────────────────

  /**
   * _drawSpeechBubble
   * Small rounded bubble with a downward tail, shown above an NPC
   * while they have an idle quote active.
   */
  _drawSpeechBubble(ctx, text, sx, sy) {
    const FONT   = 'bold 12px sans-serif';
    const PAD_X  = 10;
    const PAD_Y  = 7;
    const RADIUS = 8;
    const TAIL_H = 8;

    ctx.save();
    ctx.font = FONT;

    const textW = ctx.measureText(text).width;
    const boxW  = textW + PAD_X * 2;
    const boxH  = 18 + PAD_Y * 2;
    const boxX  = sx - boxW / 2;
    const boxY  = sy - boxH - TAIL_H;

    // Bubble body
    ctx.fillStyle   = 'rgba(255, 255, 240, 0.95)';
    ctx.strokeStyle = '#5a4a2a';
    ctx.lineWidth   = 1.5;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, RADIUS);
    ctx.fill();
    ctx.stroke();

    // Tail — filled triangle pointing down, stroked only on the two outer edges
    ctx.beginPath();
    ctx.moveTo(sx - 6, boxY + boxH);
    ctx.lineTo(sx + 6, boxY + boxH);
    ctx.lineTo(sx,     boxY + boxH + TAIL_H);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 240, 0.95)';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(sx - 6, boxY + boxH);
    ctx.lineTo(sx,     boxY + boxH + TAIL_H);
    ctx.lineTo(sx + 6, boxY + boxH);
    ctx.strokeStyle = '#5a4a2a';
    ctx.stroke();

    // Text
    ctx.fillStyle    = '#2a1a0a';
    ctx.font         = FONT;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, sx, boxY + boxH / 2);

    ctx.restore();
  }

  /**
   * _drawInteractPrompt
   * Small "[Space] Talk" badge shown above a nearby NPC.
   */
  _drawInteractPrompt(ctx, camera, npc, ts, cfg) {
    const { sx, sy } = camera.worldToScreen(npc.x, npc.y);
    const renderSize  = ts * cfg.PLAYER_RENDER_SCALE;
    const promptY     = sy - renderSize - 10;
    const label       = '[Space] Talk';

    ctx.save();
    ctx.font = 'bold 11px sans-serif';

    const w = ctx.measureText(label).width + 14;
    const h = 20;

    ctx.fillStyle   = 'rgba(30, 20, 10, 0.80)';
    ctx.strokeStyle = '#c8a84a';
    ctx.lineWidth   = 1.5;
    ctx.beginPath();
    ctx.roundRect(sx - w / 2, promptY - h / 2, w, h, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle    = '#f0d080';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, sx, promptY);

    ctx.restore();
  }

  /**
   * _drawDialogueBox
   * Full-width panel at the bottom of the screen showing the current
   * dialogue line with word wrap and an advance/close prompt.
   */
  _drawDialogueBox(ctx, dialogue) {
    const W     = this._canvas.width;
    const H     = this._canvas.height;
    const BOX_H = 110;
    const PAD   = 20;
    const boxY  = H - BOX_H - 16;

    ctx.save();

    // Panel background
    ctx.fillStyle   = 'rgba(20, 12, 4, 0.92)';
    ctx.strokeStyle = '#c8a84a';
    ctx.lineWidth   = 2;
    ctx.beginPath();
    ctx.roundRect(PAD, boxY, W - PAD * 2, BOX_H, 10);
    ctx.fill();
    ctx.stroke();

    // Dialogue text with word wrap
    ctx.fillStyle    = '#f5ecd0';
    ctx.font         = '16px sans-serif';
    ctx.textBaseline = 'top';
    ctx.textAlign    = 'left';

    const maxW      = W - PAD * 2 - 40;
    const lineH     = 24;
    const lines     = this._wrapText(ctx, dialogue.currentLine, maxW);
    lines.forEach((line, i) => {
      ctx.fillText(line, PAD + 20, boxY + 20 + i * lineH);
    });

    // Advance / close prompt
    const prompt = dialogue.isOnLastLine() ? '[Space] Close' : '[Space] Continue';
    ctx.font         = 'bold 12px sans-serif';
    ctx.fillStyle    = '#c8a84a';
    ctx.textAlign    = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(prompt, W - PAD - 20, boxY + BOX_H - 14);

    ctx.restore();
  }

  /**
   * _wrapText
   * Splits a string into lines that each fit within maxWidth pixels.
   */
  _wrapText(ctx, text, maxWidth) {
    const words   = text.split(' ');
    const lines   = [];
    let current   = '';

    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }
}
