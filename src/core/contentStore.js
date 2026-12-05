import { DEFAULT_CONTENT } from './defaultContent.js';
import { deepClone } from './utils.js';

/**
 * Content Store managing:
 * - Published Content (loaded from public/content/published-content.json or defaultContent)
 * - Local R&D Draft Content (stored in localStorage for Local R&D Mode)
 * - Version History Snapshots (restore previous versions)
 * - Validation & Import/Export Backup
 * - Runtime mode switching (Published Mode vs Local R&D Preview Mode)
 */

const KEYS = {
  DRAFT: 'ssh_rd_draft_content_v1',
  LOCAL_PUBLISHED: 'ssh_rd_local_published_v1',
  HISTORY: 'ssh_rd_version_history_v1',
  MODE: 'ssh_rd_active_mode_v1', // 'published' | 'draft'
  WORKFLOW_STATUS: 'ssh_rd_workflow_status_v1', // 'DRAFT' | 'PREVIEWED' | 'APPROVED' | 'PUBLISHED'
};

class ContentStore {
  constructor() {
    this.remotePublished = deepClone(DEFAULT_CONTENT);
    this.loadedRemote = false;
  }

  async init() {
    if (this.loadedRemote) return;
    this.loadedRemote = true;
    try {
      const base = import.meta.env?.BASE_URL || './';
      const url = `${base.endsWith('/') ? base : base + '/'}content/published-content.json`;
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.levels)) {
          this.remotePublished = this.normalizeContent(json);
        }
      }
    } catch {
      // Fallback safely to DEFAULT_CONTENT
    }
  }

  normalizeContent(raw) {
    const base = deepClone(DEFAULT_CONTENT);
    const merged = {
      ...base,
      ...raw,
      settings: {
        ...base.settings,
        ...(raw?.settings || {}),
        scoring: {
          ...base.settings.scoring,
          ...(raw?.settings?.scoring || {}),
        },
      },
      levels: Array.isArray(raw?.levels) ? raw.levels : base.levels,
      easterEggs: Array.isArray(raw?.easterEggs) ? raw.easterEggs : base.easterEggs,
      puzzles: Array.isArray(raw?.puzzles) ? raw.puzzles : base.puzzles,
      achievements: Array.isArray(raw?.achievements) ? raw.achievements : base.achievements,
      assets: Array.isArray(raw?.assets) ? raw.assets : base.assets,
    };
    return merged;
  }

  getMode() {
    try {
      return localStorage.getItem(KEYS.MODE) || 'published';
    } catch {
      return 'published';
    }
  }

  setMode(mode) {
    try {
      localStorage.setItem(KEYS.MODE, mode === 'draft' ? 'draft' : 'published');
    } catch {
      // ignore storage errors
    }
  }

  getWorkflowStatus() {
    try {
      return localStorage.getItem(KEYS.WORKFLOW_STATUS) || 'DRAFT';
    } catch {
      return 'DRAFT';
    }
  }

  setWorkflowStatus(status) {
    try {
      localStorage.setItem(KEYS.WORKFLOW_STATUS, status);
    } catch {
      // ignore storage errors
    }
  }

  getPublishedContent() {
    try {
      const localPub = localStorage.getItem(KEYS.LOCAL_PUBLISHED);
      if (localPub && this.getMode() === 'draft') {
        return this.normalizeContent(JSON.parse(localPub));
      }
    } catch {
      // ignore
    }
    return deepClone(this.remotePublished);
  }

  getLocalPublishedSnapshot() {
    try {
      const localPub = localStorage.getItem(KEYS.LOCAL_PUBLISHED);
      if (localPub) return this.normalizeContent(JSON.parse(localPub));
    } catch {
      // ignore
    }
    return deepClone(this.remotePublished);
  }

  getDraftContent() {
    try {
      const raw = localStorage.getItem(KEYS.DRAFT);
      if (raw) return this.normalizeContent(JSON.parse(raw));
    } catch {
      // ignore
    }
    return deepClone(this.remotePublished);
  }

  /**
   * Returns content used by the player game.
   * Normal players use Published Game Mode; R&D Preview explicitly passes draft=true.
   */
  getPlayableContent(useDraft = false) {
    if (useDraft) return this.getDraftContent();
    try {
      const localPub = localStorage.getItem(KEYS.LOCAL_PUBLISHED);
      if (localPub && this.getMode() === 'draft') {
        return this.normalizeContent(JSON.parse(localPub));
      }
    } catch {
      // ignore
    }
    return deepClone(this.remotePublished);
  }

  saveDraft(content) {
    const clean = this.normalizeContent(content);
    try {
      localStorage.setItem(KEYS.DRAFT, JSON.stringify(clean));
    } catch {
      // ignore storage errors
    }
    this.setWorkflowStatus('DRAFT');
    return clean;
  }

  resetDraftToPublished() {
    const pub = this.getLocalPublishedSnapshot();
    try {
      localStorage.setItem(KEYS.DRAFT, JSON.stringify(pub));
    } catch {
      // ignore storage errors
    }
    this.setWorkflowStatus('DRAFT');
    return pub;
  }

  getVersionHistory() {
    try {
      const raw = localStorage.getItem(KEYS.HISTORY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  }

  pushHistorySnapshot(content, note = 'Published snapshot') {
    const history = this.getVersionHistory();
    history.unshift({
      id: `ver-${Date.now()}`,
      savedAt: new Date().toISOString(),
      note,
      versionTag: content.versionTag || '1.0.0',
      content: deepClone(content),
    });
    localStorage.setItem(KEYS.HISTORY, JSON.stringify(history.slice(0, 10)));
  }

  approveAndPublishLocally(note = 'Approved via R&D Studio') {
    const draft = this.getDraftContent();
    const validation = this.validateContent(draft);
    if (!validation.valid) {
      return { ok: false, validation };
    }
    // Save current published into history before overwriting
    const prev = this.getLocalPublishedSnapshot();
    this.pushHistorySnapshot(prev, 'Auto-backup before publish');

    draft.publishedAt = new Date().toISOString();
    const parts = String(draft.versionTag || '1.0.0').split('.').map(Number);
    if (parts.length === 3 && !parts.some(Number.isNaN)) {
      parts[2] += 1;
      draft.versionTag = parts.join('.');
    }
    localStorage.setItem(KEYS.DRAFT, JSON.stringify(draft));
    localStorage.setItem(KEYS.LOCAL_PUBLISHED, JSON.stringify(draft));
    this.setWorkflowStatus('PUBLISHED');
    return { ok: true, validation, published: draft };
  }

  restoreVersion(versionId) {
    const history = this.getVersionHistory();
    const found = history.find((h) => h.id === versionId);
    if (!found) return null;
    const restored = this.normalizeContent(found.content);
    localStorage.setItem(KEYS.DRAFT, JSON.stringify(restored));
    this.setWorkflowStatus('DRAFT');
    return restored;
  }

  validateContent(content) {
    const errors = [];
    const warnings = [];

    if (!content?.settings?.gameTitle?.trim()) {
      errors.push('Game Title cannot be empty.');
    }

    const activeLevels = (content.levels || []).filter((l) => l.active);
    if (activeLevels.length === 0) {
      errors.push('At least one level must be active so players can start the game.');
    }

    const levelIds = new Set((content.levels || []).map((l) => l.id));

    (content.levels || []).forEach((lvl, idx) => {
      if (!lvl.name?.trim()) {
        errors.push(`Level #${idx + 1} is missing a name.`);
      }
      if (!lvl.environment) {
        errors.push(`Level "${lvl.name || idx + 1}" is missing an environment theme.`);
      }
      if (lvl.active) {
        const hasGatekeeper = (content.puzzles || []).some(
          (p) => p.active && p.levelId === lvl.id && p.isGatekeeper
        );
        const hasProgEgg = (content.easterEggs || []).some(
          (e) => e.active && e.levelId === lvl.id && e.category === 'progression'
        );
        if (!hasGatekeeper && !hasProgEgg) {
          warnings.push(
            `Level "${lvl.name}" has no active Progression Easter Egg or Gatekeeper Puzzle — players will complete it by collecting items only.`
          );
        }
      }
    });

    (content.easterEggs || []).forEach((egg) => {
      if (!egg.name?.trim()) errors.push('An Easter egg is missing its name.');
      if (!levelIds.has(egg.levelId)) {
        warnings.push(`Easter egg "${egg.name}" points to a level that no longer exists.`);
      }
      if (egg.category === 'progression' && !egg.clueDescription?.trim()) {
        errors.push(`Progression Easter egg "${egg.name}" needs a clue description.`);
      }
    });

    (content.puzzles || []).forEach((puz) => {
      if (!puz.title?.trim() || !puz.prompt?.trim()) {
        errors.push(`Puzzle "${puz.title || puz.id}" needs both a title and a question prompt.`);
      }
      if (!levelIds.has(puz.levelId)) {
        warnings.push(`Puzzle "${puz.title}" references an unknown level.`);
      }
      if (puz.type === 'multiple_choice' || puz.type === 'image_identification') {
        if (!Array.isArray(puz.options) || puz.options.length < 2) {
          errors.push(`Puzzle "${puz.title}" needs at least 2 answer options.`);
        } else if (!puz.options.includes(puz.correctAnswer)) {
          errors.push(`Puzzle "${puz.title}" has a correct answer that does not match its options.`);
        }
      }
      if (puz.type === 'typing' && (!Array.isArray(puz.words) || puz.words.length === 0)) {
        errors.push(`Typing challenge "${puz.title}" needs at least 1 word.`);
      }
      if (puz.type === 'connection_matching' && (!Array.isArray(puz.pairs) || puz.pairs.length < 2)) {
        errors.push(`Matching puzzle "${puz.title}" needs at least 2 pairs.`);
      }
      if (puz.type === 'object_finding' && (!Array.isArray(puz.hotspots) || puz.hotspots.length === 0)) {
        errors.push(`Object-finding puzzle "${puz.title}" needs at least 1 target hotspot.`);
      }
      if ((puz.type === 'secret_code' || puz.type === 'word_puzzle') && !puz.correctAnswer?.trim()) {
        errors.push(`Puzzle "${puz.title}" is missing its secret answer.`);
      }
      if (puz.imageAssetId) {
        const exists = (content.assets || []).some((a) => a.id === puz.imageAssetId);
        if (!exists) {
          warnings.push(`Puzzle "${puz.title}" references an uploaded image asset that was removed.`);
        }
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  importFromBackupJson(jsonText) {
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      return { ok: false, message: 'The selected file is not a valid backup package.' };
    }
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.levels)) {
      return {
        ok: false,
        message: 'This file does not look like a Santa’s Steel Hunt backup (missing levels data).',
      };
    }
    const normalized = this.normalizeContent(parsed);
    const validation = this.validateContent(normalized);
    if (!validation.valid) {
      return {
        ok: false,
        message: 'Backup validation found issues that must be fixed.',
        validation,
      };
    }
    this.saveDraft(normalized);
    return { ok: true, content: normalized, validation };
  }
}

export const contentStore = new ContentStore();
