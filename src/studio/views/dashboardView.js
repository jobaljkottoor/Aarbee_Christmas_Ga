import { escapeHtml, formatDate } from '../../core/utils.js';

export function renderDashboardView(container, { draft, mode, workflowStatus, validation, onNavigate, onOpenPreview }) {
  const levels = draft.levels || [];
  const activeLevels = levels.filter((l) => l.active).length;
  const eggs = draft.easterEggs || [];
  const activeEggs = eggs.filter((e) => e.active).length;
  const puzzles = draft.puzzles || [];
  const activePuzzles = puzzles.filter((p) => p.active).length;
  const achievements = draft.achievements || [];
  const activeAch = achievements.filter((a) => a.active).length;
  const totalItems = levels.length + eggs.length + puzzles.length + achievements.length;
  const totalActive = activeLevels + activeEggs + activePuzzles + activeAch;

  container.innerHTML = `
    <div class="s-grid-4">
      <div class="s-metric-card">
        <div class="s-metric-label">Total Levels</div>
        <div class="s-metric-value">${levels.length}</div>
        <span class="s-badge s-badge-green">${activeLevels} active</span>
        <span class="s-badge s-badge-gray">${levels.length - activeLevels} inactive</span>
      </div>
      <div class="s-metric-card">
        <div class="s-metric-label">Total Easter Eggs</div>
        <div class="s-metric-value">${eggs.length}</div>
        <span class="s-badge s-badge-green">${activeEggs} active</span>
        <span class="s-badge s-badge-gray">${eggs.length - activeEggs} inactive</span>
      </div>
      <div class="s-metric-card">
        <div class="s-metric-label">Questions &amp; Puzzles</div>
        <div class="s-metric-value">${puzzles.length}</div>
        <span class="s-badge s-badge-green">${activePuzzles} active</span>
        <span class="s-badge s-badge-gray">${puzzles.length - activePuzzles} inactive</span>
      </div>
      <div class="s-metric-card">
        <div class="s-metric-label">Achievements</div>
        <div class="s-metric-value">${achievements.length}</div>
        <span class="s-badge s-badge-green">${activeAch} active</span>
        <span class="s-badge s-badge-gray">${achievements.length - activeAch} inactive</span>
      </div>
    </div>

    <div class="s-grid-2">
      <div class="s-card">
        <div class="s-card-header">
          <h3 style="margin:0;">Publishing &amp; Content Health</h3>
          <span class="s-badge ${workflowStatus === 'PUBLISHED' ? 's-badge-green' : 's-badge-amber'}">
            Status: ${escapeHtml(workflowStatus)}
          </span>
        </div>
        <p style="font-size:14px;color:var(--s-text-muted);line-height:1.55;">
          Total game content items: <strong>${totalItems}</strong> (${totalActive} active, ${totalItems - totalActive} inactive).<br/>
          Active Preview Mode: <strong>${mode === 'draft' ? 'Local R&D Draft Mode' : 'Published Game Mode'}</strong><br/>
          Current Package Version: <strong>v${escapeHtml(draft.versionTag || '1.0.0')}</strong> (Last published: ${escapeHtml(formatDate(draft.publishedAt))})
        </p>
        <div style="padding:12px;border-radius:6px;background:${validation.valid ? 'var(--s-success-soft)' : 'var(--s-danger-soft)'};color:${validation.valid ? 'var(--s-success)' : 'var(--s-danger)'};font-size:13.5px;margin:12px 0;">
          ${
            validation.valid
              ? `✓ All required content checks pass${validation.warnings.length ? ` (${validation.warnings.length} optional notice)` : ''}.`
              : `⚠ ${validation.errors.length} issue(s) need attention before publishing.`
          }
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="s-btn s-btn-primary" id="dash-preview-btn">▶ Launch Live Game Preview</button>
          <button type="button" class="s-btn" id="dash-pub-btn">Go to Publish Workflow</button>
        </div>
      </div>

      <div class="s-card">
        <div class="s-card-header">
          <h3 style="margin:0;">Quick Actions for R&amp;D Team</h3>
        </div>
        <p style="font-size:13.5px;color:var(--s-text-muted);margin-top:0;">
          Manage every part of Santa's Steel Hunt visually — no programming or file editing needed.
        </p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button type="button" class="s-btn" data-nav="levels">🗺️ Edit Levels</button>
          <button type="button" class="s-btn" data-nav="eggs">🥚 Add Easter Egg</button>
          <button type="button" class="s-btn" data-nav="puzzles">🧩 Create Puzzle</button>
          <button type="button" class="s-btn" data-nav="rewards">🏆 Manage Rewards</button>
          <button type="button" class="s-btn" data-nav="assets">🖼️ Upload Assets</button>
          <button type="button" class="s-btn" data-nav="settings">⚙️ Game Settings</button>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#dash-preview-btn')?.addEventListener('click', () => onOpenPreview('landing'));
  container.querySelector('#dash-pub-btn')?.addEventListener('click', () => onNavigate('publish'));
  container.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => onNavigate(btn.dataset.nav));
  });
}
