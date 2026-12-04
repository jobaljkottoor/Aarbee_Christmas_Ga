import { escapeHtml } from '../core/utils.js';

export function showToast(message, tone = 'info') {
  const existing = document.getElementById('ssh-toast');
  if (existing) existing.remove();

  const el = document.createElement('div');
  el.id = 'ssh-toast';
  el.style.cssText = `
    position: fixed; bottom: 22px; right: 22px; z-index: 9999;
    padding: 12px 18px; border-radius: 6px; font-size: 13.5px; font-weight: 600;
    color: #fff; box-shadow: 0 10px 28px rgba(0,0,0,0.35); max-width: 360px;
    background: ${tone === 'error' ? '#c81e2b' : tone === 'success' ? '#185a37' : '#111f3b'};
    border: 2px solid ${tone === 'error' ? '#ff7680' : tone === 'success' ? '#4bd187' : '#f5c542'};
  `;
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => {
    if (el.parentNode) el.remove();
  }, 3400);
}

export function renderCharacterSvg(charId, size = 44) {
  const palette = {
    holly: { suit: '#c81e2b', trim: '#f4f7fb', hat: '#f5c542' },
    nick: { suit: '#185a37', trim: '#f4f7fb', hat: '#f5c542' },
    sparky: { suit: '#2563eb', trim: '#bfd7f2', hat: '#f5c542' },
  }[charId] || { suit: '#c81e2b', trim: '#f4f7fb', hat: '#f5c542' };

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 32 32" style="image-rendering:pixelated">
      <rect x="8" y="2" width="16" height="5" fill="${palette.hat}" />
      <rect x="6" y="6" width="20" height="3" fill="#d4a017" />
      <rect x="9" y="9" width="14" height="8" fill="#fbd1a2" />
      <rect x="11" y="12" width="3" height="3" fill="#111827" />
      <rect x="18" y="12" width="3" height="3" fill="#111827" />
      <rect x="7" y="17" width="18" height="11" fill="${palette.suit}" />
      <rect x="14" y="17" width="4" height="11" fill="${palette.trim}" />
      <rect x="7" y="24" width="18" height="3" fill="#1e293b" />
      <rect x="14" y="24" width="4" height="3" fill="#f5c542" />
      <rect x="8" y="28" width="6" height="4" fill="#1e293b" />
      <rect x="18" y="28" width="6" height="4" fill="#1e293b" />
    </svg>
  `;
}

export function resolvePuzzleImage(puzzle, content) {
  if (puzzle.imageAssetId) {
    const asset = (content.assets || []).find((a) => a.id === puzzle.imageAssetId);
    if (asset?.dataUrl) return asset.dataUrl;
  }
  return puzzle.imageUrl || '';
}

export function renderSchematicHtml(preset) {
  if (preset === 'gusset_brace') {
    return `
      <div style="background:#07142b;border:2px solid #486aa6;padding:12px;margin:10px 0;text-align:center;">
        <svg viewBox="0 0 420 200" style="width:100%;max-width:420px;height:auto;">
          <rect width="420" height="200" fill="#07142b" />
          <!-- Column -->
          <rect x="40" y="20" width="46" height="165" fill="#475569" stroke="#94a3b8" stroke-width="2" />
          <!-- Horizontal Beam -->
          <rect x="86" y="45" width="295" height="34" fill="#64748b" stroke="#cbd5e1" stroke-width="2" />
          <!-- Highlighted Gusset Plate in Gold -->
          <polygon points="86,79 185,79 86,162" fill="#f5c542" stroke="#fef08a" stroke-width="2.5" />
          <!-- Diagonal Brace -->
          <polygon points="122,126 144,104 295,180 272,195" fill="#3b82f6" stroke="#bfd7f2" stroke-width="2" />
          <!-- Bolts on Gusset -->
          <circle cx="105" cy="96" r="4" fill="#0f172a" />
          <circle cx="122" cy="112" r="4" fill="#0f172a" />
          <circle cx="140" cy="96" r="4" fill="#0f172a" />
          <text x="195" y="36" fill="#bfd7f2" font-size="12" font-family="monospace">MAIN BEAM (W310)</text>
          <text x="165" y="102" fill="#f5c542" font-size="12" font-family="monospace">? HIGHLIGHTED PLATE</text>
          <text x="245" y="162" fill="#93c5fd" font-size="12" font-family="monospace">DIAGONAL BRACE</text>
        </svg>
      </div>
    `;
  }

  if (preset === 'rd_model_audit') {
    return `
      <svg viewBox="0 0 500 260" style="width:100%;height:auto;display:block;background:#071426;">
        <defs>
          <pattern id="rdgrid" width="25" height="25" patternUnits="userSpaceOnUse">
            <path d="M 25 0 L 0 0 0 25" fill="none" stroke="rgba(56,189,248,0.16)" stroke-width="1"/>
          </pattern>
        </defs>
        <rect width="500" height="260" fill="url(#rdgrid)" />
        <!-- Structural Frame -->
        <rect x="55" y="36" width="18" height="190" fill="#475569" />
        <rect x="425" y="36" width="18" height="190" fill="#475569" />
        <rect x="73" y="55" width="352" height="20" fill="#64748b" />
        <rect x="73" y="145" width="352" height="18" fill="#64748b" />
        <!-- HVAC Pipe clashing with brace on bottom right -->
        <line x1="250" y1="163" x2="425" y2="215" stroke="#38bdf8" stroke-width="10" />
        <rect x="330" y="150" width="44" height="72" rx="6" fill="rgba(239,68,68,0.28)" stroke="#ef4444" stroke-width="2" />
        <!-- Callout 1: Duplicate Part Number (26%, 28%) -->
        <rect x="84" y="38" width="110" height="44" rx="4" fill="rgba(15,23,42,0.88)" stroke="#f59e0b" stroke-width="1.5" />
        <text x="92" y="55" fill="#fef08a" font-size="10" font-family="monospace">BEAM A: P104</text>
        <text x="92" y="71" fill="#f87171" font-size="10" font-family="monospace">BEAM B: P104 (!)</text>
        <!-- Callout 2: Missing UDA (74%, 26%) -->
        <rect x="310" y="34" width="128" height="44" rx="4" fill="rgba(15,23,42,0.88)" stroke="#f59e0b" stroke-width="1.5" />
        <text x="318" y="51" fill="#bae6fd" font-size="10" font-family="monospace">UDA CHECK:</text>
        <text x="318" y="67" fill="#f87171" font-size="10" font-family="monospace">PAINT_SPEC: &lt;EMPTY&gt;</text>
        <!-- Callout 3: Wrong Work Point (30%, 74%) -->
        <circle cx="150" cy="192" r="16" fill="rgba(245,158,11,0.2)" stroke="#f59e0b" stroke-width="2" stroke-dasharray="3,2" />
        <text x="86" y="196" fill="#fef08a" font-size="10" font-family="monospace">WP-3 (+42mm OFF GRID)</text>
        <!-- Callout 4: Model Clash (72%, 70%) -->
        <text x="308" y="190" fill="#fca5a5" font-size="11" font-weight="bold" font-family="monospace">CLASH: BRACE vs DUCT</text>
      </svg>
    `;
  }

  return '';
}

export function renderPuzzlePreviewImageHtml(puzzle, content) {
  const customImg = resolvePuzzleImage(puzzle, content);
  if (customImg) {
    return `<div style="margin:10px 0;text-align:center;"><img src="${escapeHtml(customImg)}" alt="Puzzle reference" style="max-width:100%;max-height:240px;border:2px solid #486aa6;background:#071426;" /></div>`;
  }
  if (puzzle.schematicPreset) {
    return renderSchematicHtml(puzzle.schematicPreset);
  }
  return '';
}
