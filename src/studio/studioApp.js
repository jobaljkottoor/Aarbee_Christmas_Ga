import { contentStore } from '../core/contentStore.js';
import { escapeHtml } from '../core/utils.js';
import { GameApp } from '../ui/gameApp.js';
import { renderAssetManagerView } from './views/assetManagerView.js';
import { renderDashboardView } from './views/dashboardView.js';
import { renderEggManagerView } from './views/eggManagerView.js';
import { renderLevelManagerView } from './views/levelManagerView.js';
import { renderPuzzleManagerView } from './views/puzzleManagerView.js';
import { renderPublishView } from './views/publishView.js';
import { renderRewardManagerView } from './views/rewardManagerView.js';
import { renderSettingsView } from './views/settingsView.js';
import { renderStatsView } from './views/statsView.js';

const NAV_ITEMS = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard', group: 'Overview' },
  { id: 'levels', icon: '🗺️', label: 'Level Manager', group: 'Content Editors' },
  { id: 'eggs', icon: '🥚', label: 'Easter Egg Manager', group: 'Content Editors' },
  { id: 'puzzles', icon: '🧩', label: 'Questions & Puzzles', group: 'Content Editors' },
  { id: 'rewards', icon: '🏆', label: 'Rewards & Scoring', group: 'Content Editors' },
  { id: 'assets', icon: '🖼️', label: 'Asset Manager', group: 'Media & Config' },
  { id: 'settings', icon: '⚙️', label: 'Game Settings', group: 'Media & Config' },
  { id: 'stats', icon: '📈', label: 'Player Statistics', group: 'Operations' },
  { id: 'publish', icon: '🚀', label: 'Backup & Publish', group: 'Operations' },
];

export class StudioApp {
  constructor(rootEl, { onExitToGame }) {
    this.rootEl = rootEl;
    this.onExitToGame = onExitToGame;
    this.activeTab = 'dashboard';
    this.previewGameInstance = null;
  }

  mount() {
    document.body.classList.remove('reduced-motion');
    this.render();
  }

  destroy() {
    if (this.previewGameInstance) {
      this.previewGameInstance.destroy();
      this.previewGameInstance = null;
    }
  }

  showToast(msg, tone = 'info') {
    const prev = document.getElementById('studio-toast');
    if (prev) prev.remove();
    const el = document.createElement('div');
    el.id = 'studio-toast';
    el.className = 's-toast';
    if (tone === 'error') el.style.background = '#991b1b';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  openPreviewModal(startScreen = 'landing', levelId = null) {
    const backdrop = document.createElement('div');
    backdrop.className = 's-modal-backdrop';
    backdrop.innerHTML = `
      <div class="s-modal" style="max-width:1120px;padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
          <div>
            <strong>Live R&amp;D Draft Preview</strong>
            <span class="s-badge s-badge-amber" style="margin-left:8px;">Testing Unsaved/Draft Content</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="s-btn s-btn-sm" data-ps="landing">Landing</button>
            <button type="button" class="s-btn s-btn-sm" data-ps="register">Registration</button>
            <button type="button" class="s-btn s-btn-sm" data-ps="dashboard">Dashboard</button>
            <button type="button" class="s-btn s-btn-sm" data-ps="results">Final Certificate</button>
            <button type="button" class="s-btn s-btn-danger s-btn-sm" id="prev-close-btn">✕ Close Preview</button>
          </div>
        </div>
        <div id="studio-preview-host" style="border:1px solid var(--s-border);border-radius:8px;overflow:hidden;min-height:480px;"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const host = backdrop.querySelector('#studio-preview-host');
    const launchPreview = (scr, lvl) => {
      if (this.previewGameInstance) {
        this.previewGameInstance.destroy();
      }
      this.previewGameInstance = new GameApp(host, {
        previewMode: true,
        previewStartScreen: scr,
        previewLevelId: lvl,
      });
      this.previewGameInstance.mount();
    };

    launchPreview(startScreen, levelId);

    backdrop.querySelectorAll('[data-ps]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.ps === 'dashboard' || b.dataset.ps === 'results') {
          this.previewGameInstance?.ensurePreviewPlayer();
        }
        launchPreview(b.dataset.ps, null);
      });
    });

    const close = () => {
      if (this.previewGameInstance) {
        this.previewGameInstance.destroy();
        this.previewGameInstance = null;
      }
      backdrop.remove();
    };
    backdrop.querySelector('#prev-close-btn').addEventListener('click', close);
  }

  render() {
    const draft = contentStore.getDraftContent();
    const mode = contentStore.getMode();
    const workflowStatus = contentStore.getWorkflowStatus();
    const validation = contentStore.validateContent(draft);
    const activeItem = NAV_ITEMS.find((i) => i.id === this.activeTab) || NAV_ITEMS[0];

    const groups = [...new Set(NAV_ITEMS.map((i) => i.group))];

    this.rootEl.innerHTML = `
      <div class="studio-shell">
        <aside class="studio-sidebar">
          <div class="studio-logo-box">
            <div class="studio-logo-icon">R&amp;D</div>
            <div>
              <div style="font-weight:700;font-size:13.5px;line-height:1.2;">SANTA'S STEEL HUNT</div>
              <div style="font-size:11.5px;color:var(--s-text-muted);">R&amp;D Studio</div>
            </div>
          </div>

          <nav class="studio-nav" aria-label="R&D Studio Navigation">
            ${groups
              .map(
                (g) => `
              <div class="studio-nav-section">${escapeHtml(g)}</div>
              ${NAV_ITEMS.filter((i) => i.group === g)
                .map(
                  (item) => `
                <button type="button" class="studio-nav-btn ${item.id === this.activeTab ? 'active' : ''}" data-tab="${item.id}">
                  <span>${item.icon}</span>
                  <span>${escapeHtml(item.label)}</span>
                </button>
              `
                )
                .join('')}
            `
              )
              .join('')}
          </nav>

          <button type="button" class="s-btn" id="studio-exit-btn">← Return to Player Game</button>
        </aside>

        <div class="studio-content-area">
          <header class="studio-header">
            <div>
              <h1 style="margin:0;font-size:20px;font-weight:700;">${activeItem.icon} ${escapeHtml(activeItem.label)}</h1>
              <div style="font-size:12.5px;color:var(--s-text-muted);">SANTA'S STEEL HUNT – R&amp;D STUDIO</div>
            </div>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
              <button type="button" class="s-btn" id="hdr-preview-btn">▶ Preview Game</button>
              <button type="button" class="s-btn s-btn-primary" id="hdr-publish-btn">Publish Workflow</button>
            </div>
          </header>

          <div class="studio-mode-banner">
            <div>
              <strong>Local R&amp;D Mode:</strong> Changes save safely to your local Draft until you approve and export them for GitHub Pages.
            </div>
            <span class="s-badge ${workflowStatus === 'PUBLISHED' ? 's-badge-green' : 's-badge-blue'}">
              v${escapeHtml(draft.versionTag || '1.0.0')} • ${escapeHtml(workflowStatus)}
            </span>
          </div>

          <main class="studio-body" id="studio-view-host"></main>
        </div>
      </div>
    `;

    this.rootEl.querySelectorAll('.studio-nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab;
        this.render();
      });
    });

    this.rootEl.querySelector('#studio-exit-btn')?.addEventListener('click', () => {
      if (this.onExitToGame) this.onExitToGame();
    });

    this.rootEl.querySelector('#hdr-preview-btn')?.addEventListener('click', () => {
      this.openPreviewModal('landing');
    });

    this.rootEl.querySelector('#hdr-publish-btn')?.addEventListener('click', () => {
      this.activeTab = 'publish';
      this.render();
    });

    const host = this.rootEl.querySelector('#studio-view-host');
    const sharedArgs = {
      draft,
      mode,
      workflowStatus,
      validation,
      onSaveDraft: (updated) => contentStore.saveDraft(updated),
      onNavigate: (tab) => {
        this.activeTab = tab;
        this.render();
      },
      onRefreshStudio: () => this.render(),
      onOpenPreview: (scr, lvl) => this.openPreviewModal(scr, lvl),
      onPreviewLevel: (lvlId) => this.openPreviewModal('play', lvlId),
      showStudioToast: (msg, tone) => this.showToast(msg, tone),
    };

    if (this.activeTab === 'dashboard') renderDashboardView(host, sharedArgs);
    else if (this.activeTab === 'levels') renderLevelManagerView(host, sharedArgs);
    else if (this.activeTab === 'eggs') renderEggManagerView(host, sharedArgs);
    else if (this.activeTab === 'puzzles') renderPuzzleManagerView(host, sharedArgs);
    else if (this.activeTab === 'rewards') renderRewardManagerView(host, sharedArgs);
    else if (this.activeTab === 'assets') renderAssetManagerView(host, sharedArgs);
    else if (this.activeTab === 'settings') renderSettingsView(host, sharedArgs);
    else if (this.activeTab === 'stats') renderStatsView(host, sharedArgs);
    else if (this.activeTab === 'publish') renderPublishView(host, sharedArgs);
  }
}
