/**
 * Server-side Validation, Session Token Signing, Rate Limiting & Code Generation
 */

function signSessionToken_(sessionId, playerId) {
  var payload = sessionId + '|' + playerId;
  var sigBytes = Utilities.computeHmacSha256Signature(payload, getHmacSecret_());
  var sig = Utilities.base64EncodeWebSafe(sigBytes);
  return payload + '|' + sig;
}

function verifySessionToken_(token, expectedSessionId, expectedPlayerId) {
  if (!token || typeof token !== 'string') return false;
  var parts = token.split('|');
  if (parts.length !== 3) return false;
  if (parts[0] !== expectedSessionId || parts[1] !== expectedPlayerId) return false;
  var expected = signSessionToken_(expectedSessionId, expectedPlayerId);
  return constantTimeEqual_(token, expected);
}

function constantTimeEqual_(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function checkRateLimit_(keySuffix) {
  try {
    var cache = CacheService.getScriptCache();
    var key = 'rl_' + String(keySuffix || 'anon').slice(0, 64);
    var cur = Number(cache.get(key) || '0');
    if (cur >= GAME_RULES.RATE_LIMIT_MAX_CALLS) {
      return false;
    }
    cache.put(key, String(cur + 1), GAME_RULES.RATE_LIMIT_WINDOW_SEC);
    return true;
  } catch (e) {
    return true;
  }
}

function sanitizeText_(str, maxLen) {
  return String(str || '')
    .replace(/[\r\n\t<>]/g, ' ')
    .trim()
    .slice(0, maxLen || 60);
}

function generateUniqueUnlockCode_(codesSheet) {
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var existing = {};
  var data = codesSheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    existing[String(data[i][0])] = true;
  }
  for (var attempt = 0; attempt < 25; attempt++) {
    var p1 = '';
    var p2 = '';
    for (var j = 0; j < 4; j++) {
      p1 += chars.charAt(Math.floor(Math.random() * chars.length));
      p2 += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    var code = 'SANTA-' + p1 + '-' + p2;
    if (!existing[code]) return code;
  }
  return 'SANTA-' + Utilities.getUuid().slice(0, 4).toUpperCase() + '-' + Date.now().toString(36).slice(-4).toUpperCase();
}

function validateRunSubmission_(payload) {
  var totalTimeMs = Number(payload.totalTimeMs || 0);
  var xp = Number(payload.xp || 0);
  var levelsCompleted = Array.isArray(payload.levelsCompleted) ? payload.levelsCompleted : [];
  var challengesCompleted = Number(payload.challengesCompleted || 0);

  if (isNaN(totalTimeMs) || totalTimeMs < GAME_RULES.MIN_VALID_RUN_MS || totalTimeMs > GAME_RULES.MAX_VALID_RUN_MS) {
    return { ok: false, error: 'Completion time failed server sanity bounds.' };
  }
  if (isNaN(xp) || xp < 0 || xp > GAME_RULES.MAX_VALID_XP) {
    return { ok: false, error: 'XP failed server sanity bounds.' };
  }
  if (levelsCompleted.length < GAME_RULES.REQUIRED_LEVELS_COUNT) {
    return { ok: false, error: 'All runner zones must be completed before submitting.' };
  }
  if (isNaN(challengesCompleted) || challengesCompleted < 0 || challengesCompleted > 30) {
    return { ok: false, error: 'Invalid challenge count.' };
  }
  return { ok: true };
}

function verifyAdminPasskey_(passkey) {
  var expected = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSKEY');
  if (!expected) {
    return { ok: false, error: 'ADMIN_PASSKEY is not configured in Apps Script Properties.' };
  }
  if (!passkey || !constantTimeEqual_(String(passkey), String(expected))) {
    return { ok: false, error: 'Invalid admin passkey.' };
  }
  return { ok: true };
}

function logBackendError_(action, err) {
  try {
    var ss = getSpreadsheet_();
    var sheet = ensureSheet_(ss, SHEET_NAMES.ERRORS);
    sheet.appendRow([new Date().toISOString(), String(action || ''), String(err && err.message ? err.message : err)]);
  } catch (ignore) {
    // ignore logging failure
  }
}
