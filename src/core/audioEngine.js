/**
 * 16-Bit Chiptune Web Audio Engine + Custom Audio Asset Support
 * Requires zero external sound files to work out-of-the-box.
 */

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.volume = 0.5;
    this.musicTimer = null;
    this.noteIndex = 0;
    this.isPlayingMusic = false;
    this.musicMood = 'village';
    this.customMusicElement = null;
    this.customMusicUrl = null;
  }

  setMusicMood(mood = 'village') {
    const next = mood === 'steel' || mood === 'aarbee' ? mood : 'village';
    if (this.musicMood === next) return;
    this.musicMood = next;
    this.noteIndex = 0;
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
      this.customMusicElement.volume = this.volume * 0.6;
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

  playSfx(name, customAudioUrl = null) {
    if (!this.sfxEnabled) return;
    if (customAudioUrl) {
      try {
        const audio = new Audio(customAudioUrl);
        audio.volume = this.volume;
        audio.play().catch(() => {});
        return;
      } catch {
        // fallback to chiptune
      }
    }
    switch (name) {
      case 'jump':
        this.playTone(300, 0.07, 'triangle', 0.18, 0);
        this.playTone(480, 0.09, 'triangle', 0.16, 0.04);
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
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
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
      case 'easterEgg':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.playTone(f, 0.12, 'square', 0.18, idx * 0.07);
        });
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
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
          this.playTone(f, 0.18, 'triangle', 0.24, idx * 0.1);
        });
        break;
      default:
        this.playTone(440, 0.08, 'sine', 0.15, 0);
    }
  }

  startMusic() {
    if (!this.musicEnabled || this.isPlayingMusic) return;
    this.isPlayingMusic = true;

    if (this.customMusicUrl) {
      try {
        this.customMusicElement = new Audio(this.customMusicUrl);
        this.customMusicElement.loop = true;
        this.customMusicElement.volume = this.volume * 0.6;
        this.customMusicElement.play().catch(() => {});
        return;
      } catch {
        // fallback to synthesized carol
      }
    }

    // 16-bit chiptune motifs per biome (frequencies in Hz)
    const melodies = {
      village: [
        [659.25, 0.22], [659.25, 0.22], [659.25, 0.44],
        [659.25, 0.22], [659.25, 0.22], [659.25, 0.44],
        [659.25, 0.22], [783.99, 0.22], [523.25, 0.28], [587.33, 0.18], [659.25, 0.65],
        [698.46, 0.22], [698.46, 0.22], [698.46, 0.26], [698.46, 0.18],
        [698.46, 0.22], [659.25, 0.22], [659.25, 0.22], [659.25, 0.18],
        [659.25, 0.22], [587.33, 0.22], [587.33, 0.22], [659.25, 0.22], [587.33, 0.4], [783.99, 0.45],
      ],
      steel: [
        [329.63, 0.18], [392.0, 0.18], [440.0, 0.18], [523.25, 0.22],
        [493.88, 0.18], [440.0, 0.18], [392.0, 0.36],
        [329.63, 0.18], [392.0, 0.18], [440.0, 0.18], [587.33, 0.24],
        [523.25, 0.18], [493.88, 0.18], [440.0, 0.38],
      ],
      aarbee: [
        [523.25, 0.2], [659.25, 0.2], [783.99, 0.2], [1046.5, 0.36],
        [783.99, 0.2], [880.0, 0.2], [1046.5, 0.45],
        [659.25, 0.2], [783.99, 0.2], [880.0, 0.2], [1174.66, 0.36],
        [1046.5, 0.22], [987.77, 0.22], [1046.5, 0.5],
      ],
    };

    const step = () => {
      if (!this.isPlayingMusic || !this.musicEnabled) return;
      const melody = melodies[this.musicMood] || melodies.village;
      const [freq, dur] = melody[this.noteIndex % melody.length];
      this.noteIndex += 1;
      if (freq > 0) {
        this.playTone(freq, dur * 0.85, 'music', 0.11, 0);
      }
      this.musicTimer = setTimeout(step, dur * 1000);
    };

    step();
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.customMusicElement) {
      this.customMusicElement.pause();
      this.customMusicElement.currentTime = 0;
      this.customMusicElement = null;
    }
  }
}

export const audioEngine = new AudioEngine();
