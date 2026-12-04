import { deepClone, escapeHtml, generateId } from '../../core/utils.js';

const ICON_CHOICES = ['🎄', '🏗️', '📐', '🥚', '🔬', '⚡', '🎅', '⭐', '🏆', '🔧', '❄️', '🔩'];

const RULE_TYPES = [
  { id: 'level_complete', label: 'Complete a Specific Level' },
  { id: 'puzzles_solved', label: 'Solve N Engineering Puzzles' },
  { id: 'eggs_found', label: 'Find N Bonus/Developer Easter Eggs' },
  { id: 'fast_level', label: 'Finish Any Level Under N Seconds (Optional Speed Badge)' },
  { id: 'score_reach', label: 'Reach Total XP Score' },
  { id: 'game_complete', label: 'Complete the Entire Game' },
];

export function renderRewardManagerView(container, { draft, onSaveDraft, showStudioToast }) {
  let editingId = draft.achievements?.[0]?.id || null;

  const render = () => {
    const achievements = draft.achievements || [];
    const activeAch = achievements.find((a) => a.id === editingId) || achievements[0] || null;
    if (activeAch) editingId = activeAch.id;
    const scoring = draft.settings?.scoring || {};

    container.innerHTML = `
      <div class="s-card">
        <div class="s-card-header">
          <div>
            <h3 style="margin:0;">XP Scoring Rules</h3>
            <div class="s-help">Configure points awarded for each milestone across the game.</div>
          </div>
          <button type="button" class="s-btn s-btn-primary s-btn-sm" id="sc-save-btn">Save Scoring</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:12px;">
          <div class="s-field"><label class="s-label">Complete a Level</label><input type="number" class="s-input" id="sc-lvl" value="${Number(scoring.levelComplete || 200)}" /></div>
          <div class="s-field"><label class="s-label">Progression Clue</label><input type="number" class="s-input" id="sc-clue" value="${Number(scoring.progressionClue || 100)}" /></div>
          <div class="s-field"><label class="s-label">Bonus Easter Egg</label><input type="number" class="s-input" id="sc-egg" value="${Number(scoring.bonusEgg || 150)}" /></div>
          <div class="s-field"><label class="s-label">Solve a Puzzle</label><input type="number" class="s-input" id="sc-puz" value="${Number(scoring.puzzleSolve || 100)}" /></div>
          <div class="s-field"><label class="s-label">Typing Challenge</label><input type="number" class="s-input" id="sc-typ" value="${Number(scoring.typingChallenge || 100)}" /></div>
          <div class="s-field"><label class="s-label">Final Vault Complete</label><input type="number" class="s-input" id="sc-vault" value="${Number(scoring.finalVault || 500)}" /></div>
        </div>
      </div>

      <div class="s-grid-2" style="grid-template-columns: 0.95fr 1.35fr;">
        <div class="s-card">
          <div class="s-card-header">
            <h3 style="margin:0;">Achievements (${achievements.length})</h3>
            <button type="button" class="s-btn s-btn-primary s-btn-sm" id="ach-add-btn">+ New Achievement</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${achievements
              .map(
                (a) => `
              <div style="padding:11px;border:1px solid ${a.id === editingId ? 'var(--s-accent)' : 'var(--s-border)'};border-radius:8px;background:${a.id === editingId ? 'var(--s-accent-soft)' : '#fff'};display:flex;justify-content:space-between;align-items:center;gap:10px;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span style="font-size:22px;">${escapeHtml(a.icon || '🏆')}</span>
                  <div>
                    <div style="font-weight:600;font-size:13.5px;">${escapeHtml(a.name)}</div>
                    <div style="font-size:12px;color:var(--s-text-muted);">+${Number(a.points || 0)} XP • ${a.active ? 'Enabled' : 'Disabled'}</div>
                  </div>
                </div>
                <button type="button" class="s-btn s-btn-sm ach-sel-btn" data-id="${escapeHtml(a.id)}">Edit</button>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="s-card">
          ${
            !activeAch
              ? `<p>Select or create an achievement.</p>`
              : `
            <div class="s-card-header">
              <h3 style="margin:0;">Edit Achievement</h3>
              <button type="button" class="s-btn s-btn-danger s-btn-sm" id="ach-del-btn">Delete</button>
            </div>

            <div class="s-toggle-row" style="padding-top:0;margin-bottom:12px;">
              <div><strong>Achievement Enabled</strong></div>
              <label class="s-switch">
                <input type="checkbox" id="fa-active" ${activeAch.active ? 'checked' : ''} />
                <span class="s-switch-slider"></span>
              </label>
            </div>

            <div class="s-grid-2" style="gap:12px;">
              <div class="s-field">
                <label class="s-label">Achievement Name</label>
                <input class="s-input" id="fa-name" value="${escapeHtml(activeAch.name)}" />
              </div>
              <div class="s-field">
                <label class="s-label">Reward Points (XP)</label>
                <input type="number" min="0" step="10" class="s-input" id="fa-pts" value="${Number(activeAch.points || 100)}" />
              </div>
            </div>

            <div class="s-field">
              <label class="s-label">Description</label>
              <input class="s-input" id="fa-desc" value="${escapeHtml(activeAch.description)}" />
            </div>

            <div class="s-field">
              <label class="s-label">Choose Icon</label>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${ICON_CHOICES.map(
                  (ic) => `
                  <button type="button" class="s-btn s-btn-sm icon-pick ${activeAch.icon === ic ? 's-btn-primary' : ''}" data-icon="${ic}" style="font-size:18px;padding:6px 10px;">
                    ${ic}
                  </button>
                `
                ).join('')}
              </div>
            </div>

            <div class="s-grid-2" style="gap:12px;">
              <div class="s-field">
                <label class="s-label">Unlock Condition</label>
                <select class="s-select" id="fa-rule">
                  ${RULE_TYPES.map((r) => `<option value="${r.id}" ${activeAch.ruleType === r.id ? 'selected' : ''}>${escapeHtml(r.label)}</option>`).join('')}
                </select>
              </div>
              <div class="s-field">
                <label class="s-label">Condition Target (Level ID or Number)</label>
                <input class="s-input" id="fa-target" value="${escapeHtml(String(activeAch.ruleTarget ?? ''))}" />
                <div class="s-help">e.g. "level-1", "4" puzzles, or "500" XP</div>
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="s-btn s-btn-primary" id="ach-save-btn">Save Achievement</button>
            </div>
          `
          }
        </div>
      </div>
    `;

    container.querySelector('#sc-save-btn')?.addEventListener('click', () => {
      draft.settings.scoring = {
        levelComplete: Number(container.querySelector('#sc-lvl').value) || 200,
        progressionClue: Number(container.querySelector('#sc-clue').value) || 100,
        bonusEgg: Number(container.querySelector('#sc-egg').value) || 150,
        puzzleSolve: Number(container.querySelector('#sc-puz').value) || 100,
        typingChallenge: Number(container.querySelector('#sc-typ').value) || 100,
        finalVault: Number(container.querySelector('#sc-vault').value) || 500,
      };
      onSaveDraft(draft);
      showStudioToast('Scoring configuration saved.');
    });

    container.querySelectorAll('.ach-sel-btn').forEach((b) => {
      b.addEventListener('click', () => {
        editingId = b.dataset.id;
        render();
      });
    });

    container.querySelectorAll('.icon-pick').forEach((b) => {
      b.addEventListener('click', () => {
        if (!activeAch) return;
        activeAch.icon = b.dataset.icon;
        render();
      });
    });

    container.querySelector('#ach-add-btn')?.addEventListener('click', () => {
      const created = {
        id: generateId('ach'),
        name: 'New Engineering Honor',
        description: 'Awarded for outstanding holiday steel detailing.',
        icon: '🏆',
        points: 150,
        ruleType: 'puzzles_solved',
        ruleTarget: 2,
        active: true,
      };
      draft.achievements.push(created);
      editingId = created.id;
      onSaveDraft(draft);
      showStudioToast('New achievement added.');
      render();
    });

    container.querySelector('#ach-save-btn')?.addEventListener('click', () => {
      if (!activeAch) return;
      const updated = deepClone(activeAch);
      updated.active = container.querySelector('#fa-active').checked;
      updated.name = container.querySelector('#fa-name').value.trim() || 'Achievement';
      updated.points = Number(container.querySelector('#fa-pts').value) || 0;
      updated.description = container.querySelector('#fa-desc').value.trim();
      updated.ruleType = container.querySelector('#fa-rule').value;
      const rawTarget = container.querySelector('#fa-target').value.trim();
      updated.ruleTarget = /^\d+$/.test(rawTarget) ? Number(rawTarget) : rawTarget;

      const idx = draft.achievements.findIndex((a) => a.id === activeAch.id);
      if (idx >= 0) draft.achievements[idx] = updated;
      onSaveDraft(draft);
      showStudioToast(`Saved achievement "${updated.name}".`);
      render();
    });

    container.querySelector('#ach-del-btn')?.addEventListener('click', () => {
      if (!activeAch) return;
      draft.achievements = draft.achievements.filter((a) => a.id !== activeAch.id);
      editingId = draft.achievements[0]?.id || null;
      onSaveDraft(draft);
      showStudioToast('Achievement removed.');
      render();
    });
  };

  render();
}
