/**
 * Smooth 64-Bit Mario-Run-Inspired HD Vector Sprite & Texture Generator
 * Uses Canvas2D gradients, specular highlights, soft shadows, and rounded geometry.
 */

function makeHDCanvas(scene, key, width, height, drawFn) {
  if (scene.textures.exists(key)) return;
  const canvasTex = scene.textures.createCanvas(key, width, height);
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  drawFn(ctx, width, height);
  canvasTex.refresh();
}

function rRect(ctx, x, y, w, h, r = 6) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawGloss(ctx, x, y, w, h, r = 6, alpha = 0.28) {
  ctx.save();
  rRect(ctx, x, y, w, h, r);
  ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, `rgba(255,255,255,${alpha})`);
  g.addColorStop(0.55, 'rgba(255,255,255,0.03)');
  g.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

export function generatePixelTextures(scene, customAssets = []) {
  // 1. Playable Characters (44x54 smooth Mario-style rounded heroes)
  const chars = [
    { id: 'holly', suitTop: '#ef4444', suitBot: '#991b1b', hat: '#fbbf24', trim: '#f8fafc', skin: '#fde2c4' },
    { id: 'nick', suitTop: '#22c55e', suitBot: '#14532d', hat: '#fbbf24', trim: '#f8fafc', skin: '#f9d5ae' },
    { id: 'sparky', suitTop: '#3b82f6', suitBot: '#1e3a8a', hat: '#fbbf24', trim: '#dbeafe', skin: '#ffe4c9' },
  ];

  chars.forEach((c) => {
    makeHDCanvas(scene, `player_${c.id}`, 44, 54, (ctx) => {
      // Soft ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(22, 51, 13, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Boots
      ctx.fillStyle = '#1e293b';
      rRect(ctx, 10, 41, 10, 10, 4);
      ctx.fill();
      rRect(ctx, 24, 41, 10, 10, 4);
      ctx.fill();
      ctx.fillStyle = '#475569';
      rRect(ctx, 11, 42, 8, 3, 2);
      ctx.fill();
      rRect(ctx, 25, 42, 8, 3, 2);
      ctx.fill();

      // Jacket / Overalls with 3D gradient
      const suitGrad = ctx.createLinearGradient(0, 24, 0, 44);
      suitGrad.addColorStop(0, c.suitTop);
      suitGrad.addColorStop(1, c.suitBot);
      ctx.fillStyle = suitGrad;
      rRect(ctx, 9, 24, 26, 19, 8);
      ctx.fill();
      drawGloss(ctx, 9, 24, 26, 19, 8, 0.25);

      // Cozy center trim & tool belt
      ctx.fillStyle = c.trim;
      rRect(ctx, 19, 25, 6, 15, 3);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(10, 35, 24, 4);
      ctx.fillStyle = '#fbbf24';
      rRect(ctx, 18, 34, 8, 6, 2);
      ctx.fill();

      // Arms / Gloves
      ctx.fillStyle = c.suitTop;
      rRect(ctx, 4, 26, 6, 12, 3);
      ctx.fill();
      rRect(ctx, 34, 26, 6, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(7, 38, 3.5, 0, Math.PI * 2);
      ctx.arc(37, 38, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Head
      const headGrad = ctx.createRadialGradient(20, 15, 3, 22, 18, 13);
      headGrad.addColorStop(0, '#fff1e0');
      headGrad.addColorStop(1, c.skin);
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.arc(22, 18, 10.5, 0, Math.PI * 2);
      ctx.fill();

      // Expressive eyes & rosy cheeks
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath();
      ctx.arc(15.5, 20, 2.2, 0, Math.PI * 2);
      ctx.arc(28.5, 20, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(18, 17, 1.8, 2.6, 0, 0, Math.PI * 2);
      ctx.ellipse(26, 17, 1.8, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(18.6, 16.2, 0.8, 0, Math.PI * 2);
      ctx.arc(26.6, 16.2, 0.8, 0, Math.PI * 2);
      ctx.fill();

      // Cheerful smile
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(22, 20.5, 3.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      // Hard Hat / Santa Cap
      const hatGrad = ctx.createLinearGradient(0, 2, 0, 12);
      hatGrad.addColorStop(0, '#fde047');
      hatGrad.addColorStop(1, '#d97706');
      ctx.fillStyle = hatGrad;
      ctx.beginPath();
      ctx.arc(22, 12, 11.5, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      rRect(ctx, 8, 10, 28, 4, 2);
      ctx.fill();
      // Pom-pom
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(32, 5, 3.8, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // 2. Smooth 3D Shaded Mario-Style Platforms (64x26)
  const themes = [
    { id: 'workshop', top: '#fbbf24', top2: '#d97706', body: '#92400e', body2: '#451a03', rivet: '#fde68a' },
    { id: 'yard', top: '#f8fafc', top2: '#bae6fd', body: '#475569', body2: '#1e293b', rivet: '#e2e8f0' },
    { id: 'dungeon', top: '#94a3b8', top2: '#64748b', body: '#334155', body2: '#0f172a', rivet: '#cbd5e1' },
    { id: 'lab', top: '#38bdf8', top2: '#0284c7', body: '#1e293b', body2: '#0f172a', rivet: '#7dd3fc' },
    { id: 'vault', top: '#fde047', top2: '#eab308', body: '#9a3412', body2: '#431407', rivet: '#fef9c3' },
  ];

  themes.forEach((t) => {
    makeHDCanvas(scene, `plat_${t.id}`, 64, 26, (ctx) => {
      const bg = ctx.createLinearGradient(0, 6, 0, 26);
      bg.addColorStop(0, t.body);
      bg.addColorStop(1, t.body2);
      ctx.fillStyle = bg;
      rRect(ctx, 0, 4, 64, 22, 5);
      ctx.fill();

      // Glossy top deck / snow cap
      const tg = ctx.createLinearGradient(0, 0, 0, 10);
      tg.addColorStop(0, t.top);
      tg.addColorStop(1, t.top2);
      ctx.fillStyle = tg;
      rRect(ctx, 0, 0, 64, 9, 4);
      ctx.fill();

      // Metallic rivets
      ctx.fillStyle = t.rivet;
      [10, 24, 40, 54].forEach((rx) => {
        ctx.beginPath();
        ctx.arc(rx, 16, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  });

  // 3. Smooth Metallic Ladder (32x32)
  makeHDCanvas(scene, 'ladder_tile', 32, 32, (ctx) => {
    const railG = ctx.createLinearGradient(4, 0, 10, 0);
    railG.addColorStop(0, '#cbd5e1');
    railG.addColorStop(1, '#64748b');
    ctx.fillStyle = railG;
    rRect(ctx, 4, 0, 5, 32, 2);
    ctx.fill();
    rRect(ctx, 23, 0, 5, 32, 2);
    ctx.fill();

    [6, 17, 27].forEach((ry) => {
      const rungG = ctx.createLinearGradient(0, ry, 0, ry + 4);
      rungG.addColorStop(0, '#fde047');
      rungG.addColorStop(1, '#d97706');
      ctx.fillStyle = rungG;
      rRect(ctx, 6, ry, 20, 4, 2);
      ctx.fill();
    });
  });

  // 4. HD Interactive Objects (44x44 with glossy shading)
  const makeCardIcon = (key, bg1, bg2, drawInner) => {
    makeHDCanvas(scene, key, 44, 44, (ctx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(22, 41, 15, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      drawInner(ctx, bg1, bg2);
    });
  };

  makeCardIcon('obj_terminal', '#38bdf8', '#0369a1', (ctx) => {
    const body = ctx.createLinearGradient(0, 6, 0, 38);
    body.addColorStop(0, '#475569');
    body.addColorStop(1, '#1e293b');
    ctx.fillStyle = body;
    rRect(ctx, 5, 6, 34, 26, 6);
    ctx.fill();
    const scr = ctx.createLinearGradient(0, 9, 0, 27);
    scr.addColorStop(0, '#065f46');
    scr.addColorStop(1, '#022c22');
    ctx.fillStyle = scr;
    rRect(ctx, 9, 10, 26, 17, 4);
    ctx.fill();
    ctx.fillStyle = '#34d399';
    rRect(ctx, 12, 13, 16, 2.5, 1);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    rRect(ctx, 12, 18, 20, 2.5, 1);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    rRect(ctx, 16, 32, 12, 5, 2);
    ctx.fill();
    rRect(ctx, 9, 36, 26, 5, 3);
    ctx.fill();
  });

  makeCardIcon('obj_welding_machine', '#ef4444', '#991b1b', (ctx, c1, c2) => {
    const g = ctx.createLinearGradient(0, 8, 0, 40);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    rRect(ctx, 6, 9, 32, 29, 7);
    ctx.fill();
    drawGloss(ctx, 6, 9, 32, 29, 7, 0.25);
    ctx.fillStyle = '#0f172a';
    rRect(ctx, 10, 13, 24, 9, 3);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(16, 17.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(27, 17.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    rRect(ctx, 31, 4, 5, 10, 2);
    ctx.fill();
  });

  makeCardIcon('obj_drawing_table', '#3b82f6', '#1d4ed8', (ctx) => {
    ctx.fillStyle = '#78350f';
    rRect(ctx, 7, 18, 5, 22, 2);
    ctx.fill();
    rRect(ctx, 32, 18, 5, 22, 2);
    ctx.fill();
    ctx.fillStyle = '#b45309';
    rRect(ctx, 3, 14, 38, 7, 3);
    ctx.fill();
    const bp = ctx.createLinearGradient(0, 6, 0, 17);
    bp.addColorStop(0, '#3b82f6');
    bp.addColorStop(1, '#1e40af');
    ctx.fillStyle = bp;
    rRect(ctx, 7, 6, 30, 11, 3);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(10, 8.5, 24, 6);
  });

  makeCardIcon('obj_steel_beam', '#94a3b8', '#475569', (ctx) => {
    const g = ctx.createLinearGradient(0, 12, 0, 38);
    g.addColorStop(0, '#cbd5e1');
    g.addColorStop(1, '#475569');
    ctx.fillStyle = g;
    rRect(ctx, 4, 13, 36, 6, 2);
    ctx.fill();
    rRect(ctx, 18, 17, 8, 16, 2);
    ctx.fill();
    rRect(ctx, 4, 32, 36, 6, 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(9, 16, 2, 0, Math.PI * 2);
    ctx.arc(35, 16, 2, 0, Math.PI * 2);
    ctx.fill();
  });

  makeCardIcon('obj_gift_box', '#ef4444', '#b91c1c', (ctx, c1, c2) => {
    const g = ctx.createLinearGradient(0, 12, 0, 40);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    rRect(ctx, 7, 14, 30, 25, 6);
    ctx.fill();
    rRect(ctx, 5, 10, 34, 7, 4);
    ctx.fill();
    drawGloss(ctx, 7, 14, 30, 25, 6, 0.24);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(19.5, 10, 5, 29);
    ctx.fillRect(7, 24, 30, 5);
    ctx.beginPath();
    ctx.arc(17, 7, 4, 0, Math.PI * 2);
    ctx.arc(27, 7, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  makeCardIcon('obj_bolt_bin', '#64748b', '#334155', (ctx) => {
    const g = ctx.createLinearGradient(0, 14, 0, 39);
    g.addColorStop(0, '#64748b');
    g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g;
    rRect(ctx, 6, 15, 32, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    rRect(ctx, 11, 8, 6, 9, 2);
    ctx.fill();
    rRect(ctx, 27, 9, 6, 8, 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    rRect(ctx, 19, 6, 6, 11, 2);
    ctx.fill();
  });

  makeCardIcon('obj_crane_hook', '#fbbf24', '#b45309', (ctx) => {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(20, 0, 4, 14);
    const g = ctx.createLinearGradient(0, 12, 0, 26);
    g.addColorStop(0, '#fde047');
    g.addColorStop(1, '#d97706');
    ctx.fillStyle = g;
    rRect(ctx, 11, 12, 22, 12, 5);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(22, 31, 7, -0.3 * Math.PI, 1.15 * Math.PI);
    ctx.stroke();
  });

  makeCardIcon('obj_gusset_plate', '#64748b', '#334155', (ctx) => {
    const g = ctx.createLinearGradient(6, 6, 38, 38);
    g.addColorStop(0, '#94a3b8');
    g.addColorStop(1, '#334155');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(8, 37);
    ctx.lineTo(38, 37);
    ctx.lineTo(8, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    [[14, 31], [24, 31], [14, 21]].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  makeCardIcon('obj_blueprint_rack', '#b45309', '#78350f', (ctx) => {
    ctx.fillStyle = '#78350f';
    rRect(ctx, 7, 10, 30, 29, 5);
    ctx.fill();
    ['#38bdf8', '#60a5fa', '#fbbf24'].forEach((col, i) => {
      ctx.fillStyle = col;
      rRect(ctx, 11 + i * 8, 13, 6, 22, 3);
      ctx.fill();
    });
  });

  makeCardIcon('obj_coffee_mug', '#ffffff', '#cbd5e1', (ctx) => {
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(32, 26, 5.5, -0.5 * Math.PI, 0.5 * Math.PI);
    ctx.stroke();
    const g = ctx.createLinearGradient(10, 16, 30, 38);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = g;
    rRect(ctx, 10, 16, 21, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#78350f';
    rRect(ctx, 12, 16, 17, 5, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(226,232,240,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, 12);
    ctx.quadraticCurveTo(14, 8, 17, 5);
    ctx.moveTo(24, 12);
    ctx.quadraticCurveTo(22, 8, 25, 5);
    ctx.stroke();
  });

  makeCardIcon('obj_snow_pile', '#ffffff', '#bae6fd', (ctx) => {
    const g = ctx.createRadialGradient(22, 22, 4, 22, 28, 18);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#bae6fd');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(14, 31, 9, 0, Math.PI * 2);
    ctx.arc(30, 31, 9, 0, Math.PI * 2);
    ctx.arc(22, 23, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    rRect(ctx, 18, 25, 8, 8, 2);
    ctx.fill();
  });

  makeCardIcon('obj_christmas_tree', '#22c55e', '#14532d', (ctx) => {
    ctx.fillStyle = '#78350f';
    rRect(ctx, 18, 33, 8, 8, 2);
    ctx.fill();
    const g = ctx.createLinearGradient(0, 8, 0, 34);
    g.addColorStop(0, '#22c55e');
    g.addColorStop(1, '#14532d');
    ctx.fillStyle = g;
    [[22, 9, 13], [22, 16, 17], [22, 23, 21]].forEach(([cx, ty, hw]) => {
      ctx.beginPath();
      ctx.moveTo(cx, ty);
      ctx.lineTo(cx + hw * 0.8, ty + 13);
      ctx.lineTo(cx - hw * 0.8, ty + 13);
      ctx.closePath();
      ctx.fill();
    });
    // Star & Ornaments
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(22, 7, 4, 0, Math.PI * 2);
    ctx.fill();
    [['#ef4444', 17, 20], ['#38bdf8', 26, 25], ['#fbbf24', 19, 30]].forEach(([c, ox, oy]) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(ox, oy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // 5. Mario-Run-Style Golden Star-Bolt Coin (26x26)
  makeHDCanvas(scene, 'collectible_steel', 26, 26, (ctx) => {
    const g = ctx.createRadialGradient(10, 9, 2, 13, 13, 12);
    g.addColorStop(0, '#fef9c3');
    g.addColorStop(0.6, '#fbbf24');
    g.addColorStop(1, '#b45309');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(13, 13, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#92400e';
    rRect(ctx, 11, 7, 4, 12, 2);
    ctx.fill();
  });

  // 6. Glowing Blueprint Fragment Orb (40x40)
  makeHDCanvas(scene, 'blueprint_fragment', 40, 40, (ctx) => {
    const halo = ctx.createRadialGradient(20, 20, 4, 20, 20, 20);
    halo.addColorStop(0, 'rgba(56,189,248,0.55)');
    halo.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(20, 20, 20, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createLinearGradient(6, 6, 34, 34);
    g.addColorStop(0, '#38bdf8');
    g.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = g;
    rRect(ctx, 7, 7, 26, 26, 7);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, 14);
    ctx.lineTo(27, 14);
    ctx.moveTo(13, 20);
    ctx.lineTo(22, 20);
    ctx.moveTo(13, 26);
    ctx.lineTo(27, 26);
    ctx.stroke();
  });

  // 7. Candy-Cane Jump Spring Pad (38x22)
  makeHDCanvas(scene, 'spring_pad', 38, 22, (ctx) => {
    ctx.fillStyle = '#475569';
    rRect(ctx, 4, 15, 30, 7, 3);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(10, 9, 18, 6);
    const top = ctx.createLinearGradient(0, 0, 38, 0);
    top.addColorStop(0, '#ef4444');
    top.addColorStop(0.5, '#ffffff');
    top.addColorStop(1, '#ef4444');
    ctx.fillStyle = top;
    rRect(ctx, 2, 2, 34, 9, 4);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  // 8. Checkpoint Flagpole (32x56)
  makeHDCanvas(scene, 'checkpoint_flag', 32, 56, (ctx) => {
    ctx.fillStyle = '#e2e8f0';
    rRect(ctx, 5, 6, 4, 48, 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(7, 6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    const flag = ctx.createLinearGradient(9, 8, 30, 24);
    flag.addColorStop(0, '#ef4444');
    flag.addColorStop(1, '#b91c1c');
    ctx.fillStyle = flag;
    ctx.beginPath();
    ctx.moveTo(9, 9);
    ctx.lineTo(30, 16);
    ctx.lineTo(9, 24);
    ctx.closePath();
    ctx.fill();
  });

  // 9. Hazards & Moving Platforms
  makeHDCanvas(scene, 'hazard_spark', 32, 22, (ctx) => {
    const g = ctx.createRadialGradient(16, 14, 2, 16, 14, 16);
    g.addColorStop(0, '#fef08a');
    g.addColorStop(0.5, '#f97316');
    g.addColorStop(1, '#dc2626');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(2, 22);
    ctx.lineTo(9, 6);
    ctx.lineTo(14, 15);
    ctx.lineTo(18, 2);
    ctx.lineTo(23, 14);
    ctx.lineTo(28, 7);
    ctx.lineTo(31, 22);
    ctx.closePath();
    ctx.fill();
  });

  makeHDCanvas(scene, 'hazard_drone', 34, 28, (ctx) => {
    const g = ctx.createLinearGradient(0, 4, 0, 24);
    g.addColorStop(0, '#475569');
    g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g;
    rRect(ctx, 4, 6, 26, 16, 8);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(17, 14, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(17, 14, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    rRect(ctx, 1, 10, 4, 8, 2);
    ctx.fill();
    rRect(ctx, 29, 10, 4, 8, 2);
    ctx.fill();
  });

  makeHDCanvas(scene, 'plat_moving', 100, 22, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 22);
    g.addColorStop(0, '#fde047');
    g.addColorStop(0.35, '#d97706');
    g.addColorStop(1, '#78350f');
    ctx.fillStyle = g;
    rRect(ctx, 0, 0, 100, 22, 6);
    ctx.fill();
    drawGloss(ctx, 0, 0, 100, 22, 6, 0.25);
    ctx.fillStyle = '#1e293b';
    [12, 32, 52, 72, 88].forEach((rx) => {
      ctx.beginPath();
      ctx.arc(rx, 13, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // 10. Glossy Powerup Orbs (30x30)
  const makePowerOrb = (key, c1, c2, sym) => {
    makeHDCanvas(scene, key, 30, 30, (ctx) => {
      const g = ctx.createRadialGradient(11, 10, 3, 15, 15, 14);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(15, 15, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sym, 15, 16);
    });
  };

  makePowerOrb('power_jump', '#3b82f6', '#1e3a8a', '▲');
  makePowerOrb('power_speed', '#f97316', '#9a3412', '⚡');
  makePowerOrb('power_shield', '#14b8a6', '#0f766e', '✚');

  // 11. Register custom uploaded assets if provided in R&D Asset Manager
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
