import { ENVIRONMENT_THEMES } from '../../core/defaultContent.js';
import { deepClone, escapeHtml, generateId } from '../../core/utils.js';

export function renderLevelManagerView(container, { draft, onSaveDraft, onPreviewLevel, showStudioToast }) {
  const levels = [...(draft.levels || [])].sort((a, b) => a.order - b.order);
  let editingId = levels[0]?.id || null;
  let dragSrcIdx = null;

  const render = () => {
    const sorted = [...(draft.levels || [])].sort((a, b) => a.order - b.order);
    const activeLvl = sorted.find((l) => l.id === editingId) || sorted[0] || null;
    if (activeLvl) editingId = activeLvl.id;

    container.innerHTML = `
      <div class="s-grid-2" style="grid-template-columns: 0.95fr 1.35fr;">
        <div class="s-card">
          <div class="s-card-header">
            <div>
              <h3 style="margin:0;">Game Levels (${sorted.length})</h3>
              <div class="s-help">Drag and drop cards to reorder levels.</div>
            </div>
            <button type="button" class="s-btn s-btn-primary s-btn-sm" id="lvl-add-btn">+ New Level</button>
          </div>
          <div id="lvl-list">
            ${sorted
              .map(
                (l, idx) => `
              <div class="s-draggable-row" draggable="true" data-idx="${idx}" data-id="${escapeHtml(l.id)}"
                style="${l.id === editingId ? 'border-color:var(--s-accent);background:var(--s-accent-soft);' : ''}">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  <span style="color:var(--s-text-muted);font-weight:700;">⠿ ${idx + 1}.</span>
                  <div style="min-width:0;">
                    <div style="font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(l.name)}</div>
                    <div style="font-size:12px;color:var(--s-text-muted);">${escapeHtml(l.environment)} • ${escapeHtml(l.difficulty)}</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                  <span class="s-badge ${l.active ? 's-badge-green' : 's-badge-gray'}">${l.active ? 'Active' : 'Inactive'}</span>
                  <button type="button" class="s-btn s-btn-sm lvl-edit-btn" data-id="${escapeHtml(l.id)}">Edit</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="s-card">
          ${
            !activeLvl
              ? `<p>Click "+ New Level" to create your first level.</p>`
              : `
            <div class="s-card-header">
              <h3 style="margin:0;">Edit Level: ${escapeHtml(activeLvl.shortTitle || activeLvl.name)}</h3>
              <div style="display:flex;gap:8px;">
                <button type="button" class="s-btn s-btn-sm" id="lvl-preview-btn">▶ Preview This Level</button>
                <button type="button" class="s-btn s-btn-danger s-btn-sm" id="lvl-delete-btn" ${sorted.length <= 1 ? 'disabled' : ''}>Delete</button>
              </div>
            </div>

            <div class="s-toggle-row" style="padding-top:0;margin-bottom:14px;">
              <div>
                <strong>Level Active</strong>
                <div class="s-help">Inactive levels are hidden from players.</div>
              </div>
              <label class="s-switch">
                <input type="checkbox" id="f-lvl-active" ${activeLvl.active ? 'checked' : ''} />
                <span class="s-switch-slider"></span>
              </label>
            </div>

            <div class="s-grid-2" style="gap:12px;">
              <div class="s-field">
                <label class="s-label">Level Name</label>
                <input class="s-input" id="f-lvl-name" value="${escapeHtml(activeLvl.name)}" />
              </div>
              <div class="s-field">
                <label class="s-label">Short HUD Title</label>
                <input class="s-input" id="f-lvl-short" value="${escapeHtml(activeLvl.shortTitle || '')}" />
              </div>
            </div>

            <div class="s-grid-2" style="gap:12px;">
              <div class="s-field">
                <label class="s-label">Environment &amp; Background Theme</label>
                <select class="s-select" id="f-lvl-env">
                  ${ENVIRONMENT_THEMES.map(
                    (t) => `<option value="${t.id}" ${activeLvl.environment === t.id ? 'selected' : ''}>${escapeHtml(t.label)}</option>`
                  ).join('')}
                </select>
              </div>
              <div class="s-field">
                <label class="s-label">Difficulty</label>
                <select class="s-select" id="f-lvl-diff">
                  ${['Easy', 'Medium', 'Hard', 'Finale'].map(
                    (d) => `<option value="${d}" ${activeLvl.difficulty === d ? 'selected' : ''}>${d}</option>`
                  ).join('')}
                </select>
              </div>
            </div>

            <div class="s-field">
              <label class="s-label">Level Description</label>
              <textarea class="s-textarea" id="f-lvl-desc" rows="2">${escapeHtml(activeLvl.description)}</textarea>
            </div>

            <div class="s-grid-2" style="gap:12px;">
              <div class="s-field">
                <label class="s-label">Blueprint Fragment Name</label>
                <input class="s-input" id="f-lvl-frag" value="${escapeHtml(activeLvl.fragmentName || '')}" />
              </div>
              <div class="s-field">
                <label class="s-label">Vault Clue Token (for Level 5)</label>
                <input class="s-input" id="f-lvl-token" value="${escapeHtml(activeLvl.vaultToken || '')}" />
              </div>
            </div>

            <div class="s-grid-2" style="gap:12px;">
              <div class="s-field">
                <label class="s-label">Collectible Steel Components Count</label>
                <input type="number" min="0" max="6" class="s-input" id="f-lvl-collect" value="${Number(activeLvl.collectiblesTarget || 4)}" />
              </div>
              <div class="s-field" style="display:flex;align-items:center;justify-content:space-between;padding-top:20px;">
                <span class="s-label" style="margin:0;">Include Floor Hazards (Sparks)</span>
                <label class="s-switch">
                  <input type="checkbox" id="f-lvl-hazards" ${activeLvl.hasHazards ? 'checked' : ''} />
                  <span class="s-switch-slider"></span>
                </label>
              </div>
            </div>

            <div class="s-field">
              <label class="s-label">Player Objectives (one per line)</label>
              <textarea class="s-textarea" id="f-lvl-obj" rows="3">${escapeHtml((activeLvl.objectives || []).join('\n'))}</textarea>
            </div>

            <div class="s-field">
              <label class="s-label">Optional Player Hints (one per line)</label>
              <textarea class="s-textarea" id="f-lvl-hints" rows="2">${escapeHtml((activeLvl.hints || []).join('\n'))}</textarea>
            </div>

            <div class="s-field">
              <label class="s-label">Secret Alcove Hint</label>
              <input class="s-input" id="f-lvl-secret" value="${escapeHtml(activeLvl.secretRoomHint || '')}" />
            </div>

            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">
              <button type="button" class="s-btn s-btn-primary" id="lvl-save-btn">Save Level Changes</button>
            </div>
          `
          }
        </div>
      </div>
    `;

    // Drag & Drop Reorder
    container.querySelectorAll('.s-draggable-row').forEach((row) => {
      row.addEventListener('dragstart', () => {
        dragSrcIdx = Number(row.dataset.idx);
      });
      row.addEventListener('dragover', (e) => {
        e.preventDefault();
        row.classList.add('drag-over');
      });
      row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
      row.addEventListener('drop', (e) => {
        e.preventDefault();
        row.classList.remove('drag-over');
        const targetIdx = Number(row.dataset.idx);
        if (dragSrcIdx === null || dragSrcIdx === targetIdx) return;
        const list = [...draft.levels].sort((a, b) => a.order - b.order);
        const [moved] = list.splice(dragSrcIdx, 1);
        list.splice(targetIdx, 0, moved);
        list.forEach((l, i) => (l.order = i + 1));
        draft.levels = list;
        onSaveDraft(draft);
        showStudioToast('Level order updated.');
        render();
      });
    });

    container.querySelectorAll('.lvl-edit-btn').forEach((b) => {
      b.addEventListener('click', () => {
        editingId = b.dataset.id;
        render();
      });
    });

    container.querySelector('#lvl-add-btn')?.addEventListener('click', () => {
      const nextNum = draft.levels.length + 1;
      const created = {
        id: generateId('level'),
        order: nextNum,
        name: `Level ${nextNum} – New Holiday Zone`,
        shortTitle: `Zone ${nextNum}`,
        environment: 'workshop',
        difficulty: 'Medium',
        active: true,
        fragmentName: `Fragment #${nextNum}: Custom Steel Assembly`,
        vaultToken: `STEEL${nextNum}`,
        description: 'Explore the new engineering area, solve challenges, and collect the blueprint fragment.',
        objectives: ['Explore the area and inspect stations.', 'Collect the Blueprint Fragment.'],
        hints: ['Press E near glowing terminals and objects.'],
        collectiblesTarget: 4,
        hasHazards: false,
        secretRoomHint: 'Check the upper right ledge.',
      };
      draft.levels.push(created);
      editingId = created.id;
      onSaveDraft(draft);
      showStudioToast('New level created in Draft.');
      render();
    });

    container.querySelector('#lvl-save-btn')?.addEventListener('click', () => {
      if (!activeLvl) return;
      const updated = deepClone(activeLvl);
      updated.active = container.querySelector('#f-lvl-active').checked;
      updated.name = container.querySelector('#f-lvl-name').value.trim() || 'Untitled Level';
      updated.shortTitle = container.querySelector('#f-lvl-short').value.trim() || updated.name;
      updated.environment = container.querySelector('#f-lvl-env').value;
      updated.difficulty = container.querySelector('#f-lvl-diff').value;
      updated.description = container.querySelector('#f-lvl-desc').value.trim();
      updated.fragmentName = container.querySelector('#f-lvl-frag').value.trim();
      updated.vaultToken = container.querySelector('#f-lvl-token').value.trim();
      updated.collectiblesTarget = Math.max(0, Math.min(6, Number(container.querySelector('#f-lvl-collect').value) || 0));
      updated.hasHazards = container.querySelector('#f-lvl-hazards').checked;
      updated.objectives = container
        .querySelector('#f-lvl-obj')
        .value.split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      updated.hints = container
        .querySelector('#f-lvl-hints')
        .value.split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      updated.secretRoomHint = container.querySelector('#f-lvl-secret').value.trim();

      const idx = draft.levels.findIndex((l) => l.id === activeLvl.id);
      if (idx >= 0) draft.levels[idx] = updated;
      onSaveDraft(draft);
      showStudioToast(`Saved "${updated.name}" to Draft.`);
      render();
    });

    container.querySelector('#lvl-delete-btn')?.addEventListener('click', () => {
      if (draft.levels.length <= 1) return;
      draft.levels = draft.levels.filter((l) => l.id !== activeLvl.id);
      draft.levels.forEach((l, i) => (l.order = i + 1));
      editingId = draft.levels[0]?.id || null;
      onSaveDraft(draft);
      showStudioToast('Level deleted from Draft.');
      render();
    });

    container.querySelector('#lvl-preview-btn')?.addEventListener('click', () => {
      if (activeLvl) onPreviewLevel(activeLvl.id);
    });
  };

  render();
}
