import { HIDDEN_OBJECT_TYPES } from '../../core/defaultContent.js';
import { deepClone, escapeHtml, generateId } from '../../core/utils.js';
import { openPuzzleModal } from '../../game/puzzleModal.js';

const PUZZLE_TYPES = [
  { id: 'multiple_choice', label: '1. Multiple-Choice Question' },
  { id: 'typing', label: '2. Steel Terminology Typing Challenge' },
  { id: 'word_puzzle', label: '3. Word / Scramble Puzzle' },
  { id: 'object_finding', label: '4. Object-Finding / Error Hunt' },
  { id: 'connection_matching', label: '5. Connection-Matching Puzzle' },
  { id: 'secret_code', label: '6. Secret Code Challenge' },
  { id: 'image_identification', label: '7. Image-Based Identification' },
];

const ZONES = ['Left Floor', 'Center Floor', 'Right Floor', 'Left Platform', 'Center Platform', 'Right Platform', 'Secret Alcove'];

export function renderPuzzleManagerView(container, { draft, onSaveDraft, showStudioToast }) {
  let editingId = draft.puzzles?.[0]?.id || null;
  let filterType = 'all';

  const render = () => {
    const levels = [...(draft.levels || [])].sort((a, b) => a.order - b.order);
    const imageAssets = (draft.assets || []).filter((a) => !a.builtIn && a.category !== 'audio' && a.category !== 'music');
    const filtered = (draft.puzzles || []).filter((p) => filterType === 'all' || p.type === filterType);
    const activePuz = (draft.puzzles || []).find((p) => p.id === editingId) || filtered[0] || null;
    if (activePuz) editingId = activePuz.id;

    container.innerHTML = `
      <div class="s-card" style="padding:14px 18px;">
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;">
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <select class="s-select" id="puz-filter-type" style="max-width:260px;">
              <option value="all">All 7 Challenge Types</option>
              ${PUZZLE_TYPES.map((t) => `<option value="${t.id}" ${filterType === t.id ? 'selected' : ''}>${escapeHtml(t.label)}</option>`).join('')}
            </select>
          </div>
          <button type="button" class="s-btn s-btn-primary" id="puz-add-btn">+ New Question / Puzzle</button>
        </div>
      </div>

      <div class="s-grid-2" style="grid-template-columns: 0.9fr 1.4fr;">
        <div class="s-card">
          <h3 style="margin-top:0;">Puzzles &amp; Questions (${filtered.length})</h3>
          <div style="display:flex;flex-direction:column;gap:8px;max-height:600px;overflow-y:auto;">
            ${filtered
              .map(
                (p) => `
              <div style="padding:11px;border:1px solid ${p.id === editingId ? 'var(--s-accent)' : 'var(--s-border)'};border-radius:8px;background:${p.id === editingId ? 'var(--s-accent-soft)' : '#fff'};display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div style="min-width:0;">
                  <div style="font-weight:600;font-size:13.5px;">${escapeHtml(p.title)}</div>
                  <div style="font-size:12px;color:var(--s-text-muted);">${escapeHtml(p.type)} • ${p.points} XP ${p.isGatekeeper ? '• ★ Main' : ''}</div>
                </div>
                <button type="button" class="s-btn s-btn-sm puz-sel-btn" data-id="${escapeHtml(p.id)}">Edit</button>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="s-card">
          ${
            !activePuz
              ? `<p>Select a puzzle or click "+ New Question / Puzzle".</p>`
              : `
            <div class="s-card-header">
              <h3 style="margin:0;">Visual Puzzle Builder</h3>
              <div style="display:flex;gap:8px;">
                <button type="button" class="s-btn s-btn-sm" id="puz-test-btn">▶ Test Puzzle</button>
                <button type="button" class="s-btn s-btn-danger s-btn-sm" id="puz-del-btn">Delete</button>
              </div>
            </div>

            <div class="s-toggle-row" style="padding-top:0;">
              <div><strong>Active</strong></div>
              <label class="s-switch">
                <input type="checkbox" id="fp-active" ${activePuz.active ? 'checked' : ''} />
                <span class="s-switch-slider"></span>
              </label>
            </div>
            <div class="s-toggle-row" style="margin-bottom:14px;">
              <div>
                <strong>Main Gatekeeper Puzzle</strong>
                <div class="s-help">Must be solved before collecting this level's Blueprint Fragment.</div>
              </div>
              <label class="s-switch">
                <input type="checkbox" id="fp-gate" ${activePuz.isGatekeeper ? 'checked' : ''} />
                <span class="s-switch-slider"></span>
              </label>
            </div>

            <div class="s-grid-2" style="gap:12px;">
              <div class="s-field">
                <label class="s-label">Title</label>
                <input class="s-input" id="fp-title" value="${escapeHtml(activePuz.title)}" />
              </div>
              <div class="s-field">
                <label class="s-label">Challenge Type</label>
                <select class="s-select" id="fp-type">
                  ${PUZZLE_TYPES.map((t) => `<option value="${t.id}" ${activePuz.type === t.id ? 'selected' : ''}>${escapeHtml(t.label)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="s-grid-2" style="gap:12px;">
              <div class="s-field">
                <label class="s-label">Level</label>
                <select class="s-select" id="fp-lvl">
                  ${levels.map((l) => `<option value="${l.id}" ${activePuz.levelId === l.id ? 'selected' : ''}>${escapeHtml(l.name)}</option>`).join('')}
                </select>
              </div>
              <div class="s-field">
                <label class="s-label">Station Sprite &amp; Zone</label>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                  <select class="s-select" id="fp-obj">
                    ${HIDDEN_OBJECT_TYPES.map((o) => `<option value="${o.id}" ${activePuz.objectType === o.id ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
                  </select>
                  <select class="s-select" id="fp-zone">
                    ${ZONES.map((z) => `<option value="${z}" ${activePuz.zone === z ? 'selected' : ''}>${z}</option>`).join('')}
                  </select>
                </div>
              </div>
            </div>

            <div class="s-field">
              <label class="s-label">Question / Challenge Prompt</label>
              <textarea class="s-textarea" id="fp-prompt" rows="2">${escapeHtml(activePuz.prompt)}</textarea>
            </div>

            <div class="s-grid-2" style="gap:12px;">
              <div class="s-field">
                <label class="s-label">Points (XP)</label>
                <input type="number" min="0" step="10" class="s-input" id="fp-points" value="${Number(activePuz.points || 100)}" />
              </div>
              <div class="s-field">
                <label class="s-label">Attach Image / Schematic</label>
                <select class="s-select" id="fp-img-asset">
                  <option value="">None / Built-in Schematic</option>
                  ${imageAssets.map((a) => `<option value="${a.id}" ${activePuz.imageAssetId === a.id ? 'selected' : ''}>Uploaded: ${escapeHtml(a.name)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div id="fp-type-specific" style="padding:14px;background:#f8fafc;border:1px solid var(--s-border);border-radius:8px;margin-bottom:14px;">
              ${renderTypeSpecificFields(activePuz)}
            </div>

            <div class="s-grid-2" style="gap:12px;">
              <div class="s-field">
                <label class="s-label">Optional Hint</label>
                <input class="s-input" id="fp-hint" value="${escapeHtml(activePuz.hint || '')}" />
              </div>
              <div class="s-field">
                <label class="s-label">Success Feedback Message</label>
                <input class="s-input" id="fp-exp" value="${escapeHtml(activePuz.explanation || '')}" />
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="s-btn s-btn-primary" id="puz-save-btn">Save Puzzle Changes</button>
            </div>
          `
          }
        </div>
      </div>
    `;

    container.querySelector('#puz-filter-type')?.addEventListener('change', (e) => {
      filterType = e.target.value;
      render();
    });

    container.querySelectorAll('.puz-sel-btn').forEach((b) => {
      b.addEventListener('click', () => {
        editingId = b.dataset.id;
        render();
      });
    });

    container.querySelector('#fp-type')?.addEventListener('change', (e) => {
      if (!activePuz) return;
      activePuz.type = e.target.value;
      if (activePuz.type === 'multiple_choice' || activePuz.type === 'image_identification') {
        activePuz.options = activePuz.options?.length >= 2 ? activePuz.options : ['Option A', 'Option B', 'Option C'];
        activePuz.correctAnswer = activePuz.options[0];
      } else if (activePuz.type === 'typing') {
        activePuz.words = activePuz.words?.length ? activePuz.words : ['WELD', 'BOLT', 'GUSSET'];
      } else if (activePuz.type === 'connection_matching') {
        activePuz.pairs = activePuz.pairs?.length ? activePuz.pairs : [
          { left: 'Gusset Plate', right: 'Connects diagonal bracing' },
          { left: 'Shear Cleat', right: 'Transfers beam shear reaction' },
        ];
      } else if (activePuz.type === 'object_finding') {
        activePuz.hotspots = activePuz.hotspots?.length ? activePuz.hotspots : [
          { id: 'spot-1', label: 'Error Callout 1', xPercent: 30, yPercent: 35, tolerance: 15 },
        ];
      }
      render();
    });

    container.querySelector('#puz-add-btn')?.addEventListener('click', () => {
      const created = {
        id: generateId('puz'),
        levelId: levels[0]?.id || 'level-1',
        title: 'New Engineering Challenge',
        type: 'multiple_choice',
        zone: 'Center Floor',
        objectType: 'terminal',
        isGatekeeper: false,
        difficulty: 'easy',
        points: 100,
        active: true,
        prompt: 'Enter your steel detailing question here.',
        options: ['Answer 1', 'Answer 2', 'Answer 3'],
        correctAnswer: 'Answer 1',
        hint: 'Add a helpful hint.',
        explanation: 'Great job!',
      };
      draft.puzzles.unshift(created);
      editingId = created.id;
      onSaveDraft(draft);
      showStudioToast('New puzzle created.');
      render();
    });

    container.querySelector('#puz-save-btn')?.addEventListener('click', () => {
      if (!activePuz) return;
      const updated = collectPuzzleFromForm(container, activePuz);
      const idx = draft.puzzles.findIndex((p) => p.id === activePuz.id);
      if (idx >= 0) draft.puzzles[idx] = updated;
      onSaveDraft(draft);
      showStudioToast(`Saved puzzle "${updated.title}".`);
      render();
    });

    container.querySelector('#puz-del-btn')?.addEventListener('click', () => {
      if (!activePuz) return;
      draft.puzzles = draft.puzzles.filter((p) => p.id !== activePuz.id);
      editingId = draft.puzzles[0]?.id || null;
      onSaveDraft(draft);
      showStudioToast('Puzzle deleted.');
      render();
    });

    container.querySelector('#puz-test-btn')?.addEventListener('click', () => {
      if (!activePuz) return;
      const previewPuz = collectPuzzleFromForm(container, activePuz);
      openPuzzleModal({
        puzzle: previewPuz,
        player: { progress: { solvedPuzzles: [], discoveredClues: [] } },
        content: draft,
        onSolved: () => showStudioToast('Test check passed!'),
      });
    });
  };

  render();
}

function renderTypeSpecificFields(puz) {
  if (puz.type === 'multiple_choice' || puz.type === 'image_identification') {
    const opts = puz.options || ['Option A', 'Option B'];
    return `
      <div class="s-field">
        <label class="s-label">Answer Options (one per line)</label>
        <textarea class="s-textarea" id="fp-mc-opts" rows="4">${escapeHtml(opts.join('\n'))}</textarea>
      </div>
      <div class="s-field" style="margin-bottom:0;">
        <label class="s-label">Exact Correct Option</label>
        <input class="s-input" id="fp-mc-ans" value="${escapeHtml(puz.correctAnswer || opts[0] || '')}" />
        <div class="s-help">Must match one of the lines above.</div>
      </div>
    `;
  }
  if (puz.type === 'typing') {
    return `
      <div class="s-field" style="margin-bottom:0;">
        <label class="s-label">Steel Terms to Type (comma-separated)</label>
        <input class="s-input" id="fp-typing-words" value="${escapeHtml((puz.words || []).join(', '))}" />
      </div>
    `;
  }
  if (puz.type === 'word_puzzle' || puz.type === 'secret_code') {
    return `
      ${
        puz.type === 'word_puzzle'
          ? `<div class="s-field">
              <label class="s-label">Scrambled Word / Clue Letters</label>
              <input class="s-input" id="fp-scrambled" value="${escapeHtml(puz.scrambledWord || '')}" />
            </div>`
          : ''
      }
      <div class="s-field" style="margin-bottom:0;">
        <label class="s-label">Secret Correct Word / Code</label>
        <input class="s-input" id="fp-code-ans" value="${escapeHtml(puz.correctAnswer || '')}" />
      </div>
    `;
  }
  if (puz.type === 'connection_matching') {
    const pairs = puz.pairs || [];
    return `
      <div class="s-field" style="margin-bottom:0;">
        <label class="s-label">Matching Pairs (Format: Left Term = Right Description, one pair per line)</label>
        <textarea class="s-textarea" id="fp-match-pairs" rows="4">${escapeHtml(
          pairs.map((p) => `${p.left} = ${p.right}`).join('\n')
        )}</textarea>
      </div>
    `;
  }
  if (puz.type === 'object_finding') {
    const spots = puz.hotspots || [];
    return `
      <div class="s-field" style="margin-bottom:0;">
        <label class="s-label">Target Hotspots (Format: Label | X% | Y%, one per line — 0 to 100%)</label>
        <textarea class="s-textarea" id="fp-hotspots" rows="4">${escapeHtml(
          spots.map((s) => `${s.label} | ${s.xPercent} | ${s.yPercent}`).join('\n')
        )}</textarea>
        <div class="s-help">Players click these target spots on the attached image or built-in schematic.</div>
      </div>
    `;
  }
  return '';
}

function collectPuzzleFromForm(container, basePuz) {
  const updated = deepClone(basePuz);
  updated.active = container.querySelector('#fp-active').checked;
  updated.isGatekeeper = container.querySelector('#fp-gate').checked;
  updated.title = container.querySelector('#fp-title').value.trim() || 'Untitled Puzzle';
  updated.type = container.querySelector('#fp-type').value;
  updated.levelId = container.querySelector('#fp-lvl').value;
  updated.objectType = container.querySelector('#fp-obj').value;
  updated.zone = container.querySelector('#fp-zone').value;
  updated.prompt = container.querySelector('#fp-prompt').value.trim();
  updated.points = Number(container.querySelector('#fp-points').value) || 100;
  updated.imageAssetId = container.querySelector('#fp-img-asset').value || '';
  updated.hint = container.querySelector('#fp-hint').value.trim();
  updated.explanation = container.querySelector('#fp-exp').value.trim();

  if (updated.type === 'multiple_choice' || updated.type === 'image_identification') {
    updated.options = container
      .querySelector('#fp-mc-opts')
      .value.split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    updated.correctAnswer = container.querySelector('#fp-mc-ans').value.trim();
  } else if (updated.type === 'typing') {
    updated.words = container
      .querySelector('#fp-typing-words')
      .value.split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  } else if (updated.type === 'word_puzzle' || updated.type === 'secret_code') {
    const scr = container.querySelector('#fp-scrambled');
    if (scr) updated.scrambledWord = scr.value.trim();
    updated.correctAnswer = container.querySelector('#fp-code-ans').value.trim();
  } else if (updated.type === 'connection_matching') {
    updated.pairs = container
      .querySelector('#fp-match-pairs')
      .value.split('\n')
      .map((line) => line.split('='))
      .filter((parts) => parts.length >= 2)
      .map((parts) => ({ left: parts[0].trim(), right: parts.slice(1).join('=').trim() }));
  } else if (updated.type === 'object_finding') {
    updated.hotspots = container
      .querySelector('#fp-hotspots')
      .value.split('\n')
      .map((line, i) => {
        const [label, x, y] = line.split('|').map((s) => s.trim());
        if (!label) return null;
        return {
          id: `spot-${i + 1}`,
          label,
          xPercent: Math.max(5, Math.min(95, Number(x) || 50)),
          yPercent: Math.max(5, Math.min(95, Number(y) || 50)),
          tolerance: 15,
        };
      })
      .filter(Boolean);
  }

  return updated;
}
