/**
 * Crisp 8-Bit / 16-Bit Pixel Art Sprite & Texture Generator for Phaser 3
 * Uses integer pixel blocks with imageSmoothingEnabled = false.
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
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawSantaFrame(ctx, stride = 0) {
  // 36x44 crisp 2px-grid pixel Santa
  // Hat
  px(ctx, 10, 2, 14, 4, '#dc2626');
  px(ctx, 24, 4, 4, 4, '#dc2626');
  px(ctx, 26, 6, 4, 4, '#ffffff'); // pom-pom
  px(ctx, 8, 6, 18, 4, '#f8fafc'); // fur brim

  // Face & Eyes
  px(ctx, 10, 10, 14, 8, '#fed7aa');
  px(ctx, 13, 12, 2, 3, '#0f172a');
  px(ctx, 19, 12, 2, 3, '#0f172a');
  px(ctx, 11, 15, 2, 2, '#fb7185'); // rosy cheek
  px(ctx, 21, 15, 2, 2, '#fb7185');

  // Fluffy White Beard & Mustache
  px(ctx, 8, 16, 18, 6, '#ffffff');
  px(ctx, 10, 22, 14, 4, '#f1f5f9');
  px(ctx, 14, 26, 6, 2, '#e2e8f0');

  // Red Coat & Fur Trim
  px(ctx, 6, 22, 22, 12, '#dc2626');
  px(ctx, 15, 22, 4, 12, '#ffffff');
  px(ctx, 6, 30, 22, 3, '#1e293b'); // belt
  px(ctx, 14, 29, 6, 5, '#fbbf24'); // gold buckle

  // Arms & Mittens (shift slightly on stride)
  px(ctx, 2, 23 + stride, 4, 7, '#dc2626');
  px(ctx, 2, 29 + stride, 4, 4, '#ffffff');
  px(ctx, 28, 23 - stride, 4, 7, '#dc2626');
  px(ctx, 28, 29 - stride, 4, 4, '#ffffff');

  // Boots (animated stride)
  px(ctx, 8 - stride * 2, 34, 7, 8, '#0f172a');
  px(ctx, 19 + stride * 2, 34, 7, 8, '#0f172a');
  px(ctx, 7 - stride * 2, 40, 8, 2, '#475569');
  px(ctx, 19 + stride * 2, 40, 8, 2, '#475569');
}

export function generatePixelTextures(scene, customAssets = []) {
  // 1. Original Pixel-Art Santa (2 animation frames + legacy aliases)
  makePixelCanvas(scene, 'player_santa', 36, 44, (ctx) => drawSantaFrame(ctx, 0));
  makePixelCanvas(scene, 'player_santa_walk', 36, 44, (ctx) => drawSantaFrame(ctx, 1));
  makePixelCanvas(scene, 'player_holly', 36, 44, (ctx) => drawSantaFrame(ctx, 0));
  makePixelCanvas(scene, 'player_nick', 36, 44, (ctx) => drawSantaFrame(ctx, 0));
  makePixelCanvas(scene, 'player_sparky', 36, 44, (ctx) => drawSantaFrame(ctx, 0));

  // 2. 8-Bit / 16-Bit Platforms (64x24)
  makePixelCanvas(scene, 'plat_village', 64, 24, (ctx) => {
    px(ctx, 0, 6, 64, 18, '#78350f');
    px(ctx, 0, 0, 64, 6, '#f8fafc'); // thick snow cap
    px(ctx, 4, 6, 10, 3, '#dbeafe');
    px(ctx, 28, 6, 12, 3, '#dbeafe');
    px(ctx, 50, 6, 8, 3, '#dbeafe');
    px(ctx, 0, 10, 64, 3, '#15803d'); // festive evergreen trim
    for (let x = 6; x < 64; x += 16) {
      px(ctx, x, 16, 8, 4, '#92400e');
    }
    px(ctx, 0, 22, 64, 2, '#451a03');
  });

  makePixelCanvas(scene, 'plat_steel', 64, 24, (ctx) => {
    px(ctx, 0, 0, 64, 24, '#334155');
    px(ctx, 0, 0, 64, 5, '#94a3b8'); // steel top flange
    px(ctx, 0, 5, 64, 2, '#f59e0b'); // industrial yellow stripe
    for (let x = 6; x < 64; x += 14) {
      px(ctx, x, 11, 4, 4, '#cbd5e1'); // rivets
    }
    px(ctx, 0, 19, 64, 5, '#1e293b');
  });

  makePixelCanvas(scene, 'plat_hq', 64, 24, (ctx) => {
    px(ctx, 0, 0, 64, 24, '#1e3a8a');
    px(ctx, 0, 0, 64, 6, '#fbbf24'); // golden architectural trim
    px(ctx, 0, 6, 64, 2, '#fef08a');
    for (let x = 8; x < 64; x += 16) {
      px(ctx, x, 12, 4, 4, '#93c5fd');
    }
    px(ctx, 0, 21, 64, 3, '#0f172a');
  });

  makePixelCanvas(scene, 'plat_ice', 64, 24, (ctx) => {
    px(ctx, 0, 0, 64, 24, '#0284c7');
    px(ctx, 0, 0, 64, 6, '#e0f2fe');
    px(ctx, 6, 6, 12, 4, '#bae6fd');
    px(ctx, 32, 6, 16, 4, '#bae6fd');
    px(ctx, 0, 19, 64, 5, '#075985');
  });

  makePixelCanvas(scene, 'plat_grating', 64, 20, (ctx) => {
    px(ctx, 0, 0, 64, 20, '#334155');
    px(ctx, 0, 0, 64, 4, '#cbd5e1');
    for (let x = 4; x < 62; x += 8) {
      px(ctx, x, 5, 4, 10, '#0f172a');
    }
    px(ctx, 0, 16, 64, 4, '#f59e0b');
  });

  const legacyThemes = [
    { id: 'workshop', top: '#a16207', body: '#78350f', edge: '#f5c542' },
    { id: 'yard', top: '#f4f7fb', body: '#475569', edge: '#94a3b8' },
    { id: 'dungeon', top: '#64748b', body: '#334155', edge: '#94a3b8' },
    { id: 'lab', top: '#0284c7', body: '#1e293b', edge: '#38bdf8' },
    { id: 'vault', top: '#f5c542', body: '#7c2d12', edge: '#fef08a' },
  ];
  legacyThemes.forEach((t) => {
    makePixelCanvas(scene, `plat_${t.id}`, 64, 24, (ctx) => {
      px(ctx, 0, 0, 64, 24, t.body);
      px(ctx, 0, 0, 64, 6, t.top);
      px(ctx, 0, 6, 64, 2, t.edge);
      for (let x = 6; x < 64; x += 14) {
        px(ctx, x, 12, 4, 4, t.edge);
      }
      px(ctx, 0, 21, 64, 3, '#0f172a');
    });
  });

  // 3. Pixel Ladder (28x32)
  makePixelCanvas(scene, 'ladder_tile', 28, 32, (ctx) => {
    px(ctx, 4, 0, 4, 32, '#94a3b8');
    px(ctx, 20, 0, 4, 32, '#94a3b8');
    px(ctx, 4, 5, 20, 3, '#fbbf24');
    px(ctx, 4, 15, 20, 3, '#fbbf24');
    px(ctx, 4, 25, 20, 3, '#fbbf24');
  });

  // 4. Pixel Christmas Gifts (24x24 in 3 festive colors with Gold colour-coding trim)
  const giftPalettes = [
    { key: 'collectible_gift_red', box: '#dc2626', lid: '#ef4444', ribbon: '#fbbf24' },
    { key: 'collectible_gift_green', box: '#16a34a', lid: '#22c55e', ribbon: '#fde047' },
    { key: 'collectible_gift_gold', box: '#d97706', lid: '#fbbf24', ribbon: '#fef08a' },
  ];
  giftPalettes.forEach((g) => {
    makePixelCanvas(scene, g.key, 24, 24, (ctx) => {
      px(ctx, 2, 7, 20, 16, 'rgba(251, 191, 36, 0.28)'); // subtle gold aura
      px(ctx, 3, 8, 18, 14, g.box);
      px(ctx, 2, 6, 20, 4, g.lid);
      px(ctx, 10, 6, 4, 16, g.ribbon);
      px(ctx, 3, 13, 18, 3, g.ribbon);
      px(ctx, 7, 2, 4, 4, '#fbbf24');
      px(ctx, 13, 2, 4, 4, '#fbbf24');
    });
  });

  // Optional Steel Detailing Bonus Collectibles & Section 7 Collectibles
  makePixelCanvas(scene, 'collectible_steel', 22, 22, (ctx) => {
    px(ctx, 3, 4, 16, 4, '#fbbf24');
    px(ctx, 9, 8, 4, 6, '#cbd5e1');
    px(ctx, 3, 14, 16, 4, '#fbbf24');
    px(ctx, 5, 5, 2, 2, '#fef08a');
    px(ctx, 15, 5, 2, 2, '#fef08a');
  });

  // Golden Star (+50 XP)
  makePixelCanvas(scene, 'collectible_star', 24, 24, (ctx) => {
    px(ctx, 10, 2, 4, 20, '#fbbf24');
    px(ctx, 2, 9, 20, 4, '#fbbf24');
    px(ctx, 6, 6, 12, 11, '#fde047');
    px(ctx, 5, 16, 4, 5, '#f59e0b');
    px(ctx, 15, 16, 4, 5, '#f59e0b');
    px(ctx, 10, 8, 4, 4, '#ffffff');
  });

  // Steel Bolt (+25 XP)
  makePixelCanvas(scene, 'collectible_bolt', 22, 22, (ctx) => {
    px(ctx, 5, 3, 12, 6, '#fbbf24');
    px(ctx, 7, 4, 8, 4, '#fef08a');
    px(ctx, 8, 9, 6, 10, '#cbd5e1');
    px(ctx, 7, 12, 8, 2, '#64748b');
    px(ctx, 7, 16, 8, 2, '#64748b');
  });

  // Candy Cane (+20 XP)
  makePixelCanvas(scene, 'collectible_candy', 22, 24, (ctx) => {
    px(ctx, 8, 3, 8, 4, '#ef4444');
    px(ctx, 6, 5, 4, 4, '#ffffff');
    px(ctx, 13, 5, 4, 16, '#ef4444');
    px(ctx, 13, 9, 4, 3, '#ffffff');
    px(ctx, 13, 15, 4, 3, '#ffffff');
  });

  // Hidden Bonus (+150 XP)
  makePixelCanvas(scene, 'collectible_bonus', 26, 26, (ctx) => {
    px(ctx, 3, 3, 20, 20, 'rgba(251, 191, 36, 0.25)');
    px(ctx, 6, 5, 14, 16, '#7c3aed');
    px(ctx, 8, 7, 10, 12, '#fde047');
    px(ctx, 11, 9, 4, 8, '#ffffff');
    px(ctx, 9, 11, 8, 4, '#ffffff');
  });

  // 5. Obstacles (Red colour-coded hazard warning), Springs, Checkpoints & Moving Platforms
  makePixelCanvas(scene, 'hazard_icicle', 30, 22, (ctx) => {
    px(ctx, 1, 18, 28, 4, '#ef4444'); // red danger base
    px(ctx, 4, 10, 5, 8, '#f87171');
    px(ctx, 12, 3, 6, 15, '#ef4444');
    px(ctx, 21, 9, 5, 9, '#f87171');
    px(ctx, 14, 1, 2, 5, '#fecaca');
  });

  makePixelCanvas(scene, 'hazard_spark', 28, 20, (ctx) => {
    px(ctx, 2, 14, 24, 6, '#dc2626');
    px(ctx, 6, 6, 4, 10, '#ef4444');
    px(ctx, 13, 2, 5, 14, '#fca5a5');
    px(ctx, 20, 8, 4, 8, '#ef4444');
  });

  makePixelCanvas(scene, 'hazard_drone', 28, 24, (ctx) => {
    px(ctx, 3, 5, 22, 14, '#991b1b');
    px(ctx, 6, 8, 16, 8, '#1e293b');
    px(ctx, 10, 10, 8, 4, '#ef4444');
    px(ctx, 12, 11, 4, 2, '#fecaca');
    px(ctx, 1, 10, 3, 6, '#ef4444');
    px(ctx, 24, 10, 3, 6, '#ef4444');
    px(ctx, 8, 18, 4, 4, '#f87171');
    px(ctx, 16, 18, 4, 4, '#f87171');
  });

  // Protruding Bolt Hazard (Level 2/3)
  makePixelCanvas(scene, 'hazard_bolt', 24, 24, (ctx) => {
    px(ctx, 4, 18, 16, 6, '#991b1b');
    px(ctx, 8, 6, 8, 12, '#cbd5e1');
    px(ctx, 6, 2, 12, 6, '#ef4444');
    px(ctx, 9, 3, 6, 3, '#fecaca');
  });

  // Falling Steel Plate Hazard (Level 4)
  makePixelCanvas(scene, 'hazard_plate', 44, 20, (ctx) => {
    px(ctx, 0, 0, 44, 20, '#991b1b');
    px(ctx, 2, 2, 40, 16, '#475569');
    px(ctx, 2, 2, 40, 4, '#ef4444');
    px(ctx, 6, 9, 6, 6, '#f59e0b');
    px(ctx, 19, 9, 6, 6, '#f59e0b');
    px(ctx, 32, 9, 6, 6, '#f59e0b');
  });

  makePixelCanvas(scene, 'spring_pad', 34, 20, (ctx) => {
    px(ctx, 4, 14, 26, 6, '#475569');
    px(ctx, 10, 8, 14, 6, '#cbd5e1');
    px(ctx, 2, 2, 30, 6, '#ef4444');
    px(ctx, 8, 2, 6, 6, '#ffffff');
    px(ctx, 20, 2, 6, 6, '#ffffff');
  });

  makePixelCanvas(scene, 'checkpoint_flag', 28, 52, (ctx) => {
    px(ctx, 4, 6, 4, 46, '#e2e8f0');
    px(ctx, 3, 2, 6, 5, '#fbbf24');
    px(ctx, 8, 8, 18, 12, '#dc2626');
    px(ctx, 12, 11, 8, 6, '#fbbf24');
  });

  makePixelCanvas(scene, 'plat_moving', 96, 20, (ctx) => {
    px(ctx, 0, 0, 96, 20, '#b45309');
    px(ctx, 0, 0, 96, 5, '#fbbf24');
    for (let x = 6; x < 90; x += 16) {
      px(ctx, x, 7, 8, 7, '#1e293b');
    }
    px(ctx, 0, 16, 96, 4, '#0f172a');
  });

  // 6. Powerups (24x24 Blue colour-coded pixel badges)
  makePixelCanvas(scene, 'power_jump', 24, 24, (ctx) => {
    px(ctx, 1, 1, 22, 22, '#60a5fa');
    px(ctx, 3, 3, 18, 18, '#1d4ed8');
    px(ctx, 5, 5, 14, 14, '#3b82f6');
    px(ctx, 10, 6, 4, 12, '#e0f2fe');
    px(ctx, 8, 8, 8, 4, '#ffffff');
  });

  makePixelCanvas(scene, 'power_speed', 24, 24, (ctx) => {
    px(ctx, 1, 1, 22, 22, '#38bdf8');
    px(ctx, 3, 3, 18, 18, '#0369a1');
    px(ctx, 5, 5, 14, 14, '#0ea5e9');
    px(ctx, 12, 5, 5, 4, '#fef08a');
    px(ctx, 8, 9, 8, 4, '#ffffff');
    px(ctx, 7, 13, 5, 6, '#bae6fd');
  });

  makePixelCanvas(scene, 'power_shield', 24, 24, (ctx) => {
    px(ctx, 1, 1, 22, 22, '#38bdf8');
    px(ctx, 3, 3, 18, 18, '#0284c7');
    px(ctx, 7, 6, 10, 11, '#ffffff');
    px(ctx, 9, 8, 6, 7, '#38bdf8');
  });

  // 6b. Particle & Beacon Textures (dust puff, gold sparkle, finish flag beacon)
  makePixelCanvas(scene, 'fx_dust', 6, 6, (ctx) => {
    px(ctx, 1, 1, 4, 4, '#e2e8f0');
    px(ctx, 2, 0, 2, 6, '#ffffff');
  });

  makePixelCanvas(scene, 'fx_sparkle_gold', 6, 6, (ctx) => {
    px(ctx, 2, 0, 2, 6, '#fef08a');
    px(ctx, 0, 2, 6, 2, '#fbbf24');
    px(ctx, 2, 2, 2, 2, '#ffffff');
  });

  makePixelCanvas(scene, 'finish_flag_beacon', 36, 72, (ctx) => {
    px(ctx, 6, 10, 4, 62, '#fbbf24');
    px(ctx, 4, 4, 8, 8, '#fef08a');
    px(ctx, 10, 12, 24, 16, '#16a34a');
    px(ctx, 12, 14, 20, 12, '#22c55e');
    px(ctx, 16, 17, 10, 6, '#fbbf24');
  });

  // 7. AARBEE STRUCTURES Pixel Headquarters Landmark (176x188)
  makePixelCanvas(scene, 'aarbee_hq', 176, 188, (ctx) => {
    // Structural steel frame & corporate navy-blue facade
    px(ctx, 12, 34, 152, 154, '#1e293b');
    px(ctx, 18, 40, 140, 148, '#0f172a');
    // Steel roof truss + snow + golden finial
    px(ctx, 6, 24, 164, 12, '#334155');
    px(ctx, 6, 20, 164, 6, '#f8fafc');
    px(ctx, 84, 4, 8, 16, '#fbbf24');
    px(ctx, 82, 2, 12, 4, '#ef4444');
    // Marquee Header Board
    px(ctx, 20, 44, 136, 28, '#1d4ed8');
    px(ctx, 22, 46, 132, 24, '#0b1426');
    px(ctx, 20, 44, 136, 2, '#fbbf24');
    px(ctx, 20, 70, 136, 2, '#fbbf24');
    // Festive string lights under marquee
    const lights = ['#ef4444', '#22c55e', '#fbbf24', '#38bdf8'];
    for (let lx = 26, i = 0; lx < 150; lx += 12, i++) {
      px(ctx, lx, 74, 4, 4, lights[i % 4]);
    }
    // Glowing office windows (3 rows x 4 cols)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const wx = 28 + c * 32;
        const wy = 86 + r * 28;
        px(ctx, wx, wy, 22, 18, '#38bdf8');
        px(ctx, wx + 2, wy + 2, 18, 14, '#fef08a');
        px(ctx, wx + 10, wy, 2, 18, '#1e293b');
      }
    }
    // Grand Entrance Arch & Double Doors
    px(ctx, 62, 142, 52, 46, '#b45309');
    px(ctx, 66, 146, 44, 42, '#fbbf24');
    px(ctx, 70, 150, 17, 38, '#1e3a8a');
    px(ctx, 89, 150, 17, 38, '#1e3a8a');
    // Wreath on door
    px(ctx, 84, 158, 8, 8, '#16a34a');
    px(ctx, 86, 160, 4, 4, '#ef4444');
  });

  // 8. Legacy Object Sprites & Blueprint Fragment (retained in crisp 16-bit pixel style for Studio compatibility)
  const simpleObj = (key, draw) => makePixelCanvas(scene, key, 36, 36, draw);
  simpleObj('obj_terminal', (ctx) => {
    px(ctx, 4, 4, 28, 22, '#334155');
    px(ctx, 7, 7, 22, 15, '#064e3b');
    px(ctx, 9, 10, 14, 2, '#34d399');
    px(ctx, 9, 14, 18, 2, '#6ee7b7');
    px(ctx, 6, 30, 24, 5, '#64748b');
  });
  simpleObj('obj_welding_machine', (ctx) => {
    px(ctx, 5, 8, 26, 24, '#c81e2b');
    px(ctx, 8, 11, 20, 7, '#1e293b');
    px(ctx, 10, 13, 6, 3, '#f5c542');
    px(ctx, 20, 13, 5, 3, '#38bdf8');
  });
  simpleObj('obj_drawing_table', (ctx) => {
    px(ctx, 3, 12, 30, 5, '#a16207');
    px(ctx, 6, 5, 24, 9, '#1d4ed8');
    px(ctx, 9, 8, 18, 2, '#f4f7fb');
    px(ctx, 6, 17, 4, 17, '#78350f');
    px(ctx, 26, 17, 4, 17, '#78350f');
  });
  simpleObj('obj_steel_beam', (ctx) => {
    px(ctx, 3, 12, 30, 5, '#94a3b8');
    px(ctx, 15, 17, 6, 12, '#64748b');
    px(ctx, 3, 29, 30, 5, '#94a3b8');
  });
  simpleObj('obj_gift_box', (ctx) => {
    px(ctx, 6, 12, 24, 22, '#dc2626');
    px(ctx, 4, 9, 28, 6, '#ef4444');
    px(ctx, 16, 9, 4, 25, '#fbbf24');
    px(ctx, 6, 20, 24, 4, '#fbbf24');
  });
  simpleObj('obj_bolt_bin', (ctx) => {
    px(ctx, 5, 12, 26, 22, '#475569');
    px(ctx, 10, 8, 5, 6, '#f5c542');
    px(ctx, 16, 7, 5, 7, '#cbd5e1');
  });
  simpleObj('obj_crane_hook', (ctx) => {
    px(ctx, 16, 0, 4, 12, '#94a3b8');
    px(ctx, 10, 10, 16, 10, '#f5c542');
    px(ctx, 16, 20, 4, 10, '#cbd5e1');
  });
  simpleObj('obj_gusset_plate', (ctx) => {
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(6, 30);
    ctx.lineTo(30, 30);
    ctx.lineTo(6, 6);
    ctx.closePath();
    ctx.fill();
    px(ctx, 9, 22, 4, 4, '#f5c542');
  });
  simpleObj('obj_blueprint_rack', (ctx) => {
    px(ctx, 6, 8, 24, 26, '#78350f');
    px(ctx, 9, 11, 5, 20, '#38bdf8');
    px(ctx, 16, 11, 5, 20, '#60a5fa');
    px(ctx, 23, 11, 5, 20, '#f5c542');
  });
  simpleObj('obj_coffee_mug', (ctx) => {
    px(ctx, 9, 14, 16, 18, '#f4f7fb');
    px(ctx, 25, 17, 5, 10, '#f4f7fb');
    px(ctx, 11, 14, 12, 4, '#78350f');
  });
  simpleObj('obj_snow_pile', (ctx) => {
    px(ctx, 4, 22, 28, 12, '#e2e8f0');
    px(ctx, 8, 16, 20, 8, '#f8fafc');
    px(ctx, 15, 20, 6, 6, '#f5c542');
  });
  simpleObj('obj_christmas_tree', (ctx) => {
    px(ctx, 15, 2, 6, 5, '#f5c542');
    px(ctx, 11, 8, 14, 7, '#185a37');
    px(ctx, 7, 15, 22, 7, '#217a4b');
    px(ctx, 4, 22, 28, 7, '#185a37');
    px(ctx, 14, 29, 8, 6, '#78350f');
  });
  makePixelCanvas(scene, 'blueprint_fragment', 34, 34, (ctx) => {
    px(ctx, 3, 3, 28, 28, '#1d4ed8');
    px(ctx, 8, 9, 18, 2, '#f4f7fb');
    px(ctx, 8, 14, 12, 2, '#f5c542');
    px(ctx, 8, 19, 16, 2, '#f4f7fb');
  });

  // 9. Custom uploaded R&D Studio assets
  (customAssets || []).forEach((asset) => {
    if (!asset.builtIn && asset.dataUrl && asset.category !== 'audio' && asset.category !== 'music') {
      const texKey = `custom_${asset.id}`;
      if (!scene.textures.exists(texKey)) {
        try {
          scene.textures.addBase64(texKey, asset.dataUrl);
        } catch {
          // ignore malformed asset
        }
      }
    }
  });
}
