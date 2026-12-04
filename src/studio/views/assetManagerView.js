import { escapeHtml, generateId, readFileAsDataUrl, validateAssetFile } from '../../core/utils.js';

const ASSET_CATEGORIES = [
  { id: 'background', label: 'Background Image', kind: 'image' },
  { id: 'character', label: 'Character Image', kind: 'image' },
  { id: 'sprite', label: 'Object Sprite / Puzzle Diagram', kind: 'image' },
  { id: 'decoration', label: 'Christmas Decoration', kind: 'image' },
  { id: 'icon', label: 'Achievement Icon', kind: 'image' },
  { id: 'sfx', label: 'Sound Effect', kind: 'audio' },
  { id: 'music', label: 'Game Music', kind: 'audio' },
];

export function renderAssetManagerView(container, { draft, onSaveDraft, showStudioToast }) {
  const render = () => {
    const assets = draft.assets || [];

    container.innerHTML = `
      <div class="s-card">
        <div class="s-card-header">
          <div>
            <h3 style="margin:0;">Upload New Media Asset</h3>
            <div class="s-help">Supported: PNG, JPG, GIF, WebP, SVG (under 1.5 MB) and MP3, WAV, OGG audio (under 3 MB).</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1.2fr auto;gap:12px;align-items:end;">
          <div class="s-field" style="margin-bottom:0;">
            <label class="s-label">Asset Name</label>
            <input class="s-input" id="ast-name" placeholder="e.g. Custom Gusset Diagram" />
          </div>
          <div class="s-field" style="margin-bottom:0;">
            <label class="s-label">Category</label>
            <select class="s-select" id="ast-cat">
              ${ASSET_CATEGORIES.map((c) => `<option value="${c.id}">${escapeHtml(c.label)}</option>`).join('')}
            </select>
          </div>
          <div class="s-field" style="margin-bottom:0;">
            <label class="s-label">Choose File</label>
            <input type="file" class="s-input" id="ast-file" accept="image/*,audio/*" />
          </div>
          <button type="button" class="s-btn s-btn-primary" id="ast-upload-btn">Upload &amp; Validate</button>
        </div>
        <div id="ast-err" style="margin-top:10px;color:var(--s-danger);font-size:13px;"></div>
      </div>

      <div class="s-card">
        <h3 style="margin-top:0;">Asset Library (${assets.length})</h3>
        <div class="s-grid-2" style="grid-template-columns:repeat(auto-fill,minmax(270px,1fr));">
          ${assets
            .map((a) => {
              const isAudio = a.category === 'audio' || a.category === 'sfx' || a.category === 'music';
              return `
              <div style="border:1px solid var(--s-border);border-radius:8px;padding:14px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;">
                    <span class="s-badge s-badge-blue">${escapeHtml(a.category)}</span>
                    ${a.builtIn ? '<span class="s-badge s-badge-gray">Built-in</span>' : '<span class="s-badge s-badge-green">Custom</span>'}
                  </div>
                  <div style="font-weight:600;margin-bottom:8px;">${escapeHtml(a.name)}</div>
                  ${
                    a.builtIn
                      ? `<div style="padding:18px;background:#f8fafc;border-radius:6px;text-align:center;font-size:12.5px;color:var(--s-text-muted);">${escapeHtml(a.previewNote || 'Built-in retro asset')}</div>`
                      : isAudio
                        ? `<audio controls src="${escapeHtml(a.dataUrl)}" style="width:100%;"></audio>`
                        : `<div style="background:#0b1426;border-radius:6px;padding:8px;text-align:center;"><img src="${escapeHtml(a.dataUrl)}" alt="${escapeHtml(a.name)}" style="max-width:100%;max-height:140px;object-fit:contain;" /></div>`
                  }
                </div>
                ${
                  a.builtIn
                    ? `<div style="font-size:12px;color:var(--s-text-muted);">Always available as safe fallback.</div>`
                    : `
                  <div style="display:flex;gap:8px;justify-content:flex-end;">
                    <label class="s-btn s-btn-sm" style="cursor:pointer;">
                      Replace
                      <input type="file" class="ast-replace-input" data-id="${escapeHtml(a.id)}" accept="${isAudio ? 'audio/*' : 'image/*'}" style="display:none;" />
                    </label>
                    <button type="button" class="s-btn s-btn-danger s-btn-sm ast-del-btn" data-id="${escapeHtml(a.id)}">Remove</button>
                  </div>
                `
                }
              </div>
            `;
            })
            .join('')}
        </div>
      </div>
    `;

    container.querySelector('#ast-upload-btn')?.addEventListener('click', async () => {
      const cat = container.querySelector('#ast-cat').value;
      const catMeta = ASSET_CATEGORIES.find((c) => c.id === cat);
      const fileInput = container.querySelector('#ast-file');
      const file = fileInput.files?.[0];
      const errEl = container.querySelector('#ast-err');
      errEl.textContent = '';

      const check = validateAssetFile(file, catMeta?.kind || 'image');
      if (!check.ok) {
        errEl.textContent = check.message;
        return;
      }

      try {
        const dataUrl = await readFileAsDataUrl(file);
        const name = container.querySelector('#ast-name').value.trim() || file.name;
        draft.assets.unshift({
          id: generateId('asset'),
          name,
          category: cat,
          builtIn: false,
          mimeType: file.type,
          dataUrl,
        });
        onSaveDraft(draft);
        showStudioToast(`Uploaded "${name}" successfully.`);
        render();
      } catch (err) {
        errEl.textContent = err.message || 'Could not process this file.';
      }
    });

    container.querySelectorAll('.ast-replace-input').forEach((inp) => {
      inp.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        const id = inp.dataset.id;
        const target = draft.assets.find((a) => a.id === id);
        if (!target || !file) return;
        const catMeta = ASSET_CATEGORIES.find((c) => c.id === target.category);
        const check = validateAssetFile(file, catMeta?.kind || 'image');
        if (!check.ok) {
          showStudioToast(check.message, 'error');
          return;
        }
        target.dataUrl = await readFileAsDataUrl(file);
        target.mimeType = file.type;
        onSaveDraft(draft);
        showStudioToast(`Replaced "${target.name}".`);
        render();
      });
    });

    container.querySelectorAll('.ast-del-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        draft.assets = draft.assets.filter((a) => a.id !== id);
        onSaveDraft(draft);
        showStudioToast('Asset removed.');
        render();
      });
    });
  };

  render();
}
