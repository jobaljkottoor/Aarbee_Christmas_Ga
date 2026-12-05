import { CHARACTER_OPTIONS } from '../core/defaultContent.js';
import { contentStore } from '../core/contentStore.js';
import { playerStore } from '../core/playerStore.js';
import { audioEngine } from '../core/audioEngine.js';
import { escapeHtml, formatDate, generateId } from '../core/utils.js';
import { RunTimer } from '../core/runTimer.js';
import { apiClient } from '../core/api.js';
import { INVITATION_CONFIG } from '../core/config.js';
import { createPhaserGame } from '../game/phaserConfig.js';
import { openEasterEggModal, openPuzzleModal } from '../game/puzzleModal.js';
import { renderCharacterSvg, showToast } from './components.js';
import { startSnowfall } from './snowfall.js';

export class GameApp {
  constructor(rootEl, { onOpenStudio, previewMode = false, previewStartScreen = 'landing', previewLevelId = null } = {}) {
    this.rootEl = rootEl;
    this.onOpenStudio = onOpenStudio;
    this.previewMode = previewMode;
    this.previewLevelId = previewLevelId;
    this.screen = previewStartScreen; // 'landing' | 'register' | 'dashboard' | 'play' | 'results'
    this.activeLevelId = previewLevelId || null;
    this.phaserGame = null;
    this.stopSnow = null;
    this.runTimer = null;
    this.hudRafId = null;
    this._playCleanupFns = [];
    this.nearestInteractive = null;
    this.selectedCharId = 'holly';
    this.soundPref = this.loadSoundPref();
    this.activeSessionRun = null;
    this.lastSubmissionResult = null;
  }

  startFreshSessionRun(playerId, nickname = '') {
    const run = {
      sessionId: generateId('SES'),
      sessionToken: 'LOCAL',
      playerId,
      startedAt: new Date().toISOString(),
      accumulatedMs: 0,
      penaltyMs: 0,
      xpEarned: 0,
      challengesCompleted: 0,
      collisions: 0,
      levelsCompleted: [],
    };
    this.activeSessionRun = run;
    this.lastSubmissionResult = null;

    // Register / start session asynchronously on backend when configured
    apiClient.startSession({ playerId, nickname }).then((res) => {
      if (res?.ok && res.sessionId && this.activeSessionRun === run) {
        run.sessionId = res.sessionId;
        run.sessionToken = res.sessionToken || 'LOCAL';
      }
    });
    return run;
  }

  ensureSessionRun(playerId, nickname = '') {
    if (!this.activeSessionRun || this.activeSessionRun.playerId !== playerId) {
      return this.startFreshSessionRun(playerId, nickname);
    }
    return this.activeSessionRun;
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
      // ignore storage quota or privacy mode errors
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
      p = playerStore.registerPlayer({ nickname: 'R&D Tester', characterId: 'sparky' });
    }
    return p;
  }

  destroy() {
    this.destroyPhaser();
    if (this.stopSnow) {
      this.stopSnow();
      this.stopSnow = null;
    }
    audioEngine.stopMusic();
  }

  destroyPhaser() {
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
              <p class="retro-text">Santa's elves are currently updating the blueprints. Please check back shortly!</p>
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
    else if (this.screen === 'dashboard') bodyHtml = this.renderDashboard(content, activePlayer);
    else if (this.screen === 'play') bodyHtml = this.renderPlayScreen(content, activePlayer);
    else if (this.screen === 'results') bodyHtml = this.renderResults(content, activePlayer);

    this.rootEl.innerHTML = `
      <div class="game-shell ${this.screen === 'play' ? 'is-playing' : ''}">
        <canvas class="snowfall-canvas" id="ssh-snow-canvas"></canvas>
        ${this.renderLightsBar()}
        <header class="game-topbar">
          <div class="game-brand">
            <div class="game-brand-badge">★</div>
            <div>
              <div class="game-brand-title">SANTA'S CHRISTMAS RUN</div>
              <div class="game-brand-sub">The Journey to Aarbee Structures${this.previewMode ? ' • [R&D PREVIEW MODE]' : ''}</div>
            </div>
          </div>
          <div class="game-topbar-actions">
            ${activePlayer && this.screen !== 'play' ? `<button class="pixel-btn pixel-btn-sm" id="nav-dash-btn">Dashboard (${escapeHtml(activePlayer.nickname)})</button>` : ''}
            ${this.screen !== 'play' ? `<a class="pixel-btn pixel-btn-sm pixel-btn-gold" href="./leaderboard.html">🏆 Leaderboard</a>` : ''}
            ${this.screen !== 'play' ? `<a class="pixel-btn pixel-btn-sm" href="./poster.html">🎁 Poster</a>` : ''}
            <button class="pixel-btn pixel-btn-sm" id="nav-howto-btn">How to Play</button>
            <button class="pixel-btn pixel-btn-sm" id="nav-sound-btn">${this.soundPref.musicEnabled ? '🔊 Sound' : '🔇 Muted'}</button>
            <button class="pixel-btn pixel-btn-sm" id="nav-home-btn">Home</button>
          </div>
        </header>

        <main class="game-main">
          ${bodyHtml}
        </main>

        ${this.renderFooter()}
      </div>
    `;

    const snowCanvas = this.rootEl.querySelector('#ssh-snow-canvas');
    this.stopSnow = startSnowfall(snowCanvas, Boolean(this.soundPref.reducedAnimation || s.reducedAnimation));

    this.bindTopbar();
    this.bindFooter();

    if (this.screen === 'landing') this.bindLanding(activePlayer);
    else if (this.screen === 'register') this.bindRegister();
    else if (this.screen === 'dashboard') this.bindDashboard(content, activePlayer);
    else if (this.screen === 'play') this.bindPlayScreen(content, activePlayer);
    else if (this.screen === 'results') this.bindResults();
  }

  renderFooter() {
    return `
      <footer class="game-footer">
        <div>
          <strong>Santa's Christmas Run</strong> • The Journey to Aarbee Structures • Local browser saves are device-specific.
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <button type="button" class="studio-discreet-link" id="footer-credits-btn">Credits</button>
        </div>
      </footer>
    `;
  }

  bindTopbar() {
    this.rootEl.querySelector('#nav-home-btn')?.addEventListener('click', () => {
      this.screen = 'landing';
      this.render();
    });
    this.rootEl.querySelector('#nav-dash-btn')?.addEventListener('click', () => {
      this.screen = 'dashboard';
      this.render();
    });
    this.rootEl.querySelector('#nav-howto-btn')?.addEventListener('click', () => {
      const sc = this.screen === 'play' ? this.phaserGame?.scene?.getScene('LevelScene') : null;
      sc?.setPausedState(true, 'info-modal');
      this.openHowToPlayModal(() => sc?.setPausedState(false, 'info-modal'));
    });
    this.rootEl.querySelector('#nav-sound-btn')?.addEventListener('click', () => {
      const sc = this.screen === 'play' ? this.phaserGame?.scene?.getScene('LevelScene') : null;
      sc?.setPausedState(true, 'info-modal');
      this.openSoundModal(() => sc?.setPausedState(false, 'info-modal'));
    });
  }

  bindFooter() {
    this.rootEl.querySelector('#footer-credits-btn')?.addEventListener('click', () => {
      const sc = this.screen === 'play' ? this.phaserGame?.scene?.getScene('LevelScene') : null;
      sc?.setPausedState(true, 'info-modal');
      this.openCreditsModal(() => sc?.setPausedState(false, 'info-modal'));
    });
  }

  /* ---------------- LANDING PAGE ---------------- */
  renderLanding(content, activePlayer) {
    const levels = (content.levels || []).filter((l) => l.active).sort((a, b) => a.order - b.order);
    const collected = new Set(activePlayer?.progress?.fragmentsCollected || []);

    return `
      <section class="pixel-panel landing-hero">
        <div>
          <span class="hero-badge">64-BIT CHRISTMAS RUN &amp; DETAILING ADVENTURE</span>
          <h1 class="hero-title">${escapeHtml(content.settings?.gameTitle || "SANTA'S STEEL HUNT")}</h1>
          <p class="hero-subtitle">${escapeHtml(content.settings?.gameSubtitle || 'THE LOST CHRISTMAS BLUEPRINT')}</p>
          <p style="font-size:15px;line-height:1.6;color:#dbeafe;">
            Santa's workshop suffered a holiday system failure! Five blueprint fragments for the Master Sleigh Structure are scattered across five industrial Christmas zones.
            Step in as <strong>Santa's Steel Detailing Specialist</strong>—explore, spot detailing errors, unlock Easter eggs, and save Christmas!
          </p>
          <div class="hero-cta-row">
            <button type="button" class="pixel-btn pixel-btn-red" id="land-start-btn">▶ START ADVENTURE</button>
            ${
              activePlayer
                ? `<button type="button" class="pixel-btn pixel-btn-gold" id="land-continue-btn">Continue as ${escapeHtml(activePlayer.nickname)}</button>`
                : ''
            }
            <button type="button" class="pixel-btn" id="land-howto-btn">? HOW TO PLAY</button>
          </div>
          <p style="font-size:12px;color:#93c5fd;margin-top:14px;">
            Individual progression: every employee plays independently on their own schedule with unlimited retries.
          </p>
        </div>

        <div class="blueprint-showcase">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-family:'Press Start 2P',monospace;font-size:10px;color:#f5c542;">MASTER BLUEPRINT STATUS</strong>
            <span class="badge-pill gold">${collected.size} / ${levels.length} FRAGMENTS</span>
          </div>
          <p style="font-size:13px;color:#bfd7f2;margin:10px 0;">
            Recover all ${levels.length} blueprint fragments to unlock the Christmas Vault:
          </p>
          <div class="fragment-grid">
            ${levels
              .map(
                (l, i) => `
              <div class="fragment-slot ${collected.has(l.id) ? 'collected' : ''}">
                <div style="font-size:18px;margin-bottom:4px;">${collected.has(l.id) ? '📐' : '🔒'}</div>
                <div>FRAG ${i + 1}</div>
              </div>
            `
              )
              .join('')}
          </div>
          <div style="margin-top:14px;padding:10px;background:rgba(6,12,24,0.85);border:2px solid #2e4a7d;font-size:12.5px;color:#dbeafe;">
            <strong>Controls:</strong> Arrow Keys / WASD to Move • Space to Jump • <strong>E</strong> to Interact • ESC to Pause • Mobile Touch Ready
          </div>
        </div>
      </section>
    `;
  }

  bindLanding(activePlayer) {
    this.rootEl.querySelector('#land-start-btn')?.addEventListener('click', () => {
      audioEngine.ensureContext();
      if (this.soundPref.musicEnabled) audioEngine.startMusic();
      this.screen = 'register';
      this.render();
    });
    this.rootEl.querySelector('#land-continue-btn')?.addEventListener('click', () => {
      audioEngine.ensureContext();
      if (this.soundPref.musicEnabled) audioEngine.startMusic();
      if (activePlayer) {
        this.screen = 'dashboard';
        this.render();
      }
    });
    this.rootEl.querySelector('#land-howto-btn')?.addEventListener('click', () => this.openHowToPlayModal());
  }

  /* ---------------- REGISTRATION & CONTINUE ---------------- */
  renderRegister(content) {
    const players = playerStore.getAllPlayers();
    const allowReg = content.settings?.allowRegistration !== false;

    return `
      <div class="reg-grid">
        <section class="pixel-panel">
          <h2 class="pixel-heading" style="font-size:15px;">🎅 NEW DETAILER REGISTRATION</h2>
          ${
            allowReg
              ? `
            <p style="font-size:14px;color:#dbeafe;margin-bottom:14px;">
              Choose a nickname and character. A unique Player ID will be generated for your private local save—no email or personal data needed!
            </p>
            <label style="font-size:13px;color:#f5c542;font-weight:700;">Your Nickname</label>
            <input type="text" class="retro-input" id="reg-nickname" maxlength="28" placeholder="e.g. Alex_Steel_01" />

            <div style="margin-top:16px;font-size:13px;color:#f5c542;font-weight:700;">Select Your Specialist</div>
            <div class="char-cards">
              ${CHARACTER_OPTIONS.map(
                (c) => `
                <button type="button" class="char-card ${this.selectedCharId === c.id ? 'selected' : ''}" data-char="${c.id}">
                  <div class="char-avatar-box">${renderCharacterSvg(c.id, 46)}</div>
                  <div style="font-weight:700;font-size:13px;color:#f5c542;">${escapeHtml(c.name)}</div>
                  <div style="font-size:11px;color:#93c5fd;margin:3px 0;">${escapeHtml(c.title)}</div>
                  <div style="font-size:11px;color:#cbd5e1;">${escapeHtml(c.bio)}</div>
                </button>
              `
              ).join('')}
            </div>
            <button type="button" class="pixel-btn pixel-btn-green" id="reg-create-btn">Create Profile &amp; Enter Workshop →</button>
          `
              : `<div class="pixel-panel-dark"><p style="color:#fda4af;">New registrations are currently paused by R&amp;D Settings. Select an existing profile on the right to continue.</p></div>`
          }
        </section>

        <section class="pixel-panel">
          <h2 class="pixel-heading" style="font-size:15px;">💾 CONTINUE SAVED GAME</h2>
          <p style="font-size:13px;color:#bfd7f2;margin-bottom:12px;">
            <strong>Device-specific saves:</strong> Progress is stored independently per Player ID in this browser's LocalStorage. Different shift teammates on the same PC never overwrite each other!
          </p>
          <div class="profile-list">
            ${
              players.length === 0
                ? `<div class="pixel-panel-dark" style="color:#94a3b8;font-size:13.5px;">No saved players on this browser yet. Register on the left to begin!</div>`
                : players
                    .map(
                      (p) => `
                  <div class="profile-item">
                    <div style="display:flex;align-items:center;gap:10px;">
                      ${renderCharacterSvg(p.characterId, 38)}
                      <div>
                        <div style="font-weight:700;color:#f5c542;">${escapeHtml(p.nickname)}</div>
                        <div style="font-size:11.5px;color:#93c5fd;">ID: ${escapeHtml(p.playerId)} • ${p.progress?.score || 0} XP</div>
                        <div style="font-size:11px;color:#94a3b8;">${(p.progress?.completedLevels || []).length} levels done</div>
                      </div>
                    </div>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="pixel-btn pixel-btn-gold pixel-btn-sm resume-btn" data-pid="${escapeHtml(p.playerId)}">Resume</button>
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
    this.rootEl.querySelectorAll('.char-card').forEach((card) => {
      card.addEventListener('click', () => {
        this.selectedCharId = card.dataset.char;
        this.rootEl.querySelectorAll('.char-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
      });
    });

    this.rootEl.querySelector('#reg-create-btn')?.addEventListener('click', () => {
      const nickInput = this.rootEl.querySelector('#reg-nickname');
      const nickname = nickInput?.value?.trim();
      if (!nickname) {
        showToast('Please enter a nickname to start your adventure!', 'error');
        nickInput?.focus();
        return;
      }
      const player = playerStore.registerPlayer({ nickname, characterId: this.selectedCharId });
      apiClient.registerPlayer({
        playerId: player.playerId,
        nickname: player.nickname,
        characterId: player.characterId,
      });
      audioEngine.playSfx('success');
      showToast(`Welcome ${player.nickname}! Your Player ID is ${player.playerId}`, 'success');
      this.screen = 'dashboard';
      this.render();
    });

    this.rootEl.querySelectorAll('.resume-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        playerStore.setActivePlayerId(btn.dataset.pid);
        audioEngine.playSfx('interact');
        this.screen = 'dashboard';
        this.render();
      });
    });
  }

  /* ---------------- PLAYER DASHBOARD ---------------- */
  renderDashboard(content, player) {
    if (!player) {
      this.screen = 'register';
      return this.renderRegister(content);
    }

    const levels = (content.levels || []).filter((l) => l.active).sort((a, b) => a.order - b.order);
    const prog = player.progress;
    const totalEggs = (content.easterEggs || []).filter((e) => e.active).length;
    const achievements = (content.achievements || []).filter((a) => a.active);
    const continueLevelId =
      levels.find((l) => !prog.completedLevels.includes(l.id))?.id || levels[0]?.id;

    return `
      <section class="pixel-panel" style="margin-bottom:20px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;margin-bottom:18px;">
          <div style="display:flex;align-items:center;gap:14px;">
            <div class="char-avatar-box" style="margin:0;">${renderCharacterSvg(player.characterId, 46)}</div>
            <div>
              <h1 class="pixel-heading" style="font-size:16px;margin:0 0 6px;">${escapeHtml(player.nickname)}</h1>
              <div style="font-size:12.5px;color:#93c5fd;">
                Player ID: <strong style="color:#f5c542;">${escapeHtml(player.playerId)}</strong> • Browser-local independent save
              </div>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            ${
              continueLevelId
                ? `<button type="button" class="pixel-btn pixel-btn-green" id="dash-continue-btn">▶ Continue Adventure</button>`
                : ''
            }
            ${
              prog.gameCompleted
                ? `<button type="button" class="pixel-btn pixel-btn-gold" id="dash-cert-btn">🏆 View Certificate</button>`
                : ''
            }
            <button type="button" class="pixel-btn pixel-btn-sm" id="dash-switch-btn">Switch Player</button>
          </div>
        </div>

        <div class="dash-stats-row">
          <div class="dash-stat-box">
            <div class="dash-stat-val">${prog.score} XP</div>
            <div class="dash-stat-lbl">Total Score</div>
          </div>
          <div class="dash-stat-box">
            <div class="dash-stat-val">${prog.fragmentsCollected.length} / ${levels.length}</div>
            <div class="dash-stat-lbl">Blueprint Fragments</div>
          </div>
          <div class="dash-stat-box">
            <div class="dash-stat-val">${prog.discoveredEggs.length} / ${totalEggs}</div>
            <div class="dash-stat-lbl">Easter Eggs Found</div>
          </div>
          <div class="dash-stat-box">
            <div class="dash-stat-val">${prog.unlockedAchievements.length} / ${achievements.length}</div>
            <div class="dash-stat-lbl">Achievements</div>
          </div>
        </div>

        <h2 class="pixel-heading" style="font-size:13px;">🗺️ MISSION LEVELS</h2>
        <div class="level-cards-grid">
          ${levels
            .map((lvl) => {
              const unlocked = playerStore.isLevelUnlocked(player, lvl.id, content);
              const done = prog.completedLevels.includes(lvl.id);
              return `
              <div class="level-card ${done ? 'completed' : ''} ${!unlocked ? 'locked' : ''}">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;">
                    <span class="badge-pill ${done ? 'green' : unlocked ? 'gold' : ''}">
                      ${done ? '✓ COMPLETED' : unlocked ? 'READY' : '🔒 LOCKED'}
                    </span>
                    <span style="font-size:11px;color:#93c5fd;">${escapeHtml(lvl.difficulty || 'Standard')}</span>
                  </div>
                  <div style="font-weight:700;font-size:15px;color:#f5c542;margin-bottom:6px;">${escapeHtml(lvl.name)}</div>
                  <p style="font-size:12.5px;color:#cbd5e1;line-height:1.45;margin:0;">${escapeHtml(lvl.description)}</p>
                </div>
                <div>
                  <button type="button" class="pixel-btn ${done ? '' : 'pixel-btn-red'} pixel-btn-sm play-lvl-btn"
                    data-lvl="${escapeHtml(lvl.id)}" ${!unlocked ? 'disabled' : ''} style="width:100%;">
                    ${done ? 'Replay Level' : unlocked ? 'Play Level →' : 'Collect Previous Fragment First'}
                  </button>
                </div>
              </div>
            `;
            })
            .join('')}
        </div>
      </section>

      <section class="pixel-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <h2 class="pixel-heading" style="font-size:13px;margin:0;">🏅 ACHIEVEMENTS &amp; COLLECTED CLUES</h2>
          <span class="badge-pill">Clues Discovered: ${prog.discoveredClues.length}</span>
        </div>
        <div class="ach-grid">
          ${achievements
            .map((a) => {
              const has = prog.unlockedAchievements.includes(a.id);
              return `
              <div class="ach-card ${has ? 'unlocked' : ''}">
                <div class="ach-icon">${escapeHtml(a.icon || '🏆')}</div>
                <div>
                  <div style="font-weight:700;font-size:13px;color:${has ? '#f5c542' : '#94a3b8'};">
                    ${escapeHtml(a.name)} ${has ? '✓' : ''}
                  </div>
                  <div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">${escapeHtml(a.description)}</div>
                  <div style="font-size:11px;color:#6ef0a5;margin-top:4px;">+${Number(a.points || 0)} XP</div>
                </div>
              </div>
            `;
            })
            .join('')}
        </div>
      </section>
    `;
  }

  bindDashboard(content, player) {
    if (!player) return;
    const levels = (content.levels || []).filter((l) => l.active).sort((a, b) => a.order - b.order);
    const continueLevelId =
      levels.find((l) => !player.progress.completedLevels.includes(l.id))?.id || levels[0]?.id;

    this.rootEl.querySelector('#dash-continue-btn')?.addEventListener('click', () => {
      this.activeLevelId = continueLevelId;
      if (continueLevelId === levels[0]?.id) {
        this.startFreshSessionRun(player.playerId, player.nickname);
      } else {
        this.ensureSessionRun(player.playerId, player.nickname);
      }
      this.screen = 'play';
      this.render();
    });

    this.rootEl.querySelector('#dash-cert-btn')?.addEventListener('click', () => {
      this.screen = 'results';
      this.render();
    });

    this.rootEl.querySelector('#dash-switch-btn')?.addEventListener('click', () => {
      this.screen = 'register';
      this.render();
    });

    this.rootEl.querySelectorAll('.play-lvl-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeLevelId = btn.dataset.lvl;
        if (btn.dataset.lvl === levels[0]?.id) {
          this.startFreshSessionRun(player.playerId, player.nickname);
        } else {
          this.ensureSessionRun(player.playerId, player.nickname);
        }
        this.screen = 'play';
        this.render();
      });
    });
  }

  /* ---------------- ACTIVE GAME SCREEN (PHASER 3 HOST) ---------------- */
  renderPlayScreen(content, player) {
    const levels = (content.levels || []).filter((l) => l.active).sort((a, b) => a.order - b.order);
    const level = levels.find((l) => l.id === this.activeLevelId) || levels[0];
    if (!level) {
      return `<div class="pixel-panel"><p>No active levels available. Check R&amp;D Studio.</p></div>`;
    }
    this.activeLevelId = level.id;

    const showTouch =
      content.settings?.mobileControls === 'always' ||
      (content.settings?.mobileControls !== 'off' && ('ontouchstart' in window || window.innerWidth < 960));

    return `
      <div class="play-layout">
        <div class="play-hud">
          <div class="hud-metrics">
            <span class="hud-chip hud-player" id="hud-player">🎅 ${escapeHtml(player.nickname)}</span>
            <span class="hud-chip hud-hearts" id="hud-hearts" aria-label="Hearts">❤️❤️❤️</span>
            <span class="hud-chip" id="hud-collect">🎁 0 / ${Number(level.collectiblesTarget || 8)}</span>
            <span class="hud-chip" id="hud-score">⭐ ${player.progress.score} XP</span>
            <span class="hud-chip" id="hud-powerup" style="display:none;border-color:#38bdf8;color:#7dd3fc;"></span>
            ${content.settings?.showTimer !== false ? `<span class="hud-chip" id="hud-timer">⏱ 00:00.000</span>` : ''}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span class="hud-goal-inline">🎯 ${level.order === 5 ? 'Reach Aarbee Structures!' : `Reach Stage ${level.order} Gate!`}</span>
            <button type="button" class="pixel-btn pixel-btn-sm" id="play-pause-btn">⏸ Pause</button>
          </div>
        </div>

        <div class="journey-progress-bar" aria-label="Journey progress">
          <span class="jp-label" id="hud-zone">🎄 ${escapeHtml(level.shortTitle || level.name)}</span>
          <div class="jp-track">
            <div class="jp-fill" id="hud-progress-fill" style="width:0%;"></div>
            <div class="jp-santa" id="hud-progress-santa" style="left:0%;">🎅</div>
          </div>
          <span class="jp-stops">Stage ${level.order} / ${levels.length}</span>
        </div>

        <div class="portrait-rotate-hint">📱 Rotate your phone to landscape for the best view!</div>

        <div class="phaser-wrapper" id="phaser-mount">
          <div class="interact-banner" id="interact-banner" style="display:none;"></div>
        </div>

        ${
          showTouch
            ? `
          <div class="touch-controls">
            <div class="touch-dpad">
              <button type="button" class="touch-btn" id="t-left" aria-label="Move Left">◀</button>
              <button type="button" class="touch-btn" id="t-up" aria-label="Climb Up">▲</button>
              <button type="button" class="touch-btn" id="t-down" aria-label="Climb Down">▼</button>
              <button type="button" class="touch-btn" id="t-right" aria-label="Move Right">▶</button>
            </div>
            <div class="touch-actions">
              <button type="button" class="touch-btn touch-btn-jump" id="t-jump">JUMP</button>
              <button type="button" class="touch-btn touch-btn-act" id="t-interact">E ACT</button>
            </div>
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  bindPlayScreen(content, player) {
    const levels = (content.levels || []).filter((l) => l.active).sort((a, b) => a.order - b.order);
    const level = levels.find((l) => l.id === this.activeLevelId) || levels[0];
    const mountEl = this.rootEl.querySelector('#phaser-mount');
    const bannerEl = this.rootEl.querySelector('#interact-banner');

    if (this.soundPref.musicEnabled) audioEngine.startMusic();

    const getScene = () => this.phaserGame?.scene?.getScene('LevelScene');

    const sessionRun = this.ensureSessionRun(player.playerId, player.nickname);
    const getTotalRunMs = () =>
      (sessionRun.accumulatedMs || 0) + (sessionRun.penaltyMs || 0) + (this.runTimer ? this.runTimer.getElapsedMs() : 0);

    const clearAllTouch = () => {
      getScene()?.clearTouchState();
      this.rootEl.querySelectorAll('.touch-btn.active').forEach((btn) => btn.classList.remove('active'));
    };

    this.runTimer = new RunTimer({
      onVisibilityPauseChange: (hidden) => {
        const sc = getScene();
        if (!sc || sc.runFinished) return;
        if (hidden) clearAllTouch();
        sc.setPausedState(hidden, 'visibility');
      },
    });

    this.phaserGame = createPhaserGame(mountEl, 'LevelScene', {
      level,
      player,
      content,
      runTimer: this.runTimer,
      callbacks: {
        onTouchCleared: () => {
          this.rootEl.querySelectorAll('.touch-btn.active').forEach((btn) => btn.classList.remove('active'));
        },
        onHudUpdate: ({
          collectedCount,
          collectiblesTarget,
          zoneName,
          activePowers,
          hearts = 3,
          maxHearts = 3,
          progressRatio = 0,
          justCollectedGift = false,
        }) => {
          const zoneEl = this.rootEl.querySelector('#hud-zone');
          const scoreEl = this.rootEl.querySelector('#hud-score');
          const colEl = this.rootEl.querySelector('#hud-collect');
          const heartsEl = this.rootEl.querySelector('#hud-hearts');
          const pwrEl = this.rootEl.querySelector('#hud-powerup');
          const fillEl = this.rootEl.querySelector('#hud-progress-fill');
          const santaEl = this.rootEl.querySelector('#hud-progress-santa');
          const latest = playerStore.getPlayerById(player.playerId) || player;
          if (zoneEl && zoneName) zoneEl.textContent = `🎄 ${zoneName}`;
          if (scoreEl) scoreEl.textContent = `⭐ ${latest.progress.score} XP`;
          if (colEl) {
            colEl.textContent = `🎁 ${collectedCount} / ${collectiblesTarget}`;
            if (justCollectedGift) {
              colEl.classList.remove('hud-pop');
              void colEl.offsetWidth;
              colEl.classList.add('hud-pop');
            }
          }
          if (heartsEl) {
            const full = Math.max(0, Math.min(maxHearts, hearts));
            heartsEl.textContent = `${'❤️'.repeat(full)}${'🖤'.repeat(Math.max(0, maxHearts - full))}`;
          }
          const pct = `${Math.round(Math.max(0, Math.min(1, progressRatio)) * 100)}%`;
          if (fillEl) fillEl.style.width = pct;
          if (santaEl) santaEl.style.left = pct;
          if (pwrEl) {
            if (activePowers && activePowers.length) {
              pwrEl.style.display = 'inline-flex';
              pwrEl.textContent = activePowers.join(' • ');
            } else {
              pwrEl.style.display = 'none';
            }
          }
        },
        onScoreDelta: (delta, msg) => {
          sessionRun.xpEarned = (sessionRun.xpEarned || 0) + Number(delta || 0);
          const updated = playerStore.addScore(player.playerId, delta);
          if (updated) player.progress = updated.progress;
          showToast(msg, 'success');
        },
        onToast: (msg) => showToast(msg, 'info'),
        onNearestChanged: (item) => {
          this.nearestInteractive = item;
          const actBtn = this.rootEl.querySelector('#t-interact');
          if (actBtn) {
            actBtn.style.opacity = item ? '1' : '0.55';
          }
          if (!bannerEl) return;
          if (!item) {
            bannerEl.style.display = 'none';
          } else {
            bannerEl.style.display = 'block';
            const label =
              item.kind === 'puzzle'
                ? `[E] Open ${item.data.title}`
                : item.kind === 'egg'
                  ? `[E] Inspect ${item.data.name}`
                  : `[E] Collect ${item.data.name}`;
            bannerEl.textContent = label;
          }
        },
        onPauseRequested: () => this.openPauseModal(level),
        onOpenPuzzle: (puzzle) => {
          const sc = getScene();
          sc?.setPausedState(true);
          const freshPlayer = playerStore.getPlayerById(player.playerId) || player;
          openPuzzleModal({
            puzzle,
            player: freshPlayer,
            content,
            onWrongAttempt: () => {
              if (Number(level.order || 1) >= 3) {
                sessionRun.penaltyMs = (sessionRun.penaltyMs || 0) + 5000;
                return '+5s penalty';
              }
              return '';
            },
            onSolved: (solvedPuz) => {
              sessionRun.challengesCompleted = (sessionRun.challengesCompleted || 0) + 1;
              apiClient.recordChallenge({
                sessionId: sessionRun.sessionId,
                sessionToken: sessionRun.sessionToken,
                playerId: player.playerId,
                levelId: level.id,
                puzzleId: solvedPuz.id,
                passed: true,
              });
              const res = playerStore.recordPuzzleSolved(player.playerId, solvedPuz, content);
              if (res) {
                player.progress = res.player.progress;
                if (!res.alreadySolved) {
                  sessionRun.xpEarned = (sessionRun.xpEarned || 0) + Number(res.pointsAwarded || 0);
                  showToast(`Puzzle Solved! +${res.pointsAwarded} XP`, 'success');
                }
                res.newlyUnlocked.forEach((a) =>
                  showToast(`🏅 Achievement Unlocked: ${a.name} (+${a.points} XP)`, 'success')
                );
              }
              sc?.refreshInteractiveBadges();
            },
            onClose: () => sc?.setPausedState(false),
          });
        },
        onOpenEgg: (egg) => {
          const sc = getScene();
          sc?.setPausedState(true);
          const freshPlayer = playerStore.getPlayerById(player.playerId) || player;
          openEasterEggModal({
            egg,
            player: freshPlayer,
            content,
            onDiscovered: (foundEgg) => {
              const res = playerStore.recordEggDiscovery(player.playerId, foundEgg, content);
              if (res) {
                player.progress = res.player.progress;
                if (!res.alreadyDiscovered) {
                  showToast(`🥚 ${foundEgg.name} discovered! +${res.pointsAwarded} XP`, 'success');
                }
                res.newlyUnlocked.forEach((a) =>
                  showToast(`🏅 Achievement Unlocked: ${a.name} (+${a.points} XP)`, 'success')
                );
              }
              sc?.refreshInteractiveBadges();
            },
            onClose: () => sc?.setPausedState(false),
          });
        },
        onCollectFragment: (lvl, elapsedSeconds, extra) => {
          const sc = getScene();
          sc?.setPausedState(true, 'finish');
          if (this.hudRafId !== null) {
            cancelAnimationFrame(this.hudRafId);
            this.hudRafId = null;
          }
          const stageMs = extra?.elapsedMs ?? elapsedSeconds * 1000;
          sessionRun.accumulatedMs = (sessionRun.accumulatedMs || 0) + stageMs;
          sessionRun.collisions = (sessionRun.collisions || 0) + Number(extra?.collisions || 0);
          if (!sessionRun.levelsCompleted.includes(lvl.id)) {
            sessionRun.levelsCompleted.push(lvl.id);
          }

          const totalRunMs = (sessionRun.accumulatedMs || 0) + (sessionRun.penaltyMs || 0);
          const timerEl = this.rootEl.querySelector('#hud-timer');
          if (timerEl) {
            timerEl.textContent = `⏱ ${RunTimer.formatMs(totalRunMs)}`;
          }

          const res = playerStore.recordLevelComplete(player.playerId, lvl, elapsedSeconds, content);
          if (res) {
            player.progress = res.player.progress;
            sessionRun.xpEarned = (sessionRun.xpEarned || 0) + Number(res.pointsAwarded || 0);
            res.newlyUnlocked.forEach((a) =>
              showToast(`🏅 Achievement Unlocked: ${a.name}!`, 'success')
            );
          }

          const curIdx = levels.findIndex((l) => l.id === lvl.id);
          const nextLvl = curIdx >= 0 && curIdx + 1 < levels.length ? levels[curIdx + 1] : null;

          if (nextLvl) {
            this.openLevelCompleteModal(lvl, nextLvl, res?.pointsAwarded || 200, stageMs, totalRunMs);
            return;
          }

          // Final Stage (Level 5) Completed!
          const prevBest = player.progress.bestRunMs || 0;
          const isNewRecord = !prevBest || totalRunMs < prevBest;
          player.progress.gameCompleted = true;
          player.progress.completedAt = player.progress.completedAt || new Date().toISOString();
          player.progress.lastRunMs = totalRunMs;
          if (isNewRecord) {
            player.progress.bestRunMs = totalRunMs;
          }
          playerStore.updatePlayer(player);

          this.lastSubmissionResult = {
            submitting: true,
            totalRunMs,
            isNewRecord,
            xp: player.progress.score,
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
              xp: player.progress.score,
              challengesCompleted: sessionRun.challengesCompleted || 0,
              collisions: sessionRun.collisions || 0,
              levelsCompleted: sessionRun.levelsCompleted,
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
                xp: player.progress.score,
                unlockCode: sub?.unlockCode || player.progress.lastUnlockCode || '',
                rank: sub?.rank || null,
                localOnly: Boolean(sub?.localOnly),
                error: sub?.ok ? null : sub?.error || 'Could not submit to shared leaderboard.',
              };
              if (this.screen === 'results') {
                this.render();
              }
            });

          if (bannerEl) bannerEl.style.display = 'none';
          this.destroyPhaser();
          this.phaserGame = createPhaserGame(mountEl, 'CelebrationScene', {
            player,
            totalRunMs,
            xp: player.progress.score,
            onDone: () => {
              this.screen = 'results';
              this.render();
            },
          });
        },
      },
    });

    // Single authoritative RAF loop reading from RunTimer (ms precision, pause-aware)
    let lastPowerRefreshAt = 0;
    let lastTimerText = '';
    const tickHud = (frameNow) => {
      if (!this.runTimer) return;
      const timerEl = this.rootEl.querySelector('#hud-timer');
      if (timerEl) {
        const nextText = `⏱ ${RunTimer.formatMs(getTotalRunMs())}`;
        if (nextText !== lastTimerText) {
          timerEl.textContent = nextText;
          lastTimerText = nextText;
        }
      }
      if (frameNow - lastPowerRefreshAt >= 250) {
        lastPowerRefreshAt = frameNow;
        getScene()?.notifyHud?.();
      }
      this.hudRafId = requestAnimationFrame(tickHud);
    };
    this.hudRafId = requestAnimationFrame(tickHud);

    this.rootEl.querySelector('#play-pause-btn')?.addEventListener('click', () => {
      this.openPauseModal(level);
    });

    // Touch controls binding with pointer capture & blur cleanup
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
          // ignore unsupported pointer capture
        }
        el.classList.add('active');
        getScene()?.setTouchState({ [key]: true });
      };
      const release = (e) => {
        if (e) {
          e.preventDefault();
          activePointers.delete(e.pointerId);
          try {
            if (el.hasPointerCapture?.(e.pointerId)) {
              el.releasePointerCapture?.(e.pointerId);
            }
          } catch {
            // ignore
          }
        } else {
          activePointers.clear();
        }
        if (activePointers.size === 0) {
          el.classList.remove('active');
          getScene()?.setTouchState({ [key]: false });
        }
      };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('lostpointercapture', release);
    };
    bindHold('#t-left', 'left');
    bindHold('#t-right', 'right');
    bindHold('#t-up', 'up');
    bindHold('#t-down', 'down');
    bindHold('#t-jump', 'jump');
    this.rootEl.querySelector('#t-interact')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      getScene()?.triggerNearestInteraction();
    });
    bannerEl?.addEventListener('click', () => {
      getScene()?.triggerNearestInteraction();
    });

    const onWindowBlur = () => clearAllTouch();
    window.addEventListener('blur', onWindowBlur);
    this._playCleanupFns.push(() => window.removeEventListener('blur', onWindowBlur));
  }

  openLevelCompleteModal(lvl, nextLvl, xp, stageMs = 0, totalRunMs = 0) {
    const backdrop = document.createElement('div');
    backdrop.className = 'retro-modal-backdrop';
    backdrop.innerHTML = `
      <div class="retro-modal" style="text-align:center;max-width:520px;">
        <div style="font-size:44px;margin-bottom:8px;">🎄✨</div>
        <h2 class="pixel-heading" style="font-size:16px;">STAGE ${Number(lvl.order || 1)} COMPLETE!</h2>
        <p style="font-size:15px;color:#dbeafe;">
          <strong>${escapeHtml(lvl.fragmentName || lvl.name)}</strong>
        </p>
        <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:12px 0;">
          <span class="badge-pill gold">+${xp} Stage XP</span>
          <span class="badge-pill">Stage: ${RunTimer.formatMs(stageMs)}</span>
          <span class="badge-pill green">Total: ${RunTimer.formatMs(totalRunMs)}</span>
        </div>
        <div style="display:flex;justify-content:center;gap:12px;margin-top:20px;flex-wrap:wrap;">
          <button type="button" class="pixel-btn pixel-btn-sm" id="lc-dash-btn">Dashboard</button>
          <button type="button" class="pixel-btn pixel-btn-green" id="lc-next-btn">Next: ${escapeHtml(nextLvl.shortTitle || nextLvl.name)} →</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.querySelector('#lc-dash-btn').addEventListener('click', () => {
      backdrop.remove();
      this.screen = 'dashboard';
      this.render();
    });
    backdrop.querySelector('#lc-next-btn').addEventListener('click', () => {
      backdrop.remove();
      this.activeLevelId = nextLvl.id;
      this.screen = 'play';
      this.render();
    });
  }

  openPauseModal(level) {
    const sc = this.phaserGame?.scene?.getScene('LevelScene');
    if (sc?.runFinished) return;
    sc?.setPausedState(true, 'modal');

    const existing = document.getElementById('ssh-pause-modal');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'ssh-pause-modal';
    backdrop.className = 'retro-modal-backdrop';
    backdrop.innerHTML = `
      <div class="retro-modal" style="max-width:440px;text-align:center;">
        <h2 class="pixel-heading" style="font-size:16px;">⏸ GAME PAUSED</h2>
        <p style="font-size:13.5px;color:#bfd7f2;">Your progress is auto-saved after every clue &amp; puzzle.</p>
        <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px;">
          <button type="button" class="pixel-btn pixel-btn-green" id="pm-resume">▶ Resume ${escapeHtml(level.shortTitle || level.name)}</button>
          <button type="button" class="pixel-btn pixel-btn-gold" id="pm-restart">↺ Restart Stage</button>
          <button type="button" class="pixel-btn" id="pm-sound">🔊 Sound &amp; Accessibility</button>
          <button type="button" class="pixel-btn pixel-btn-red" id="pm-dash">Return to Dashboard</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.querySelector('#pm-resume').addEventListener('click', () => {
      backdrop.remove();
      sc?.setPausedState(false, 'modal');
    });
    backdrop.querySelector('#pm-restart').addEventListener('click', () => {
      backdrop.remove();
      this.render();
    });
    backdrop.querySelector('#pm-sound').addEventListener('click', () => {
      backdrop.remove();
      this.openSoundModal(() => sc?.setPausedState(false, 'modal'));
    });
    backdrop.querySelector('#pm-dash').addEventListener('click', () => {
      backdrop.remove();
      this.screen = 'dashboard';
      this.render();
    });
  }

  /* ---------------- FINAL RESULTS, SANTA'S BLESSING & UNLOCK CODE ---------------- */
  renderResults(content, player) {
    if (!player) {
      this.screen = 'landing';
      return this.renderLanding(content, null);
    }
    const levels = (content.levels || []).filter((l) => l.active);
    const prog = player.progress;
    const sub = this.lastSubmissionResult;
    const runMs = sub?.totalRunMs || prog.lastRunMs || prog.bestRunMs || 0;
    const bestMs = prog.bestRunMs || runMs;
    const unlockCode = sub?.unlockCode || prog.lastUnlockCode || '';
    const isSubmitting = Boolean(sub?.submitting);

    return `
      <section class="pixel-panel">
        <div class="certificate-card">
          <div style="font-size:46px;margin-bottom:8px;">🎅🎄✨</div>
          <div class="hero-badge">HO HO HO! YOU MADE IT!</div>
          <h1 class="pixel-heading" style="font-size:20px;margin:10px 0;">WELCOME TO ${escapeHtml(INVITATION_CONFIG.companyName.toUpperCase())}</h1>
          <div style="font-family:'Press Start 2P',monospace;font-size:16px;color:#fde047;margin:10px 0;">
            Thank you, ${escapeHtml(player.nickname)}!
          </div>
          <p style="font-size:15px;color:#f4f7fb;max-width:680px;margin:0 auto 18px;line-height:1.65;">
            ${escapeHtml(INVITATION_CONFIG.blessingQuote)}
          </p>

          ${sub?.isNewRecord ? `<div class="badge-pill gold" style="margin-bottom:14px;">⚡ NEW PERSONAL RECORD!</div>` : ''}

          <div class="dash-stats-row">
            <div class="dash-stat-box">
              <div class="dash-stat-val">${runMs ? RunTimer.formatMs(runMs) : '—'}</div>
              <div class="dash-stat-lbl">Run Time</div>
            </div>
            <div class="dash-stat-box">
              <div class="dash-stat-val">${prog.score} XP</div>
              <div class="dash-stat-lbl">Total XP</div>
            </div>
            <div class="dash-stat-box">
              <div class="dash-stat-val">${bestMs ? RunTimer.formatMs(bestMs) : '—'}</div>
              <div class="dash-stat-lbl">Personal Best</div>
            </div>
            <div class="dash-stat-box">
              <div class="dash-stat-val">${sub?.rank ? `#${sub.rank}` : `${prog.completedLevels.length}/${levels.length}`}</div>
              <div class="dash-stat-lbl">${sub?.rank ? 'Leaderboard Rank' : 'Stages Cleared'}</div>
            </div>
          </div>

          <div class="pixel-panel-dark" style="max-width:560px;margin:18px auto;text-align:center;border-color:#fbbf24;">
            <div style="font-family:'Press Start 2P',monospace;font-size:11px;color:#fde047;margin-bottom:8px;">
              🔑 YOUR PERSONAL INVITATION UNLOCK CODE
            </div>
            ${
              isSubmitting
                ? `<p style="color:#93c5fd;">Validating run &amp; generating your unique code...</p>`
                : unlockCode
                  ? `
                  <div style="font-family:'Press Start 2P',monospace;font-size:20px;color:#86efac;letter-spacing:2px;padding:12px;background:#071126;border:2px dashed #4ade80;border-radius:12px;margin:8px 0;" id="res-unlock-code">${escapeHtml(unlockCode)}</div>
                  <div style="font-size:12.5px;color:#cbd5e1;margin-bottom:10px;">
                    ${sub?.localOnly ? 'Local preview code (connect Google Apps Script for company-wide single-use validation).' : 'Single-use code verified and saved for your session!'}
                  </div>
                  <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
                    <button type="button" class="pixel-btn pixel-btn-sm pixel-btn-gold" id="res-copy-code">📋 Copy Code</button>
                    <a class="pixel-btn pixel-btn-sm pixel-btn-red" href="./poster.html?code=${encodeURIComponent(unlockCode)}">🎁 Open Poster Unlock Page →</a>
                  </div>
                `
                  : `<p style="color:#fda4af;">${escapeHtml(sub?.error || 'Complete all 5 stages to generate an unlock code.')}</p>`
            }
          </div>

          <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:16px;">
            <button type="button" class="pixel-btn pixel-btn-green" id="res-replay-btn">🔁 Play Again</button>
            <a class="pixel-btn pixel-btn-gold" href="./leaderboard.html">🏆 Leaderboard</a>
            <button type="button" class="pixel-btn" id="res-dash-btn">Dashboard</button>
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
        showToast(`Copied ${code}! Paste it on the Poster Unlock page.`, 'success');
      } catch {
        showToast(`Code: ${code}`, 'info');
      }
    });
    this.rootEl.querySelector('#res-replay-btn')?.addEventListener('click', () => {
      const content = this.getContent();
      const levels = (content.levels || []).filter((l) => l.active).sort((a, b) => a.order - b.order);
      const player = playerStore.getActivePlayer();
      if (player && levels[0]) {
        this.startFreshSessionRun(player.playerId, player.nickname);
        this.activeLevelId = levels[0].id;
        this.screen = 'play';
        this.render();
      }
    });
    this.rootEl.querySelector('#res-dash-btn')?.addEventListener('click', () => {
      this.screen = 'dashboard';
      this.render();
    });
  }

  /* ---------------- INFO MODALS ---------------- */
  openHowToPlayModal(onClosed) {
    const backdrop = document.createElement('div');
    backdrop.className = 'retro-modal-backdrop';
    backdrop.innerHTML = `
      <div class="retro-modal">
        <h2 class="pixel-heading" style="font-size:15px;">📖 HOW TO PLAY</h2>
        <ul style="line-height:1.7;color:#dbeafe;font-size:14.5px;padding-left:20px;">
          <li><strong>Move:</strong> Arrow Keys or <strong>A / D</strong> (or on-screen touch D-pad on mobile).</li>
          <li><strong>Jump / Climb:</strong> <strong>Space</strong> (or W / Up Arrow) to jump onto platforms and climb ladders.</li>
          <li><strong>Interact:</strong> Walk up to glowing machines, drawing tables, terminals, or Easter eggs and press <strong>E</strong> (or tap <strong>E ACT</strong>).</li>
          <li><strong>Progression vs Bonus Eggs:</strong> 🔑 Progression Clues &amp; ★ Main Puzzles unlock the level's Blueprint Fragment. Bonus &amp; Developer Easter eggs give extra XP and never block completion!</li>
          <li><strong>Independent Saves:</strong> Every player gets their own unique Player ID in this browser's LocalStorage with unlimited retries.</li>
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
            <span>Retro Arcade Sound Effects</span>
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
      <div class="retro-modal" style="max-width:520px;">
        <h2 class="pixel-heading" style="font-size:15px;">🎄 CREDITS &amp; SAVE INFO</h2>
        <p style="font-size:14px;color:#dbeafe;line-height:1.6;">
          <strong>Santa's Steel Hunt – The Lost Christmas Blueprint</strong><br/>
          Built with Phaser 3, Vite, and Web Audio 16-bit synthesis for steel detailing &amp; engineering teams.
        </p>
        <p style="font-size:13px;color:#93c5fd;line-height:1.55;">
          All engineering scenarios, part numbers, and R&amp;D references are generic and fictional.
          Player saves are stored locally per browser profile and are device-specific.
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
