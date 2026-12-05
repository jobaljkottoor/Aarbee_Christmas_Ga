import '../styles/tokens.css';
import '../styles/game.css';
import '../styles/leaderboard.css';

import { apiClient, isBackendConfigured } from '../core/api.js';
import { RunTimer } from '../core/runTimer.js';
import { escapeHtml, formatDate } from '../core/utils.js';
import { showToast } from './components.js';
import { startSnowfall } from './snowfall.js';

const rootEl = document.getElementById('app');

function exportCsv(filename, rows) {
  if (!rows.length) {
    showToast('No rows to export.', 'info');
    return;
  }
  const headers = Object.keys(rows[0]);
  const escapeCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => escapeCell(r[h])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function mountAdmin() {
  let passkey = '';
  let cached = null;
  let searchQuery = '';

  rootEl.innerHTML = `
    <div class="game-shell">
      <canvas class="snowfall-canvas" id="ssh-snow-canvas"></canvas>
      <header class="game-topbar">
        <div class="game-brand">
          <div class="game-brand-badge">🛡️</div>
          <div>
            <div class="game-brand-title">CAMPAIGN ADMIN CONSOLE</div>
            <div class="game-brand-sub">Protected Backend Operations (Google Apps Script)</div>
          </div>
        </div>
        <div class="game-topbar-actions">
          <a class="pixel-btn pixel-btn-sm" href="./index.html">🎮 Game</a>
          <a class="pixel-btn pixel-btn-sm pixel-btn-gold" href="./leaderboard.html">🏆 Leaderboard</a>
        </div>
      </header>
      <main class="game-main" id="admin-main"></main>
    </div>
  `;

  startSnowfall(rootEl.querySelector('#ssh-snow-canvas'), false);
  const mainEl = rootEl.querySelector('#admin-main');

  function renderLogin(errorMsg = '') {
    if (!isBackendConfigured()) {
      mainEl.innerHTML = `
        <section class="pixel-panel" style="max-width:600px;margin:24px auto;text-align:center;">
          <h1 class="pixel-heading" style="font-size:16px;">📡 BACKEND NOT CONFIGURED</h1>
          <p style="color:#dbeafe;line-height:1.6;">
            Admin operations require your Google Apps Script Web App URL in <code>src/core/config.js</code>
            and <code>ADMIN_PASSKEY</code> set in Apps Script Script Properties. No admin secrets are ever stored in frontend code.
          </p>
        </section>
      `;
      return;
    }

    mainEl.innerHTML = `
      <section class="pixel-panel" style="max-width:460px;margin:28px auto;text-align:center;">
        <h1 class="pixel-heading" style="font-size:16px;">🔐 ADMIN SIGN IN</h1>
        <p style="font-size:13.5px;color:#bfd7f2;">Enter the <code>ADMIN_PASSKEY</code> configured in Apps Script Properties.</p>
        <input type="password" class="retro-input" id="adm-pass" placeholder="Admin Passkey..." />
        <button type="button" class="pixel-btn pixel-btn-gold" id="adm-login-btn" style="margin-top:14px;width:100%;">Unlock Dashboard</button>
        ${errorMsg ? `<p style="color:#fda4af;margin-top:10px;font-size:13px;">${escapeHtml(errorMsg)}</p>` : ''}
      </section>
    `;

    const submit = async () => {
      passkey = mainEl.querySelector('#adm-pass').value.trim();
      if (!passkey) return;
      mainEl.querySelector('#adm-login-btn').disabled = true;
      await refreshDashboard();
    };
    mainEl.querySelector('#adm-login-btn').addEventListener('click', submit);
    mainEl.querySelector('#adm-pass').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit();
    });
  }

  async function refreshDashboard() {
    mainEl.innerHTML = `<section class="pixel-panel" style="text-align:center;"><p class="retro-text">Authenticating &amp; loading backend sheets...</p></section>`;
    const res = await apiClient.adminSummary(passkey);
    if (!res.ok) {
      renderLogin(res.error || 'Authentication failed.');
      return;
    }
    cached = res;
    renderDashboard();
  }

  function renderDashboard() {
    if (!cached) return;
    const q = searchQuery.trim().toLowerCase();
    const players = (cached.players || []).filter(
      (p) => !q || String(p.nickname).toLowerCase().includes(q) || String(p.playerId).toLowerCase().includes(q)
    );
    const sessions = (cached.sessions || []).filter(
      (s) => !q || String(s.nickname).toLowerCase().includes(q) || String(s.sessionId).toLowerCase().includes(q)
    );
    const codes = (cached.unlockCodes || []).filter(
      (c) => !q || String(c.nickname).toLowerCase().includes(q) || String(c.code).toLowerCase().includes(q)
    );
    const lb = cached.leaderboard || [];
    const errors = cached.errors || [];

    mainEl.innerHTML = `
      <section class="pixel-panel" style="margin-bottom:18px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px;">
          <div>
            <h1 class="pixel-heading" style="font-size:17px;margin:0 0 4px;">📊 LIVE CAMPAIGN OVERVIEW</h1>
            <span class="badge-pill ${cached.competitionEnabled ? 'green' : 'red'}">
              ${cached.competitionEnabled ? '✓ NEW SESSIONS OPEN' : '⏸ NEW SESSIONS PAUSED'}
            </span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="pixel-btn pixel-btn-sm" id="adm-refresh">↻ Refresh</button>
            <button type="button" class="pixel-btn pixel-btn-sm pixel-btn-gold" id="adm-toggle">
              ${cached.competitionEnabled ? 'Pause New Sessions' : 'Enable New Sessions'}
            </button>
            <button type="button" class="pixel-btn pixel-btn-sm pixel-btn-green" id="adm-csv">⬇ Export Leaderboard CSV</button>
            <button type="button" class="pixel-btn pixel-btn-sm pixel-btn-red" id="adm-reset">Reset Competition</button>
          </div>
        </div>

        <div class="dash-stats-row">
          <div class="dash-stat-box"><div class="dash-stat-val">${(cached.players || []).length}</div><div class="dash-stat-lbl">Players</div></div>
          <div class="dash-stat-box"><div class="dash-stat-val">${(cached.sessions || []).length}</div><div class="dash-stat-lbl">Sessions</div></div>
          <div class="dash-stat-box"><div class="dash-stat-val">${lb.length}</div><div class="dash-stat-lbl">Finishers</div></div>
          <div class="dash-stat-box"><div class="dash-stat-val">${errors.length}</div><div class="dash-stat-lbl">Backend Errors</div></div>
        </div>

        <input type="search" class="retro-input" id="adm-search" value="${escapeHtml(searchQuery)}" placeholder="Search by player name, ID, session, or SANTA code..." />
      </section>

      <section class="pixel-panel" style="margin-bottom:18px;">
        <h2 class="pixel-heading" style="font-size:14px;">🏆 LEADERBOARD &amp; UNLOCK CODES (${codes.length})</h2>
        <div class="lb-table-wrap">
          <table class="lb-table">
            <thead><tr><th>Code</th><th>Player</th><th>Status</th><th>Created</th><th>Redeemed</th></tr></thead>
            <tbody>
              ${codes.slice(0, 40).map((c) => `
                <tr>
                  <td><code>${escapeHtml(c.code)}</code></td>
                  <td>${escapeHtml(c.nickname)}</td>
                  <td><span class="badge-pill ${c.status === 'REDEEMED' ? 'green' : 'gold'}">${escapeHtml(c.status)}</span></td>
                  <td>${escapeHtml(formatDate(c.createdAt))}</td>
                  <td>${escapeHtml(c.redeemedAt ? formatDate(c.redeemedAt) : '—')}</td>
                </tr>
              `).join('') || '<tr><td colspan="5">No unlock codes generated yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>

      <section class="pixel-panel" style="margin-bottom:18px;">
        <h2 class="pixel-heading" style="font-size:14px;">🕹️ SESSIONS (${sessions.length}) &amp; PLAYERS (${players.length})</h2>
        <div class="lb-table-wrap">
          <table class="lb-table">
            <thead><tr><th>Session</th><th>Player</th><th>Status</th><th>Time</th><th>XP</th><th>Challenges</th></tr></thead>
            <tbody>
              ${sessions.slice(0, 40).map((s) => `
                <tr>
                  <td><code>${escapeHtml(s.sessionId)}</code></td>
                  <td>${escapeHtml(s.nickname)}</td>
                  <td>${escapeHtml(s.status)}</td>
                  <td>${s.totalTimeMs ? RunTimer.formatMs(s.totalTimeMs) : '—'}</td>
                  <td>${Number(s.xp || 0)}</td>
                  <td>${Number(s.challengesCompleted || 0)}</td>
                </tr>
              `).join('') || '<tr><td colspan="6">No sessions recorded yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>

      <section class="pixel-panel">
        <h2 class="pixel-heading" style="font-size:14px;">⚠️ BACKEND ERROR LOGS (${errors.length})</h2>
        <div class="lb-table-wrap">
          <table class="lb-table">
            <thead><tr><th>Timestamp</th><th>Action</th><th>Message</th></tr></thead>
            <tbody>
              ${errors.slice(0, 20).map((er) => `
                <tr><td>${escapeHtml(formatDate(er.timestamp))}</td><td>${escapeHtml(er.action)}</td><td>${escapeHtml(er.message)}</td></tr>
              `).join('') || '<tr><td colspan="3">Zero backend errors logged.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
    `;

    mainEl.querySelector('#adm-refresh').addEventListener('click', refreshDashboard);
    mainEl.querySelector('#adm-csv').addEventListener('click', () => exportCsv('aarbee-christmas-leaderboard.csv', lb));
    mainEl.querySelector('#adm-search').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderDashboard();
    });
    mainEl.querySelector('#adm-toggle').addEventListener('click', async () => {
      const r = await apiClient.adminToggleCompetition(passkey, !cached.competitionEnabled);
      if (r.ok) {
        showToast(`Competition ${r.competitionEnabled ? 'enabled' : 'paused'}.`, 'success');
        await refreshDashboard();
      } else {
        showToast(r.error || 'Failed to update.', 'error');
      }
    });
    mainEl.querySelector('#adm-reset').addEventListener('click', async () => {
      if (!window.confirm('Reset all Sessions, Leaderboard entries, and Unlock Codes on the backend?')) return;
      const r = await apiClient.adminResetCompetition(passkey);
      if (r.ok) {
        showToast('Competition reset cleanly.', 'success');
        await refreshDashboard();
      } else {
        showToast(r.error || 'Reset failed.', 'error');
      }
    });
  }

  renderLogin();
}

mountAdmin();
