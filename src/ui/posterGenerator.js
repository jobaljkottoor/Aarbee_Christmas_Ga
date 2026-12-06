import { INVITATION_CONFIG } from '../core/config.js';
import { RunTimer } from '../core/runTimer.js';

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawPixelSantaScaled(ctx, originX, originY, scale) {
  const s = (x, y, w, h, col) => px(ctx, originX + x * scale, originY + y * scale, w * scale, h * scale, col);
  // Hat
  s(10, 2, 14, 4, '#dc2626');
  s(24, 4, 4, 4, '#dc2626');
  s(26, 6, 4, 4, '#ffffff');
  s(8, 6, 18, 4, '#f8fafc');
  // Face
  s(10, 10, 14, 8, '#fed7aa');
  s(13, 12, 2, 3, '#0f172a');
  s(19, 12, 2, 3, '#0f172a');
  s(11, 15, 2, 2, '#fb7185');
  s(21, 15, 2, 2, '#fb7185');
  // Beard
  s(8, 16, 18, 6, '#ffffff');
  s(10, 22, 14, 4, '#f1f5f9');
  s(14, 26, 6, 2, '#e2e8f0');
  // Coat & Belt
  s(6, 22, 22, 12, '#dc2626');
  s(15, 22, 4, 12, '#ffffff');
  s(6, 30, 22, 3, '#1e293b');
  s(14, 29, 6, 5, '#fbbf24');
  // Arms
  s(2, 23, 4, 7, '#dc2626');
  s(2, 29, 4, 4, '#ffffff');
  s(28, 23, 4, 7, '#dc2626');
  s(28, 29, 4, 4, '#ffffff');
  // Boots
  s(8, 34, 7, 8, '#0f172a');
  s(19, 34, 7, 8, '#0f172a');
  s(7, 40, 8, 2, '#475569');
  s(19, 40, 8, 2, '#475569');
}

function drawPixelAarbeeHqScaled(ctx, originX, originY, scale) {
  const s = (x, y, w, h, col) => px(ctx, originX + x * scale, originY + y * scale, w * scale, h * scale, col);
  s(12, 34, 152, 154, '#1e293b');
  s(18, 40, 140, 148, '#0f172a');
  s(6, 24, 164, 12, '#334155');
  s(6, 20, 164, 6, '#f8fafc');
  s(84, 4, 8, 16, '#fbbf24');
  s(82, 2, 12, 4, '#ef4444');
  // Marquee
  s(20, 44, 136, 28, '#1d4ed8');
  s(22, 46, 132, 24, '#0b1426');
  s(20, 44, 136, 2, '#fbbf24');
  s(20, 70, 136, 2, '#fbbf24');
  const lights = ['#ef4444', '#22c55e', '#fbbf24', '#38bdf8'];
  for (let lx = 26, i = 0; lx < 150; lx += 12, i++) {
    s(lx, 74, 4, 4, lights[i % 4]);
  }
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const wx = 28 + c * 32;
      const wy = 86 + r * 28;
      s(wx, wy, 22, 18, '#38bdf8');
      s(wx + 2, wy + 2, 18, 14, '#fef08a');
      s(wx + 10, wy, 2, 18, '#1e293b');
    }
  }
  s(62, 142, 52, 46, '#b45309');
  s(66, 146, 44, 42, '#fbbf24');
  s(70, 150, 17, 38, '#1e3a8a');
  s(89, 150, 17, 38, '#1e3a8a');
  s(84, 158, 8, 8, '#16a34a');
  s(86, 160, 4, 4, '#ef4444');
}

function drawPixelTreeScaled(ctx, originX, originY, scale) {
  const s = (x, y, w, h, col) => px(ctx, originX + x * scale, originY + y * scale, w * scale, h * scale, col);
  s(15, 2, 6, 5, '#f5c542');
  s(11, 8, 14, 7, '#185a37');
  s(7, 15, 22, 7, '#217a4b');
  s(4, 22, 28, 7, '#185a37');
  s(14, 29, 8, 6, '#78350f');
}

function fitText(ctx, text, maxWidth, startSize, minSize, fontTemplate) {
  let size = startSize;
  while (size > minSize) {
    ctx.font = fontTemplate(size);
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.font = fontTemplate(size);
  return size;
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function renderInvitationPosterCanvas({
  canvas,
  nickname = 'Christmas Champion',
  totalTimeMs = 0,
  xp = 0,
  unlockCode = '',
  size = 'portrait', // 'portrait' (1080x1350) | 'square' (1080x1080)
}) {
  const width = 1080;
  const height = size === 'square' ? 1080 : 1350;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Background Gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#071126');
  grad.addColorStop(0.55, '#132654');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Blueprint Grid Overlay
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Outer Gold Border
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, width - 48, height - 48);
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 40, width - 80, height - 80);

  // Twinkling String Lights Top
  const bulbCols = ['#fb7185', '#4ade80', '#fde047', '#60a5fa'];
  for (let x = 72, i = 0; x <= width - 72; x += 48, i++) {
    ctx.fillStyle = bulbCols[i % 4];
    ctx.fillRect(x - 6, 48, 12, 18);
  }

  // Stars & Snow Dots
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(255,255,255,0.6)';
    const sx = (i * 211 + 60) % (width - 120) + 60;
    const sy = (i * 97 + 80) % (height * 0.55);
    ctx.fillRect(sx, sy, 4, 4);
  }

  // Branding Area Header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bae6fd';
  ctx.font = 'bold 22px "Press Start 2P", monospace';
  ctx.fillText(INVITATION_CONFIG.companyName.toUpperCase(), width / 2, 114);

  // MERRY CHRISTMAS! & MISSION COMPLETED!
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 46px "Press Start 2P", monospace';
  ctx.fillText('MERRY CHRISTMAS!', width / 2, 188);

  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 24px "Press Start 2P", monospace';
  ctx.fillText('★ MISSION COMPLETED! ★', width / 2, 240);

  // Auto-shrink Player Name
  ctx.fillStyle = '#ffffff';
  fitText(ctx, String(nickname).toUpperCase(), width - 160, 38, 18, (sz) => `bold ${sz}px "Press Start 2P", monospace`);
  ctx.fillText(String(nickname).toUpperCase(), width / 2, 308);

  // Run Stats Pill
  const timeText = totalTimeMs > 0 ? RunTimer.formatMs(totalTimeMs) : 'COMPLETED';
  ctx.fillStyle = 'rgba(9, 19, 43, 0.88)';
  ctx.fillRect(140, 336, width - 280, 62);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.strokeRect(140, 336, width - 280, 62);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`TIME: ${timeText}   |   XP: ${xp}   |   CODE: ${unlockCode || 'VERIFIED'}`, width / 2, 376);

  // Pixel Scene Block: Santa in front of Aarbee Structures + Snow Ground
  const sceneY = size === 'square' ? 430 : 460;
  const groundY = sceneY + 330;
  px(ctx, 72, groundY, width - 144, 34, '#f8fafc');
  px(ctx, 72, groundY + 26, width - 144, 16, '#bae6fd');

  drawPixelTreeScaled(ctx, 110, groundY - 175, 5);
  drawPixelTreeScaled(ctx, width - 290, groundY - 175, 5);
  drawPixelAarbeeHqScaled(ctx, width / 2 - 40, groundY - 338, 1.8);
  drawPixelSantaScaled(ctx, width / 2 - 220, groundY - 176, 4);

  // Aarbee marquee label on HQ
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('AARBEE', width / 2 + 118, groundY - 236);

  // Invitation Details Box
  const boxY = groundY + 66;
  const boxH = height - boxY - 66;
  const isSquare = size === 'square';
  ctx.fillStyle = 'rgba(9, 19, 43, 0.92)';
  ctx.fillRect(80, boxY, width - 160, boxH);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  ctx.strokeRect(80, boxY, width - 160, boxH);

  ctx.fillStyle = '#fde047';
  fitText(
    ctx,
    INVITATION_CONFIG.eventName,
    width - 220,
    isSquare ? 22 : 26,
    15,
    (sz) => `bold ${sz}px Inter, system-ui, sans-serif`
  );
  ctx.fillText(INVITATION_CONFIG.eventName, width / 2, boxY + (isSquare ? 36 : 50));

  ctx.fillStyle = '#f8fafc';
  ctx.font = `600 ${isSquare ? 18 : 21}px Inter, system-ui, sans-serif`;
  const details = [
    `Date: ${INVITATION_CONFIG.eventDate}  •  ${INVITATION_CONFIG.eventTime}`,
    INVITATION_CONFIG.secretSantaTask,
    `Venue: ${INVITATION_CONFIG.venue}`,
    INVITATION_CONFIG.rsvp,
  ].filter(Boolean);
  let curY = boxY + (isSquare ? 72 : 94);
  const lineStep = isSquare ? 24 : 32;
  for (let idx = 0; idx < details.length; idx++) {
    const d = details[idx];
    ctx.fillStyle = idx === 1 ? '#86efac' : '#f8fafc';
    const wrapped = wrapLines(ctx, d, width - 220);
    for (const line of wrapped) {
      if (curY > boxY + boxH - 14) break;
      ctx.fillText(line, width / 2, curY);
      curY += lineStep;
    }
    curY += isSquare ? 2 : 6;
  }

  return canvas;
}
