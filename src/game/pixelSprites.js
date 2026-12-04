/**
 * Procedural 16-Bit Pixel Art Sprite & Texture Generator for Phaser 3
 * Generates crisp pixel textures onto HTML5 Canvases with zero external image dependencies.
 */

function makePixelCanvas(scene, key, width, height, drawFn) {
  if (scene.textures.exists(key)) return;
  const canvasTex = scene.textures.createCanvas(key, width, height);
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, width, height);
  canvasTex.refresh();
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function generatePixelTextures(scene, customAssets = []) {
  // 1. Playable Characters (32x40)
  const chars = [
    { id: 'holly', suit: '#c81e2b', trim: '#f4f7fb', hat: '#f5c542', skin: '#fbd1a2' },
    { id: 'nick', suit: '#185a37', trim: '#f4f7fb', hat: '#f5c542', skin: '#f6c28b' },
    { id: 'sparky', suit: '#2563eb', trim: '#bfd7f2', hat: '#f5c542', skin: '#ffdbb5' },
  ];

  chars.forEach((c) => {
    makePixelCanvas(scene, `player_${c.id}`, 32, 40, (ctx) => {
      // Hardhat / Elf Santa Cap hybrid
      px(ctx, 8, 2, 16, 6, c.hat);
      px(ctx, 6, 7, 20, 3, '#d4a017');
      px(ctx, 22, 2, 4, 4, '#ffffff');
      // Face
      px(ctx, 9, 10, 14, 9, c.skin);
      px(ctx, 11, 13, 3, 3, '#111827');
      px(ctx, 18, 13, 3, 3, '#111827');
      // Rosy cheek & smile
      px(ctx, 14, 16, 4, 2, '#b45309');
      // Jacket/Suit
      px(ctx, 7, 19, 18, 12, c.suit);
      px(ctx, 14, 19, 4, 12, c.trim); // winter fur trim
      px(ctx, 7, 26, 18, 3, '#1e293b'); // tool belt
      px(ctx, 14, 26, 4, 3, '#f5c542'); // belt buckle
      // Arms
      px(ctx, 4, 20, 3, 9, c.suit);
      px(ctx, 25, 20, 3, 9, c.suit);
      // Boots
      px(ctx, 8, 31, 6, 8, '#1e293b');
      px(ctx, 18, 31, 6, 8, '#1e293b');
    });
  });

  // 2. Platforms per environment (64x24)
  const themes = [
    { id: 'workshop', top: '#a16207', body: '#78350f', edge: '#f5c542', snow: '#f4f7fb' },
    { id: 'yard', top: '#f4f7fb', body: '#475569', edge: '#94a3b8', snow: '#dbeafe' },
    { id: 'dungeon', top: '#64748b', body: '#334155', edge: '#94a3b8', snow: '#475569' },
    { id: 'lab', top: '#0284c7', body: '#1e293b', edge: '#38bdf8', snow: '#7dd3fc' },
    { id: 'vault', top: '#f5c542', body: '#7c2d12', edge: '#fef08a', snow: '#fef9c3' },
  ];

  themes.forEach((t) => {
    makePixelCanvas(scene, `plat_${t.id}`, 64, 24, (ctx) => {
      px(ctx, 0, 0, 64, 24, t.body);
      px(ctx, 0, 0, 64, 6, t.top);
      px(ctx, 0, 6, 64, 2, t.edge);
      // I-beam rivets / details
      for (let x = 6; x < 64; x += 14) {
        px(ctx, x, 12, 4, 4, t.edge);
      }
      px(ctx, 0, 21, 64, 3, '#0f172a');
    });
  });

  // 3. Ladder (28x32)
  makePixelCanvas(scene, 'ladder_tile', 28, 32, (ctx) => {
    px(ctx, 4, 0, 4, 32, '#94a3b8');
    px(ctx, 20, 0, 4, 32, '#94a3b8');
    px(ctx, 4, 6, 20, 3, '#f5c542');
    px(ctx, 4, 18, 20, 3, '#f5c542');
    px(ctx, 4, 29, 20, 3, '#f5c542');
  });

  // 4. Interactive Object Sprites (36x36)
  makePixelCanvas(scene, 'obj_terminal', 36, 36, (ctx) => {
    px(ctx, 4, 4, 28, 22, '#334155');
    px(ctx, 7, 7, 22, 15, '#064e3b');
    px(ctx, 9, 10, 14, 2, '#34d399');
    px(ctx, 9, 14, 18, 2, '#6ee7b7');
    px(ctx, 9, 18, 10, 2, '#f5c542');
    px(ctx, 13, 26, 10, 4, '#475569');
    px(ctx, 6, 30, 24, 5, '#64748b');
  });

  makePixelCanvas(scene, 'obj_welding_machine', 36, 36, (ctx) => {
    px(ctx, 5, 8, 26, 24, '#c81e2b');
    px(ctx, 8, 11, 20, 7, '#1e293b');
    px(ctx, 10, 13, 6, 3, '#f5c542');
    px(ctx, 20, 13, 5, 3, '#38bdf8');
    px(ctx, 26, 4, 4, 10, '#f59e0b');
    px(ctx, 6, 32, 6, 4, '#0f172a');
    px(ctx, 24, 32, 6, 4, '#0f172a');
  });

  makePixelCanvas(scene, 'obj_drawing_table', 36, 36, (ctx) => {
    px(ctx, 3, 12, 30, 5, '#a16207');
    px(ctx, 6, 5, 24, 9, '#1d4ed8'); // blueprint sheet
    px(ctx, 9, 8, 18, 2, '#f4f7fb');
    px(ctx, 12, 11, 10, 2, '#f5c542');
    px(ctx, 6, 17, 4, 17, '#78350f');
    px(ctx, 26, 17, 4, 17, '#78350f');
  });

  makePixelCanvas(scene, 'obj_steel_beam', 36, 36, (ctx) => {
    px(ctx, 3, 12, 30, 5, '#94a3b8');
    px(ctx, 15, 17, 6, 12, '#64748b');
    px(ctx, 3, 29, 30, 5, '#94a3b8');
    px(ctx, 6, 13, 4, 3, '#f5c542');
    px(ctx, 26, 13, 4, 3, '#f5c542');
  });

  makePixelCanvas(scene, 'obj_gift_box', 36, 36, (ctx) => {
    px(ctx, 6, 12, 24, 22, '#c81e2b');
    px(ctx, 4, 9, 28, 6, '#e02b39');
    px(ctx, 16, 9, 4, 25, '#f5c542');
    px(ctx, 6, 20, 24, 4, '#f5c542');
    px(ctx, 11, 4, 6, 5, '#f5c542');
    px(ctx, 19, 4, 6, 5, '#f5c542');
  });

  makePixelCanvas(scene, 'obj_bolt_bin', 36, 36, (ctx) => {
    px(ctx, 5, 12, 26, 22, '#475569');
    px(ctx, 8, 15, 20, 16, '#334155');
    px(ctx, 10, 8, 5, 6, '#f5c542');
    px(ctx, 16, 7, 5, 7, '#cbd5e1');
    px(ctx, 22, 9, 5, 5, '#f5c542');
  });

  makePixelCanvas(scene, 'obj_crane_hook', 36, 36, (ctx) => {
    px(ctx, 16, 0, 4, 12, '#94a3b8');
    px(ctx, 10, 10, 16, 10, '#f5c542');
    px(ctx, 12, 13, 12, 4, '#1e293b');
    px(ctx, 16, 20, 4, 6, '#cbd5e1');
    px(ctx, 12, 26, 12, 4, '#cbd5e1');
    px(ctx, 10, 22, 4, 6, '#cbd5e1');
  });

  makePixelCanvas(scene, 'obj_gusset_plate', 36, 36, (ctx) => {
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(6, 30);
    ctx.lineTo(30, 30);
    ctx.lineTo(6, 6);
    ctx.closePath();
    ctx.fill();
    px(ctx, 9, 22, 4, 4, '#f5c542');
    px(ctx, 16, 22, 4, 4, '#f5c542');
    px(ctx, 9, 14, 4, 4, '#f5c542');
  });

  makePixelCanvas(scene, 'obj_blueprint_rack', 36, 36, (ctx) => {
    px(ctx, 6, 8, 24, 26, '#78350f');
    px(ctx, 9, 11, 5, 20, '#38bdf8');
    px(ctx, 16, 11, 5, 20, '#60a5fa');
    px(ctx, 23, 11, 5, 20, '#f5c542');
  });

  makePixelCanvas(scene, 'obj_coffee_mug', 36, 36, (ctx) => {
    px(ctx, 9, 14, 16, 18, '#f4f7fb');
    px(ctx, 25, 17, 5, 10, '#f4f7fb');
    px(ctx, 25, 19, 3, 6, '#0b1426');
    px(ctx, 11, 14, 12, 4, '#78350f');
    px(ctx, 12, 6, 2, 6, '#cbd5e1');
    px(ctx, 19, 4, 2, 7, '#cbd5e1');
  });

  makePixelCanvas(scene, 'obj_snow_pile', 36, 36, (ctx) => {
    px(ctx, 4, 22, 28, 12, '#e2e8f0');
    px(ctx, 8, 16, 20, 8, '#f8fafc');
    px(ctx, 13, 12, 10, 6, '#ffffff');
    px(ctx, 15, 20, 6, 6, '#f5c542'); // buried golden peek
  });

  makePixelCanvas(scene, 'obj_christmas_tree', 36, 36, (ctx) => {
    px(ctx, 15, 2, 6, 5, '#f5c542'); // star
    px(ctx, 11, 8, 14, 7, '#185a37');
    px(ctx, 7, 15, 22, 7, '#217a4b');
    px(ctx, 4, 22, 28, 7, '#185a37');
    px(ctx, 14, 29, 8, 6, '#78350f');
    px(ctx, 12, 11, 3, 3, '#ff4757');
    px(ctx, 20, 18, 3, 3, '#f5c542');
    px(ctx, 10, 24, 3, 3, '#70a1ff');
  });

  // 5. Collectible Steel Component (20x20)
  makePixelCanvas(scene, 'collectible_steel', 20, 20, (ctx) => {
    px(ctx, 6, 2, 8, 4, '#f5c542');
    px(ctx, 8, 6, 4, 10, '#cbd5e1');
    px(ctx, 5, 14, 10, 3, '#94a3b8');
  });

  // 6. Blueprint Fragment (34x34)
  makePixelCanvas(scene, 'blueprint_fragment', 34, 34, (ctx) => {
    px(ctx, 3, 3, 28, 28, '#1d4ed8');
    px(ctx, 5, 5, 24, 24, '#2563eb');
    px(ctx, 8, 9, 18, 2, '#f4f7fb');
    px(ctx, 8, 14, 12, 2, '#f5c542');
    px(ctx, 8, 19, 16, 2, '#f4f7fb');
    px(ctx, 22, 13, 5, 5, '#f5c542');
  });

  // 7. Hazard Spark / Icicle (28x20)
  makePixelCanvas(scene, 'hazard_spark', 28, 20, (ctx) => {
    px(ctx, 2, 14, 24, 6, '#ef4444');
    px(ctx, 6, 6, 4, 10, '#f59e0b');
    px(ctx, 14, 2, 4, 14, '#fef08a');
    px(ctx, 20, 8, 4, 8, '#f59e0b');
  });

  // 7b. Patrolling Spark / Security Drone (28x24)
  makePixelCanvas(scene, 'hazard_drone', 28, 24, (ctx) => {
    px(ctx, 4, 6, 20, 12, '#334155');
    px(ctx, 6, 8, 16, 8, '#1e293b');
    px(ctx, 10, 10, 8, 4, '#ef4444');
    px(ctx, 12, 11, 4, 2, '#fef08a');
    px(ctx, 2, 10, 2, 6, '#f59e0b');
    px(ctx, 24, 10, 2, 6, '#f59e0b');
    px(ctx, 8, 18, 4, 4, '#94a3b8');
    px(ctx, 16, 18, 4, 4, '#94a3b8');
  });

  // 7c. Moving Crane Beam Platform (96x20)
  makePixelCanvas(scene, 'plat_moving', 96, 20, (ctx) => {
    px(ctx, 0, 0, 96, 20, '#b45309');
    px(ctx, 0, 0, 96, 5, '#f5c542');
    for (let x = 4; x < 92; x += 16) {
      px(ctx, x, 6, 8, 8, '#1e293b');
    }
    px(ctx, 0, 16, 96, 4, '#0f172a');
  });

  // 7d. Powerups (26x26)
  makePixelCanvas(scene, 'power_jump', 26, 26, (ctx) => {
    px(ctx, 3, 3, 20, 20, '#1e3a8a');
    px(ctx, 5, 5, 16, 16, '#2563eb');
    // Golden rocket wings & upward arrow
    px(ctx, 11, 6, 4, 12, '#f5c542');
    px(ctx, 9, 8, 8, 4, '#fef08a');
    px(ctx, 7, 15, 12, 4, '#c81e2b');
  });

  makePixelCanvas(scene, 'power_speed', 26, 26, (ctx) => {
    px(ctx, 3, 3, 20, 20, '#7c2d12');
    px(ctx, 5, 5, 16, 16, '#ea580c');
    // Lightning bolt
    px(ctx, 13, 6, 5, 4, '#fef08a');
    px(ctx, 9, 10, 9, 4, '#f5c542');
    px(ctx, 8, 14, 5, 6, '#fef08a');
  });

  makePixelCanvas(scene, 'power_shield', 26, 26, (ctx) => {
    px(ctx, 3, 3, 20, 20, '#0f766e');
    px(ctx, 5, 5, 16, 16, '#14b8a6');
    px(ctx, 8, 7, 10, 10, '#f4f7fb');
    px(ctx, 10, 9, 6, 8, '#38bdf8');
    px(ctx, 12, 11, 2, 4, '#f5c542');
  });

  // 8. Register custom uploaded assets if provided in R&D Asset Manager
  (customAssets || []).forEach((asset) => {
    if (!asset.builtIn && asset.dataUrl && asset.category !== 'audio' && asset.category !== 'music') {
      const texKey = `custom_${asset.id}`;
      if (!scene.textures.exists(texKey)) {
        try {
          scene.textures.addBase64(texKey, asset.dataUrl);
        } catch {
          // ignore malformed custom asset
        }
      }
    }
  });
}
