import '../styles/tokens.css';
import '../styles/game.css';

import { apiClient } from '../core/api.js';
import { INVITATION_CONFIG } from '../core/config.js';
import { audioEngine } from '../core/audioEngine.js';
import { escapeHtml } from '../core/utils.js';
import { showToast } from './components.js';
import { renderInvitationPosterCanvas } from './posterGenerator.js';
import { startSnowfall } from './snowfall.js';

const rootEl = document.getElementById('app');

function renderLightsBar() {
  const colors = ['red', 'green', 'gold', 'blue'];
  const bulbs = Array.from({ length: 24 }, (_, i) => `<span class="xmas-bulb ${colors[i % 4]}"></span>`).join('');
  return `<div class="xmas-lights-bar" aria-hidden="true">${bulbs}</div>`;
}

function mountPosterPage() {
  const params = new URLSearchParams(window.location.search);
  const initialCode = (params.get('code') || '').toUpperCase();

  rootEl.innerHTML = `
    <div class="game-shell">
      <canvas class="snowfall-canvas" id="ssh-snow-canvas"></canvas>
      ${renderLightsBar()}
      <header class="game-topbar">
        <div class="game-brand">
          <div class="game-brand-badge">🎁</div>
          <div>
            <div class="game-brand-title">AARBEE CHRISTMAS POSTER</div>
            <div class="game-brand-sub">Enter Your Personal Santa Unlock Code</div>
          </div>
        </div>
        <div class="game-topbar-actions">
          <a class="pixel-btn pixel-btn-sm pixel-btn-green" href="./index.html">🎮 Play Game</a>
          <a class="pixel-btn pixel-btn-sm pixel-btn-gold" href="./leaderboard.html">🏆 Leaderboard</a>
        </div>
      </header>

      <main class="game-main" id="poster-main">
        <section class="pixel-panel" style="max-width:640px;margin:18px auto;text-align:center;" id="poster-lock-card">
          <div style="font-size:52px;margin-bottom:8px;">🎅🔒🎁</div>
          <h1 class="pixel-heading" style="font-size:18px;">UNLOCK YOUR CHRISTMAS INVITATION</h1>
          <p style="font-size:15px;color:#dbeafe;line-height:1.6;">
            Complete all 5 stages of <strong>Santa's Christmas Run</strong> to earn a single-use <code>SANTA-XXXX-XXXX</code> code and reveal the official Aarbee Structures Christmas Invitation!
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin:18px 0;">
            <input type="text" class="retro-input" id="unlock-code-input" value="${escapeHtml(initialCode)}"
              placeholder="SANTA-XXXX-XXXX" maxlength="20"
              style="max-width:300px;text-align:center;font-family:'Press Start 2P',monospace;font-size:14px;text-transform:uppercase;" />
            <button type="button" class="pixel-btn pixel-btn-gold" id="unlock-submit-btn">🔓 Unlock Poster</button>
          </div>
          <div id="unlock-feedback" style="font-size:14px;"></div>
        </section>

        <section class="pixel-panel" id="poster-reveal-card" style="display:none;max-width:860px;margin:14px auto;text-align:center;"></section>
      </main>

      <footer class="game-footer">
        <div><strong>${escapeHtml(INVITATION_CONFIG.companyName)}</strong> • Official Holiday Campaign</div>
        <div><a class="studio-discreet-link" href="./index.html">Back to Game</a></div>
      </footer>
    </div>
  `;

  startSnowfall(rootEl.querySelector('#ssh-snow-canvas'), false);

  const lockCard = rootEl.querySelector('#poster-lock-card');
  const revealCard = rootEl.querySelector('#poster-reveal-card');
  const inputEl = rootEl.querySelector('#unlock-code-input');
  const btnEl = rootEl.querySelector('#unlock-submit-btn');
  const fbEl = rootEl.querySelector('#unlock-feedback');

  let posterSize = 'portrait';
  let unlockedData = null;

  function renderPosterCanvasView() {
    if (!unlockedData) return;
    const hasCustomPoster = Boolean(INVITATION_CONFIG.officialPosterUrl);
    revealCard.innerHTML = `
      <div class="hero-badge">🎉 POSTER UNLOCKED!</div>
      <h2 class="pixel-heading" style="font-size:18px;margin-top:8px;">MERRY CHRISTMAS, ${escapeHtml(unlockedData.nickname)}!</h2>
      <p style="color:#dbeafe;margin-bottom:12px;">
        Code <code>${escapeHtml(unlockedData.code)}</code> verified &amp; redeemed. Save or share your personalized Aarbee Structures invitation below!
      </p>
      ${
        !hasCustomPoster
          ? `<div style="display:flex;justify-content:center;gap:8px;margin-bottom:12px;">
              <button type="button" class="pixel-btn pixel-btn-sm ${posterSize === 'portrait' ? 'pixel-btn-gold' : ''}" id="sz-portrait">1080×1350 Portrait</button>
              <button type="button" class="pixel-btn pixel-btn-sm ${posterSize === 'square' ? 'pixel-btn-gold' : ''}" id="sz-square">1080×1080 Square</button>
            </div>
            <canvas id="official-poster-canvas" style="width:100%;max-width:480px;height:auto;border:4px solid #fbbf24;border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,0.5);"></canvas>`
          : `<img src="${escapeHtml(INVITATION_CONFIG.officialPosterUrl)}" alt="Official Aarbee Christmas Invitation Poster" style="width:100%;max-width:540px;border:4px solid #fbbf24;border-radius:12px;" />`
      }
      <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px;">
        <button type="button" class="pixel-btn pixel-btn-green" id="poster-download-btn">⬇ Download Poster (PNG)</button>
        <button type="button" class="pixel-btn pixel-btn-gold" id="poster-share-btn">📤 Share</button>
        <button type="button" class="pixel-btn" id="poster-print-btn">🖨 Print</button>
        <a class="pixel-btn pixel-btn-red" href="./leaderboard.html">🏆 Leaderboard</a>
      </div>
    `;

    const canvas = revealCard.querySelector('#official-poster-canvas');
    if (canvas) {
      renderInvitationPosterCanvas({
        canvas,
        nickname: unlockedData.nickname || 'Christmas Champion',
        totalTimeMs: unlockedData.totalTimeMs || 0,
        xp: unlockedData.xp || 0,
        unlockCode: unlockedData.code || '',
        size: posterSize,
      });
    }

    revealCard.querySelector('#sz-portrait')?.addEventListener('click', () => {
      posterSize = 'portrait';
      renderPosterCanvasView();
    });
    revealCard.querySelector('#sz-square')?.addEventListener('click', () => {
      posterSize = 'square';
      renderPosterCanvasView();
    });

    const downloadPoster = () => {
      if (canvas) {
        const url = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = `Aarbee-Christmas-${(unlockedData.nickname || 'Champion').replace(/\W+/g, '_')}.png`;
        a.click();
        showToast('Poster downloaded!', 'success');
      } else if (INVITATION_CONFIG.officialPosterUrl) {
        const a = document.createElement('a');
        a.href = INVITATION_CONFIG.officialPosterUrl;
        a.download = 'Aarbee-Christmas-Invitation.png';
        a.click();
      }
    };

    revealCard.querySelector('#poster-download-btn')?.addEventListener('click', downloadPoster);
    revealCard.querySelector('#poster-print-btn')?.addEventListener('click', () => window.print());
    revealCard.querySelector('#poster-share-btn')?.addEventListener('click', async () => {
      const shareText = `Ho Ho Ho! I helped Santa reach ${INVITATION_CONFIG.companyName} in Santa's Christmas Run! 🎄🎁`;
      try {
        if (navigator.share && canvas) {
          const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
          const file = blob ? new File([blob], 'aarbee-christmas-poster.png', { type: 'image/png' }) : null;
          if (file && navigator.canShare?.({ files: [file] })) {
            await navigator.share({ title: INVITATION_CONFIG.eventName, text: shareText, files: [file] });
            return;
          }
          await navigator.share({ title: INVITATION_CONFIG.eventName, text: shareText, url: window.location.origin });
          return;
        }
      } catch {
        // user cancelled or unsupported -> fallback below
      }
      downloadPoster();
      try {
        await navigator.clipboard.writeText(shareText);
        showToast('Poster downloaded & invitation message copied!', 'success');
      } catch {
        showToast('Poster downloaded! Ready to share.', 'success');
      }
    });
  }

  async function tryUnlock() {
    const code = inputEl.value.trim().toUpperCase();
    if (!code) {
      fbEl.innerHTML = `<span style="color:#fda4af;">Please enter your SANTA-XXXX-XXXX code first.</span>`;
      return;
    }
    btnEl.disabled = true;
    fbEl.innerHTML = `<span style="color:#93c5fd;">Validating unlock code...</span>`;

    const res = await apiClient.validateUnlockCode(code);
    btnEl.disabled = false;

    if (!res.ok) {
      audioEngine.playSfx('error');
      fbEl.innerHTML = `<span style="color:#fda4af;">${escapeHtml(res.error || 'Invalid or already used code.')}</span>`;
      return;
    }

    audioEngine.playSfx('celebration');
    unlockedData = res;
    lockCard.style.display = 'none';
    revealCard.style.display = 'block';
    renderPosterCanvasView();
  }

  btnEl.addEventListener('click', tryUnlock);
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') tryUnlock();
  });
}

mountPosterPage();
