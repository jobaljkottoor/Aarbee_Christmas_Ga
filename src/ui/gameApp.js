import { CHARACTER_OPTIONS } from '../core/defaultContent.js';
import { contentStore } from '../core/contentStore.js';
import { playerStore } from '../core/playerStore.js';
import { audioEngine } from '../core/audioEngine.js';
import { escapeHtml, generateId } from '../core/utils.js';
import { RunTimer } from '../core/runTimer.js';
import { apiClient } from '../core/api.js';
import { INVITATION_CONFIG } from '../core/config.js';
import { createPhaserGame } from '../game/phaserConfig.js';
import { renderCharacterSvg, showToast } from './components.js';
import { startSnowfall } from './snowfall.js';

export class GameApp {
  constructor(rootEl, { onOpenStudio, previewMode = false, previewStartScreen = 'landing', previewLevelId = null } = {}) {
    this.rootEl = rootEl;
    this.onOpenStudio = onOpenStudio;
    this.previewMode = previewMode;
    this.previewLevelId = previewLevelId;
    this.screen = previewStartScreen; // 'landing' | 'register' | 'play' | 'results'
    this.activeLevelId = previewLevelId || null;
    this.phaserGame = null;
    this.stopSnow = null;
    this.runTimer = null;
    this.hudRafId = null;
    this._playCleanupFns = [];
    this._screenCleanupFns = [];
    this._termPopupTimer = null;
    this.selectedCharId = 'holly';
    this.soundPref = this.loadSoundPref();
    this.activeSessionRun = null;
    this.lastSubmissionResult = null;
    this.lastRunnerSummary = null;
  }

  startFreshSessionRun(playerId, nickname = '') {
    const run = {
      sessionId: generateId('SES'),
      sessionToken: 'LOCAL',
      playerId,
      startedAt: new Date().toISOString(),
      xpEarned: 0,
      collisions: 0,
      levelsCompleted: [],
    };
    this.activeSessionRun = run;
    this.lastSubmissionResult = null;
    this.lastRunnerSummary = null;

    apiClient.startSession({ playerId, nickname }).then((res) => {
      if (res?.ok && res.sessionId && this.activeSessionRun === run) {
        run.sessionId = res.sessionId;
        run.sessionToken = res.sessionToken || 'LOCAL';
      }
    });
    return run;
  }

  loadSoundPref() {
    try {
      const raw = localStorage.getItem('ssh_sound_pref_v1');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return { musicEnabled: true, sfxEnabled: true, volume: 0.55, reducedAnimation: false };
  }

  saveSoundPref() {
    try {
      localStorage.setItem('ssh_sound_pref_v1', JSON.stringify(this.soundPref));
    } catch {
      // ignore
    }
  }

  getContent() {
    return contentStore.getPlayableContent(this.previewMode);
  }

  syncAudioAndTheme() {
    const content = this.getContent();
    const s = content.settings || {};
    const customMusic = (content.assets || []).find((a) => a.category === 'music' && !a.builtIn && a.dataUrl);

    audioEngine.applySettings({
      musicEnabled: this.soundPref.musicEnabled && s.musicEnabled !== false,
      sfxEnabled: this.soundPref.sfxEnabled && s.sfxEnabled !== false,
      volume: this.soundPref.volume,
      customMusicUrl: customMusic?.dataUrl || null,
    });

    const reduced = Boolean(this.soundPref.reducedAnimation || s.reducedAnimation);
    document.body.classList.toggle('reduced-motion', reduced);
  }

  mount() {
    this.syncAudioAndTheme();
    if (this.previewMode && this.previewLevelId) {
      this.ensurePreviewPlayer();
      this.activeLevelId = this.previewLevelId;
      this.screen = 'play';
    }
    this.render();
  }

  ensurePreviewPlayer() {
    let p = playerStore.getActivePlayer();
    if (!p) {
      p = playerStore.registerPlayer({ nickname: 'Santa Preview', characterId: 'sparky' });
    }
    return p;
  }

  destroy() {
    this.destroyPhaser();
    this._screenCleanupFns.forEach((fn) => fn());
    this._screenCleanupFns = [];
    if (this.stopSnow) {
      this.stopSnow();
      this.stopSnow = null;
    }
    audioEngine.stopMusic();
  }

  destroyPhaser() {
    if (this._termPopupTimer) {
      clearTimeout(this._termPopupTimer);
      this._termPopupTimer = null;
    }
    if (this.hudRafId !== null) {
      cancelAnimationFrame(this.hudRafId);
      this.hudRafId = null;
    }
    if (this._playCleanupFns.length) {
      this._playCleanupFns.forEach((fn) => fn());
      this._playCleanupFns = [];
    }
    if (this.runTimer) {
      this.runTimer.destroy();
      this.runTimer = null;
    }
    if (this.phaserGame) {
      this.phaserGame.destroy(true);
      this.phaserGame = null;
    }
  }

  renderLightsBar() {
    const colors = ['red', 'green', 'gold', 'blue'];
    const bulbs = Array.from({ length: 24 }, (_, i) => `<span class="xmas-bulb ${colors[i % 4]}"></span>`).join('');
    return `<div class="xmas-lights-bar" aria-hidden="true">${bulbs}</div>`;
  }

  render() {
    this.destroyPhaser();
    this._screenCleanupFns.forEach((fn) => fn());
    this._screenCleanupFns = [];
    if (this.stopSnow) {
      this.stopSnow();
      this.stopSnow = null;
    }

    const content = this.getContent();
    const s = content.settings || {};
    const activePlayer = playerStore.getActivePlayer();

    if (s.gameAvailable === false && !this.previewMode) {
      this.rootEl.innerHTML = `
        <div class="game-shell">
          ${this.renderLightsBar()}
          <main class="game-main" style="display:grid;place-items:center;">
            <div class="pixel-panel" style="max-width:560px;text-align:center;">
              <h1 class="pixel-heading" style="font-size:18px;">🎄 WORKSHOP MAINTENANCE</h1>
              <p class="retro-text">Santa's elves are currently updating the sleigh blueprints. Please check back shortly!</p>
            </div>
          </main>
          ${this.renderFooter()}
        </div>
      `;
      this.bindFooter();
      return;
    }

    let bodyHtml = '';
    if (this.screen === 'landing') bodyHtml = this.renderLanding(content, activePlayer);
    else if (this.screen === 'register') bodyHtml = this.renderRegister(content);
    else if (this.screen === 'play') bodyHtml = this.renderPlayScreen(content, activePlayer);
    else if (this.screen === 'results') bodyHtml = this.renderResults(content, activePlayer);

    this.rootEl.innerHTML = `
      <div class="game-shell ${this.screen === 'play' ? 'is-playing' : ''}">
        ${this.screen !== 'play' ? '<canvas class="snowfall-canvas" id="ssh-snow-canvas"></canvas>' : ''}
        ${this.renderLightsBar()}
        <header class="game-topbar">
          <div class="game-brand">
            <div class="game-brand-badge" id="brand-easter-egg" title="Santa's Christmas Run">🎅</div>
            <div>
              <div class="game-brand-title">SANTA'S CHRISTMAS RUN</div>
              <div class="game-brand-sub">The Journey to Aarbee Structures${this.previewMode ? ' • [STUDIO PREVIEW]' : ''}</div>
            </div>
          </div>
          <div class="game-topbar-actions">
            ${this.screen !== 'play' ? `<a class="pixel-btn pixel-btn-sm pixel-btn-gold" href="./poster.html">🎁 Poster</a>` : ''}
            <button type="button" class="pixel-btn pixel-btn-sm" id="nav-howto-btn">Controls</button>
            <button type="button" class="pixel-btn pixel-btn-sm" id="nav-sound-btn">${this.soundPref.musicEnabled ? '🔊 Sound' : '🔇 Muted'}</button>
            <button type="button" class="pixel-btn pixel-btn-sm" id="nav-home-btn">Home</button>
          </div>
        </header>

        <main class="game-main">
          ${bodyHtml}
        </main>

        ${this.renderFooter()}
      </div>
    `;

    const snowCanvas = this.rootEl.querySelector('#ssh-snow-canvas');
    this.stopSnow = snowCanvas
      ? startSnowfall(snowCanvas, Boolean(this.soundPref.reducedAnimation || s.reducedAnimation))
      : null;

    this.bindTopbar();
    this.bindFooter();

    if (this.screen === 'landing') this.bindLanding(activePlayer);
    else if (this.screen === 'register') this.bindRegister();
    else if (this.screen === 'play') this.bindPlayScreen(content, activePlayer);
    else if (this.screen === 'results') this.bindResults();
  }

  renderFooter() {
    return `
      <footer class="game-footer">
        <div>
          <strong>Santa's Christmas Run</strong> • The Journey to Aarbee Structures
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <button type="button" class="studio-discreet-link" id="footer-credits-btn">Credits &amp; Licenses</button>
        </div>
      </footer>
    `;
  }

  bindTopbar() {
    this.rootEl.querySelector('#nav-home-btn')?.addEventListener('click', () => {
      this.screen = 'landing';
      this.render();
    });
    this.rootEl.querySelector('#nav-howto-btn')?.addEventListener('click', () => {
      const sc = this.getActiveRunnerOrLevelScene();
      sc?.setPausedState?.(true, 'info-modal');
      this.openHowToPlayModal(() => sc?.setPausedState?.(false, 'info-modal'));
    });
    this.rootEl.querySelector('#nav-sound-btn')?.addEventListener('click', () => {
      const sc = this.getActiveRunnerOrLevelScene();
      sc?.setPausedState?.(true, 'info-modal');
      this.openSoundModal(() => sc?.setPausedState?.(false, 'info-modal'));
    });

    // Hidden Easter-egg trigger: tap Santa badge 5 times within 3 seconds (or press Ctrl+Shift+L)
    let eggCount = 0;
    let eggTimer = null;
    this.rootEl.querySelector('#brand-easter-egg')?.addEventListener('click', () => {
      eggCount += 1;
      clearTimeout(eggTimer);
      eggTimer = setTimeout(() => {
        eggCount = 0;
      }, 3000);
      if (eggCount >= 5) {
        eggCount = 0;
        clearTimeout(eggTimer);
        window.location.href = './leaderboard.html';
      }
    });

    const onSecretShortcut = (e) => {
      if (this.screen !== 'play' && e.ctrlKey && e.shiftKey && e.key?.toLowerCase() === 'l') {
        e.preventDefault();
        window.location.href = './leaderboard.html';
      }
    };
    window.addEventListener('keydown', onSecretShortcut);
    this._screenCleanupFns.push(() => window.removeEventListener('keydown', onSecretShortcut));
  }

  bindFooter() {
    this.rootEl.querySelector('#footer-credits-btn')?.addEventListener('click', () => {
      const sc = this.getActiveRunnerOrLevelScene();
      sc?.setPausedState?.(true, 'info-modal');
      this.openCreditsModal(() => sc?.setPausedState?.(false, 'info-modal'));
    });
  }

  getActiveRunnerOrLevelScene() {
    if (this.screen !== 'play' || !this.phaserGame) return null;
    if (this.phaserGame.scene.isActive('RunnerScene')) {
      return this.phaserGame.scene.getScene('RunnerScene');
    }
    if (this.phaserGame.scene.isActive('LevelScene')) {
      return this.phaserGame.scene.getScene('LevelScene');
    }
    return null;
  }

  /* ---------------- LANDING PAGE ---------------- */
  renderLanding(_content, activePlayer) {
    return `
      <section class="pixel-panel landing-hero">
        <div>
          <span class="hero-badge">CHRISTMAS CAMPAIGN</span>
          <h1 class="hero-title">SANTA'S CHRISTMAS RUN</h1>
          <p class="hero-subtitle">THE JOURNEY TO AARBEE STRUCTURES</p>
          <p style="font-size:15.5px;line-height:1.65;color:#dbeafe;">
            Santa's sleigh is damaged and his North Pole toy factory is falling behind!
            Guide Santa on a fast, fun 2–3 minute side-scrolling run through the <strong>Snowy Forest</strong>,
            <strong>The Steel World</strong>, and <strong>The Fabrication Yard</strong> to reach <strong>Aarbee Structures</strong>
            and unlock your personal Christmas Celebration Invitation!
          </p>
          <div class="hero-cta-row">
            ${
              activePlayer
                ? `<button type="button" class="pixel-btn pixel-btn-green" id="land-continue-btn">▶ PLAY AS ${escapeHtml(activePlayer.nickname.toUpperCase())}</button>
                   <button type="button" class="pixel-btn pixel-btn-red" id="land-start-btn">Switch / New Player</button>`
                : `<button type="button" class="pixel-btn pixel-btn-red" id="land-start-btn">▶ START ADVENTURE [ENTER]</button>`
            }
            <button type="button" class="pixel-btn" id="land-howto-btn">? CONTROLS</button>
          </div>
          <p style="font-size:12.5px;color:#93c5fd;margin-top:14px;">
            Target duration: ~2–3 minutes • Secret Santa Week: 15 Dec • Christmas Celebration: 22 Dec
          </p>
        </div>

        <div class="blueprint-showcase">
          <strong style="font-family:'Press Start 2P',monospace;font-size:11px;color:#f5c542;">6-SCENE CHRISTMAS STORY</strong>
          <ul style="margin:12px 0 14px;padding-left:18px;font-size:13.5px;line-height:1.65;color:#dbeafe;">
            <li><strong>Scene 1 – North Pole:</strong> The damaged sleigh &amp; story intro</li>
            <li><strong>Scene 2 – Snowy Forest:</strong> Snow pits, snowballs, stars &amp; gifts</li>
            <li><strong>Scene 3 – The Steel World:</strong> Beams, gusset plates, bracing &amp; steel terms</li>
            <li><strong>Scene 4 – Fabrication Yard:</strong> Cranes, grating platforms &amp; Aarbee approach</li>
            <li><strong>Scene 5 – Arrival at Aarbee:</strong> Sleigh &amp; toy factory assembly montage</li>
            <li><strong>Scene 6 – The Christmas Gift:</strong> Open Santa's gift &amp; unlock the invitation!</li>
          </ul>
          <div style="padding:12px;background:rgba(6,12,24,0.88);border:2px solid #2e4a7d;border-radius:12px;font-size:12.5px;color:#dbeafe;">
            <strong style="color:#fde047;">Controls:</strong>
            <strong>Space / ↑</strong> Jump • <strong>↓</strong> Slide • <strong>P</strong> Pause • <strong>Enter</strong> Start
            <div style="margin-top:6px;color:#86efac;">Collect: Stars (+50 XP), Gifts (+100 XP), Bolts (+25 XP), Blueprints (+75 XP)</div>
          </div>
        </div>
      </section>
    `;
  }

  bindLanding(activePlayer) {
    const startNewOrReg = () => {
      audioEngine.ensureContext();
      if (this.soundPref.musicEnabled) audioEngine.startMusic();
      this.screen = 'register';
      this.render();
    };
    const continuePlay = () => {
      audioEngine.ensureContext();
      if (this.soundPref.musicEnabled) audioEngine.startMusic();
      if (activePlayer) {
        this.startFreshSessionRun(activePlayer.playerId, activePlayer.nickname);
        this.screen = 'play';
        this.render();
      } else {
        startNewOrReg();
      }
    };

    this.rootEl.querySelector('#land-start-btn')?.addEventListener('click', startNewOrReg);
    this.rootEl.querySelector('#land-continue-btn')?.addEventListener('click', continuePlay);
    this.rootEl.querySelector('#land-howto-btn')?.addEventListener('click', () => this.openHowToPlayModal());

    const onEnter = (e) => {
      if (e.key === 'Enter' && this.screen === 'landing') {
        continuePlay();
      }
    };
    window.addEventListener('keydown', onEnter);
    this._screenCleanupFns.push(() => window.removeEventListener('keydown', onEnter));
  }

  /* ---------------- REGISTRATION & CONTINUE ---------------- */
  renderRegister() {
    const players = playerStore.getAllPlayers();

    return `
      <div class="reg-grid">
        <section class="pixel-panel">
          <h2 class="pixel-heading" style="font-size:15px;">🎅 ENTER YOUR NAME TO PLAY</h2>
          <p style="font-size:14px;color:#dbeafe;margin-bottom:14px;">
            Enter your employee name or nickname to receive your personal Aarbee Christmas invitation unlock code!
          </p>
          <label style="font-size:13px;color:#f5c542;font-weight:700;">Your Name / Nickname</label>
          <input type="text" class="retro-input" id="reg-nickname" maxlength="28" placeholder="e.g. Alex_Aarbee" />

          <div style="margin-top:16px;font-size:13px;color:#f5c542;font-weight:700;">Choose Badge Icon</div>
          <div class="char-cards">
            ${CHARACTER_OPTIONS.map(
              (c) => `
              <button type="button" class="char-card ${this.selectedCharId === c.id ? 'selected' : ''}" data-char="${c.id}">
                <div class="char-avatar-box">${renderCharacterSvg(c.id, 42)}</div>
                <div style="font-weight:700;font-size:12.5px;color:#f5c542;">${escapeHtml(c.name)}</div>
                <div style="font-size:11px;color:#93c5fd;">${escapeHtml(c.title)}</div>
              </button>
            `
            ).join('')}
          </div>
          <button type="button" class="pixel-btn pixel-btn-green" id="reg-create-btn" style="width:100%;">Enter North Pole &amp; Start Journey ▶</button>
        </section>

        <section class="pixel-panel">
          <h2 class="pixel-heading" style="font-size:15px;">💾 PREVIOUS PLAYERS ON THIS DEVICE</h2>
          <p style="font-size:13px;color:#bfd7f2;margin-bottom:12px;">
            Saved profiles let you play again quickly and try to beat your personal best time!
          </p>
          <div class="profile-list">
            ${
              players.length === 0
                ? `<div class="pixel-panel-dark" style="color:#94a3b8;font-size:13.5px;">No saved players yet. Enter your name on the left to begin!</div>`
                : players
                    .map(
                      (p) => `
                  <div class="profile-item">
                    <div style="display:flex;align-items:center;gap:10px;">
                      ${renderCharacterSvg(p.characterId, 38)}
                      <div>
                        <div style="font-weight:700;color:#f5c542;">${escapeHtml(p.nickname)}</div>
                        <div style="font-size:11.5px;color:#93c5fd;">Best XP: ${p.progress?.score || 0}</div>
                      </div>
                    </div>
                    <div style="display:flex;gap:6px;align-items:center;">
                      <button type="button" class="pixel-btn pixel-btn-gold pixel-btn-sm resume-btn" data-pid="${escapeHtml(p.playerId)}">Play ▶</button>
                      <button type="button" class="pixel-btn pixel-btn-red pixel-btn-sm del-profile-btn" data-pid="${escapeHtml(p.playerId)}" title="Remove profile">✕</button>
                    </div>
                  </div>
                `
                    )
                    .join('')
            }
          </div>
        </section>
      </div>
    `;
  }

  bindRegister() {
    const nickInput = this.rootEl.querySelector('#reg-nickname');
    setTimeout(() => nickInput?.focus(), 40);

    this.rootEl.querySelectorAll('.char-card').forEach((card) => {
      card.addEventListener('click', () => {
        this.selectedCharId = card.dataset.char;
        this.rootEl.querySelectorAll('.char-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
      });
    });

    const createAndStart = () => {
      const nickname = nickInput?.value?.trim();
      if (!nickname) {
        showToast('Please enter your name first!', 'error');
        nickInput?.focus();
        return;
      }
      const player = playerStore.registerPlayer({ nickname, characterId: this.selectedCharId });
      apiClient.registerPlayer({
        playerId: player.playerId,
        nickname: player.nickname,
        characterId: player.characterId,
      });
      audioEngine.playSfx('interact');
      this.startFreshSessionRun(player.playerId, player.nickname);
      this.screen = 'play';
      this.render();
    };

    this.rootEl.querySelector('#reg-create-btn')?.addEventListener('click', createAndStart);
    nickInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') createAndStart();
    });

    this.rootEl.querySelectorAll('.resume-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        playerStore.setActivePlayerId(btn.dataset.pid);
        const p = playerStore.getActivePlayer();
        if (p) {
          this.startFreshSessionRun(p.playerId, p.nickname);
          this.screen = 'play';
          this.render();
        }
      });
    });

    this.rootEl.querySelectorAll('.del-profile-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        playerStore.deletePlayer(btn.dataset.pid);
        this.render();
      });
    });
  }

  /* ---------------- ACTIVE GAME SCREEN (6-SCENE RUNNER) ---------------- */
  renderPlayScreen(content, player) {
    if (!player) {
      this.screen = 'register';
      return this.renderRegister(content);
    }

    const showTouch =
      content.settings?.mobileControls === 'always' ||
      (content.settings?.mobileControls !== 'off' && ('ontouchstart' in window || window.innerWidth < 960));

    return `
      <div class="play-layout">
        <div class="play-hud">
          <div class="hud-metrics">
            <span class="hud-chip hud-player" id="hud-player">🎅 ${escapeHtml(player.nickname)}</span>
            <span class="hud-chip" id="hud-score">⭐ 0 XP</span>
            <span class="hud-chip" id="hud-gifts">🎁 0</span>
            <span class="hud-chip" id="hud-stars">✨ 0</span>
            <span class="hud-chip" id="hud-blueprints">📐 0</span>
            <span class="hud-chip" id="hud-timer">⏱ 00:00.000</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:nowrap;align-items:center;flex-shrink:0;">
            <span class="hud-goal-inline" id="hud-terms-badge">📘 Terms: 0 / 8</span>
            <button type="button" class="pixel-btn pixel-btn-sm" id="play-fullscreen-btn" title="Toggle Fullscreen">⛶ Fullscreen</button>
            <button type="button" class="pixel-btn pixel-btn-sm" id="play-pause-btn">⏸ Pause (P)</button>
          </div>
        </div>

        <div class="journey-progress-bar" aria-label="Journey progress">
          <span class="jp-label" id="hud-zone">🎄 Scene 1 – North Pole</span>
          <div class="jp-track">
            <div class="jp-fill" id="hud-progress-fill" style="width:0%;"></div>
            <div class="jp-santa" id="hud-progress-santa" style="left:0%;">🎅</div>
          </div>
          <span class="jp-stops">North Pole → Aarbee</span>
        </div>

        <div class="portrait-rotate-hint">📱 Rotate your phone to landscape for the best runner view!</div>

        <div class="phaser-wrapper" id="phaser-mount">
          <div id="term-popup-slot"></div>
          <div class="hud-overlay-badges" aria-live="polite">
            <span class="hud-chip" id="hud-combo" style="display:none;border-color:#fbbf24;background:rgba(120,53,15,0.92);color:#fde047;"></span>
            <span class="hud-chip" id="hud-powerup" style="display:none;border-color:#38bdf8;background:rgba(9,19,43,0.92);color:#7dd3fc;"></span>
          </div>
        </div>

        ${
          showTouch
            ? `
          <div class="touch-controls">
            <button type="button" class="touch-btn touch-btn-slide" id="t-slide">▼ SLIDE</button>
            <div style="font-size:11px;color:#93c5fd;text-align:center;">Hold Slide to duck<br/>Hold Jump for higher leap</div>
            <button type="button" class="touch-btn touch-btn-jump" id="t-jump">▲ JUMP</button>
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  showTermPopup(term, count, total) {
    const slot = this.rootEl.querySelector('#term-popup-slot');
    const badge = this.rootEl.querySelector('#hud-terms-badge');
    if (badge) badge.textContent = `📘 Terms: ${count} / ${total}`;
    if (!slot) return;

    if (this._termPopupTimer) clearTimeout(this._termPopupTimer);
    slot.innerHTML = `
      <div class="term-popup-card">
        <div class="term-popup-svg">${term.svg}</div>
        <div>
          <div class="term-popup-badge">STEEL DETAILING TERM (${count}/${total})</div>
          <div class="term-popup-title">${escapeHtml(term.name)}</div>
          <div class="term-popup-desc">${escapeHtml(term.explanation)}</div>
        </div>
      </div>
    `;
    this._termPopupTimer = setTimeout(() => {
      if (slot) slot.innerHTML = '';
    }, 4200);
  }

  bindPlayScreen(content, player) {
    if (!player) return;
    const mountEl = this.rootEl.querySelector('#phaser-mount');
    if (this.soundPref.musicEnabled) audioEngine.startMusic();

    const sessionRun = this.activeSessionRun || this.startFreshSessionRun(player.playerId, player.nickname);

    this.runTimer = new RunTimer({
      onVisibilityPauseChange: (hidden) => {
        const sc = this.getActiveRunnerOrLevelScene();
        if (!sc || sc.runFinished) return;
        sc.setPausedState?.(hidden, 'visibility');
      },
    });

    const initialScene = this.previewMode && this.previewLevelId ? 'LevelScene' : 'StoryIntroScene';
    const previewLevel =
      (content.levels || []).find((l) => l.id === this.previewLevelId) || (content.levels || [])[0];

    this.phaserGame = createPhaserGame(mountEl, initialScene, {
      player,
      content,
      level: previewLevel,
      runTimer: this.runTimer,
      onStartJourney: () => {
        this.runTimer.reset();
      },
      onDone: () => {
        this.screen = 'results';
        this.render();
      },
      callbacks: {
        onScenePhase: (phaseId, label) => {
          const zoneEl = this.rootEl.querySelector('#hud-zone');
          if (zoneEl && label) zoneEl.textContent = `🎄 ${label}`;
          if (phaseId === 'scene-5' || phaseId === 'scene-6') {
            if (this._termPopupTimer) {
              clearTimeout(this._termPopupTimer);
              this._termPopupTimer = null;
            }
            const slot = this.rootEl.querySelector('#term-popup-slot');
            if (slot) slot.innerHTML = '';
          }
        },
        onTermDiscovered: (term, count, total) => {
          this.showTermPopup(term, count, total);
        },
        onToast: (msg) => showToast(msg, 'info'),
        onPauseRequested: () => this.openPauseModal(),
        onTouchCleared: () => {
          this.rootEl.querySelectorAll('.touch-btn.active').forEach((btn) => btn.classList.remove('active'));
        },
        onHudUpdate: ({
          xp = 0,
          giftsCollected = 0,
          starsCollected = 0,
          blueprintsCollected = 0,
          comboCount = 0,
          penalized = false,
          progressRatio = 0,
          zoneName = '',
          activePowers = [],
        }) => {
          const scoreEl = this.rootEl.querySelector('#hud-score');
          const giftsEl = this.rootEl.querySelector('#hud-gifts');
          const starsEl = this.rootEl.querySelector('#hud-stars');
          const bpEl = this.rootEl.querySelector('#hud-blueprints');
          const comboEl = this.rootEl.querySelector('#hud-combo');
          const pwrEl = this.rootEl.querySelector('#hud-powerup');
          const timerEl = this.rootEl.querySelector('#hud-timer');
          const fillEl = this.rootEl.querySelector('#hud-progress-fill');
          const santaEl = this.rootEl.querySelector('#hud-progress-santa');
          const zoneEl = this.rootEl.querySelector('#hud-zone');

          if (zoneEl && zoneName) zoneEl.textContent = `🎄 ${zoneName}`;
          if (scoreEl) scoreEl.textContent = `⭐ ${xp} XP`;
          if (giftsEl) giftsEl.textContent = `🎁 ${giftsCollected}`;
          if (starsEl) starsEl.textContent = `✨ ${starsCollected}`;
          if (bpEl) bpEl.textContent = `📐 ${blueprintsCollected}`;
          if (penalized && timerEl) {
            timerEl.classList.remove('hud-penalty-flash');
            void timerEl.offsetWidth;
            timerEl.classList.add('hud-penalty-flash');
          }
          if (comboEl) {
            if (comboCount >= 2) {
              comboEl.style.display = 'inline-flex';
              comboEl.textContent = `🔥 x${comboCount} COMBO`;
            } else {
              comboEl.style.display = 'none';
            }
          }
          const pct = `${Math.round(Math.max(0, Math.min(1, progressRatio)) * 100)}%`;
          if (fillEl) fillEl.style.width = pct;
          if (santaEl) santaEl.style.left = pct;
          if (pwrEl) {
            if (activePowers.length) {
              pwrEl.style.display = 'inline-flex';
              pwrEl.textContent = activePowers.join(' • ');
            } else {
              pwrEl.style.display = 'none';
            }
          }
        },
        onRunnerComplete: (summary) => {
          this.lastRunnerSummary = summary;
          const totalRunMs = summary.totalRunMs || this.runTimer.getElapsedMs();
          const prevBest = player.progress.bestRunMs || 0;
          const isNewRecord = !prevBest || totalRunMs < prevBest;

          player.progress.gameCompleted = true;
          player.progress.completedAt = player.progress.completedAt || new Date().toISOString();
          player.progress.lastRunMs = totalRunMs;
          player.progress.score = Math.max(player.progress.score || 0, summary.xp || 0);
          if (isNewRecord) player.progress.bestRunMs = totalRunMs;
          playerStore.updatePlayer(player);

          this.lastSubmissionResult = {
            submitting: true,
            totalRunMs,
            isNewRecord,
            xp: summary.xp || 0,
            unlockCode: player.progress.lastUnlockCode || '',
            rank: null,
            error: null,
          };

          apiClient
            .submitCompletedRun({
              sessionId: sessionRun.sessionId,
              sessionToken: sessionRun.sessionToken,
              playerId: player.playerId,
              nickname: player.nickname,
              totalTimeMs: totalRunMs,
              xp: summary.xp || 0,
              challengesCompleted: summary.termsLearned?.length || 0,
              collisions: summary.collisions || 0,
              levelsCompleted: summary.levelsCompleted || ['scene-2-snowy-forest', 'scene-3-steel-world', 'scene-4-fabrication-yard'],
              giftsCollected: summary.giftsCollected || 0,
              starsCollected: summary.starsCollected || 0,
              blueprintsCollected: summary.blueprintsCollected || 0,
              obstaclesAvoided: summary.obstaclesAvoided || 0,
            })
            .then((sub) => {
              if (sub?.ok && sub.unlockCode) {
                player.progress.lastUnlockCode = sub.unlockCode;
                playerStore.updatePlayer(player);
              }
              this.lastSubmissionResult = {
                submitting: false,
                totalRunMs,
                isNewRecord,
                xp: summary.xp || 0,
                unlockCode: sub?.unlockCode || player.progress.lastUnlockCode || '',
                rank: sub?.rank || null,
                localOnly: Boolean(sub?.localOnly),
                error: sub?.ok ? null : sub?.error || 'Could not submit score to shared leaderboard.',
              };
              if (this.screen === 'results') {
                this.render();
              }
            });
        },
      },
    });
    mountEl.__phaserGame = this.phaserGame;

    // Live Timer Loop (throttled to ~12fps so HUD DOM never causes 60fps reflow jitter)
    let lastTimerText = '';
    let lastTimerTickAt = 0;
    const tickHud = (nowTs) => {
      if (!this.runTimer) return;
      if (nowTs - lastTimerTickAt >= 80) {
        lastTimerTickAt = nowTs;
        const timerEl = this.rootEl.querySelector('#hud-timer');
        if (timerEl) {
          const nextText = `⏱ ${RunTimer.formatMs(this.runTimer.getElapsedMs())}`;
          if (nextText !== lastTimerText) {
            timerEl.textContent = nextText;
            lastTimerText = nextText;
          }
        }
      }
      this.hudRafId = requestAnimationFrame(tickHud);
    };
    this.hudRafId = requestAnimationFrame(tickHud);

    this.rootEl.querySelector('#play-pause-btn')?.addEventListener('click', () => {
      this.openPauseModal();
    });

    const fsBtn = this.rootEl.querySelector('#play-fullscreen-btn');
    const syncFsLabel = () => {
      if (fsBtn) {
        fsBtn.textContent = document.fullscreenElement ? '⛶ Exit Full' : '⛶ Fullscreen';
      }
    };
    syncFsLabel();
    document.addEventListener('fullscreenchange', syncFsLabel);
    this._playCleanupFns.push(() => document.removeEventListener('fullscreenchange', syncFsLabel));

    fsBtn?.addEventListener('click', async () => {
      fsBtn.blur();
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
        syncFsLabel();
      } catch {
        // ignore unsupported fullscreen
      }
    });

    // Mobile Touch Controls (SLIDE & JUMP)
    const bindHold = (id, key) => {
      const el = this.rootEl.querySelector(id);
      if (!el) return;
      const activePointers = new Set();
      const down = (e) => {
        e.preventDefault();
        activePointers.add(e.pointerId);
        try {
          el.setPointerCapture?.(e.pointerId);
        } catch {
          // ignore
        }
        el.classList.add('active');
        this.phaserGame?.scene?.getScene('RunnerScene')?.setTouchState({ [key]: true });
      };
      const release = (e) => {
        if (e) {
          e.preventDefault();
          activePointers.delete(e.pointerId);
        } else {
          activePointers.clear();
        }
        if (activePointers.size === 0) {
          el.classList.remove('active');
          this.phaserGame?.scene?.getScene('RunnerScene')?.setTouchState({ [key]: false });
        }
      };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('lostpointercapture', release);
    };
    bindHold('#t-jump', 'jump');
    bindHold('#t-slide', 'slide');

    const onBlur = () => {
      this.phaserGame?.scene?.getScene('RunnerScene')?.clearTouchState();
    };
    window.addEventListener('blur', onBlur);
    this._playCleanupFns.push(() => window.removeEventListener('blur', onBlur));
  }

  openPauseModal() {
    const sc = this.getActiveRunnerOrLevelScene();
    if (!sc || sc.runFinished) return;
    sc.setPausedState?.(true, 'modal');

    const existing = document.getElementById('ssh-pause-modal');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'ssh-pause-modal';
    backdrop.className = 'retro-modal-backdrop';
    backdrop.innerHTML = `
      <div class="retro-modal" style="max-width:440px;text-align:center;">
        <h2 class="pixel-heading" style="font-size:16px;">⏸ GAME PAUSED</h2>
        <p style="font-size:13.5px;color:#bfd7f2;">Take a breather! Timer is paused.</p>
        <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px;">
          <button type="button" class="pixel-btn pixel-btn-green" id="pm-resume">▶ Resume Run</button>
          <button type="button" class="pixel-btn pixel-btn-gold" id="pm-restart">↺ Restart Journey</button>
          <button type="button" class="pixel-btn" id="pm-sound">🔊 Sound Settings</button>
          <button type="button" class="pixel-btn pixel-btn-red" id="pm-home">Return Home</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.querySelector('#pm-resume').addEventListener('click', () => {
      backdrop.remove();
      sc.setPausedState?.(false, 'modal');
    });
    backdrop.querySelector('#pm-restart').addEventListener('click', () => {
      backdrop.remove();
      const player = playerStore.getActivePlayer();
      if (player) this.startFreshSessionRun(player.playerId, player.nickname);
      this.render();
    });
    backdrop.querySelector('#pm-sound').addEventListener('click', () => {
      backdrop.remove();
      this.openSoundModal(() => sc.setPausedState?.(false, 'modal'));
    });
    backdrop.querySelector('#pm-home').addEventListener('click', () => {
      backdrop.remove();
      this.screen = 'landing';
      this.render();
    });
  }

  /* ---------------- FINAL RESULTS, SANTA'S GIFT & UNLOCK CODE ---------------- */
  renderResults(_content, player) {
    if (!player) {
      this.screen = 'landing';
      return this.renderLanding(_content, null);
    }
    const prog = player.progress;
    const sub = this.lastSubmissionResult;
    const sum = this.lastRunnerSummary || {};
    const runMs = sub?.totalRunMs || prog.lastRunMs || prog.bestRunMs || 0;
    const unlockCode = sub?.unlockCode || prog.lastUnlockCode || '';
    const isSubmitting = Boolean(sub?.submitting);

    return `
      <section class="pixel-panel">
        <div class="certificate-card">
          <div style="font-size:46px;margin-bottom:8px;">🎅🎁✨</div>
          <div class="hero-badge">AARBEE CHRISTMAS CELEBRATION INVITATION</div>
          <h1 class="pixel-heading" style="font-size:20px;margin:10px 0;">HO HO HO! THANK YOU, ${escapeHtml(player.nickname.toUpperCase())}!</h1>
          <p style="font-size:15px;color:#f4f7fb;max-width:680px;margin:0 auto 18px;line-height:1.65;">
            ${escapeHtml(INVITATION_CONFIG.blessingQuote)}
          </p>

          ${sub?.isNewRecord ? `<div class="badge-pill gold" style="margin-bottom:14px;">⚡ NEW PERSONAL BEST TIME!</div>` : ''}

          <div class="dash-stats-row">
            <div class="dash-stat-box">
              <div class="dash-stat-val">${runMs ? RunTimer.formatMs(runMs) : '—'}</div>
              <div class="dash-stat-lbl">Completion Time${sum.timePenaltyMs ? ` (+${Math.round(sum.timePenaltyMs / 1000)}s penalty)` : ''}</div>
            </div>
            <div class="dash-stat-box">
              <div class="dash-stat-val">${sub?.xp ?? sum.xp ?? prog.score ?? 0} XP</div>
              <div class="dash-stat-lbl">Total XP</div>
            </div>
            <div class="dash-stat-box">
              <div class="dash-stat-val">🎁 ${sum.giftsCollected ?? 0} • ✨ ${sum.starsCollected ?? 0}</div>
              <div class="dash-stat-lbl">Gifts &amp; Stars</div>
            </div>
            <div class="dash-stat-box">
              <div class="dash-stat-val">📐 ${sum.blueprintsCollected ?? 0} • 🚧 ${sum.obstaclesAvoided ?? 0}</div>
              <div class="dash-stat-lbl">Blueprints &amp; Dodged</div>
            </div>
          </div>

          <div class="pixel-panel-dark" style="max-width:560px;margin:18px auto;text-align:center;border-color:#fbbf24;">
            <div style="font-family:'Press Start 2P',monospace;font-size:11px;color:#fde047;margin-bottom:8px;">
              🔑 YOUR UNIQUE INVITATION UNLOCK CODE
            </div>
            ${
              isSubmitting
                ? `<p style="color:#93c5fd;">Validating run &amp; generating your unique code...</p>`
                : unlockCode
                  ? `
                  <div style="font-family:'Press Start 2P',monospace;font-size:20px;color:#86efac;letter-spacing:2px;padding:12px;background:#071126;border:2px dashed #4ade80;border-radius:12px;margin:8px 0;" id="res-unlock-code">${escapeHtml(unlockCode)}</div>
                  <div style="font-size:12.5px;color:#cbd5e1;margin-bottom:10px;">
                    ${sub?.localOnly ? 'Personal invitation unlock code generated for this device!' : 'Single-use code verified and saved for your session!'}
                  </div>
                  <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
                    <button type="button" class="pixel-btn pixel-btn-sm pixel-btn-gold" id="res-copy-code">📋 Copy Code</button>
                    <a class="pixel-btn pixel-btn-sm pixel-btn-red" href="./poster.html?code=${encodeURIComponent(unlockCode)}">🎁 Open Official Invitation Poster →</a>
                  </div>
                `
                  : `<p style="color:#fda4af;">${escapeHtml(sub?.error || 'Complete the run to receive your unlock code.')}</p>`
            }
          </div>

          <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:16px;">
            <button type="button" class="pixel-btn pixel-btn-green" id="res-replay-btn">🔁 Play Again</button>
            <button type="button" class="pixel-btn" id="res-home-btn">Home</button>
          </div>
        </div>
      </section>
    `;
  }

  bindResults() {
    this.rootEl.querySelector('#res-copy-code')?.addEventListener('click', async () => {
      const code = this.rootEl.querySelector('#res-unlock-code')?.textContent?.trim();
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        showToast(`Copied ${code}! Open the Poster page to reveal your invitation.`, 'success');
      } catch {
        showToast(`Code: ${code}`, 'info');
      }
    });
    this.rootEl.querySelector('#res-replay-btn')?.addEventListener('click', () => {
      const player = playerStore.getActivePlayer();
      if (player) {
        this.startFreshSessionRun(player.playerId, player.nickname);
        this.screen = 'play';
        this.render();
      }
    });
    this.rootEl.querySelector('#res-home-btn')?.addEventListener('click', () => {
      this.screen = 'landing';
      this.render();
    });
  }

  /* ---------------- INFO MODALS ---------------- */
  openHowToPlayModal(onClosed) {
    const backdrop = document.createElement('div');
    backdrop.className = 'retro-modal-backdrop';
    backdrop.innerHTML = `
      <div class="retro-modal">
        <h2 class="pixel-heading" style="font-size:15px;">🎮 GAME CONTROLS &amp; SCORING</h2>
        <ul style="line-height:1.7;color:#dbeafe;font-size:14.5px;padding-left:20px;">
          <li><strong>Auto-Run:</strong> Santa runs forward automatically from the North Pole to Aarbee Structures!</li>
          <li><strong>Jump:</strong> Press <strong>Space</strong> or <strong>Up Arrow</strong> to leap — press again mid-air for a <strong>Double-Jump</strong>! (Hold briefly for higher jumps). Mobile: tap <strong>▲ JUMP</strong>.</li>
          <li><strong>Slide:</strong> Press <strong>Down Arrow</strong> to duck under overhead steel bracing, icicles, and crane hooks (or fast-fall mid-air). Mobile: hold <strong>▼ SLIDE</strong>.</li>
          <li><strong>Pause / Start:</strong> Press <strong>P</strong> to pause • Press <strong>Enter</strong> to start.</li>
          <li><strong>Obstacles &amp; Pits:</strong> Hitting an obstacle or falling into a pit adds a <strong>+3s time penalty</strong> (Shields &amp; Turbo protect you!).</li>
          <li><strong>Scoring:</strong> Golden Star (+50 XP) • Gift (+100 XP) • Steel Bolt (+25 XP) • Blueprint (+75 XP) • Special (+150 XP).</li>
        </ul>
        <div style="text-align:right;margin-top:14px;">
          <button type="button" class="pixel-btn pixel-btn-gold pixel-btn-sm" id="htp-ok">Got It!</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.querySelector('#htp-ok').addEventListener('click', () => {
      backdrop.remove();
      if (onClosed) onClosed();
    });
  }

  openSoundModal(onClosed) {
    const backdrop = document.createElement('div');
    backdrop.className = 'retro-modal-backdrop';
    backdrop.innerHTML = `
      <div class="retro-modal" style="max-width:460px;">
        <h2 class="pixel-heading" style="font-size:15px;">🔊 SOUND &amp; ACCESSIBILITY</h2>
        <div style="display:flex;flex-direction:column;gap:14px;margin:14px 0;">
          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>Christmas Background Music</span>
            <input type="checkbox" id="snd-music" ${this.soundPref.musicEnabled ? 'checked' : ''} />
          </label>
          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>Arcade Sound Effects</span>
            <input type="checkbox" id="snd-sfx" ${this.soundPref.sfxEnabled ? 'checked' : ''} />
          </label>
          <label>
            <span>Volume (${Math.round(this.soundPref.volume * 100)}%)</span>
            <input type="range" id="snd-vol" min="0" max="1" step="0.05" value="${this.soundPref.volume}" style="width:100%;margin-top:6px;" />
          </label>
          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>Reduced Animation Mode</span>
            <input type="checkbox" id="snd-reduced" ${this.soundPref.reducedAnimation ? 'checked' : ''} />
          </label>
        </div>
        <div style="text-align:right;">
          <button type="button" class="pixel-btn pixel-btn-gold pixel-btn-sm" id="snd-save">Save &amp; Close</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.querySelector('#snd-save').addEventListener('click', () => {
      this.soundPref.musicEnabled = backdrop.querySelector('#snd-music').checked;
      this.soundPref.sfxEnabled = backdrop.querySelector('#snd-sfx').checked;
      this.soundPref.volume = Number(backdrop.querySelector('#snd-vol').value);
      this.soundPref.reducedAnimation = backdrop.querySelector('#snd-reduced').checked;
      this.saveSoundPref();
      this.syncAudioAndTheme();
      if (this.soundPref.musicEnabled) audioEngine.startMusic();
      backdrop.remove();
      this.rootEl.querySelector('#nav-sound-btn').textContent = this.soundPref.musicEnabled ? '🔊 Sound' : '🔇 Muted';
      if (onClosed) onClosed();
    });
  }

  openCreditsModal(onClosed) {
    const backdrop = document.createElement('div');
    backdrop.className = 'retro-modal-backdrop';
    backdrop.innerHTML = `
      <div class="retro-modal" style="max-width:540px;">
        <h2 class="pixel-heading" style="font-size:15px;">🎄 CREDITS &amp; CC0 LICENSES</h2>
        <p style="font-size:14px;color:#dbeafe;line-height:1.6;">
          <strong>Santa's Christmas Run – The Journey to Aarbee Structures</strong><br/>
          Built with Phaser 3 &amp; Vite. Uses CC0 1.0 Public Domain pixel-art and audio assets from Kenney (Pixel Platformer, Industrial Expansion, Music Jingles) and OpenGameArt (Christmas Village, 8-Bit SFX, Jingle Bells / Cheerful Christmas Time), plus original pixel-art Santa &amp; steel detailing sprites.
        </p>
        <div style="text-align:right;margin-top:12px;">
          <button type="button" class="pixel-btn pixel-btn-gold pixel-btn-sm" id="cred-ok">Close</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.querySelector('#cred-ok').addEventListener('click', () => {
      backdrop.remove();
      if (onClosed) onClosed();
    });
  }
}
