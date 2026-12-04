import { HIDDEN_OBJECT_TYPES } from '../../core/defaultContent.js';
import { deepClone, escapeHtml, generateId } from '../../core/utils.js';

const ZONES = [
  'Left Floor',
  'Left Corner',
  'Center Floor',
  'Right Floor',
  'Left Upper Ledge',
  'Upper Mezzanine',
  'Center Platform',
  'Upper Crane Platform',
  'Right Platform',
  'Secret Alcove',
];

export function renderEggManagerView(container, { draft, onSaveDraft, showStudioToast }) {
  let search = '';
  let filterCat = 'all';
  let filterLvl = 'all';
  let editingId = draft.easterEggs?.[0]?.id || null;

  const render = () => {
    const levels = [...(draft.levels || [])].sort((a, b) => a.order - b.order);
    const filtered = (draft.easterEggs || []).filter((e) => {
      if (filterCat !== 'all' && e.category !== filterCat) return false;
      if (filterLvl !== 'all' && e.levelId !== filterLvl) return false;
      if (search && !`${e.name} ${e.clueDescription} ${e.secretAnswer}`.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      return true;
    });

    const activeEgg = (draft.easterEggs || []).find((e) => e.id === editingId) || filtered[0] || null;
    if (activeEgg) editingId = activeEgg.id;

    container.innerHTML = `
      <div class="s-card" style="padding:14px 18px;">
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;">
          <div style="display:flex;flex-wrap:wrap;gap:10px;flex:1;">
            <input class="s-input" id="egg-search" placeholder="Search Easter eggs..." value="${escapeHtml(search)}" style="max-width:240px;" />
            <select class="s-select" id="egg-f-cat" style="max-width:170px;">
              <option value="all">All Categories</option>
              <option value="progression" ${filterCat === 'progression' ? 'selected' : ''}>Progression Clue</option>
              <option value="bonus" ${filterCat === 'bonus' ? 'selected' : ''}>Bonus Easter Egg</option>
              <option value="developer" ${filterCat === 'developer' ? 'selected' : ''}>Developer Easter Egg</option>
            </select>
            <select class="s-select" id="egg-f-lvl" style="max-width:210px;">
              <option value="all">All Levels</option>
              ${levels.map((l) => `<option value="${l.id}" ${filterLvl === l.id ? 'selected' : ''}>${escapeHtml(l.shortTitle || l.name)}</option>`).join('')}
            </select>
          </div>
          <button type="button" class="s-btn s-btn-primary" id="egg-add-btn">+ Create Easter Egg</button>
        </div>
      </div>

      <div class="s-grid-2" style="grid-template-columns: 0.95fr 1.35fr;">
        <div class="s-card">
          <h3 style="margin-top:0;">Easter Eggs (${filtered.length})</h3>
          <div style="display:flex;flex-direction:column;gap:8px;max-height:560px;overflow-y:auto;">
            ${filtered
              .map(
                (e) => `
              <div style="padding:11px;border:1px solid ${e.id === editingId ? 'var(--s-accent)' : 'var(--s-border)'};border-radius:8px;background:${e.id === editingId ? 'var(--s-accent-soft)' : '#fff'};display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div style="min-width:0;">
                  <div style="font-weight:600;font-size:13.5px;">${escapeHtml(e.name)}</div>
                  <div style="font-size:12px;color:var(--s-text-muted);">
                    ${escapeHtml(e.category.toUpperCase())} • ${e.points} XP • ${e.active ? 'Active' : 'Inactive'}
                  </div>
                </div>
                <button type="button" class="s-btn s-btn-sm egg-select-btn" data-id="${escapeHtml(e.id)}">Edit</button>
              </div>
            `
              )
              .join('') || '<p style="color:var(--s-text-muted);">No matching Easter eggs.</p>'}
          </div>
        </div>

        <div class="s-card">
          ${
            !activeEgg
              ? `<p>Select an Easter egg or click "+ Create Easter Egg".</p>`
              : `
            <div class="s-card-header">
              <h3 style="margin:0;">Edit Easter Egg</h3>
              <button type="button" class="s-btn s-btn-danger s-btn-sm" id="egg-del-btn">Delete</button>
            </div>

            <div class="s-toggle-row" style="padding-top:0;margin-bottom:12px;">
              <div>
                <strong>Active in Game</strong>
                <div class="s-help">Turn off to hide this Easter egg without deleting it.</div>
              </div>
              <label class="s-switch">
                <input type="checkbox" id="fe-active" ${activeEgg.active ? 'checked' : ''} />
                <span class="s-switch-slider"></span>
              </label>
            </div>

            <div class="s-grid-2" style="gap:12px;">
              <div class="s-field">
                <label class="s-label">Easter Egg Name</label>
                <input class="s-input" id="fe-name" value="${escapeHtml(activeEgg.name)}" />
              </div>
              <div class="s-field">
                <label class="s-label">Category</label>
                <select class="s-select" id="fe-cat">
                  <option value="progression" ${activeEgg.category === 'progression' ? 'selected' : ''}>Progression Clue (Required Story Clue)</option>
                  <option value="bonus" ${activeEgg.category === 'bonus' ? 'selected' : ''}>Bonus Easter Egg (Optional XP)</option>
                  <option value="developer" ${activeEgg.category === 'developer' ? 'selected' : ''}>Developer Easter Egg (Funny R&amp;D Reference)</option>
                </select>
              </div>
            </div>

            <div class="s-grid-2" style="gap:12px;">
              <div class="s-field">
                <label class="s-label">Level</label>
                <select class="s-select" id="fe-lvl">
                  ${levels.map((l) => `<option value="${l.id}" ${activeEgg.levelId === l.id ? 'selected' : ''}>${escapeHtml(l.name)}</option>`).join('')}
                </select>
              </div>
              <div class="s-field">
                <label class="s-label">Hidden Object Sprite</label>
                <select class="s-select" id="fe-obj">
                  ${HIDDEN_OBJECT_TYPES.map((o) => `<option value="${o.id}" ${activeEgg.hiddenObject === o.id ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="s-grid-3" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;">
              <div class="s-field">
                <label class="s-label">Location Zone</label>
                <select class="s-select" id="fe-zone">
                  ${ZONES.map((z) => `<option value="${z}" ${activeEgg.zone === z ? 'selected' : ''}>${z}</option>`).join('')}
                </select>
              </div>
              <div class="s-field">
                <label class="s-label">Reward Points (XP)</label>
                <input type="number" min="0" step="10" class="s-input" id="fe-points" value="${Number(activeEgg.points || 150)}" />
              </div>
              <div class="s-field">
                <label class="s-label">Difficulty</label>
                <select class="s-select" id="fe-diff">
                  ${['easy', 'medium', 'hard'].map((d) => `<option value="${d}" ${activeEgg.difficulty === d ? 'selected' : ''}>${d}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="s-field">
              <label class="s-label">Clue Description (shown when player inspects object)</label>
              <textarea class="s-textarea" id="fe-clue" rows="3">${escapeHtml(activeEgg.clueDescription)}</textarea>
            </div>

            <div class="s-grid-2" style="gap:12px;">
              <div class="s-field">
                <label class="s-label">Secret Word / Answer (optional for Bonus eggs)</label>
                <input class="s-input" id="fe-secret" placeholder="e.g. GUSSET or leave blank" value="${escapeHtml(activeEgg.secretAnswer || '')}" />
              </div>
              <div class="s-field">
                <label class="s-label">Hint</label>
                <input class="s-input" id="fe-hint" value="${escapeHtml(activeEgg.hint || '')}" />
              </div>
            </div>

            <div style="margin-top:12px;padding:14px;border-radius:8px;background:#0b1426;color:#f4f7fb;">
              <div style="font-size:11px;text-transform:uppercase;color:#f5c542;font-weight:700;">Live Player Clue Preview</div>
              <div id="fe-preview-title" style="font-weight:700;margin:4px 0;">${escapeHtml(activeEgg.name)}</div>
              <div id="fe-preview-body" style="font-size:13px;color:#dbeafe;">${escapeHtml(activeEgg.clueDescription)}</div>
            </div>

            <div style="display:flex;justify-content:flex-end;margin-top:14px;">
              <button type="button" class="s-btn s-btn-primary" id="egg-save-btn">Save Easter Egg</button>
            </div>
          `
          }
        </div>
      </div>
    `;

    container.querySelector('#egg-search')?.addEventListener('input', (e) => {
      search = e.target.value;
      render();
    });
    container.querySelector('#egg-f-cat')?.addEventListener('change', (e) => {
      filterCat = e.target.value;
      render();
    });
    container.querySelector('#egg-f-lvl')?.addEventListener('change', (e) => {
      filterLvl = e.target.value;
      render();
    });

    container.querySelectorAll('.egg-select-btn').forEach((b) => {
      b.addEventListener('click', () => {
        editingId = b.dataset.id;
        render();
      });
    });

    // Live clue preview updates
    container.querySelector('#fe-name')?.addEventListener('input', (e) => {
      const el = container.querySelector('#fe-preview-title');
      if (el) el.textContent = e.target.value;
    });
    container.querySelector('#fe-clue')?.addEventListener('input', (e) => {
      const el = container.querySelector('#fe-preview-body');
      if (el) el.textContent = e.target.value;
    });

    container.querySelector('#egg-add-btn')?.addEventListener('click', () => {
      const created = {
        id: generateId('egg'),
        name: 'New Steel Easter Egg',
        levelId: levels[0]?.id || 'level-1',
        hiddenObject: 'gift_box',
        zone: 'Center Floor',
        clueDescription: 'Describe the clue or funny steel detailing message players discover here!',
        secretAnswer: '',
        category: 'bonus',
        points: 150,
        hint: 'Look around the center floor.',
        difficulty: 'easy',
        active: true,
      };
      draft.easterEggs.unshift(created);
      editingId = created.id;
      onSaveDraft(draft);
      showStudioToast('New Easter egg added to Draft.');
      render();
    });

    container.querySelector('#egg-save-btn')?.addEventListener('click', () => {
      if (!activeEgg) return;
      const updated = deepClone(activeEgg);
      updated.active = container.querySelector('#fe-active').checked;
      updated.name = container.querySelector('#fe-name').value.trim() || 'Untitled Egg';
      updated.category = container.querySelector('#fe-cat').value;
      updated.levelId = container.querySelector('#fe-lvl').value;
      updated.hiddenObject = container.querySelector('#fe-obj').value;
      updated.zone = container.querySelector('#fe-zone').value;
      updated.points = Number(container.querySelector('#fe-points').value) || 0;
      updated.difficulty = container.querySelector('#fe-diff').value;
      updated.clueDescription = container.querySelector('#fe-clue').value.trim();
      updated.secretAnswer = container.querySelector('#fe-secret').value.trim();
      updated.hint = container.querySelector('#fe-hint').value.trim();

      const idx = draft.easterEggs.findIndex((e) => e.id === activeEgg.id);
      if (idx >= 0) draft.easterEggs[idx] = updated;
      onSaveDraft(draft);
      showStudioToast(`Saved Easter egg "${updated.name}".`);
      render();
    });

    container.querySelector('#egg-del-btn')?.addEventListener('click', () => {
      if (!activeEgg) return;
      draft.easterEggs = draft.easterEggs.filter((e) => e.id !== activeEgg.id);
      editingId = draft.easterEggs[0]?.id || null;
      onSaveDraft(draft);
      showStudioToast('Easter egg deleted.');
      render();
    });
  };

  render();
}
