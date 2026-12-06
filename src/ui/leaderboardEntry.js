import '../styles/tokens.css';
import '../styles/game.css';
import '../styles/leaderboard.css';

import { apiClient } from '../core/api.js';
import {
  isLeaderboardUnlocked,
  lockLeaderboard,
  verifyLeaderboardCredentials,
} from '../core/leaderboardAuth.js';
import { playerStore } from '../core/playerStore.js';
import { RunTimer } from '../core/runTimer.js';
import { escapeHtml, formatDate } from '../core/utils.js';
import { startSnowfall } from './snowfall.js';

const rootEl = document.getElementById('app');

function renderLightsBar() {
  const colors = ['red', 'green', 'gold', 'blue'];
  const bulbs = Array.from({ length: 24 }, (_, i) => `<span class="xmas-bulb ${colors[i % 4]}"></span>`).join('');
  return `<div class="xmas-lights-bar" aria-hidden="true">${bulbs}</div>`;
}

function renderGateShell(errorMsg = '') {
  rootEl.innerHTML = `
    <div class="game-shell">
      <canvas class="snowfall-canvas" id="ssh-snow-canvas"></canvas>
      ${renderLightsBar()}
      <header class="game-topbar">
        <div class="game-brand">
          <div class="game-brand-badge">🔐</div>
          <div>
            <div class="game-brand-title">SECRET CHRISTMAS STANDINGS</div>
            <div class="game-brand-sub">Easter-Egg Access Only • Encrypted Verification</div>
          </div>
        </div>
        <div class="game-topbar-actions">
          <a class="pixel-btn pixel-btn-sm pixel-btn-green" href="./index.html">🎮 Back to Game</a>
        </div>
      </header>

      <main class="game-main">
        <section class="pixel-panel" style="max-width:480px;margin:28px auto;text-align:center;">
          <div style="font-size:44px;margin-bottom:8px;">🎅🗝️🔒</div>
          <h1 class="pixel-heading" style="font-size:16px;">ENTER SECRET LEADERBOARD KEY</h1>
          <p style="font-size:13.5px;color:#bfd7f2;line-height:1.55;margin-bottom:16px;">
            You discovered the hidden leaderboard! Enter your <strong>Special Key Code</strong> and the <strong>Common Password</strong> to view the Google Sheets standings.
          </p>
          <div style="text-align:left;display:flex;flex-direction:column;gap:12px;">
            <label style="font-size:12.5px;color:#fde047;font-weight:700;">
              Special Key Code
              <input type="text" class="retro-input" id="lb-key-input" placeholder="e.g. AARBEE-..." autocomplete="off" style="text-transform:uppercase;" />
            </label>
            <label style="font-size:12.5px;color:#fde047;font-weight:700;">
              Common Password
              <input type="password" class="retro-input" id="lb-pass-input" placeholder="Enter common password..." autocomplete="off" />
            </label>
          </div>
          <button type="button" class="pixel-btn pixel-btn-gold" id="lb-unlock-btn" style="margin-top:16px;width:100%;">
            🔓 Unlock Leaderboard
          </button>
          ${errorMsg ? `<p style="color:#fda4af;margin-top:12px;font-size:13px;">${escapeHtml(errorMsg)}</p>` : ''}
        </section>
      </main>
    </div>
  `;

  startSnowfall(rootEl.querySelector('#ssh-snow-canvas'), false);
  const keyInput = rootEl.querySelector('#lb-key-input');
  const passInput = rootEl.querySelector('#lb-pass-input');
  const unlockBtn = rootEl.querySelector('#lb-unlock-btn');
  setTimeout(() => keyInput?.focus(), 40);

  const attemptUnlock = async () => {
    unlockBtn.disabled = true;
    const res = await verifyLeaderboardCredentials(keyInput?.value, passInput?.value);
    if (!res.ok) {
      renderGateShell(res.error);
      return;
    }
    await mountUnlockedLeaderboard();
  };

  unlockBtn?.addEventListener('click', attemptUnlock);
  [keyInput, passInput].forEach((el) => {
    el?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') attemptUnlock();
    });
  });
}

async function mountUnlockedLeaderboard() {
  const activePlayer = playerStore.getActivePlayer();

  rootEl.innerHTML = `
    <div class="game-shell">
      <canvas class="snowfall-canvas" id="ssh-snow-canvas"></canvas>
      ${renderLightsBar()}
      <header class="game-topbar">
        <div class="game-brand">
          <div class="game-brand-badge">🏆</div>
          <div>
            <div class="game-brand-title">AARBEE CHRISTMAS LEADERBOARD</div>
            <div class="game-brand-sub">Fastest Completion Time • Secondary: Highest XP</div>
          </div>
        </div>
        <div class="game-topbar-actions">
          <a class="pixel-btn pixel-btn-sm pixel-btn-green" href="./index.html">🎮 Play Game</a>
          <a class="pixel-btn pixel-btn-sm pixel-btn-gold" href="./poster.html">🎁 Unlock Poster</a>
          <button type="button" class="pixel-btn pixel-btn-sm" id="lb-refresh-btn">↻ Refresh</button>
          <button type="button" class="pixel-btn pixel-btn-sm pixel-btn-red" id="lb-lock-btn">🔒 Lock</button>
        </div>
      </header>

      <main class="game-main">
        <section class="pixel-panel" id="lb-content">
          <div style="text-align:center;padding:30px;">
            <p class="retro-text">Loading shared leaderboard...</p>
          </div>
        </section>
      </main>

      <footer class="game-footer">
        <div><strong>Santa's Christmas Run</strong> • Protected Google Sheets Standings</div>
        <div><a class="studio-discreet-link" href="./admin.html">Admin</a></div>
      </footer>
    </div>
  `;

  startSnowfall(rootEl.querySelector('#ssh-snow-canvas'), false);
  const contentEl = rootEl.querySelector('#lb-content');
  const refreshBtn = rootEl.querySelector('#lb-refresh-btn');
  const lockBtn = rootEl.querySelector('#lb-lock-btn');

  lockBtn?.addEventListener('click', () => {
    lockLeaderboard();
    renderGateShell();
  });

  async function loadData() {
    refreshBtn.disabled = true;
    contentEl.innerHTML = `<div style="text-align:center;padding:28px;"><p class="retro-text">Fetching latest rankings...</p></div>`;

    const res = await apiClient.getLeaderboard(20);
    refreshBtn.disabled = false;

    if (res.unconfigured) {
      contentEl.innerHTML = `
        <div class="pixel-panel-dark" style="text-align:center;padding:24px;">
          <h2 class="pixel-heading" style="font-size:16px;">📡 SHARED LEADERBOARD NOT YET CONNECTED</h2>
          <p style="color:#dbeafe;max-width:620px;margin:10px auto;line-height:1.6;">
            To enable the live company-wide leaderboard across all employees, deploy the free Google Apps Script backend
            in <code>backend/apps-script/</code> and paste its Web App URL into <code>src/core/config.js</code>.
          </p>
          <p style="font-size:13px;color:#93c5fd;">
            No placeholder or fake demonstration records are shown here—only real verified runs appear once connected.
          </p>
          <div style="margin-top:16px;">
            <a class="pixel-btn pixel-btn-green" href="./index.html">← Back to Game</a>
          </div>
        </div>
      `;
      return;
    }

    if (!res.ok) {
      contentEl.innerHTML = `
        <div class="pixel-panel-dark" style="text-align:center;padding:24px;">
          <h2 class="pixel-heading" style="font-size:15px;">⚠️ COULD NOT LOAD LEADERBOARD</h2>
          <p style="color:#fda4af;">${escapeHtml(res.error || 'Backend unavailable.')}</p>
          <button type="button" class="pixel-btn pixel-btn-gold pixel-btn-sm" id="lb-retry-btn">Try Again</button>
        </div>
      `;
      contentEl.querySelector('#lb-retry-btn')?.addEventListener('click', loadData);
      return;
    }

    const entries = res.entries || [];
    if (entries.length === 0) {
      contentEl.innerHTML = `
        <div class="pixel-panel-dark" style="text-align:center;padding:28px;">
          <h2 class="pixel-heading" style="font-size:16px;">🎄 NO COMPLETED RUNS YET!</h2>
          <p style="color:#dbeafe;">Be the first employee to guide Santa to Aarbee Structures and claim Rank #1!</p>
          <a class="pixel-btn pixel-btn-red" href="./index.html" style="margin-top:10px;">▶ Start First Run</a>
        </div>
      `;
      return;
    }

    const isMe = (e) =>
      activePlayer &&
      (e.playerId === activePlayer.playerId ||
        e.nickname.toLowerCase() === activePlayer.nickname.toLowerCase());

    const myEntry = entries.find(isMe);
    const podiumOrder = [entries[1], entries[0], entries[2]].filter(Boolean);
    const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };

    contentEl.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;">
        <div>
          <h1 class="pixel-heading" style="font-size:18px;margin:0 0 4px;">🎅 TOP 20 CHAMPIONS</h1>
          <div style="font-size:13px;color:#93c5fd;">
            Total Verified Finishers: <strong style="color:#fde047;">${Number(res.totalEntries || entries.length)}</strong>
          </div>
        </div>
        ${
          myEntry
            ? `<span class="badge-pill gold">Your Best Rank: #${myEntry.rank} (${RunTimer.formatMs(myEntry.totalTimeMs)})</span>`
            : activePlayer
              ? `<span class="badge-pill">Playing as ${escapeHtml(activePlayer.nickname)} — complete Santa's Christmas Run to rank!</span>`
              : ''
        }
      </div>

      <div class="lb-podium">
        ${podiumOrder
          .map(
            (e) => `
          <div class="lb-podium-card rank-${e.rank} ${isMe(e) ? 'is-me' : ''}">
            <div class="lb-podium-medal">${medals[e.rank] || '🏅'}</div>
            <div style="font-size:11px;color:#cbd5e1;margin-bottom:4px;">RANK #${e.rank}</div>
            <div class="lb-podium-name">${escapeHtml(e.nickname)}</div>
            <div class="lb-podium-time">${RunTimer.formatMs(e.totalTimeMs)}</div>
            <div class="lb-podium-xp">⭐ ${Number(e.xp || 0)} XP</div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="lb-table-wrap">
        <table class="lb-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Player Name</th>
              <th>Completion Time</th>
              <th>XP Collected</th>
              <th>Completed</th>
            </tr>
          </thead>
          <tbody>
            ${entries
              .map(
                (e) => `
              <tr class="${isMe(e) ? 'is-me' : ''}">
                <td><strong>#${e.rank}</strong></td>
                <td>${escapeHtml(e.nickname)} ${isMe(e) ? '<span class="badge-pill gold">YOU</span>' : ''}</td>
                <td><code>${RunTimer.formatMs(e.totalTimeMs)}</code></td>
                <td>⭐ ${Number(e.xp || 0)} XP</td>
                <td>${escapeHtml(formatDate(e.completedAt))}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  refreshBtn.addEventListener('click', loadData);
  await loadData();
}

if (isLeaderboardUnlocked()) {
  mountUnlockedLeaderboard();
} else {
  renderGateShell();
}
