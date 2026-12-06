/**
 * Single authoritative, pause-aware, tab-visibility-safe RunTimer.
 * Tracks active gameplay time in milliseconds using performance.now().
 */
export class RunTimer {
  constructor({ onVisibilityPauseChange } = {}) {
    this.onVisibilityPauseChange = onVisibilityPauseChange || null;
    this.accumulatedMs = 0;
    this.penaltyMs = 0;
    this.activeSince = null;
    this.started = false;
    this.stopped = false;
    this.pauseReasons = new Set();
    this._boundVisibilityHandler = () => this._handleVisibilityChange();
    this._visibilityAttached = false;
  }

  _attachVisibility() {
    if (this._visibilityAttached || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', this._boundVisibilityHandler);
    this._visibilityAttached = true;
  }

  _detachVisibility() {
    if (!this._visibilityAttached || typeof document === 'undefined') return;
    document.removeEventListener('visibilitychange', this._boundVisibilityHandler);
    this._visibilityAttached = false;
  }

  _handleVisibilityChange() {
    if (!this.started || this.stopped) return;
    if (document.hidden) {
      this.pause('visibility');
      this.onVisibilityPauseChange?.(true);
    } else {
      this.resume('visibility');
      this.onVisibilityPauseChange?.(false);
    }
  }

  start() {
    this.reset();
    this.started = true;
    this.stopped = false;
    this.activeSince = performance.now();
    this._attachVisibility();
    if (typeof document !== 'undefined' && document.hidden) {
      this.pause('visibility');
    }
  }

  pause(reason = 'manual') {
    if (!this.started || this.stopped) return;
    if (this.activeSince !== null) {
      this.accumulatedMs += Math.max(0, performance.now() - this.activeSince);
      this.activeSince = null;
    }
    this.pauseReasons.add(reason);
  }

  resume(reason = 'manual') {
    if (!this.started || this.stopped) return;
    this.pauseReasons.delete(reason);
    if (this.pauseReasons.size === 0 && this.activeSince === null) {
      this.activeSince = performance.now();
    }
  }

  stop() {
    if (!this.started || this.stopped) return;
    if (this.activeSince !== null) {
      this.accumulatedMs += Math.max(0, performance.now() - this.activeSince);
      this.activeSince = null;
    }
    this.stopped = true;
    this._detachVisibility();
  }

  reset() {
    this.accumulatedMs = 0;
    this.penaltyMs = 0;
    this.activeSince = null;
    this.started = false;
    this.stopped = false;
    this.pauseReasons.clear();
    this._detachVisibility();
  }

  addPenaltyMs(ms = 3000) {
    if (!this.started || this.stopped) return;
    this.penaltyMs += Math.max(0, Math.round(ms || 0));
  }

  destroy() {
    this._detachVisibility();
  }

  isPaused() {
    return this.pauseReasons.size > 0;
  }

  getRawElapsedMs() {
    if (!this.started) return 0;
    if (this.activeSince !== null) {
      return Math.max(0, Math.round(this.accumulatedMs + (performance.now() - this.activeSince)));
    }
    return Math.max(0, Math.round(this.accumulatedMs));
  }

  getElapsedMs() {
    if (!this.started) return 0;
    return this.getRawElapsedMs() + this.penaltyMs;
  }

  static formatMs(ms) {
    const clamped = Math.max(0, Math.floor(ms || 0));
    const totalSeconds = Math.floor(clamped / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const millis = clamped % 1000;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
  }
}
