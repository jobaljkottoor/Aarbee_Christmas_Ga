/**
 * Google Apps Script Web App Entry Points (doGet / doPost)
 * Deploy as Web App: Execute as "Me", Who has access "Anyone".
 */

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || 'health';
  try {
    ensureAllSheets_();
    if (action === 'health') {
      return jsonResponse_({
        ok: true,
        competitionEnabled: isCompetitionEnabled_(),
        serverTime: new Date().toISOString(),
      });
    }
    if (action === 'leaderboard') {
      var limit = Math.min(50, Math.max(1, Number((e.parameter && e.parameter.limit) || 20)));
      return jsonResponse_(handleGetLeaderboard_(limit));
    }
    return jsonResponse_({ ok: false, error: 'Unknown GET action.' });
  } catch (err) {
    logBackendError_(action, err);
    return jsonResponse_({ ok: false, error: 'Server error: ' + err.message });
  }
}

function doPost(e) {
  var payload = {};
  try {
    var raw = (e && e.postData && e.postData.contents) || '{}';
    payload = JSON.parse(raw);
  } catch (parseErr) {
    return jsonResponse_({ ok: false, error: 'Invalid JSON request.' });
  }

  var action = String(payload.action || '');
  try {
    ensureAllSheets_();
    var rateKey = (payload.playerId || payload.sessionId || action || 'anon');
    if (!checkRateLimit_(rateKey)) {
      return jsonResponse_({ ok: false, error: 'Too many requests. Please wait a moment.' });
    }

    switch (action) {
      case 'registerPlayer':
        return jsonResponse_(handleRegisterPlayer_(payload));
      case 'startSession':
        return jsonResponse_(handleStartSession_(payload));
      case 'recordChallenge':
        return jsonResponse_(handleRecordChallenge_(payload));
      case 'submitRun':
        return jsonResponse_(handleSubmitRun_(payload));
      case 'validateCode':
        return jsonResponse_(handleValidateCode_(payload));
      case 'adminSummary':
        return jsonResponse_(handleAdminSummary_(payload));
      case 'adminToggleCompetition':
        return jsonResponse_(handleAdminToggleCompetition_(payload));
      case 'adminResetCompetition':
        return jsonResponse_(handleAdminResetCompetition_(payload));
      default:
        return jsonResponse_({ ok: false, error: 'Unknown POST action.' });
    }
  } catch (err) {
    logBackendError_(action, err);
    return jsonResponse_({ ok: false, error: 'Server error: ' + err.message });
  }
}

function handleRegisterPlayer_(payload) {
  if (!isCompetitionEnabled_()) {
    return { ok: false, error: 'New game registrations are currently paused by admin.' };
  }
  var playerId = sanitizeText_(payload.playerId, 32) || ('PLY-' + Utilities.getUuid().slice(0, 8).toUpperCase());
  var nickname = sanitizeText_(payload.nickname, 28) || 'Christmas Player';
  var characterId = sanitizeText_(payload.characterId, 20) || 'holly';
  var now = new Date().toISOString();

  var ss = getSpreadsheet_();
  var sheet = ensureSheet_(ss, SHEET_NAMES.PLAYERS);
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === playerId) {
      sheet.getRange(i + 1, 2).setValue(nickname);
      sheet.getRange(i + 1, 5).setValue(now);
      return { ok: true, playerId: playerId, nickname: nickname };
    }
  }
  sheet.appendRow([playerId, nickname, characterId, now, now]);
  return { ok: true, playerId: playerId, nickname: nickname };
}

function handleStartSession_(payload) {
  if (!isCompetitionEnabled_()) {
    return { ok: false, error: 'New game sessions are currently disabled by admin.' };
  }
  var playerId = sanitizeText_(payload.playerId, 32);
  var nickname = sanitizeText_(payload.nickname, 28) || 'Christmas Player';
  if (!playerId) return { ok: false, error: 'playerId is required.' };

  var sessionId = 'SES-' + Utilities.getUuid().slice(0, 12).toUpperCase();
  var token = signSessionToken_(sessionId, playerId);
  var now = new Date().toISOString();

  var ss = getSpreadsheet_();
  var sheet = ensureSheet_(ss, SHEET_NAMES.SESSIONS);
  sheet.appendRow([sessionId, playerId, nickname, token, 'ACTIVE', now, '', 0, 0, 0, 0, '']);

  return { ok: true, sessionId: sessionId, sessionToken: token, startedAt: now };
}

function handleRecordChallenge_(payload) {
  var sessionId = sanitizeText_(payload.sessionId, 40);
  var playerId = sanitizeText_(payload.playerId, 32);
  var sessionToken = String(payload.sessionToken || '');
  if (!verifySessionToken_(sessionToken, sessionId, playerId)) {
    return { ok: false, error: 'Invalid session token.' };
  }

  var levelId = sanitizeText_(payload.levelId, 24);
  var puzzleId = sanitizeText_(payload.puzzleId, 40);
  var passed = Boolean(payload.passed);

  var ss = getSpreadsheet_();
  var sheet = ensureSheet_(ss, SHEET_NAMES.CHALLENGES);
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][1]) === sessionId && String(rows[i][4]) === puzzleId && Boolean(rows[i][5])) {
      return { ok: true, duplicate: true };
    }
  }
  sheet.appendRow([
    'CHG-' + Utilities.getUuid().slice(0, 10).toUpperCase(),
    sessionId,
    playerId,
    levelId,
    puzzleId,
    passed,
    new Date().toISOString(),
  ]);
  return { ok: true };
}

function handleSubmitRun_(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sessionId = sanitizeText_(payload.sessionId, 40);
    var playerId = sanitizeText_(payload.playerId, 32);
    var nickname = sanitizeText_(payload.nickname, 28) || 'Christmas Player';
    var sessionToken = String(payload.sessionToken || '');

    if (!verifySessionToken_(sessionToken, sessionId, playerId)) {
      return { ok: false, error: 'Invalid or expired game session token.' };
    }

    var check = validateRunSubmission_(payload);
    if (!check.ok) return check;

    var ss = getSpreadsheet_();
    var sesSheet = ensureSheet_(ss, SHEET_NAMES.SESSIONS);
    var sesRows = sesSheet.getDataRange().getValues();
    var sesRowIdx = -1;
    for (var i = 1; i < sesRows.length; i++) {
      if (String(sesRows[i][0]) === sessionId && String(sesRows[i][1]) === playerId) {
        sesRowIdx = i + 1;
        if (String(sesRows[i][4]) === 'COMPLETED') {
          var existingCode = String(sesRows[i][11] || '');
          return { ok: true, duplicate: true, unlockCode: existingCode };
        }
        break;
      }
    }
    if (sesRowIdx === -1) {
      return { ok: false, error: 'Game session not found.' };
    }

    var now = new Date().toISOString();
    var totalTimeMs = Math.round(Number(payload.totalTimeMs));
    var xp = Math.round(Number(payload.xp));
    var challengesCompleted = Math.round(Number(payload.challengesCompleted || 0));
    var collisions = Math.round(Number(payload.collisions || 0));

    var codesSheet = ensureSheet_(ss, SHEET_NAMES.CODES);
    var unlockCode = generateUniqueUnlockCode_(codesSheet);
    codesSheet.appendRow([unlockCode, sessionId, playerId, nickname, 'UNUSED', now, '']);

    sesSheet.getRange(sesRowIdx, 5, 1, 8).setValues([[
      'COMPLETED',
      sesRows[sesRowIdx - 1][5],
      now,
      totalTimeMs,
      xp,
      challengesCompleted,
      collisions,
      unlockCode,
    ]]);

    var lbSheet = ensureSheet_(ss, SHEET_NAMES.LEADERBOARD);
    var entryId = 'LB-' + Utilities.getUuid().slice(0, 10).toUpperCase();
    lbSheet.appendRow([entryId, sessionId, playerId, nickname, totalTimeMs, xp, now]);

    var lbResult = handleGetLeaderboard_(20, entryId);
    return {
      ok: true,
      unlockCode: unlockCode,
      rank: lbResult.targetRank || null,
      totalPlayers: lbResult.totalEntries,
    };
  } finally {
    lock.releaseLock();
  }
}

function handleGetLeaderboard_(limit, highlightEntryId) {
  var ss = getSpreadsheet_();
  var sheet = ensureSheet_(ss, SHEET_NAMES.LEADERBOARD);
  var rows = sheet.getDataRange().getValues();
  var entries = [];
  for (var i = 1; i < rows.length; i++) {
    var r = rows[i];
    if (!r[0]) continue;
    entries.push({
      entryId: String(r[0]),
      sessionId: String(r[1]),
      playerId: String(r[2]),
      nickname: String(r[3]),
      totalTimeMs: Number(r[4] || 0),
      xp: Number(r[5] || 0),
      completedAt: String(r[6] || ''),
    });
  }

  // Primary: Fastest completion time; Secondary: Highest XP; Tie-breaker: Earlier timestamp
  entries.sort(function (a, b) {
    if (a.totalTimeMs !== b.totalTimeMs) return a.totalTimeMs - b.totalTimeMs;
    if (a.xp !== b.xp) return b.xp - a.xp;
    return String(a.completedAt).localeCompare(String(b.completedAt));
  });

  var targetRank = null;
  var ranked = entries.map(function (item, idx) {
    var rank = idx + 1;
    if (highlightEntryId && item.entryId === highlightEntryId) {
      targetRank = rank;
    }
    return {
      rank: rank,
      entryId: item.entryId,
      playerId: item.playerId,
      nickname: item.nickname,
      totalTimeMs: item.totalTimeMs,
      xp: item.xp,
      completedAt: item.completedAt,
    };
  });

  return {
    ok: true,
    totalEntries: ranked.length,
    targetRank: targetRank,
    entries: ranked.slice(0, limit || 20),
  };
}

function handleValidateCode_(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var code = sanitizeText_(payload.code, 24).toUpperCase();
    if (!code) return { ok: false, error: 'Please enter your SANTA unlock code.' };

    var ss = getSpreadsheet_();
    var sheet = ensureSheet_(ss, SHEET_NAMES.CODES);
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).toUpperCase() === code) {
        var status = String(rows[i][4] || 'UNUSED');
        if (status === 'REDEEMED') {
          return { ok: false, error: 'This unlock code has already been used.' };
        }
        var now = new Date().toISOString();
        sheet.getRange(i + 1, 5).setValue('REDEEMED');
        sheet.getRange(i + 1, 7).setValue(now);

        // Fetch run metrics from session if available
        var sesId = String(rows[i][1]);
        var sesSheet = ensureSheet_(ss, SHEET_NAMES.SESSIONS);
        var sesRows = sesSheet.getDataRange().getValues();
        var totalTimeMs = 0;
        var xp = 0;
        for (var s = 1; s < sesRows.length; s++) {
          if (String(sesRows[s][0]) === sesId) {
            totalTimeMs = Number(sesRows[s][7] || 0);
            xp = Number(sesRows[s][8] || 0);
            break;
          }
        }
        return {
          ok: true,
          code: code,
          nickname: String(rows[i][3]),
          playerId: String(rows[i][2]),
          totalTimeMs: totalTimeMs,
          xp: xp,
          redeemedAt: now,
        };
      }
    }
    return { ok: false, error: 'Unlock code not found. Please check the spelling (SANTA-XXXX-XXXX).' };
  } finally {
    lock.releaseLock();
  }
}

function sheetToObjects_(sheet, limit) {
  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];
  var headers = rows[0];
  var out = [];
  var start = limit ? Math.max(1, rows.length - limit) : 1;
  for (var i = rows.length - 1; i >= start; i--) {
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      obj[String(headers[c])] = rows[i][c];
    }
    out.push(obj);
  }
  return out;
}

function handleAdminSummary_(payload) {
  var auth = verifyAdminPasskey_(payload.adminPasskey);
  if (!auth.ok) return auth;

  var ss = getSpreadsheet_();
  return {
    ok: true,
    competitionEnabled: isCompetitionEnabled_(),
    players: sheetToObjects_(ensureSheet_(ss, SHEET_NAMES.PLAYERS), 200),
    sessions: sheetToObjects_(ensureSheet_(ss, SHEET_NAMES.SESSIONS), 200),
    leaderboard: handleGetLeaderboard_(50).entries,
    unlockCodes: sheetToObjects_(ensureSheet_(ss, SHEET_NAMES.CODES), 200),
    errors: sheetToObjects_(ensureSheet_(ss, SHEET_NAMES.ERRORS), 50),
  };
}

function handleAdminToggleCompetition_(payload) {
  var auth = verifyAdminPasskey_(payload.adminPasskey);
  if (!auth.ok) return auth;
  var enabled = Boolean(payload.enabled);
  PropertiesService.getScriptProperties().setProperty('COMPETITION_ENABLED', enabled ? 'true' : 'false');
  return { ok: true, competitionEnabled: enabled };
}

function handleAdminResetCompetition_(payload) {
  var auth = verifyAdminPasskey_(payload.adminPasskey);
  if (!auth.ok) return auth;
  var ss = getSpreadsheet_();
  [SHEET_NAMES.SESSIONS, SHEET_NAMES.LEADERBOARD, SHEET_NAMES.CODES, SHEET_NAMES.CHALLENGES].forEach(function (name) {
    var sheet = ensureSheet_(ss, name);
    var lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      sheet.deleteRows(2, lastRow - 1);
    }
  });
  return { ok: true, resetAt: new Date().toISOString() };
}
