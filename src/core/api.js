import { BACKEND_CONFIG } from './config.js';

const LOCAL_CODES_KEY = 'ssh_local_unlock_codes_v1';

function loadLocalCodes() {
  try {
    const raw = localStorage.getItem(LOCAL_CODES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalCodes(list) {
  try {
    localStorage.setItem(LOCAL_CODES_KEY, JSON.stringify(list.slice(0, 50)));
  } catch {
    // ignore storage errors
  }
}

function generateLocalPreviewCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = () =>
    Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `SANTA-${seg()}-${seg()}`;
}

export function isBackendConfigured() {
  return Boolean(BACKEND_CONFIG.appsScriptUrl && BACKEND_CONFIG.appsScriptUrl.trim().startsWith('https://'));
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BACKEND_CONFIG.requestTimeoutMs || 12000);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { ok: false, error: 'Unexpected response from backend.' };
    }
  } catch (err) {
    return {
      ok: false,
      offline: true,
      error: err?.name === 'AbortError' ? 'Backend request timed out.' : 'Unable to reach backend server.',
    };
  } finally {
    clearTimeout(timer);
  }
}

async function postBackend(payload) {
  if (!isBackendConfigured()) {
    return { ok: false, unconfigured: true, error: 'Shared Google Apps Script URL is not configured yet.' };
  }
  return fetchWithTimeout(BACKEND_CONFIG.appsScriptUrl.trim(), {
    method: 'POST',
    // Use text/plain to avoid CORS preflight OPTIONS on Google Apps Script
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
}

async function getBackend(params) {
  if (!isBackendConfigured()) {
    return { ok: false, unconfigured: true, error: 'Shared Google Apps Script URL is not configured yet.' };
  }
  const qs = new URLSearchParams(params).toString();
  const base = BACKEND_CONFIG.appsScriptUrl.trim();
  const sep = base.includes('?') ? '&' : '?';
  return fetchWithTimeout(`${base}${sep}${qs}`, { method: 'GET' });
}

export const apiClient = {
  isConfigured: isBackendConfigured,

  async registerPlayer({ playerId, nickname, characterId }) {
    if (!isBackendConfigured()) return { ok: true, localOnly: true, playerId, nickname };
    return postBackend({ action: 'registerPlayer', playerId, nickname, characterId });
  },

  async startSession({ playerId, nickname }) {
    if (!isBackendConfigured()) {
      return {
        ok: true,
        localOnly: true,
        sessionId: `LOCAL-${Date.now().toString(36).toUpperCase()}`,
        sessionToken: 'LOCAL',
      };
    }
    return postBackend({ action: 'startSession', playerId, nickname });
  },

  async recordChallenge({ sessionId, sessionToken, playerId, levelId, puzzleId, passed }) {
    if (!isBackendConfigured() || sessionToken === 'LOCAL') {
      return { ok: true, localOnly: true };
    }
    return postBackend({
      action: 'recordChallenge',
      sessionId,
      sessionToken,
      playerId,
      levelId,
      puzzleId,
      passed,
    });
  },

  async submitCompletedRun({
    sessionId,
    sessionToken,
    playerId,
    nickname,
    totalTimeMs,
    xp,
    challengesCompleted,
    collisions,
    levelsCompleted,
    giftsCollected = 0,
    starsCollected = 0,
    blueprintsCollected = 0,
    obstaclesAvoided = 0,
  }) {
    if (!isBackendConfigured() || sessionToken === 'LOCAL') {
      const code = generateLocalPreviewCode();
      const codes = loadLocalCodes();
      codes.unshift({
        code,
        playerId,
        nickname,
        totalTimeMs,
        xp,
        giftsCollected,
        starsCollected,
        blueprintsCollected,
        obstaclesAvoided,
        status: 'UNUSED',
        createdAt: new Date().toISOString(),
      });
      saveLocalCodes(codes);
      return {
        ok: true,
        localOnly: true,
        unlockCode: code,
        rank: null,
      };
    }

    return postBackend({
      action: 'submitRun',
      sessionId,
      sessionToken,
      playerId,
      nickname,
      totalTimeMs,
      xp,
      challengesCompleted,
      collisions,
      levelsCompleted,
      giftsCollected,
      starsCollected,
      blueprintsCollected,
      obstaclesAvoided,
    });
  },

  async getLeaderboard(limit = 20) {
    if (!isBackendConfigured()) {
      return { ok: false, unconfigured: true, entries: [], totalEntries: 0 };
    }
    return getBackend({ action: 'leaderboard', limit: String(limit) });
  },

  async validateUnlockCode(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!isBackendConfigured()) {
      const codes = loadLocalCodes();
      const found = codes.find((c) => c.code === clean);
      if (!found) {
        return {
          ok: false,
          localOnly: true,
          error: 'Unlock code not found on this device. Please complete Santa\'s Christmas Run first or check the spelling.',
        };
      }
      if (found.status === 'REDEEMED') {
        return { ok: false, localOnly: true, error: 'This unlock code has already been redeemed.' };
      }
      found.status = 'REDEEMED';
      found.redeemedAt = new Date().toISOString();
      saveLocalCodes(codes);
      return { ...found, ok: true, localOnly: true };
    }
    return postBackend({ action: 'validateCode', code: clean });
  },

  async adminSummary(adminPasskey) {
    return postBackend({ action: 'adminSummary', adminPasskey });
  },

  async adminToggleCompetition(adminPasskey, enabled) {
    return postBackend({ action: 'adminToggleCompetition', adminPasskey, enabled });
  },

  async adminResetCompetition(adminPasskey) {
    return postBackend({ action: 'adminResetCompetition', adminPasskey });
  },
};
