/**
 * Utility helpers for Santa's Steel Hunt
 */

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function generateId(prefix = 'id') {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const time = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${time}${rand}`;
}

export function generatePlayerId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  const suffix = Math.floor(100 + Math.random() * 900);
  return `SSH-${code}-${suffix}`;
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}m ${String(rem).padStart(2, '0')}s`;
}

export function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return String(iso);
  }
}

export function downloadJsonFile(filename, dataObj) {
  const json = JSON.stringify(dataObj, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsText(file);
  });
}

const IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp', 'image/svg+xml']);
const AUDIO_MIME = new Set(['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/x-wav']);

export function validateAssetFile(file, kind) {
  if (!file) return { ok: false, message: 'No file selected.' };
  const maxBytes = kind === 'audio' ? 3 * 1024 * 1024 : 1.5 * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      ok: false,
      message: `File "${file.name}" is too large (${(file.size / 1024 / 1024).toFixed(2)} MB). Please keep ${kind} files under ${kind === 'audio' ? '3 MB' : '1.5 MB'} so browser storage stays fast.`,
    };
  }
  if (kind === 'image' && !IMAGE_MIME.has(file.type)) {
    return {
      ok: false,
      message: `Unsupported image format (${file.type || 'unknown'}). Please upload PNG, JPG, GIF, WebP, or SVG.`,
    };
  }
  if (kind === 'audio' && !AUDIO_MIME.has(file.type)) {
    return {
      ok: false,
      message: `Unsupported audio format (${file.type || 'unknown'}). Please upload MP3, WAV, or OGG.`,
    };
  }
  return { ok: true };
}
