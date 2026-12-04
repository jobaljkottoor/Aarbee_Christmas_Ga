import { playerStore } from '../../core/playerStore.js';
import { escapeHtml, formatDate } from '../../core/utils.js';

export function renderStatsView(container, { draft, showStudioToast }) {
  const render = () => {
    const summary = playerStore.getLocalStatsSummary(draft);
    const players = playerStore.getAllPlayers();

    container.innerHTML = `
      <div class="s-card" style="background:#fff8e6;border-color:#f3d27a;">
        <strong style="color:#7a4b00;">ℹ️ Local Browser Statistics Notice</strong>
        <p style="margin:6px 0 0;font-size:13.5px;color:#5f4000;line-height:1.5;">
          Because Santa's Steel Hunt runs as a static website without a mandatory backend server, the metrics below reflect <strong>only players saved in this browser on this device</strong>.
          Players on other employees' computers save independently on their own devices unless an optional shared backend extension is connected.
        </p>
      </div>

      <div class="s-grid-4">
        <div class="s-metric-card">
          <div class="s-metric-label">Local Registered Players</div>
          <div class="s-metric-value">${summary.totalPlayers}</div>
        </div>
        <div class="s-metric-card">
          <div class="s-metric-label">Average Completion Score</div>
          <div class="s-metric-value">${summary.avgScore} XP</div>
        </div>
        <div class="s-metric-card">
          <div class="s-metric-label">Completed Adventures</div>
          <div class="s-metric-value">${summary.completedGameCount}</div>
        </div>
        <div class="s-metric-card">
          <div class="s-metric-label">Total Puzzles Solved (Local)</div>
          <div class="s-metric-value">${summary.totalPuzzlesSolved}</div>
        </div>
      </div>

      <div class="s-grid-2">
        <div class="s-card">
          <h3 style="margin-top:0;">Level Completion Breakdown (This Device)</h3>
          <table class="s-table">
            <thead><tr><th>Level</th><th>Completions</th></tr></thead>
            <tbody>
              ${summary.levelStats
                .map((l) => `<tr><td>${escapeHtml(l.name)}</td><td><strong>${l.completions}</strong></td></tr>`)
                .join('')}
            </tbody>
          </table>
        </div>

        <div class="s-card">
          <h3 style="margin-top:0;">Most Discovered Easter Eggs (This Device)</h3>
          <table class="s-table">
            <thead><tr><th>Easter Egg</th><th>Category</th><th>Finds</th></tr></thead>
            <tbody>
              ${summary.topEggs
                .map(
                  (e) =>
                    `<tr><td>${escapeHtml(e.name)}</td><td><span class="s-badge s-badge-blue">${escapeHtml(e.category)}</span></td><td><strong>${e.discoveries}</strong></td></tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="s-card">
        <div class="s-card-header">
          <h3 style="margin:0;">Local Player Profiles on This Browser (${players.length})</h3>
        </div>
        ${
          players.length === 0
            ? `<p style="color:var(--s-text-muted);">No players have registered in this browser yet.</p>`
            : `
          <table class="s-table">
            <thead>
              <tr><th>Nickname</th><th>Player ID</th><th>Score</th><th>Levels Done</th><th>Last Played</th><th>Action</th></tr>
            </thead>
            <tbody>
              ${players
                .map(
                  (p) => `
                <tr>
                  <td><strong>${escapeHtml(p.nickname)}</strong></td>
                  <td><code>${escapeHtml(p.playerId)}</code></td>
                  <td>${p.progress?.score || 0} XP</td>
                  <td>${(p.progress?.completedLevels || []).length}</td>
                  <td>${escapeHtml(formatDate(p.lastPlayedAt))}</td>
                  <td><button type="button" class="s-btn s-btn-danger s-btn-sm del-player-btn" data-pid="${escapeHtml(p.playerId)}">Remove Local Save</button></td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        `
        }
      </div>
    `;

    container.querySelectorAll('.del-player-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        playerStore.deletePlayer(btn.dataset.pid);
        showStudioToast('Local player profile removed.');
        render();
      });
    });
  };

  render();
}
