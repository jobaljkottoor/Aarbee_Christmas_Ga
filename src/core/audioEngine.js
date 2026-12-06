/**
 * Hybrid CC0 Audio + 16-Bit Chiptune Web Audio Engine
 * Plays downloaded CC0 OGG/MP3 assets locally from ./assets/packs/
 * with automatic Web Audio chiptune synthesis fallback.
 */

const CC0_SFX_MAP = {
  jump: './assets/packs/oga-8bit-sfx/Jump__001.ogg',
  collect: './assets/packs/oga-8bit-sfx/Pickup__004.ogg',
  powerup: './assets/packs/oga-8bit-sfx/Powerup__002.ogg',
  hurt: './assets/packs/oga-8bit-sfx/Ouch__002.ogg',
  interact: './assets/packs/oga-8bit-sfx/Menu__001.ogg',
  term: './assets/packs/kenney-music-jingles/jingles_NES06.ogg',
  levelComplete: './assets/packs/kenney-music-jingles/jingles_NES03.ogg',
  celebration: './assets/packs/kenney-music-jingles/jingles_NES13.ogg',
  giftOpen: './assets/packs/kenney-music-jingles/jingles_NES10.ogg',
};

const CC0_MUSIC_TRACKS = {
  village: './assets/packs/oga-christmas-music/JingleBells_0.mp3',
  steel: './assets/packs/oga-christmas-music/christmass_0.mp3',
  aarbee: './assets/packs/oga-christmas-music/JingleBells_0.mp3',
};

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.volume = 0.55;
    this.musicTimer = null;
    this.noteIndex = 0;
    this.isPlayingMusic = false;
    this.musicMood = 'village';
    this.customMusicElement = null;
    this.customMusicUrl = null;
    this.activeTrackUrl = null;
    this.sfxCache = new Map();
    this.decodedBuffers = new Map();
    this.loadingBuffers = new Set();
    this.failedBuffers = new Set();
    this.lastSfxAt = new Map();
  }

  setMusicMood(mood = 'village') {
    const next = mood === 'steel' || mood === 'aarbee' ? mood : 'village';
    if (this.musicMood === next) return;
    this.musicMood = next;
    this.noteIndex = 0;
    if (this.isPlayingMusic && !this.customMusicUrl) {
      this.startMusic();
    }
  }

  preloadSfxBuffers() {
    const ctx = this.ctx;
    if (!ctx || typeof fetch !== 'function') return;
    Object.values(CC0_SFX_MAP).forEach((url) => this.loadBuffer(url));
  }

  loadBuffer(url) {
    if (!url || !this.ctx || this.decodedBuffers.has(url) || this.loadingBuffers.has(url) || this.failedBuffers.has(url)) {
      return;
    }
    this.loadingBuffers.add(url);
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => this.ctx.decodeAudioData(arr))
      .then((audioBuf) => {
        this.decodedBuffers.set(url, audioBuf);
      })
      .catch(() => {
        this.failedBuffers.add(url);
      })
      .finally(() => {
        this.loadingBuffers.delete(url);
      });
  }

  ensureContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx) {
      this.preloadSfxBuffers();
    }
    return this.ctx;
  }

  applySettings({ musicEnabled, sfxEnabled, volume, customMusicUrl }) {
    if (typeof musicEnabled === 'boolean') this.musicEnabled = musicEnabled;
    if (typeof sfxEnabled === 'boolean') this.sfxEnabled = sfxEnabled;
    if (typeof volume === 'number') this.volume = Math.max(0, Math.min(1, volume));
    if (customMusicUrl !== undefined && customMusicUrl !== this.customMusicUrl) {
      this.customMusicUrl = customMusicUrl || null;
      if (this.isPlayingMusic) {
        this.stopMusic();
        if (this.musicEnabled) this.startMusic();
      }
    }
    if (this.customMusicElement) {
      this.customMusicElement.volume = this.volume * 0.45;
    }
    if (!this.musicEnabled) {
      this.stopMusic();
    }
  }

  playTone(freq, duration = 0.12, type = 'square', gainScale = 0.25, delay = 0) {
    if (!this.sfxEnabled && type !== 'music') return;
    const ctx = this.ensureContext();
    if (!ctx || !freq) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type === 'music' ? 'triangle' : type;
    osc.frequency.setValueAtTime(freq, now);

    const targetGain = Math.max(0.001, this.volume * gainScale);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(targetGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playAudioFile(url, volScale = 0.75) {
    if (!url) return false;
    // Prefer Web Audio BufferSource to avoid HTMLAudioElement pool exhaustion & stalls
    const ctx = this.ensureContext();
    if (ctx && !url.startsWith('data:')) {
      const buf = this.decodedBuffers.get(url);
      if (buf) {
        try {
          const src = ctx.createBufferSource();
          const gain = ctx.createGain();
          src.buffer = buf;
          gain.gain.setValueAtTime(Math.max(0.001, Math.min(1, this.volume * volScale)), ctx.currentTime);
          src.connect(gain);
          gain.connect(ctx.destination);
          src.start(0);
          return true;
        } catch {
          return false;
        }
      }
      this.loadBuffer(url);
      return false;
    }

    if (typeof Audio === 'undefined') return false;
    try {
      let base = this.sfxCache.get(url);
      if (!base) {
        base = new Audio(url);
        base.preload = 'auto';
        this.sfxCache.set(url, base);
      }
      base.volume = Math.max(0, Math.min(1, this.volume * volScale));
      base.currentTime = 0;
      const p = base.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  playSfx(name, customAudioUrl = null) {
    if (!this.sfxEnabled) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prevMs = this.lastSfxAt.get(name) || 0;
    if (nowMs - prevMs < 45) return;
    this.lastSfxAt.set(name, nowMs);

    if (customAudioUrl) {
      if (this.playAudioFile(customAudioUrl, 0.85)) return;
    }
    const cc0File = CC0_SFX_MAP[name];
    if (cc0File && this.playAudioFile(cc0File, name === 'celebration' || name === 'giftOpen' ? 0.8 : 0.65)) {
      return;
    }

    switch (name) {
      case 'jump':
        this.playTone(300, 0.07, 'triangle', 0.18, 0);
        this.playTone(480, 0.09, 'triangle', 0.16, 0.04);
        break;
      case 'slide':
        this.playTone(260, 0.06, 'sine', 0.15, 0);
        this.playTone(170, 0.09, 'sine', 0.12, 0.04);
        break;
      case 'spring':
        this.playTone(330, 0.06, 'sine', 0.2, 0);
        this.playTone(523.25, 0.08, 'sine', 0.22, 0.05);
        this.playTone(783.99, 0.14, 'triangle', 0.22, 0.11);
        break;
      case 'tileClick':
        this.playTone(620, 0.05, 'triangle', 0.14, 0);
        break;
      case 'collect':
        this.playTone(659.25, 0.08, 'square', 0.18, 0);
        this.playTone(880, 0.14, 'square', 0.18, 0.07);
        break;
      case 'powerup':
      case 'term':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.playTone(f, 0.08, 'square', 0.17, idx * 0.045);
        });
        break;
      case 'shieldBreak':
        this.playTone(440, 0.09, 'triangle', 0.2, 0);
        this.playTone(293.66, 0.14, 'triangle', 0.18, 0.06);
        break;
      case 'interact':
        this.playTone(523.25, 0.06, 'triangle', 0.2, 0);
        this.playTone(659.25, 0.08, 'triangle', 0.18, 0.05);
        break;
      case 'success':
        this.playTone(523.25, 0.1, 'square', 0.18, 0);
        this.playTone(659.25, 0.1, 'square', 0.18, 0.09);
        this.playTone(783.99, 0.16, 'square', 0.2, 0.18);
        break;
      case 'error':
        this.playTone(220, 0.12, 'sawtooth', 0.16, 0);
        this.playTone(165, 0.18, 'sawtooth', 0.16, 0.1);
        break;
      case 'hurt':
        this.playTone(196, 0.08, 'sawtooth', 0.2, 0);
        this.playTone(130.81, 0.14, 'square', 0.18, 0.06);
        break;
      case 'checkpoint':
        this.playTone(587.33, 0.08, 'triangle', 0.2, 0);
        this.playTone(783.99, 0.1, 'triangle', 0.2, 0.07);
        this.playTone(1046.5, 0.16, 'triangle', 0.22, 0.15);
        break;
      case 'levelComplete':
        [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.playTone(f, 0.16, 'square', 0.2, idx * 0.09);
        });
        break;
      case 'celebration':
      case 'giftOpen':
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
          this.playTone(f, 0.18, 'triangle', 0.24, idx * 0.1);
        });
        break;
      default:
        this.playTone(440, 0.08, 'sine', 0.15, 0);
    }
  }

  startChiptuneFallback() {
    if (this.musicTimer) return;
    const villageMelody = [
      329.63, 329.63, 329.63, 0,
      329.63, 329.63, 329.63, 0,
      329.63, 392.0, 261.63, 293.66, 329.63, 0,
      349.23, 349.23, 349.23, 349.23,
      349.23, 329.63, 329.63, 329.63,
      329.63, 293.66, 293.66, 329.63, 293.66, 392.0, 0, 0,
    ];
    const steelMelody = [
      261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 349.23,
      329.63, 392.0, 523.25, 392.0, 293.66, 329.63, 392.0, 0,
    ];
    this.musicTimer = setInterval(() => {
      if (!this.musicEnabled) return;
      const seq = this.musicMood === 'steel' ? steelMelody : villageMelody;
      const f = seq[this.noteIndex % seq.length];
      this.noteIndex += 1;
      if (f > 0) this.playTone(f, 0.2, 'music', 0.08, 0);
    }, 240);
  }

  startMusic() {
    if (!this.musicEnabled) return;
    this.isPlayingMusic = true;

    const desiredUrl = this.customMusicUrl || CC0_MUSIC_TRACKS[this.musicMood] || CC0_MUSIC_TRACKS.village;
    if (this.customMusicElement && this.activeTrackUrl === desiredUrl) {
      if (this.customMusicElement.paused) {
        this.customMusicElement.play().catch(() => this.startChiptuneFallback());
      }
      return;
    }

    if (this.customMusicElement) {
      this.customMusicElement.pause();
      this.customMusicElement = null;
    }

    if (typeof Audio !== 'undefined' && desiredUrl) {
      try {
        this.activeTrackUrl = desiredUrl;
        this.customMusicElement = new Audio(desiredUrl);
        this.customMusicElement.loop = true;
        this.customMusicElement.volume = this.volume * 0.4;
        this.customMusicElement.play().catch(() => {
          this.startChiptuneFallback();
        });
        return;
      } catch {
        // fallback below
      }
    }

    this.startChiptuneFallback();
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.customMusicElement) {
      this.customMusicElement.pause();
      this.customMusicElement.currentTime = 0;
    }
  }
}

export const audioEngine = new AudioEngine();
