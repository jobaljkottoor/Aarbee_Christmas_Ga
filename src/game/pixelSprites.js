/**
 * Crisp 8-Bit / 16-Bit Pixel Art Sprite & CC0 Pack Loader for Phaser 3
 * Uses integer pixel blocks with imageSmoothingEnabled = false and NEAREST filtering.
 */

export function preloadCC0Packs(scene) {
  const load = scene.load;
  if (!load) return;

  if (!scene.textures.exists('kenney_platformer')) {
    load.spritesheet('kenney_platformer', './assets/packs/kenney-pixel-platformer/tilemap_packed.png', {
      frameWidth: 18,
      frameHeight: 18,
    });
  }
  if (!scene.textures.exists('kenney_industrial')) {
    load.spritesheet('kenney_industrial', './assets/packs/kenney-pixel-platformer-industrial/tilemap_packed.png', {
      frameWidth: 18,
      frameHeight: 18,
    });
  }
  if (!scene.textures.exists('kenney_bg')) {
    load.image('kenney_bg', './assets/packs/kenney-pixel-platformer/tilemap-backgrounds_packed.png');
  }
  if (!scene.textures.exists('oga_lights')) {
    load.spritesheet('oga_lights', './assets/packs/oga-christmas-village/christmas-lights.png', {
      frameWidth: 16,
      frameHeight: 16,
    });
  }
  if (!scene.textures.exists('oga_house1')) {
    load.spritesheet('oga_house1', './assets/packs/oga-christmas-village/house1.png', {
      frameWidth: 80,
      frameHeight: 64,
    });
  }
  if (!scene.textures.exists('oga_house2')) {
    load.image('oga_house2', './assets/packs/oga-christmas-village/house2.png');
  }
  if (!scene.textures.exists('oga_main_tree')) {
    load.image('oga_main_tree', './assets/packs/oga-christmas-village/main-tree.png');
  }
  if (!scene.textures.exists('oga_small_tree')) {
    load.image('oga_small_tree', './assets/packs/oga-christmas-village/small-tree.png');
  }
  if (!scene.textures.exists('oga_snowman')) {
    load.image('oga_snowman', './assets/packs/oga-christmas-village/snowman1.png');
  }
  if (!scene.textures.exists('oga_lamp')) {
    load.image('oga_lamp', './assets/packs/oga-christmas-village/lamp-post.png');
  }
  if (!scene.textures.exists('oga_sign')) {
    load.image('oga_sign', './assets/packs/oga-christmas-village/sign-post.png');
  }
}

export function applyNearestFiltering(scene) {
  const keys = [
    'kenney_platformer',
    'kenney_industrial',
    'kenney_bg',
    'oga_lights',
    'oga_house1',
    'oga_house2',
    'oga_main_tree',
    'oga_small_tree',
    'oga_snowman',
    'oga_lamp',
    'oga_sign',
  ];
  keys.forEach((k) => {
    if (scene.textures.exists(k)) {
      scene.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  });
}

function makePixelCanvas(scene, key, width, height, drawFn) {
  if (scene.textures.exists(key)) return;
  const canvasTex = scene.textures.createCanvas(key, width, height);
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, width, height);
  canvasTex.refresh();
  if (scene.textures.exists(key)) {
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawSantaPose(ctx, pose = 'idle', step = 0) {
  // 40x48 crisp pixel Santa with outline & shading
  if (pose === 'slide') {
    // 48x28 low sliding pose (drawn onto 48x28 canvas)
    px(ctx, 2, 10, 14, 12, '#dc2626'); // hat & head tilted back
    px(ctx, 0, 14, 5, 5, '#ffffff'); // pom-pom
    px(ctx, 10, 8, 5, 14, '#f8fafc'); // hat brim
    px(ctx, 14, 10, 10, 10, '#fed7aa'); // face
    px(ctx, 19, 12, 2, 3, '#0f172a'); // eye
    px(ctx, 14, 17, 12, 6, '#ffffff'); // beard
    px(ctx, 22, 12, 14, 12, '#dc2626'); // coat horizontal
    px(ctx, 28, 12, 3, 12, '#1e293b'); // belt
    px(ctx, 27, 15, 5, 5, '#fbbf24'); // buckle
    px(ctx, 36, 15, 10, 5, '#0f172a'); // boots forward
    px(ctx, 36, 20, 10, 4, '#334155');
    return;
  }

  const bob = pose === 'run' ? (step % 2 === 1 ? -2 : 0) : 0;
  const armOff = pose === 'run' ? (step === 0 ? -3 : step === 1 ? -1 : step === 2 ? 3 : 1) : 0;
  const legOff = pose === 'run' ? (step === 0 ? 4 : step === 1 ? 1 : step === 2 ? -4 : -1) : 0;
  const armsUp = pose === 'jump' || pose === 'cheer';

  // Hat (with outline shadow)
  px(ctx, 11, 2 + bob, 16, 5, '#b91c1c');
  px(ctx, 13, 3 + bob, 12, 4, '#ef4444');
  px(ctx, 26, 4 + bob, 5, 5, '#dc2626');
  px(ctx, 29, 7 + bob, 5, 5, '#ffffff'); // pom-pom
  px(ctx, 9, 7 + bob, 20, 4, '#f8fafc'); // fur brim

  // Face
  px(ctx, 11, 11 + bob, 16, 9, '#fed7aa');
  if (pose === 'concerned') {
    // Concerned eyebrows & small frown
    px(ctx, 13, 12 + bob, 4, 2, '#78350f');
    px(ctx, 21, 12 + bob, 4, 2, '#78350f');
    px(ctx, 14, 14 + bob, 2, 3, '#0f172a');
    px(ctx, 22, 14 + bob, 2, 3, '#0f172a');
    px(ctx, 17, 17 + bob, 4, 2, '#9f1239');
  } else {
    px(ctx, 14, 13 + bob, 2, 3, '#0f172a');
    px(ctx, 22, 13 + bob, 2, 3, '#0f172a');
    px(ctx, 12, 16 + bob, 3, 2, '#fb7185'); // rosy cheeks
    px(ctx, 23, 16 + bob, 3, 2, '#fb7185');
  }

  // Beard
  px(ctx, 9, 17 + bob, 20, 6, '#ffffff');
  px(ctx, 11, 23 + bob, 16, 4, '#f1f5f9');
  px(ctx, 15, 27 + bob, 8, 2, '#e2e8f0');

  // Coat, Fur Trim, Belt & Buckle
  px(ctx, 8, 24 + bob, 22, 13, '#dc2626');
  px(ctx, 17, 24 + bob, 4, 13, '#ffffff');
  px(ctx, 8, 32 + bob, 22, 3, '#1e293b');
  px(ctx, 16, 31 + bob, 6, 5, '#fbbf24');

  // Arms & Mittens
  if (armsUp) {
    px(ctx, 3, 17, 5, 9, '#dc2626');
    px(ctx, 3, 14, 5, 4, '#ffffff');
    px(ctx, 30, 17, 5, 9, '#dc2626');
    px(ctx, 30, 14, 5, 4, '#ffffff');
  } else {
    px(ctx, 3, 24 + bob + armOff, 5, 8, '#dc2626');
    px(ctx, 3, 31 + bob + armOff, 5, 4, '#ffffff');
    px(ctx, 30, 24 + bob - armOff, 5, 8, '#dc2626');
    px(ctx, 30, 31 + bob - armOff, 5, 4, '#ffffff');
  }

  // Boots
  if (pose === 'jump') {
    px(ctx, 9, 35, 8, 7, '#0f172a');
    px(ctx, 22, 33, 8, 7, '#0f172a');
  } else {
    px(ctx, 9 - legOff, 37, 8, 9, '#0f172a');
    px(ctx, 21 + legOff, 37, 8, 9, '#0f172a');
    px(ctx, 8 - legOff, 44, 9, 2, '#475569');
    px(ctx, 21 + legOff, 44, 9, 2, '#475569');
  }
}

function drawSantaFrame(ctx, stride = 0) {
  drawSantaPose(ctx, stride ? 'run' : 'idle', stride);
}

export function generatePixelTextures(scene, customAssets = []) {
  // 1. High-craft Pixel Santa Animation Set
  makePixelCanvas(scene, 'santa_idle', 40, 48, (ctx) => drawSantaPose(ctx, 'idle', 0));
  makePixelCanvas(scene, 'santa_concerned', 40, 48, (ctx) => drawSantaPose(ctx, 'concerned', 0));
  makePixelCanvas(scene, 'santa_run_0', 40, 48, (ctx) => drawSantaPose(ctx, 'run', 0));
  makePixelCanvas(scene, 'santa_run_1', 40, 48, (ctx) => drawSantaPose(ctx, 'run', 1));
  makePixelCanvas(scene, 'santa_run_2', 40, 48, (ctx) => drawSantaPose(ctx, 'run', 2));
  makePixelCanvas(scene, 'santa_run_3', 40, 48, (ctx) => drawSantaPose(ctx, 'run', 3));
  makePixelCanvas(scene, 'santa_jump', 40, 48, (ctx) => drawSantaPose(ctx, 'jump', 0));
  makePixelCanvas(scene, 'santa_slide', 48, 28, (ctx) => drawSantaPose(ctx, 'slide', 0));
  makePixelCanvas(scene, 'santa_cheer', 40, 48, (ctx) => drawSantaPose(ctx, 'cheer', 0));

  // Legacy aliases for Studio preview compatibility
  makePixelCanvas(scene, 'player_santa', 40, 48, (ctx) => drawSantaFrame(ctx, 0));
  makePixelCanvas(scene, 'player_santa_walk', 40, 48, (ctx) => drawSantaFrame(ctx, 1));
  makePixelCanvas(scene, 'player_holly', 40, 48, (ctx) => drawSantaFrame(ctx, 0));
  makePixelCanvas(scene, 'player_nick', 40, 48, (ctx) => drawSantaFrame(ctx, 0));
  makePixelCanvas(scene, 'player_sparky', 40, 48, (ctx) => drawSantaFrame(ctx, 0));

  // 1b. Aarbee Engineers (Hard hat + high-vis vest)
  const drawEngineer = (ctx, vestColor, shirtColor) => {
    // Hard hat
    px(ctx, 11, 4, 16, 6, '#fbbf24');
    px(ctx, 8, 9, 22, 3, '#f59e0b');
    // Face
    px(ctx, 11, 12, 16, 10, '#fed7aa');
    px(ctx, 14, 15, 2, 3, '#0f172a');
    px(ctx, 22, 15, 2, 3, '#0f172a');
    px(ctx, 16, 19, 6, 2, '#9a3412');
    // Shirt & High-Vis Vest
    px(ctx, 9, 22, 20, 14, shirtColor);
    px(ctx, 11, 22, 16, 13, vestColor);
    px(ctx, 12, 26, 14, 2, '#fef08a');
    px(ctx, 12, 30, 14, 2, '#fef08a');
    // Arms & Boots
    px(ctx, 4, 22, 5, 10, shirtColor);
    px(ctx, 29, 22, 5, 10, shirtColor);
    px(ctx, 10, 36, 7, 10, '#1e293b');
    px(ctx, 21, 36, 7, 10, '#1e293b');
  };
  makePixelCanvas(scene, 'aarbee_engineer_1', 38, 48, (ctx) => drawEngineer(ctx, '#16a34a', '#1d4ed8'));
  makePixelCanvas(scene, 'aarbee_engineer_2', 38, 48, (ctx) => drawEngineer(ctx, '#f97316', '#334155'));

  // 2. Platforms (64x24)
  makePixelCanvas(scene, 'plat_village', 64, 24, (ctx) => {
    px(ctx, 0, 6, 64, 18, '#78350f');
    px(ctx, 0, 0, 64, 6, '#f8fafc');
    px(ctx, 4, 6, 10, 3, '#dbeafe');
    px(ctx, 28, 6, 12, 3, '#dbeafe');
    px(ctx, 50, 6, 8, 3, '#dbeafe');
    px(ctx, 0, 10, 64, 3, '#15803d');
    for (let x = 6; x < 64; x += 16) px(ctx, x, 16, 8, 4, '#92400e');
    px(ctx, 0, 22, 64, 2, '#451a03');
  });

  makePixelCanvas(scene, 'plat_steel', 64, 24, (ctx) => {
    px(ctx, 0, 0, 64, 24, '#334155');
    px(ctx, 0, 0, 64, 5, '#94a3b8');
    px(ctx, 0, 5, 64, 2, '#f59e0b');
    for (let x = 6; x < 64; x += 14) px(ctx, x, 11, 4, 4, '#cbd5e1');
    px(ctx, 0, 19, 64, 5, '#1e293b');
  });

  makePixelCanvas(scene, 'plat_hq', 64, 24, (ctx) => {
    px(ctx, 0, 0, 64, 24, '#1e3a8a');
    px(ctx, 0, 0, 64, 6, '#fbbf24');
    px(ctx, 0, 6, 64, 2, '#fef08a');
    for (let x = 8; x < 64; x += 16) px(ctx, x, 12, 4, 4, '#93c5fd');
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
    for (let x = 4; x < 62; x += 8) px(ctx, x, 5, 4, 10, '#0f172a');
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
      for (let x = 6; x < 64; x += 14) px(ctx, x, 12, 4, 4, t.edge);
      px(ctx, 0, 21, 64, 3, '#0f172a');
    });
  });

  // 3. Ladder
  makePixelCanvas(scene, 'ladder_tile', 28, 32, (ctx) => {
    px(ctx, 4, 0, 4, 32, '#94a3b8');
    px(ctx, 20, 0, 4, 32, '#94a3b8');
    px(ctx, 4, 5, 20, 3, '#fbbf24');
    px(ctx, 4, 15, 20, 3, '#fbbf24');
    px(ctx, 4, 25, 20, 3, '#fbbf24');
  });

  // 4. Collectibles (Gifts, Stars, Bolts, Candy, Blueprints, Special Emblem)
  const giftPalettes = [
    { key: 'collectible_gift_red', box: '#dc2626', lid: '#ef4444', ribbon: '#fbbf24' },
    { key: 'collectible_gift_green', box: '#16a34a', lid: '#22c55e', ribbon: '#fde047' },
    { key: 'collectible_gift_gold', box: '#d97706', lid: '#fbbf24', ribbon: '#fef08a' },
  ];
  giftPalettes.forEach((g) => {
    makePixelCanvas(scene, g.key, 26, 26, (ctx) => {
      px(ctx, 3, 8, 20, 15, g.box);
      px(ctx, 2, 6, 22, 4, g.lid);
      px(ctx, 11, 6, 4, 17, g.ribbon);
      px(ctx, 3, 13, 20, 3, g.ribbon);
      px(ctx, 8, 2, 4, 4, '#fbbf24');
      px(ctx, 14, 2, 4, 4, '#fbbf24');
    });
  });

  makePixelCanvas(scene, 'collectible_star', 24, 24, (ctx) => {
    px(ctx, 10, 2, 4, 20, '#fbbf24');
    px(ctx, 2, 9, 20, 4, '#fbbf24');
    px(ctx, 6, 6, 12, 11, '#fde047');
    px(ctx, 5, 16, 4, 5, '#f59e0b');
    px(ctx, 15, 16, 4, 5, '#f59e0b');
    px(ctx, 10, 8, 4, 4, '#ffffff');
  });

  makePixelCanvas(scene, 'collectible_bolt', 22, 22, (ctx) => {
    px(ctx, 5, 3, 12, 6, '#fbbf24');
    px(ctx, 7, 4, 8, 4, '#fef08a');
    px(ctx, 8, 9, 6, 10, '#cbd5e1');
    px(ctx, 7, 12, 8, 2, '#64748b');
    px(ctx, 7, 16, 8, 2, '#64748b');
  });

  makePixelCanvas(scene, 'collectible_candy', 22, 24, (ctx) => {
    px(ctx, 8, 3, 8, 4, '#ef4444');
    px(ctx, 6, 5, 4, 4, '#ffffff');
    px(ctx, 13, 5, 4, 16, '#ef4444');
    px(ctx, 13, 9, 4, 3, '#ffffff');
    px(ctx, 13, 15, 4, 3, '#ffffff');
  });

  makePixelCanvas(scene, 'collectible_blueprint', 28, 28, (ctx) => {
    px(ctx, 2, 4, 24, 20, '#1d4ed8');
    px(ctx, 4, 6, 20, 16, '#2563eb');
    px(ctx, 6, 9, 16, 2, '#e0f2fe');
    px(ctx, 6, 13, 12, 2, '#fde047');
    px(ctx, 6, 17, 16, 2, '#e0f2fe');
    px(ctx, 22, 4, 4, 20, '#93c5fd');
  });

  makePixelCanvas(scene, 'collectible_special', 28, 28, (ctx) => {
    px(ctx, 4, 4, 20, 20, '#7c3aed');
    px(ctx, 6, 6, 16, 16, '#fbbf24');
    px(ctx, 11, 8, 6, 12, '#ffffff');
    px(ctx, 8, 11, 12, 6, '#ffffff');
  });
  makePixelCanvas(scene, 'collectible_bonus', 26, 26, (ctx) => {
    px(ctx, 6, 5, 14, 16, '#7c3aed');
    px(ctx, 8, 7, 10, 12, '#fde047');
    px(ctx, 11, 9, 4, 8, '#ffffff');
    px(ctx, 9, 11, 8, 4, '#ffffff');
  });

  // 5. Runner Obstacles (High-contrast silhouettes with crisp dark outlines & bright hazard accents)
  makePixelCanvas(scene, 'obstacle_fallen_tree', 60, 40, (ctx) => {
    px(ctx, 2, 33, 56, 7, '#0f172a');
    px(ctx, 3, 34, 54, 5, '#ef4444'); // bright danger ground strip
    px(ctx, 6, 35, 10, 3, '#fde047');
    px(ctx, 25, 35, 10, 3, '#fde047');
    px(ctx, 44, 35, 10, 3, '#fde047');
    px(ctx, 3, 12, 54, 22, '#0f172a'); // crisp outer outline
    px(ctx, 5, 14, 50, 18, '#78350f');
    px(ctx, 7, 16, 36, 10, '#b45309');
    px(ctx, 9, 18, 28, 4, '#d97706');
    px(ctx, 9, 6, 32, 8, '#0f172a'); // outlined snow cap
    px(ctx, 11, 8, 28, 5, '#ffffff');
    px(ctx, 43, 14, 12, 18, '#f59e0b'); // bright cut trunk end
    px(ctx, 46, 17, 6, 12, '#fef08a');
  });

  makePixelCanvas(scene, 'obstacle_snowball', 42, 42, (ctx) => {
    px(ctx, 3, 35, 36, 7, '#0f172a');
    px(ctx, 4, 36, 34, 5, '#ef4444'); // vivid danger base
    px(ctx, 8, 37, 8, 3, '#fde047');
    px(ctx, 26, 37, 8, 3, '#fde047');
    px(ctx, 6, 2, 30, 34, '#0f172a'); // thick dark outline so it pops against white/blue
    px(ctx, 2, 6, 38, 26, '#0f172a');
    px(ctx, 8, 4, 26, 30, '#38bdf8');
    px(ctx, 4, 8, 34, 22, '#e0f2fe');
    px(ctx, 8, 8, 26, 20, '#ffffff');
    px(ctx, 11, 10, 8, 6, '#bae6fd');
    px(ctx, 5, 18, 32, 5, '#ef4444'); // hazard warning band
    px(ctx, 9, 19, 6, 3, '#fde047');
    px(ctx, 27, 19, 6, 3, '#fde047');
  });

  makePixelCanvas(scene, 'obstacle_ice_block', 44, 46, (ctx) => {
    px(ctx, 2, 38, 40, 8, '#0f172a');
    px(ctx, 3, 39, 38, 6, '#ef4444');
    px(ctx, 6, 40, 10, 4, '#fde047');
    px(ctx, 28, 40, 10, 4, '#fde047');
    px(ctx, 2, 2, 40, 37, '#0f172a'); // dark border
    px(ctx, 4, 4, 36, 33, '#fde047'); // bright amber contrast rim
    px(ctx, 6, 6, 32, 29, '#0284c7');
    px(ctx, 8, 8, 28, 25, '#38bdf8');
    px(ctx, 10, 10, 12, 12, '#ffffff'); // bright ice glint
    px(ctx, 24, 20, 10, 10, '#e0f2fe');
  });

  makePixelCanvas(scene, 'obstacle_fallen_beam', 64, 38, (ctx) => {
    px(ctx, 0, 0, 64, 38, '#0f172a'); // dark outline
    px(ctx, 2, 32, 60, 6, '#ef4444'); // ground danger strip
    px(ctx, 2, 2, 60, 8, '#fde047'); // bright yellow top flange
    px(ctx, 2, 2, 60, 3, '#ffffff');
    px(ctx, 8, 10, 48, 15, '#dc2626'); // bright crimson web
    px(ctx, 2, 25, 60, 8, '#f59e0b'); // bottom flange
    px(ctx, 12, 14, 6, 7, '#fef08a');
    px(ctx, 29, 14, 6, 7, '#fef08a');
    px(ctx, 46, 14, 6, 7, '#fef08a');
  });

  makePixelCanvas(scene, 'obstacle_gusset', 46, 46, (ctx) => {
    px(ctx, 2, 38, 42, 8, '#0f172a');
    px(ctx, 3, 39, 40, 6, '#fde047');
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(2, 40);
    ctx.lineTo(44, 40);
    ctx.lineTo(2, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(4, 38);
    ctx.lineTo(40, 38);
    ctx.lineTo(4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(6, 36);
    ctx.lineTo(35, 36);
    ctx.lineTo(6, 9);
    ctx.closePath();
    ctx.fill();
    px(ctx, 9, 28, 5, 5, '#fef08a');
    px(ctx, 20, 28, 5, 5, '#fef08a');
    px(ctx, 9, 17, 5, 5, '#fef08a');
  });

  makePixelCanvas(scene, 'obstacle_bracing', 84, 44, (ctx) => {
    // Overhead steel bracing barrier with high-contrast chevrons (SLIDE UNDER!)
    px(ctx, 0, 0, 84, 44, '#0f172a');
    px(ctx, 2, 2, 80, 6, '#94a3b8');
    px(ctx, 2, 8, 80, 26, '#1e293b');
    for (let x = 4; x < 78; x += 16) {
      px(ctx, x, 10, 8, 22, '#ef4444');
      px(ctx, x + 8, 10, 8, 22, '#fde047');
    }
    px(ctx, 2, 34, 80, 8, '#ef4444');
    px(ctx, 2, 36, 80, 4, '#fef08a');
  });

  makePixelCanvas(scene, 'obstacle_hanging_icicles', 72, 36, (ctx) => {
    // Overhead snowy timber beam with sharp icicles pointing DOWNWARD (SLIDE UNDER!)
    px(ctx, 0, 0, 72, 12, '#0f172a');
    px(ctx, 2, 2, 68, 4, '#ffffff');
    px(ctx, 2, 6, 68, 5, '#92400e');
    // 5 downward-pointing icicles with dark outline + bright cyan/white + amber danger tips
    const spikes = [
      { x: 6, h: 22 },
      { x: 20, h: 24 },
      { x: 34, h: 20 },
      { x: 48, h: 24 },
      { x: 60, h: 21 },
    ];
    spikes.forEach(({ x, h }) => {
      px(ctx, x - 1, 11, 10, Math.round(h * 0.55), '#0f172a');
      px(ctx, x + 1, 11 + Math.round(h * 0.55), 6, Math.round(h * 0.45), '#0f172a');
      px(ctx, x, 11, 8, Math.round(h * 0.55), '#38bdf8');
      px(ctx, x + 2, 11, 3, Math.round(h * 0.5), '#ffffff');
      px(ctx, x + 2, 11 + Math.round(h * 0.55), 4, Math.round(h * 0.35), '#bae6fd');
      px(ctx, x + 2, 11 + h - 4, 4, 4, '#ef4444');
    });
  });

  makePixelCanvas(scene, 'obstacle_bolt_assembly', 42, 42, (ctx) => {
    px(ctx, 2, 33, 38, 9, '#0f172a');
    px(ctx, 3, 34, 36, 7, '#ef4444');
    px(ctx, 8, 35, 8, 4, '#fde047');
    px(ctx, 26, 35, 8, 4, '#fde047');
    px(ctx, 11, 10, 20, 24, '#0f172a');
    px(ctx, 13, 12, 16, 20, '#e2e8f0');
    px(ctx, 15, 16, 12, 3, '#475569');
    px(ctx, 15, 23, 12, 3, '#475569');
    px(ctx, 5, 2, 32, 11, '#0f172a');
    px(ctx, 7, 4, 28, 7, '#fde047');
    px(ctx, 9, 5, 24, 4, '#ef4444');
  });

  makePixelCanvas(scene, 'obstacle_spark_cart', 54, 42, (ctx) => {
    px(ctx, 2, 12, 50, 22, '#0f172a');
    px(ctx, 4, 14, 46, 18, '#ef4444');
    px(ctx, 8, 17, 38, 11, '#1e293b');
    px(ctx, 10, 20, 12, 5, '#fde047');
    px(ctx, 28, 20, 14, 5, '#38bdf8');
    px(ctx, 7, 32, 12, 10, '#0f172a');
    px(ctx, 10, 35, 6, 4, '#94a3b8');
    px(ctx, 35, 32, 12, 10, '#0f172a');
    px(ctx, 38, 35, 6, 4, '#94a3b8');
    px(ctx, 16, 2, 6, 11, '#fde047');
    px(ctx, 30, 0, 6, 13, '#fef08a');
  });

  makePixelCanvas(scene, 'pit_marker', 16, 36, (ctx) => {
    px(ctx, 6, 12, 4, 24, '#f8fafc');
    px(ctx, 6, 18, 4, 6, '#ef4444');
    px(ctx, 1, 2, 14, 12, '#fbbf24');
    px(ctx, 3, 4, 10, 8, '#dc2626');
    px(ctx, 7, 5, 2, 4, '#ffffff');
    px(ctx, 7, 10, 2, 2, '#ffffff');
  });

  makePixelCanvas(scene, 'term_signpost', 36, 48, (ctx) => {
    px(ctx, 16, 22, 4, 26, '#94a3b8');
    px(ctx, 12, 44, 12, 4, '#fbbf24');
    px(ctx, 2, 4, 32, 20, '#1e3a8a');
    px(ctx, 4, 6, 28, 16, '#0f172a');
    px(ctx, 2, 4, 32, 2, '#38bdf8');
    px(ctx, 2, 22, 32, 2, '#38bdf8');
    px(ctx, 7, 10, 22, 3, '#fde047');
    px(ctx, 7, 15, 16, 3, '#7dd3fc');
  });

  // 6. Story & Montage Props (Sleighs, Toy Factories, Gift Box)
  makePixelCanvas(scene, 'sleigh_damaged', 96, 52, (ctx) => {
    // Cracked tilted wooden sleigh
    px(ctx, 10, 40, 68, 5, '#78350f');
    px(ctx, 68, 34, 14, 6, '#92400e');
    px(ctx, 38, 42, 6, 4, '#0f172a'); // crack gap
    px(ctx, 16, 20, 56, 18, '#991b1b');
    px(ctx, 14, 16, 22, 6, '#b45309');
    px(ctx, 24, 24, 16, 10, '#451a03'); // hole/damage
    px(ctx, 60, 26, 16, 8, '#dc2626');
  });

  makePixelCanvas(scene, 'sleigh_steel', 104, 56, (ctx) => {
    // Gleaming new steel runner & truss frame + red/gold body
    px(ctx, 8, 44, 84, 6, '#cbd5e1');
    px(ctx, 84, 34, 14, 12, '#94a3b8');
    px(ctx, 24, 36, 6, 8, '#fbbf24');
    px(ctx, 62, 36, 6, 8, '#fbbf24');
    px(ctx, 14, 18, 68, 20, '#dc2626');
    px(ctx, 12, 14, 28, 6, '#fbbf24');
    px(ctx, 22, 24, 52, 4, '#fbbf24');
    px(ctx, 74, 22, 14, 12, '#ef4444');
  });

  makePixelCanvas(scene, 'toy_factory_small', 96, 80, (ctx) => {
    px(ctx, 10, 28, 76, 52, '#7c2d12');
    px(ctx, 4, 20, 88, 10, '#991b1b');
    px(ctx, 4, 16, 88, 5, '#f8fafc');
    px(ctx, 64, 4, 14, 16, '#475569'); // chimney
    px(ctx, 22, 42, 16, 16, '#fef08a');
    px(ctx, 56, 42, 16, 16, '#fef08a');
    px(ctx, 38, 56, 18, 24, '#451a03');
  });

  makePixelCanvas(scene, 'toy_factory_expanded', 180, 128, (ctx) => {
    // Structural steel + warm festive toy factory
    px(ctx, 8, 32, 164, 96, '#1e293b');
    px(ctx, 14, 38, 152, 90, '#0f172a');
    px(ctx, 4, 22, 172, 12, '#f59e0b'); // steel roof girder
    px(ctx, 4, 18, 172, 5, '#f8fafc');
    // Steel columns & bracing
    for (const cx of [14, 62, 114, 158]) px(ctx, cx, 34, 8, 94, '#94a3b8');
    // Glowing factory windows
    for (let c = 0; c < 4; c++) {
      px(ctx, 26 + c * 36, 48, 24, 22, '#fef08a');
      px(ctx, 36 + c * 36, 48, 4, 22, '#334155');
    }
    // Loading bay conveyor
    px(ctx, 56, 88, 68, 40, '#1d4ed8');
    px(ctx, 64, 94, 52, 34, '#1e3a8a');
    px(ctx, 50, 118, 80, 10, '#64748b');
  });

  makePixelCanvas(scene, 'gift_box_closed', 72, 72, (ctx) => {
    px(ctx, 10, 26, 52, 42, '#dc2626');
    px(ctx, 6, 18, 60, 12, '#ef4444');
    px(ctx, 30, 18, 12, 50, '#fbbf24');
    px(ctx, 10, 42, 52, 10, '#fbbf24');
    px(ctx, 18, 8, 14, 10, '#fde047');
    px(ctx, 40, 8, 14, 10, '#fde047');
  });

  makePixelCanvas(scene, 'gift_box_open', 76, 76, (ctx) => {
    px(ctx, 12, 36, 52, 36, '#dc2626');
    px(ctx, 32, 36, 12, 36, '#fbbf24');
    px(ctx, 12, 50, 52, 8, '#fbbf24');
    // Tilted open lid
    px(ctx, 4, 10, 44, 10, '#ef4444');
    px(ctx, 20, 10, 10, 10, '#fbbf24');
    // Golden glow inside
    px(ctx, 18, 24, 40, 14, '#fef08a');
  });

  // 7. Legacy Hazards, Powerups, FX & HQ
  makePixelCanvas(scene, 'hazard_icicle', 30, 22, (ctx) => {
    px(ctx, 1, 18, 28, 4, '#ef4444');
    px(ctx, 4, 10, 5, 8, '#f87171');
    px(ctx, 12, 3, 6, 15, '#ef4444');
    px(ctx, 21, 9, 5, 9, '#f87171');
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
  });
  makePixelCanvas(scene, 'hazard_bolt', 24, 24, (ctx) => {
    px(ctx, 4, 18, 16, 6, '#991b1b');
    px(ctx, 8, 6, 8, 12, '#cbd5e1');
    px(ctx, 6, 2, 12, 6, '#ef4444');
  });
  makePixelCanvas(scene, 'hazard_plate', 44, 20, (ctx) => {
    px(ctx, 0, 0, 44, 20, '#991b1b');
    px(ctx, 2, 2, 40, 16, '#475569');
    px(ctx, 2, 2, 40, 4, '#ef4444');
  });
  makePixelCanvas(scene, 'spring_pad', 34, 20, (ctx) => {
    px(ctx, 4, 14, 26, 6, '#475569');
    px(ctx, 10, 8, 14, 6, '#cbd5e1');
    px(ctx, 2, 2, 30, 6, '#ef4444');
  });
  makePixelCanvas(scene, 'checkpoint_flag', 28, 52, (ctx) => {
    px(ctx, 4, 6, 4, 46, '#e2e8f0');
    px(ctx, 3, 2, 6, 5, '#fbbf24');
    px(ctx, 8, 8, 18, 12, '#dc2626');
  });
  makePixelCanvas(scene, 'plat_moving', 96, 20, (ctx) => {
    px(ctx, 0, 0, 96, 20, '#b45309');
    px(ctx, 0, 0, 96, 5, '#fbbf24');
    px(ctx, 0, 16, 96, 4, '#0f172a');
  });

  makePixelCanvas(scene, 'power_jump', 24, 24, (ctx) => {
    px(ctx, 1, 1, 22, 22, '#60a5fa');
    px(ctx, 3, 3, 18, 18, '#1d4ed8');
    px(ctx, 10, 6, 4, 12, '#e0f2fe');
    px(ctx, 8, 8, 8, 4, '#ffffff');
  });
  makePixelCanvas(scene, 'power_speed', 24, 24, (ctx) => {
    px(ctx, 1, 1, 22, 22, '#38bdf8');
    px(ctx, 3, 3, 18, 18, '#0369a1');
    px(ctx, 12, 5, 5, 4, '#fef08a');
    px(ctx, 8, 9, 8, 4, '#ffffff');
  });
  makePixelCanvas(scene, 'power_shield', 24, 24, (ctx) => {
    px(ctx, 1, 1, 22, 22, '#38bdf8');
    px(ctx, 3, 3, 18, 18, '#0284c7');
    px(ctx, 7, 6, 10, 11, '#ffffff');
  });

  makePixelCanvas(scene, 'power_magnet', 26, 26, (ctx) => {
    px(ctx, 1, 1, 24, 24, '#f43f5e');
    px(ctx, 3, 3, 20, 20, '#9f1239');
    px(ctx, 6, 6, 4, 12, '#ef4444');
    px(ctx, 16, 6, 4, 12, '#ef4444');
    px(ctx, 6, 15, 14, 4, '#ef4444');
    px(ctx, 6, 5, 4, 4, '#e2e8f0');
    px(ctx, 16, 5, 4, 4, '#e2e8f0');
  });

  makePixelCanvas(scene, 'christmas_wreath', 24, 24, (ctx) => {
    px(ctx, 5, 3, 14, 18, '#15803d');
    px(ctx, 3, 5, 18, 14, '#16a34a');
    px(ctx, 8, 8, 8, 8, '#0f172a');
    px(ctx, 9, 4, 6, 4, '#ef4444');
    px(ctx, 6, 12, 3, 3, '#fde047');
    px(ctx, 15, 12, 3, 3, '#fde047');
  });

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
  });

  makePixelCanvas(scene, 'aarbee_hq', 176, 188, (ctx) => {
    px(ctx, 12, 34, 152, 154, '#1e293b');
    px(ctx, 18, 40, 140, 148, '#0f172a');
    px(ctx, 6, 24, 164, 12, '#334155');
    px(ctx, 6, 20, 164, 6, '#f8fafc');
    px(ctx, 84, 4, 8, 16, '#fbbf24');
    px(ctx, 82, 2, 12, 4, '#ef4444');
    px(ctx, 20, 44, 136, 28, '#1d4ed8');
    px(ctx, 22, 46, 132, 24, '#0b1426');
    px(ctx, 20, 44, 136, 2, '#fbbf24');
    px(ctx, 20, 70, 136, 2, '#fbbf24');
    const lights = ['#ef4444', '#22c55e', '#fbbf24', '#38bdf8'];
    for (let lx = 26, i = 0; lx < 150; lx += 12, i++) px(ctx, lx, 74, 4, 4, lights[i % 4]);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const wx = 28 + c * 32;
        const wy = 86 + r * 28;
        px(ctx, wx, wy, 22, 18, '#38bdf8');
        px(ctx, wx + 2, wy + 2, 18, 14, '#fef08a');
        px(ctx, wx + 10, wy, 2, 18, '#1e293b');
      }
    }
    px(ctx, 62, 142, 52, 46, '#b45309');
    px(ctx, 66, 146, 44, 42, '#fbbf24');
    px(ctx, 70, 150, 17, 38, '#1e3a8a');
    px(ctx, 89, 150, 17, 38, '#1e3a8a');
    px(ctx, 84, 158, 8, 8, '#16a34a');
    px(ctx, 86, 160, 4, 4, '#ef4444');
  });

  // 8. Legacy Studio Objects
  const simpleObj = (key, draw) => makePixelCanvas(scene, key, 36, 36, draw);
  simpleObj('obj_terminal', (ctx) => {
    px(ctx, 4, 4, 28, 22, '#334155');
    px(ctx, 7, 7, 22, 15, '#064e3b');
    px(ctx, 9, 10, 14, 2, '#34d399');
  });
  simpleObj('obj_welding_machine', (ctx) => {
    px(ctx, 5, 8, 26, 24, '#c81e2b');
    px(ctx, 8, 11, 20, 7, '#1e293b');
  });
  simpleObj('obj_drawing_table', (ctx) => {
    px(ctx, 3, 12, 30, 5, '#a16207');
    px(ctx, 6, 5, 24, 9, '#1d4ed8');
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
  });
  simpleObj('obj_bolt_bin', (ctx) => {
    px(ctx, 5, 12, 26, 22, '#475569');
    px(ctx, 10, 8, 5, 6, '#f5c542');
  });
  simpleObj('obj_crane_hook', (ctx) => {
    px(ctx, 16, 0, 4, 12, '#94a3b8');
    px(ctx, 10, 10, 16, 10, '#f5c542');
  });
  simpleObj('obj_gusset_plate', (ctx) => {
    px(ctx, 6, 24, 24, 8, '#64748b');
    px(ctx, 6, 10, 12, 16, '#64748b');
  });
  simpleObj('obj_blueprint_rack', (ctx) => {
    px(ctx, 6, 8, 24, 26, '#78350f');
    px(ctx, 9, 11, 5, 20, '#38bdf8');
  });
  simpleObj('obj_coffee_mug', (ctx) => {
    px(ctx, 9, 14, 16, 18, '#f4f7fb');
    px(ctx, 11, 14, 12, 4, '#78350f');
  });
  simpleObj('obj_snow_pile', (ctx) => {
    px(ctx, 4, 22, 28, 12, '#e2e8f0');
    px(ctx, 8, 16, 20, 8, '#f8fafc');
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
