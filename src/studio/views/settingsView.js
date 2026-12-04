import { escapeHtml } from '../../core/utils.js';

export function renderSettingsView(container, { draft, onSaveDraft, showStudioToast }) {
  const s = draft.settings || {};

  container.innerHTML = `
    <div class="s-card">
      <div class="s-card-header">
        <div>
          <h3 style="margin:0;">General Game Settings</h3>
          <div class="s-help">Control title branding, audio defaults, difficulty, and player accessibility.</div>
        </div>
        <button type="button" class="s-btn s-btn-primary" id="set-save-btn">Save Settings</button>
      </div>

      <div class="s-grid-2" style="gap:14px;">
        <div class="s-field">
          <label class="s-label">Game Title</label>
          <input class="s-input" id="gs-title" value="${escapeHtml(s.gameTitle || "SANTA'S STEEL HUNT")}" />
        </div>
        <div class="s-field">
          <label class="s-label">Subtitle</label>
          <input class="s-input" id="gs-sub" value="${escapeHtml(s.gameSubtitle || 'THE LOST CHRISTMAS BLUEPRINT')}" />
        </div>
      </div>

      <div class="s-grid-3" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;">
        <div class="s-field">
          <label class="s-label">Default Difficulty</label>
          <select class="s-select" id="gs-diff">
            <option value="relaxed" ${s.difficulty === 'relaxed' ? 'selected' : ''}>Relaxed (Holiday Fun)</option>
            <option value="standard" ${s.difficulty === 'standard' ? 'selected' : ''}>Standard (Recommended)</option>
            <option value="challenge" ${s.difficulty === 'challenge' ? 'selected' : ''}>Engineering Challenge</option>
          </select>
        </div>
        <div class="s-field">
          <label class="s-label">Mobile Touch Controls</label>
          <select class="s-select" id="gs-mobile">
            <option value="auto" ${s.mobileControls === 'auto' ? 'selected' : ''}>Auto (Show on touch/small screens)</option>
            <option value="always" ${s.mobileControls === 'always' ? 'selected' : ''}>Always Visible</option>
            <option value="off" ${s.mobileControls === 'off' ? 'selected' : ''}>Hidden</option>
          </select>
        </div>
        <div class="s-field">
          <label class="s-label">Default Volume (${Math.round((s.volume ?? 0.55) * 100)}%)</label>
          <input type="range" min="0" max="1" step="0.05" id="gs-vol" value="${s.volume ?? 0.55}" style="width:100%;margin-top:8px;" />
        </div>
      </div>

      <div style="margin-top:8px;">
        <div class="s-toggle-row">
          <div><strong>Game Available to Players</strong><div class="s-help">Turn off to display a friendly holiday maintenance notice instead of the game.</div></div>
          <label class="s-switch"><input type="checkbox" id="gs-avail" ${s.gameAvailable !== false ? 'checked' : ''} /><span class="s-switch-slider"></span></label>
        </div>
        <div class="s-toggle-row">
          <div><strong>Allow New Player Registrations</strong><div class="s-help">Allows employees to create new Player IDs on the registration screen.</div></div>
          <label class="s-switch"><input type="checkbox" id="gs-reg" ${s.allowRegistration !== false ? 'checked' : ''} /><span class="s-switch-slider"></span></label>
        </div>
        <div class="s-toggle-row">
          <div><strong>Unlock All Levels Immediately</strong><div class="s-help">When off, players unlock Level 2–5 sequentially by recovering blueprint fragments.</div></div>
          <label class="s-switch"><input type="checkbox" id="gs-unlock-all" ${s.unlockAllLevels ? 'checked' : ''} /><span class="s-switch-slider"></span></label>
        </div>
        <div class="s-toggle-row">
          <div><strong>Enable Hints System</strong><div class="s-help">Lets players view optional hints inside puzzles, Easter eggs, and the Clue Log.</div></div>
          <label class="s-switch"><input type="checkbox" id="gs-hints" ${s.hintsEnabled !== false ? 'checked' : ''} /><span class="s-switch-slider"></span></label>
        </div>
        <div class="s-toggle-row">
          <div><strong>Show Level Timer in HUD</strong><div class="s-help">Shows elapsed time in the top bar (note: main completion never requires speed).</div></div>
          <label class="s-switch"><input type="checkbox" id="gs-timer" ${s.showTimer !== false ? 'checked' : ''} /><span class="s-switch-slider"></span></label>
        </div>
        <div class="s-toggle-row">
          <div><strong>Christmas Background Music</strong></div>
          <label class="s-switch"><input type="checkbox" id="gs-music" ${s.musicEnabled !== false ? 'checked' : ''} /><span class="s-switch-slider"></span></label>
        </div>
        <div class="s-toggle-row">
          <div><strong>Retro Sound Effects</strong></div>
          <label class="s-switch"><input type="checkbox" id="gs-sfx" ${s.sfxEnabled !== false ? 'checked' : ''} /><span class="s-switch-slider"></span></label>
        </div>
        <div class="s-toggle-row" style="border-bottom:none;">
          <div><strong>Reduced Animation Mode by Default</strong><div class="s-help">Reduces snowfall and motion effects for accessibility.</div></div>
          <label class="s-switch"><input type="checkbox" id="gs-reduced" ${s.reducedAnimation ? 'checked' : ''} /><span class="s-switch-slider"></span></label>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#set-save-btn')?.addEventListener('click', () => {
    draft.settings = {
      ...draft.settings,
      gameTitle: container.querySelector('#gs-title').value.trim() || "SANTA'S STEEL HUNT",
      gameSubtitle: container.querySelector('#gs-sub').value.trim() || 'THE LOST CHRISTMAS BLUEPRINT',
      difficulty: container.querySelector('#gs-diff').value,
      mobileControls: container.querySelector('#gs-mobile').value,
      volume: Number(container.querySelector('#gs-vol').value),
      gameAvailable: container.querySelector('#gs-avail').checked,
      allowRegistration: container.querySelector('#gs-reg').checked,
      unlockAllLevels: container.querySelector('#gs-unlock-all').checked,
      hintsEnabled: container.querySelector('#gs-hints').checked,
      showTimer: container.querySelector('#gs-timer').checked,
      musicEnabled: container.querySelector('#gs-music').checked,
      sfxEnabled: container.querySelector('#gs-sfx').checked,
      reducedAnimation: container.querySelector('#gs-reduced').checked,
    };
    onSaveDraft(draft);
    showStudioToast('Game settings saved to Draft.');
  });
}
