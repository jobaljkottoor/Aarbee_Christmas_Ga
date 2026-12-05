/**
 * Configuration & Sheet Schemas for
 * Santa's Christmas Run – The Journey to Aarbee Structures
 *
 * IMPORTANT: Set Script Properties in Apps Script (Project Settings -> Script Properties):
 *   - HMAC_SECRET   : Random 32+ char string for signing session tokens
 *   - ADMIN_PASSKEY : Secret passkey for Admin Dashboard operations
 *   - SPREADSHEET_ID: (Optional if script is bound directly to the Google Sheet)
 */

var SHEET_NAMES = {
  PLAYERS: 'Players',
  SESSIONS: 'GameSessions',
  LEADERBOARD: 'Leaderboard',
  CODES: 'UnlockCodes',
  CHALLENGES: 'ChallengeRecords',
  ERRORS: 'ErrorLogs',
};

var SHEET_HEADERS = {
  Players: ['playerId', 'nickname', 'characterId', 'createdAt', 'lastSeenAt'],
  GameSessions: [
    'sessionId',
    'playerId',
    'nickname',
    'sessionToken',
    'status',
    'startedAt',
    'completedAt',
    'totalTimeMs',
    'xp',
    'challengesCompleted',
    'collisions',
    'unlockCode',
  ],
  Leaderboard: ['entryId', 'sessionId', 'playerId', 'nickname', 'totalTimeMs', 'xp', 'completedAt'],
  UnlockCodes: ['code', 'sessionId', 'playerId', 'nickname', 'status', 'createdAt', 'redeemedAt'],
  ChallengeRecords: ['recordId', 'sessionId', 'playerId', 'levelId', 'puzzleId', 'passed', 'recordedAt'],
  ErrorLogs: ['timestamp', 'action', 'message'],
};

var GAME_RULES = {
  MIN_VALID_RUN_MS: 20000, // 20 seconds minimum sanity bound across the 3 runner zones
  MAX_VALID_RUN_MS: 3600000, // 1 hour max
  MAX_VALID_XP: 25000,
  REQUIRED_LEVELS_COUNT: 3, // scene-2-snowy-forest, scene-3-steel-world, scene-4-fabrication-yard
  RATE_LIMIT_WINDOW_SEC: 60,
  RATE_LIMIT_MAX_CALLS: 45,
};

function getSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SPREADSHEET_ID');
  if (id) {
    return SpreadsheetApp.openById(id);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function ensureSheet_(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0 && SHEET_HEADERS[name]) {
    sheet.appendRow(SHEET_HEADERS[name]);
    sheet.getRange(1, 1, 1, SHEET_HEADERS[name].length).setFontWeight('bold');
  }
  return sheet;
}

function ensureAllSheets_() {
  var ss = getSpreadsheet_();
  Object.keys(SHEET_NAMES).forEach(function (k) {
    ensureSheet_(ss, SHEET_NAMES[k]);
  });
  return ss;
}

function isCompetitionEnabled_() {
  var val = PropertiesService.getScriptProperties().getProperty('COMPETITION_ENABLED');
  return val !== 'false';
}

function getHmacSecret_() {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty('HMAC_SECRET');
  if (!secret) {
    secret = Utilities.getUuid() + '-' + Utilities.getUuid();
    props.setProperty('HMAC_SECRET', secret);
  }
  return secret;
}
