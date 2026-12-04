import { contentStore } from '../../core/contentStore.js';
import { downloadJsonFile, escapeHtml, formatDate, readFileAsText } from '../../core/utils.js';

export function renderPublishView(container, { draft, workflowStatus, mode, onRefreshStudio, onOpenPreview, showStudioToast }) {
  const render = () => {
    const currentDraft = contentStore.getDraftContent();
    const validation = contentStore.validateContent(currentDraft);
    const history = contentStore.getVersionHistory();
    const status = contentStore.getWorkflowStatus();
    const activeMode = contentStore.getMode();

    const stepState = (step) => {
      if (status === 'PUBLISHED') return 'done';
      if (status === 'APPROVED' && step !== 'PUBLISH') return 'done';
      if (status === 'PREVIEWED' && (step === 'DRAFT' || step === 'PREVIEW')) return 'done';
      if (step === 'DRAFT') return 'active';
      return '';
    };

    container.innerHTML = `
      <div class="s-card">
        <div class="s-card-header">
          <div>
            <h3 style="margin:0;">Content Publishing Workflow</h3>
            <div class="s-help">Follow the four safe steps below before updating the live company game.</div>
          </div>
          <span class="s-badge ${status === 'PUBLISHED' ? 's-badge-green' : 's-badge-amber'}">Current Stage: ${escapeHtml(status)}</span>
        </div>

        <div class="s-workflow-steps">
          <div class="s-workflow-step ${stepState('DRAFT')}">
            <div style="font-weight:700;">1. DRAFT</div>
            <div class="s-help">Edit levels, eggs, puzzles &amp; settings</div>
          </div>
          <div class="s-workflow-step ${stepState('PREVIEW')}">
            <div style="font-weight:700;">2. PREVIEW</div>
            <div class="s-help">Play-test draft changes safely</div>
          </div>
          <div class="s-workflow-step ${stepState('APPROVE')}">
            <div style="font-weight:700;">3. APPROVE</div>
            <div class="s-help">Validate all content checks</div>
          </div>
          <div class="s-workflow-step ${stepState('PUBLISH')}">
            <div style="font-weight:700;">4. PUBLISH</div>
            <div class="s-help">Export &amp; update live static site</div>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:16px;">
          <button type="button" class="s-btn" id="pub-validate-btn">✓ Validate Content</button>
          <button type="button" class="s-btn s-btn-primary" id="pub-preview-btn">▶ Preview Draft Game</button>
          <button type="button" class="s-btn s-btn-success" id="pub-approve-btn" ${!validation.valid ? 'disabled' : ''}>Approve &amp; Publish Locally</button>
          <button type="button" class="s-btn" id="pub-download-pkg-btn">⬇ Download Published Package (published-content.json)</button>
        </div>

        <div style="padding:14px;border-radius:8px;background:${validation.valid ? 'var(--s-success-soft)' : 'var(--s-danger-soft)'};border:1px solid ${validation.valid ? '#9be09b' : '#f3b5bb'};">
          <strong>${validation.valid ? '✓ Validation Passed' : '⚠ Validation Errors Found'}</strong>
          ${
            validation.errors.length
              ? `<ul style="margin:8px 0 0 18px;color:var(--s-danger);">${validation.errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>`
              : ''
          }
          ${
            validation.warnings.length
              ? `<div style="margin-top:8px;color:var(--s-warning);"><strong>Notices:</strong><ul style="margin:4px 0 0 18px;">${validation.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul></div>`
              : ''
          }
        </div>
      </div>

      <div class="s-card" style="background:#f8fbff;border-color:#bfd8f5;">
        <h3 style="margin-top:0;">Local R&amp;D Mode vs. Published Game Mode (Important)</h3>
        <p style="font-size:13.5px;line-height:1.6;color:var(--s-text);">
          Because this game is hosted as a static website on <strong>GitHub Pages</strong>, edits saved in your browser do not automatically overwrite the website for other employees on their computers.
        </p>
        <div class="s-grid-2" style="gap:14px;margin:12px 0;">
          <div style="background:#fff;padding:14px;border-radius:8px;border:1px solid var(--s-border);">
            <strong>1. Local R&amp;D Mode (This Browser)</strong>
            <p class="s-help" style="font-size:13px;">Allows your R&amp;D team to create, preview, and approve content locally. You can switch this browser between Published Mode and Local R&amp;D Draft Mode below.</p>
            <div style="margin-top:8px;display:flex;gap:8px;align-items:center;">
              <span class="s-badge ${activeMode === 'draft' ? 's-badge-amber' : 's-badge-green'}">
                Active Mode: ${activeMode === 'draft' ? 'Local R&D Approved Snapshot' : 'Live Published Content'}
              </span>
              <button type="button" class="s-btn s-btn-sm" id="pub-toggle-mode-btn">
                Switch to ${activeMode === 'draft' ? 'Published Mode' : 'Local R&D Mode'}
              </button>
            </div>
          </div>
          <div style="background:#fff;padding:14px;border-radius:8px;border:1px solid var(--s-border);">
            <strong>2. Updating the Published Website for Everyone</strong>
            <ol style="margin:6px 0 0 18px;font-size:13px;color:var(--s-text-muted);line-height:1.55;">
              <li>Click <strong>Download Published Package</strong> above to save <code>published-content.json</code>.</li>
              <li>Upload/replace <code>public/content/published-content.json</code> in the GitHub repository (via GitHub's web Upload button — no coding needed).</li>
              <li>GitHub Actions automatically rebuilds and publishes the updated game for all team members!</li>
            </ol>
          </div>
        </div>
        <p class="s-help" style="margin-bottom:0;">
          Security note: GitHub credentials and deployment tokens are never stored in browser code. Optional centralized R&amp;D editing can be added later with an authenticated backend API.
        </p>
      </div>

      <div class="s-grid-2">
        <div class="s-card">
          <h3 style="margin-top:0;">Backup &amp; Restore</h3>
          <p class="s-help" style="font-size:13px;">Download a complete backup of your draft levels, Easter eggs, puzzles, rewards, and uploaded assets, or restore from an earlier backup file.</p>
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:12px;">
            <button type="button" class="s-btn" id="pub-export-backup">⬇ Download Content Backup</button>
            <label class="s-btn" style="cursor:pointer;">
              ⬆ Restore from Backup File
              <input type="file" id="pub-import-backup" accept=".json,application/json" style="display:none;" />
            </label>
            <button type="button" class="s-btn s-btn-danger" id="pub-reset-draft">Reset Draft to Published</button>
          </div>
          <div id="pub-import-msg" style="margin-top:10px;font-size:13px;"></div>
        </div>

        <div class="s-card">
          <h3 style="margin-top:0;">Version History &amp; Rollback</h3>
          ${
            history.length === 0
              ? `<p class="s-help">Previous snapshots appear automatically whenever you approve &amp; publish changes.</p>`
              : `
            <div style="display:flex;flex-direction:column;gap:8px;max-height:240px;overflow-y:auto;">
              ${history
                .map(
                  (h) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;border:1px solid var(--s-border);border-radius:6px;">
                  <div>
                    <div style="font-weight:600;font-size:13px;">v${escapeHtml(h.versionTag)} • ${escapeHtml(h.note)}</div>
                    <div style="font-size:12px;color:var(--s-text-muted);">${escapeHtml(formatDate(h.savedAt))}</div>
                  </div>
                  <button type="button" class="s-btn s-btn-sm restore-ver-btn" data-vid="${escapeHtml(h.id)}">Restore</button>
                </div>
              `
                )
                .join('')}
            </div>
          `
          }
        </div>
      </div>
    `;

    container.querySelector('#pub-validate-btn')?.addEventListener('click', () => {
      if (validation.valid) {
        contentStore.setWorkflowStatus('APPROVED');
        showStudioToast('Content validation passed! Ready to publish.');
      } else {
        showStudioToast(`Validation found ${validation.errors.length} error(s).`, 'error');
      }
      render();
    });

    container.querySelector('#pub-preview-btn')?.addEventListener('click', () => {
      contentStore.setWorkflowStatus('PREVIEWED');
      onOpenPreview('landing');
    });

    container.querySelector('#pub-approve-btn')?.addEventListener('click', () => {
      const res = contentStore.approveAndPublishLocally('Approved in R&D Studio');
      if (!res.ok) {
        showStudioToast('Please resolve validation errors first.', 'error');
        return;
      }
      contentStore.setMode('draft');
      showStudioToast(`Approved v${res.published.versionTag} locally! You can now download published-content.json.`);
      onRefreshStudio();
    });

    container.querySelector('#pub-download-pkg-btn')?.addEventListener('click', () => {
      const pkg = contentStore.getDraftContent();
      downloadJsonFile('published-content.json', pkg);
      showStudioToast('Downloaded published-content.json!');
    });

    container.querySelector('#pub-toggle-mode-btn')?.addEventListener('click', () => {
      const next = activeMode === 'draft' ? 'published' : 'draft';
      contentStore.setMode(next);
      showStudioToast(`Switched game runtime to ${next === 'draft' ? 'Local R&D Mode' : 'Published Mode'}.`);
      render();
    });

    container.querySelector('#pub-export-backup')?.addEventListener('click', () => {
      const stamp = new Date().toISOString().slice(0, 10);
      downloadJsonFile(`santas-steel-hunt-backup-${stamp}.json`, contentStore.getDraftContent());
      showStudioToast('Backup downloaded.');
    });

    container.querySelector('#pub-import-backup')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const msgEl = container.querySelector('#pub-import-msg');
      try {
        const text = await readFileAsText(file);
        const res = contentStore.importFromBackupJson(text);
        if (!res.ok) {
          msgEl.innerHTML = `<span style="color:var(--s-danger);">${escapeHtml(res.message)}</span>`;
          return;
        }
        showStudioToast('Backup imported and validated into Draft!');
        onRefreshStudio();
      } catch (err) {
        msgEl.innerHTML = `<span style="color:var(--s-danger);">${escapeHtml(err.message)}</span>`;
      }
    });

    container.querySelector('#pub-reset-draft')?.addEventListener('click', () => {
      contentStore.resetDraftToPublished();
      showStudioToast('Draft reset to published content.');
      onRefreshStudio();
    });

    container.querySelectorAll('.restore-ver-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        contentStore.restoreVersion(btn.dataset.vid);
        showStudioToast('Previous version restored into Draft.');
        onRefreshStudio();
      });
    });
  };

  render();
}
