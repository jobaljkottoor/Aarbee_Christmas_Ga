import { deepClone, generatePlayerId } from './utils.js';

const PLAYERS_KEY = 'ssh_players_v1';
const ACTIVE_PLAYER_KEY = 'ssh_active_player_id_v1';
const PROD_CLEAN_KEY = 'ssh_prod_clean_v1';

function cleanupLegacyTestProfiles() {
  try {
    if (typeof localStorage === 'undefined' || localStorage.getItem(PROD_CLEAN_KEY) === '1') return;
    localStorage.setItem(PROD_CLEAN_KEY, '1');
    const raw = localStorage.getItem(PLAYERS_KEY);
    if (!raw) return;
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return;
    const isTestName = (name) => {
      const n = String(name || '').trim().toLowerCase();
      return n === 'test' || n === 'r&d tester' || n === 'tester';
    };
    const filtered = list.filter((p) => !isTestName(p?.nickname));
    localStorage.setItem(PLAYERS_KEY, JSON.stringify(filtered));
    const activeId = localStorage.getItem(ACTIVE_PLAYER_KEY);
    if (activeId && !filtered.some((p) => p.playerId === activeId)) {
      if (filtered[0]?.playerId) {
        localStorage.setItem(ACTIVE_PLAYER_KEY, filtered[0].playerId);
      } else {
        localStorage.removeItem(ACTIVE_PLAYER_KEY);
      }
    }
  } catch {
    // ignore storage errors
  }
}

cleanupLegacyTestProfiles();

function createEmptyProgress() {
  return {
    currentLevelId: 'level-1',
    completedLevels: [], // array of levelIds
    fragmentsCollected: [], // array of levelIds whose fragment was recovered
    discoveredClues: [], // array of { id, levelId, name, clueDescription, vaultToken, secretAnswer }
    discoveredEggs: [], // array of eggIds
    solvedPuzzles: [], // array of puzzleIds
    unlockedAchievements: [], // array of achievementIds
    levelTimers: {}, // { [levelId]: secondsSpent }
    levelCollectibles: {}, // { [levelId]: count }
    score: 0,
    totalSecondsPlayed: 0,
    gameCompleted: false,
    completedAt: null,
  };
}

class PlayerStore {
  getAllPlayers() {
    try {
      const raw = localStorage.getItem(PLAYERS_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) return list;
      }
    } catch {
      // ignore corrupted storage
    }
    return [];
  }

  saveAllPlayers(players) {
    try {
      localStorage.setItem(PLAYERS_KEY, JSON.stringify(players));
    } catch {
      // ignore storage quota or privacy mode errors
    }
  }

  getActivePlayerId() {
    try {
      return localStorage.getItem(ACTIVE_PLAYER_KEY) || null;
    } catch {
      return null;
    }
  }

  setActivePlayerId(playerId) {
    try {
      if (playerId) {
        localStorage.setItem(ACTIVE_PLAYER_KEY, playerId);
      } else {
        localStorage.removeItem(ACTIVE_PLAYER_KEY);
      }
    } catch {
      // ignore storage quota or privacy mode errors
    }
  }

  getActivePlayer() {
    const id = this.getActivePlayerId();
    if (!id) return null;
    return this.getAllPlayers().find((p) => p.playerId === id) || null;
  }

  getPlayerById(playerId) {
    return this.getAllPlayers().find((p) => p.playerId === playerId) || null;
  }

  registerPlayer({ nickname, characterId }) {
    const cleanName = String(nickname || '').trim().slice(0, 28) || 'Steel Detailer';
    const player = {
      playerId: generatePlayerId(),
      nickname: cleanName,
      characterId: characterId || 'holly',
      createdAt: new Date().toISOString(),
      lastPlayedAt: new Date().toISOString(),
      progress: createEmptyProgress(),
    };
    const all = this.getAllPlayers();
    all.unshift(player);
    this.saveAllPlayers(all);
    this.setActivePlayerId(player.playerId);
    return deepClone(player);
  }

  updatePlayer(updatedPlayer) {
    const all = this.getAllPlayers();
    const idx = all.findIndex((p) => p.playerId === updatedPlayer.playerId);
    const stamped = {
      ...deepClone(updatedPlayer),
      lastPlayedAt: new Date().toISOString(),
    };
    if (idx >= 0) {
      all[idx] = stamped;
    } else {
      all.unshift(stamped);
    }
    this.saveAllPlayers(all);
    return stamped;
  }

  addScore(playerId, delta) {
    const player = this.getPlayerById(playerId);
    if (!player) return null;
    player.progress.score = Math.max(0, (player.progress.score || 0) + Number(delta || 0));
    this.evaluateAchievements(player, { achievements: [] });
    return this.updatePlayer(player);
  }

  deletePlayer(playerId) {
    const all = this.getAllPlayers().filter((p) => p.playerId !== playerId);
    this.saveAllPlayers(all);
    if (this.getActivePlayerId() === playerId) {
      this.setActivePlayerId(null);
    }
  }

  isLevelUnlocked(player, levelId, content) {
    if (!player || !content) return false;
    if (content.settings?.unlockAllLevels) return true;
    const activeLevels = (content.levels || [])
      .filter((l) => l.active)
      .sort((a, b) => a.order - b.order);
    const idx = activeLevels.findIndex((l) => l.id === levelId);
    if (idx <= 0) return true;
    const prevLevel = activeLevels[idx - 1];
    return player.progress.completedLevels.includes(prevLevel.id);
  }

  recordEggDiscovery(playerId, egg, content) {
    const player = this.getPlayerById(playerId);
    if (!player) return null;

    const already = player.progress.discoveredEggs.includes(egg.id);
    let pointsAwarded = 0;

    if (!already) {
      player.progress.discoveredEggs.push(egg.id);
      const scoring = content.settings?.scoring || {};
      if (egg.category === 'progression') {
        pointsAwarded = Number(egg.points || scoring.progressionClue || 100);
        const levelObj = (content.levels || []).find((l) => l.id === egg.levelId);
        player.progress.discoveredClues.push({
          id: egg.id,
          levelId: egg.levelId,
          name: egg.name,
          clueDescription: egg.clueDescription,
          secretAnswer: egg.secretAnswer || '',
          vaultToken: levelObj?.vaultToken || egg.secretAnswer || '',
        });
      } else {
        pointsAwarded = Number(egg.points || scoring.bonusEgg || 150);
      }
      player.progress.score += pointsAwarded;
    }

    const newlyUnlocked = this.evaluateAchievements(player, content);
    const saved = this.updatePlayer(player);
    return { player: saved, alreadyDiscovered: already, pointsAwarded, newlyUnlocked };
  }

  recordPuzzleSolved(playerId, puzzle, content) {
    const player = this.getPlayerById(playerId);
    if (!player) return null;

    const already = player.progress.solvedPuzzles.includes(puzzle.id);
    let pointsAwarded = 0;
    if (!already) {
      player.progress.solvedPuzzles.push(puzzle.id);
      const scoring = content.settings?.scoring || {};
      const defaultPts =
        puzzle.type === 'typing'
          ? scoring.typingChallenge || 100
          : scoring.puzzleSolve || 100;
      pointsAwarded = Number(puzzle.points || defaultPts);
      player.progress.score += pointsAwarded;
    }

    const newlyUnlocked = this.evaluateAchievements(player, content);
    const saved = this.updatePlayer(player);
    return { player: saved, alreadySolved: already, pointsAwarded, newlyUnlocked };
  }

  recordLevelComplete(playerId, level, elapsedSeconds, content) {
    const player = this.getPlayerById(playerId);
    if (!player) return null;

    const already = player.progress.completedLevels.includes(level.id);
    let pointsAwarded = 0;

    player.progress.levelTimers[level.id] = Math.min(
      player.progress.levelTimers[level.id] || Infinity,
      Math.max(1, Math.round(elapsedSeconds || 1))
    );
    player.progress.totalSecondsPlayed += Math.max(0, Math.round(elapsedSeconds || 0));

    if (!player.progress.fragmentsCollected.includes(level.id)) {
      player.progress.fragmentsCollected.push(level.id);
    }

    if (!already) {
      player.progress.completedLevels.push(level.id);
      const scoring = content.settings?.scoring || {};
      const isFinal =
        level.environment === 'vault' ||
        level.order === (content.levels || []).filter((l) => l.active).length;
      pointsAwarded = isFinal
        ? Number(scoring.finalVault || 500)
        : Number(scoring.levelComplete || 200);
      player.progress.score += pointsAwarded;
    }

    // Advance currentLevelId to next active level if any
    const activeLevels = (content.levels || [])
      .filter((l) => l.active)
      .sort((a, b) => a.order - b.order);
    const curIdx = activeLevels.findIndex((l) => l.id === level.id);
    if (curIdx >= 0 && curIdx + 1 < activeLevels.length) {
      player.progress.currentLevelId = activeLevels[curIdx + 1].id;
    } else if (curIdx === activeLevels.length - 1) {
      player.progress.gameCompleted = true;
      player.progress.completedAt = player.progress.completedAt || new Date().toISOString();
    }

    const newlyUnlocked = this.evaluateAchievements(player, content);
    const saved = this.updatePlayer(player);
    return { player: saved, alreadyCompleted: already, pointsAwarded, newlyUnlocked };
  }

  evaluateAchievements(player, content) {
    const unlockedNow = [];
    const achievements = (content.achievements || []).filter((a) => a.active);
    const prog = player.progress;

    for (const ach of achievements) {
      if (prog.unlockedAchievements.includes(ach.id)) continue;

      let met = false;
      switch (ach.ruleType) {
        case 'level_complete':
          met = prog.completedLevels.includes(ach.ruleTarget);
          break;
        case 'puzzles_solved':
          met = prog.solvedPuzzles.length >= Number(ach.ruleTarget || 1);
          break;
        case 'eggs_found': {
          const bonusDevIds = new Set(
            (content.easterEggs || [])
              .filter((e) => e.category !== 'progression')
              .map((e) => e.id)
          );
          const count = prog.discoveredEggs.filter((id) => bonusDevIds.has(id)).length;
          met = count >= Number(ach.ruleTarget || 1);
          break;
        }
        case 'fast_level': {
          const limit = Number(ach.ruleTarget || 180);
          met = Object.values(prog.levelTimers || {}).some((sec) => sec > 0 && sec <= limit);
          break;
        }
        case 'game_complete':
          met = prog.gameCompleted || prog.completedLevels.includes(ach.ruleTarget);
          break;
        case 'score_reach':
          met = prog.score >= Number(ach.ruleTarget || 500);
          break;
        default:
          break;
      }

      if (met) {
        prog.unlockedAchievements.push(ach.id);
        prog.score += Number(ach.points || 0);
        unlockedNow.push(ach);
      }
    }
    return unlockedNow;
  }

  getLocalStatsSummary(content) {
    const players = this.getAllPlayers();
    const totalPlayers = players.length;
    const avgScore =
      totalPlayers > 0
        ? Math.round(players.reduce((sum, p) => sum + (p.progress?.score || 0), 0) / totalPlayers)
        : 0;
    const completedGameCount = players.filter((p) => p.progress?.gameCompleted).length;

    const levelCounts = {};
    (content.levels || []).forEach((l) => {
      levelCounts[l.id] = { name: l.name, completions: 0 };
    });

    const eggCounts = {};
    (content.easterEggs || []).forEach((e) => {
      eggCounts[e.id] = { name: e.name, category: e.category, discoveries: 0 };
    });

    let totalPuzzlesSolved = 0;

    for (const p of players) {
      for (const lvlId of p.progress?.completedLevels || []) {
        if (levelCounts[lvlId]) levelCounts[lvlId].completions += 1;
      }
      for (const eggId of p.progress?.discoveredEggs || []) {
        if (eggCounts[eggId]) eggCounts[eggId].discoveries += 1;
      }
      totalPuzzlesSolved += (p.progress?.solvedPuzzles || []).length;
    }

    const topEggs = Object.values(eggCounts)
      .sort((a, b) => b.discoveries - a.discoveries)
      .slice(0, 6);

    return {
      totalPlayers,
      avgScore,
      completedGameCount,
      totalPuzzlesSolved,
      levelStats: Object.values(levelCounts),
      topEggs,
    };
  }
}

export const playerStore = new PlayerStore();
