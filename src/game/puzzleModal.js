import { escapeHtml } from '../core/utils.js';
import { audioEngine } from '../core/audioEngine.js';
import { renderPuzzlePreviewImageHtml } from '../ui/components.js';

function createModalShell(innerHtml, onClose) {
  const existing = document.getElementById('ssh-retro-modal');
  if (existing) existing.remove();

  const backdrop = document.createElement('div');
  backdrop.id = 'ssh-retro-modal';
  backdrop.className = 'retro-modal-backdrop';
  backdrop.innerHTML = `<div class="retro-modal" role="dialog" aria-modal="true">${innerHtml}</div>`;

  const close = () => {
    backdrop.remove();
    if (onClose) onClose();
  };

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  document.body.appendChild(backdrop);
  return { backdrop, close };
}

export function openPuzzleModal({ puzzle, player, content, onSolved, onClose }) {
  const hintsEnabled = content.settings?.hintsEnabled !== false;
  const alreadySolved = player?.progress?.solvedPuzzles?.includes(puzzle.id);

  let extraVaultHint = '';
  if (puzzle.id === 'puz-5-vault' || puzzle.levelId === 'level-5') {
    const tokens = (player?.progress?.discoveredClues || [])
      .map((c) => c.vaultToken || c.secretAnswer)
      .filter(Boolean);
    extraVaultHint = `
      <div class="pixel-panel-dark" style="margin:10px 0;font-size:13px;">
        <strong style="color:#f5c542;">Collected Vault Tokens in Your Clue Log:</strong>
        <div style="margin-top:6px;color:#bfd7f2;">
          ${tokens.length ? tokens.map((t) => `<span class="badge-pill gold" style="margin-right:6px;">${escapeHtml(t)}</span>`).join('') : 'None recorded yet — check earlier level clues or use the Hint button.'}
        </div>
      </div>
    `;
  }

  const imageHtml = renderPuzzlePreviewImageHtml(puzzle, content);

  const html = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
      <div>
        <span class="badge-pill ${puzzle.isGatekeeper ? 'gold' : ''}">
          ${puzzle.isGatekeeper ? '★ MAIN PROGRESSION PUZZLE' : 'BONUS CHALLENGE'} • ${escapeHtml(puzzle.type.replace('_', ' ').toUpperCase())}
        </span>
        <h2 class="pixel-heading" style="font-size:15px;margin-top:10px;">${escapeHtml(puzzle.title)}</h2>
      </div>
      <button type="button" class="pixel-btn pixel-btn-sm" id="puz-close-x">✕</button>
    </div>

    <p style="font-size:15px;line-height:1.5;color:#dbeafe;margin:6px 0 12px;">${escapeHtml(puzzle.prompt)}</p>
    ${extraVaultHint}
    ${puzzle.type !== 'object_finding' ? imageHtml : ''}

    <div id="puz-body"></div>

    <div id="puz-feedback" style="margin-top:12px;font-size:14px;"></div>

    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;padding-top:12px;border-top:2px solid #294270;">
      <div>
        ${
          hintsEnabled && puzzle.hint
            ? `<button type="button" class="pixel-btn pixel-btn-sm" id="puz-hint-btn">💡 Show Hint</button>`
            : ''
        }
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <span class="badge-pill green">+${Number(puzzle.points || 100)} XP</span>
        ${alreadySolved ? `<span class="badge-pill gold">✓ ALREADY SOLVED</span>` : ''}
        <button type="button" class="pixel-btn pixel-btn-sm" id="puz-cancel-btn">Close</button>
      </div>
    </div>
    <div id="puz-hint-box" style="display:none;margin-top:10px;padding:10px;background:#081224;border:2px solid #38bdf8;color:#bae6fd;font-size:13px;"></div>
  `;

  const { backdrop, close } = createModalShell(html, onClose);
  const bodyEl = backdrop.querySelector('#puz-body');
  const fbEl = backdrop.querySelector('#puz-feedback');
  const hintBtn = backdrop.querySelector('#puz-hint-btn');
  const hintBox = backdrop.querySelector('#puz-hint-box');

  backdrop.querySelector('#puz-close-x').addEventListener('click', close);
  backdrop.querySelector('#puz-cancel-btn').addEventListener('click', close);

  if (hintBtn) {
    hintBtn.addEventListener('click', () => {
      hintBox.style.display = 'block';
      hintBox.textContent = `Hint: ${puzzle.hint}`;
    });
  }

  const handleWin = () => {
    audioEngine.playSfx('success');
    fbEl.innerHTML = `<div style="padding:12px;background:#12452a;border:2px solid #4bd187;color:#d1fae5;">
      <strong>✓ Success!</strong> ${escapeHtml(puzzle.explanation || 'Challenge completed!')}
    </div>`;
    if (onSolved) onSolved(puzzle);
    setTimeout(() => {
      if (document.body.contains(backdrop)) {
        const btn = backdrop.querySelector('#puz-cancel-btn');
        if (btn) {
          btn.textContent = 'Continue Adventure →';
          btn.classList.add('pixel-btn-green');
        }
      }
    }, 50);
  };

  const handleWrong = (msg) => {
    audioEngine.playSfx('error');
    fbEl.innerHTML = `<div style="padding:10px;background:#5c1118;border:2px solid #ff7680;color:#ffe4e6;">
      ${escapeHtml(msg)}
    </div>`;
  };

  // Render tailored interaction by puzzle type
  if (puzzle.type === 'multiple_choice' || puzzle.type === 'image_identification') {
    let selected = null;
    const opts = puzzle.options || [];
    bodyEl.innerHTML = `
      <div class="puzzle-options-list">
        ${opts
          .map(
            (opt, idx) =>
              `<button type="button" class="puzzle-option-btn" data-opt="${escapeHtml(opt)}">${idx + 1}. ${escapeHtml(opt)}</button>`
          )
          .join('')}
      </div>
      <button type="button" class="pixel-btn pixel-btn-gold" id="puz-submit-mc">Submit Answer</button>
    `;
    bodyEl.querySelectorAll('.puzzle-option-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        bodyEl.querySelectorAll('.puzzle-option-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        selected = btn.dataset.opt;
      });
    });
    bodyEl.querySelector('#puz-submit-mc').addEventListener('click', () => {
      if (!selected) return handleWrong('Please select an answer option first.');
      if (selected === puzzle.correctAnswer) {
        handleWin();
      } else {
        handleWrong('Not quite right — unlimited retries! Try another option or check the hint.');
      }
    });
  } else if (puzzle.type === 'secret_code' || puzzle.type === 'word_puzzle') {
    bodyEl.innerHTML = `
      ${
        puzzle.scrambledWord
          ? `<div style="margin-bottom:10px;font-family:'Press Start 2P',monospace;font-size:15px;color:#f5c542;letter-spacing:4px;">${escapeHtml(puzzle.scrambledWord)}</div>`
          : ''
      }
      <label style="display:block;font-size:13px;color:#bfd7f2;margin-bottom:4px;">Enter Answer / Secret Code:</label>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <input type="text" class="retro-input" id="puz-code-input" placeholder="Type answer here..." style="flex:1;min-width:200px;" autocomplete="off" />
        <button type="button" class="pixel-btn pixel-btn-gold" id="puz-code-submit">Unlock</button>
      </div>
    `;
    const input = bodyEl.querySelector('#puz-code-input');
    setTimeout(() => input.focus(), 40);
    const submit = () => {
      const val = input.value.trim().toUpperCase();
      const target = String(puzzle.correctAnswer || '').trim().toUpperCase();
      if (!val) return handleWrong('Please type your answer first.');
      if (val === target) {
        handleWin();
      } else {
        handleWrong('Access denied — code does not match. Check your Clue Log or Hint!');
      }
    };
    bodyEl.querySelector('#puz-code-submit').addEventListener('click', submit);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit();
    });
  } else if (puzzle.type === 'typing') {
    const words = (puzzle.words || ['WELD', 'BOLT', 'GUSSET']).map((w) => w.toUpperCase());
    let idx = 0;
    let mistakes = 0;
    const renderTyping = () => {
      if (idx >= words.length) {
        handleWin();
        return;
      }
      const targetWord = words[idx];
      bodyEl.innerHTML = `
        <div class="pixel-panel-dark">
          <div style="display:flex;justify-content:space-between;font-size:12px;color:#93c5fd;margin-bottom:8px;">
            <span>Word ${idx + 1} of ${words.length}</span>
            <span>Mistakes: ${mistakes}</span>
          </div>
          <div style="font-family:'Press Start 2P',monospace;font-size:20px;color:#f5c542;letter-spacing:3px;text-align:center;margin:14px 0;">
            ${escapeHtml(targetWord)}
          </div>
          <input type="text" class="retro-input" id="typing-box" placeholder="Type ${escapeHtml(targetWord)} and press Enter..." autocomplete="off" />
        </div>
      `;
      const box = bodyEl.querySelector('#typing-box');
      setTimeout(() => box.focus(), 20);
      box.addEventListener('input', () => {
        if (box.value.trim().toUpperCase() === targetWord) {
          audioEngine.playSfx('collect');
          idx += 1;
          renderTyping();
        }
      });
      box.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          if (box.value.trim().toUpperCase() === targetWord) {
            audioEngine.playSfx('collect');
            idx += 1;
            renderTyping();
          } else {
            mistakes += 1;
            audioEngine.playSfx('error');
            renderTyping();
          }
        }
      });
    };
    renderTyping();
  } else if (puzzle.type === 'connection_matching') {
    const pairs = puzzle.pairs || [];
    const shuffledRights = [...pairs.map((p) => p.right)].sort(() => Math.random() - 0.5);
    bodyEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:10px;margin:10px 0;">
        ${pairs
          .map(
            (pair, i) => `
          <div style="display:grid;grid-template-columns:1fr 1.3fr;gap:10px;align-items:center;background:#081224;padding:10px;border:2px solid #35548a;">
            <strong style="color:#f5c542;">${escapeHtml(pair.left)}</strong>
            <select class="retro-input match-select" data-idx="${i}" style="margin-top:0;font-size:13px;">
              <option value="">-- Choose function --</option>
              ${shuffledRights.map((r) => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join('')}
            </select>
          </div>
        `
          )
          .join('')}
      </div>
      <button type="button" class="pixel-btn pixel-btn-gold" id="puz-match-submit">Verify Connections</button>
    `;
    bodyEl.querySelector('#puz-match-submit').addEventListener('click', () => {
      const selects = [...bodyEl.querySelectorAll('.match-select')];
      let correctCount = 0;
      selects.forEach((sel, i) => {
        if (sel.value === pairs[i].right) {
          correctCount += 1;
          sel.style.borderColor = '#4bd187';
        } else {
          sel.style.borderColor = '#ff7680';
        }
      });
      if (correctCount === pairs.length) {
        handleWin();
      } else {
        handleWrong(`Matched ${correctCount} of ${pairs.length} correctly. Adjust the highlighted rows and try again!`);
      }
    });
  } else if (puzzle.type === 'object_finding') {
    const hotspots = puzzle.hotspots || [];
    const foundIds = new Set();

    const renderAudit = () => {
      bodyEl.innerHTML = `
        <div id="audit-canvas-wrap" style="position:relative;cursor:crosshair;border:3px solid #486aa6;background:#071426;">
          ${imageHtml || '<div style="padding:40px;text-align:center;">Click the target areas in the diagram</div>'}
          ${hotspots
            .filter((h) => foundIds.has(h.id))
            .map(
              (h) => `
            <div style="position:absolute;left:${h.xPercent}%;top:${h.yPercent}%;transform:translate(-50%,-50%);
              width:32px;height:32px;border-radius:50%;border:3px solid #4bd187;background:rgba(75,209,135,0.28);
              display:grid;place-items:center;color:#fff;font-weight:bold;pointer-events:none;">✓</div>
          `
            )
            .join('')}
        </div>
        <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:8px;">
          ${hotspots
            .map(
              (h) => `
            <span class="badge-pill ${foundIds.has(h.id) ? 'green' : ''}">
              ${foundIds.has(h.id) ? '✓' : '○'} ${escapeHtml(h.label)}
            </span>
          `
            )
            .join('')}
        </div>
      `;

      const wrap = bodyEl.querySelector('#audit-canvas-wrap');
      wrap.addEventListener('click', (e) => {
        const rect = wrap.getBoundingClientRect();
        const xPct = ((e.clientX - rect.left) / rect.width) * 100;
        const yPct = ((e.clientY - rect.top) / rect.height) * 100;

        let matched = null;
        for (const h of hotspots) {
          const dist = Math.hypot(xPct - h.xPercent, yPct - h.yPercent);
          if (dist <= (h.tolerance || 15)) {
            matched = h;
            break;
          }
        }

        if (matched) {
          if (!foundIds.has(matched.id)) {
            foundIds.add(matched.id);
            audioEngine.playSfx('collect');
            if (foundIds.size >= hotspots.length) {
              renderAudit();
              handleWin();
              return;
            }
            fbEl.innerHTML = `<div style="color:#6ef0a5;">✓ Found: ${escapeHtml(matched.label)} (${foundIds.size}/${hotspots.length})</div>`;
            renderAudit();
          }
        } else {
          audioEngine.playSfx('error');
          fbEl.innerHTML = `<div style="color:#fda4af;">Nothing flagged at that spot — click directly on one of the warning callouts!</div>`;
        }
      });
    };

    renderAudit();
  }
}

export function openEasterEggModal({ egg, player, content, onDiscovered, onClose }) {
  const already = player?.progress?.discoveredEggs?.includes(egg.id);
  const needsAnswer = Boolean(egg.secretAnswer && egg.secretAnswer.trim()) && egg.category !== 'progression' && !already;

  const catLabel =
    egg.category === 'progression'
      ? '🔑 PROGRESSION CLUE'
      : egg.category === 'developer'
        ? '🛠️ DEVELOPER EASTER EGG'
        : '🥚 BONUS EASTER EGG';

  const html = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
      <div>
        <span class="badge-pill ${egg.category === 'progression' ? 'gold' : 'green'}">${catLabel}</span>
        <h2 class="pixel-heading" style="font-size:15px;margin-top:10px;">${escapeHtml(egg.name)}</h2>
      </div>
      <button type="button" class="pixel-btn pixel-btn-sm" id="egg-close-x">✕</button>
    </div>

    <div class="pixel-panel-dark" style="margin:10px 0;">
      <p style="font-size:15px;line-height:1.55;color:#f4f7fb;margin:0;">${escapeHtml(egg.clueDescription)}</p>
      ${
        egg.secretAnswer && egg.category === 'progression'
          ? `<div style="margin-top:10px;padding:8px 12px;background:#0d2347;border:2px solid #f5c542;color:#f5c542;font-family:'Press Start 2P',monospace;font-size:11px;">
              SECRET KEYWORD: ${escapeHtml(egg.secretAnswer)}
            </div>`
          : ''
      }
    </div>

    ${
      needsAnswer
        ? `
      <div style="margin:12px 0;">
        <label style="font-size:13px;color:#bfd7f2;">Enter secret answer to claim bonus:</label>
        <div style="display:flex;gap:8px;margin-top:6px;">
          <input type="text" class="retro-input" id="egg-secret-input" style="margin-top:0;flex:1;" placeholder="Secret answer..." />
          <button type="button" class="pixel-btn pixel-btn-gold" id="egg-claim-btn">Claim</button>
        </div>
      </div>
    `
        : ''
    }

    <div id="egg-feedback" style="margin-top:10px;"></div>

    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;">
      <div>
        ${
          content.settings?.hintsEnabled !== false && egg.hint
            ? `<button type="button" class="pixel-btn pixel-btn-sm" id="egg-hint-btn">💡 Hint</button>`
            : ''
        }
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <span class="badge-pill gold">+${Number(egg.points || 100)} XP</span>
        <button type="button" class="pixel-btn pixel-btn-green pixel-btn-sm" id="egg-done-btn">Collect & Close</button>
      </div>
    </div>
    <div id="egg-hint-box" style="display:none;margin-top:10px;padding:10px;background:#081224;border:2px solid #38bdf8;color:#bae6fd;font-size:13px;"></div>
  `;

  const { backdrop, close } = createModalShell(html, onClose);
  backdrop.querySelector('#egg-close-x').addEventListener('click', close);

  const hintBtn = backdrop.querySelector('#egg-hint-btn');
  const hintBox = backdrop.querySelector('#egg-hint-box');
  if (hintBtn) {
    hintBtn.addEventListener('click', () => {
      hintBox.style.display = 'block';
      hintBox.textContent = `Hint: ${egg.hint}`;
    });
  }

  if (!needsAnswer) {
    if (!already) {
      audioEngine.playSfx('easterEgg');
      if (onDiscovered) onDiscovered(egg);
    }
    backdrop.querySelector('#egg-done-btn').addEventListener('click', close);
  } else {
    const claimBtn = backdrop.querySelector('#egg-claim-btn');
    const input = backdrop.querySelector('#egg-secret-input');
    const fb = backdrop.querySelector('#egg-feedback');
    backdrop.querySelector('#egg-done-btn').textContent = 'Close';
    backdrop.querySelector('#egg-done-btn').addEventListener('click', close);

    claimBtn.addEventListener('click', () => {
      if (input.value.trim().toUpperCase() === egg.secretAnswer.trim().toUpperCase()) {
        audioEngine.playSfx('easterEgg');
        fb.innerHTML = `<div style="color:#6ef0a5;">✓ Secret verified! Bonus XP awarded!</div>`;
        if (onDiscovered) onDiscovered(egg);
        setTimeout(close, 900);
      } else {
        audioEngine.playSfx('error');
        fb.innerHTML = `<div style="color:#fda4af;">That secret word doesn't match. Check the clue or hint!</div>`;
      }
    });
  }
}

export function openClueLogModal({ player, content, level, onClose }) {
  const clues = player?.progress?.discoveredClues || [];
  const levelHints = level?.hints || [];

  const html = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <h2 class="pixel-heading" style="font-size:15px;margin:0;">📘 DETAILER CLUE LOG & HINTS</h2>
      <button type="button" class="pixel-btn pixel-btn-sm" id="clue-close-x">✕</button>
    </div>

    ${
      levelHints.length && content.settings?.hintsEnabled !== false
        ? `
      <div class="pixel-panel-dark" style="margin:14px 0;">
        <strong style="color:#f5c542;">Current Level Hints (${escapeHtml(level.shortTitle || level.name)}):</strong>
        <ul style="margin:8px 0 0 18px;color:#dbeafe;font-size:14px;line-height:1.5;">
          ${levelHints.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
        </ul>
        ${level.secretRoomHint ? `<p style="margin:8px 0 0;color:#6ef0a5;font-size:13px;">Secret Room Tip: ${escapeHtml(level.secretRoomHint)}</p>` : ''}
      </div>
    `
        : ''
    }

    <h3 style="font-size:14px;color:#bfd7f2;margin:14px 0 8px;">Discovered Progression Clues & Vault Tokens (${clues.length})</h3>
    ${
      clues.length === 0
        ? `<p style="color:#94a3b8;font-size:14px;">No progression clues collected yet. Explore objects marked 🔑 CLUE and press E!</p>`
        : clues
            .map(
              (c) => `
          <div class="pixel-panel-dark" style="margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong style="color:#f5c542;">${escapeHtml(c.name)}</strong>
              ${c.vaultToken ? `<span class="badge-pill gold">Vault Token: ${escapeHtml(c.vaultToken)}</span>` : ''}
            </div>
            <p style="margin:6px 0 0;font-size:13.5px;color:#dbeafe;">${escapeHtml(c.clueDescription)}</p>
          </div>
        `
            )
            .join('')
    }

    <div style="text-align:right;margin-top:14px;">
      <button type="button" class="pixel-btn pixel-btn-gold pixel-btn-sm" id="clue-ok-btn">Back to Level</button>
    </div>
  `;

  const { backdrop, close } = createModalShell(html, onClose);
  backdrop.querySelector('#clue-close-x').addEventListener('click', close);
  backdrop.querySelector('#clue-ok-btn').addEventListener('click', close);
}
