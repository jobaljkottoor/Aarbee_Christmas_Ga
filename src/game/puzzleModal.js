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

export function openPuzzleModal({ puzzle, player, content, onSolved, onWrongAttempt, onClose }) {
  const hintsEnabled = content.settings?.hintsEnabled !== false;
  const alreadySolved = player?.progress?.solvedPuzzles?.includes(puzzle.id);

  let vaultTokenChips = [];
  if (puzzle.id === 'puz-5-vault' || puzzle.levelId === 'level-5') {
    vaultTokenChips = (player?.progress?.discoveredClues || [])
      .map((c) => c.vaultToken || c.secretAnswer)
      .filter(Boolean);
  }

  const extraVaultHint =
    puzzle.id === 'puz-5-vault' || puzzle.levelId === 'level-5'
      ? `
      <div class="pixel-panel-dark" style="margin:10px 0;font-size:13.5px;">
        <strong style="color:#fde047;">Tap Your Collected Vault Tokens to Add Them:</strong>
        <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px;" id="vault-token-chips">
          ${
            vaultTokenChips.length
              ? vaultTokenChips
                  .map(
                    (t) =>
                      `<button type="button" class="pixel-btn pixel-btn-gold pixel-btn-sm vault-chip-btn" data-tok="${escapeHtml(t)}">+ ${escapeHtml(t)}</button>`
                  )
                  .join('')
              : '<span style="color:#93c5fd;">No tokens collected yet — check earlier level clues or click Show Hint!</span>'
          }
        </div>
      </div>
    `
      : '';

  const imageHtml = renderPuzzlePreviewImageHtml(puzzle, content);

  const html = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
      <div>
        <span class="badge-pill ${puzzle.isGatekeeper ? 'gold' : ''}">
          ${puzzle.isGatekeeper ? '★ MAIN MISSION PUZZLE' : '✨ FUN BONUS CHALLENGE'} • ${escapeHtml(puzzle.type.replace('_', ' ').toUpperCase())}
        </span>
        <h2 class="pixel-heading" style="font-size:20px;margin-top:8px;">${escapeHtml(puzzle.title)}</h2>
      </div>
      <button type="button" class="pixel-btn pixel-btn-sm" id="puz-close-x">✕</button>
    </div>

    <p style="font-size:16px;line-height:1.5;color:#e0f2fe;margin:4px 0 12px;">${escapeHtml(puzzle.prompt)}</p>
    ${extraVaultHint}
    ${puzzle.type !== 'object_finding' ? imageHtml : ''}

    <div id="puz-body"></div>

    <div id="puz-feedback" style="margin-top:12px;font-size:14.5px;"></div>

    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;padding-top:12px;border-top:2px solid #22428a;">
      <div>
        ${
          hintsEnabled && puzzle.hint
            ? `<button type="button" class="pixel-btn pixel-btn-sm" id="puz-hint-btn">💡 Show Hint</button>`
            : ''
        }
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <span class="badge-pill green">+${Number(puzzle.points || 100)} XP</span>
        ${alreadySolved ? `<span class="badge-pill gold">✓ SOLVED</span>` : ''}
        <button type="button" class="pixel-btn pixel-btn-sm" id="puz-cancel-btn">Close</button>
      </div>
    </div>
    <div id="puz-hint-box" style="display:none;margin-top:10px;padding:12px;background:#081229;border:2px solid #38bdf8;border-radius:12px;color:#bae6fd;font-size:13.5px;"></div>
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
      hintBox.textContent = `💡 Hint: ${puzzle.hint}`;
    });
  }

  const handleWin = () => {
    audioEngine.playSfx('success');
    fbEl.innerHTML = `<div style="padding:13px 16px;border-radius:14px;background:#15803d;border:2px solid #86efac;color:#ffffff;">
      <strong>🎉 Awesome Job!</strong> ${escapeHtml(puzzle.explanation || 'Challenge completed!')}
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
    const penaltyMsg = onWrongAttempt ? onWrongAttempt(puzzle) : '';
    fbEl.innerHTML = `<div style="padding:11px 14px;border-radius:12px;background:#9f1239;border:2px solid #fda4af;color:#fff1f2;">
      ${escapeHtml(msg)}${penaltyMsg ? ` <strong>(${escapeHtml(penaltyMsg)})</strong>` : ''}
    </div>`;
  };

  if (puzzle.type === 'multiple_choice' || puzzle.type === 'image_identification') {
    let selected = null;
    const opts = puzzle.options || [];
    const badges = ['A', 'B', 'C', 'D', 'E', 'F'];
    bodyEl.innerHTML = `
      <div class="puzzle-options-list">
        ${opts
          .map(
            (opt, idx) =>
              `<button type="button" class="puzzle-option-btn" data-opt="${escapeHtml(opt)}">
                <span class="badge-pill gold" style="margin-right:8px;">${badges[idx] || idx + 1}</span>
                ${escapeHtml(opt)}
              </button>`
          )
          .join('')}
      </div>
      <button type="button" class="pixel-btn pixel-btn-gold" id="puz-submit-mc">Check Answer ✓</button>
    `;
    bodyEl.querySelectorAll('.puzzle-option-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioEngine.playSfx('tileClick');
        bodyEl.querySelectorAll('.puzzle-option-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        selected = btn.dataset.opt;
      });
    });
    bodyEl.querySelector('#puz-submit-mc').addEventListener('click', () => {
      if (!selected) return handleWrong('Tap an answer card above first!');
      if (selected === puzzle.correctAnswer) {
        handleWin();
      } else {
        handleWrong('Almost! Unlimited tries — pick another card or tap Show Hint.');
      }
    });
  } else if (puzzle.type === 'word_puzzle') {
    // Tactile clickable letter tiles! Also supports typing on keyboard.
    const answer = String(puzzle.correctAnswer || '').trim().toUpperCase();
    const scrambled = (puzzle.scrambledWord || answer).trim().toUpperCase().split('');
    const pickedIndices = [];

    const renderWordTiles = () => {
      const built = pickedIndices.map((i) => scrambled[i]).join('');
      bodyEl.innerHTML = `
        <div class="pixel-panel-dark" style="text-align:center;">
          <div style="font-size:13px;color:#93c5fd;margin-bottom:10px;">Tap the golden letter tiles in order (or type on your keyboard):</div>
          <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin-bottom:16px;">
            ${Array.from({ length: answer.length }, (_, pos) => {
              const ch = built[pos] || '';
              return `<button type="button" class="word-tile-slot ${ch ? 'filled' : ''}" data-slot="${pos}">${escapeHtml(ch)}</button>`;
            }).join('')}
          </div>
          <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
            ${scrambled
              .map(
                (ch, idx) =>
                  `<button type="button" class="word-tile-btn" data-lidx="${idx}" ${pickedIndices.includes(idx) ? 'disabled' : ''}>${escapeHtml(ch)}</button>`
              )
              .join('')}
          </div>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
            <button type="button" class="pixel-btn pixel-btn-sm" id="wp-clear-btn">↺ Clear</button>
            <button type="button" class="pixel-btn pixel-btn-gold" id="wp-check-btn">Check Word ✓</button>
          </div>
        </div>
      `;

      bodyEl.querySelectorAll('.word-tile-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          audioEngine.playSfx('tileClick');
          pickedIndices.push(Number(btn.dataset.lidx));
          renderWordTiles();
          if (pickedIndices.length === answer.length) {
            const wordNow = pickedIndices.map((i) => scrambled[i]).join('');
            if (wordNow === answer) handleWin();
          }
        });
      });

      bodyEl.querySelectorAll('.word-tile-slot.filled').forEach((slot) => {
        slot.addEventListener('click', () => {
          audioEngine.playSfx('tileClick');
          const pos = Number(slot.dataset.slot);
          pickedIndices.splice(pos, 1);
          renderWordTiles();
        });
      });

      bodyEl.querySelector('#wp-clear-btn').addEventListener('click', () => {
        pickedIndices.length = 0;
        renderWordTiles();
      });

      bodyEl.querySelector('#wp-check-btn').addEventListener('click', () => {
        const wordNow = pickedIndices.map((i) => scrambled[i]).join('');
        if (wordNow === answer) {
          handleWin();
        } else {
          handleWrong('Not quite that spelling yet — tap Clear or a letter to swap!');
        }
      });
    };

    renderWordTiles();
  } else if (puzzle.type === 'secret_code') {
    bodyEl.innerHTML = `
      <label style="display:block;font-size:13.5px;color:#bae6fd;margin-bottom:4px;">Enter Secret Code:</label>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <input type="text" class="retro-input" id="puz-code-input" placeholder="Type code or tap tokens above..." style="flex:1;min-width:200px;" autocomplete="off" />
        <button type="button" class="pixel-btn pixel-btn-gold" id="puz-code-submit">Unlock 🔓</button>
      </div>
    `;
    const input = bodyEl.querySelector('#puz-code-input');
    setTimeout(() => input.focus(), 40);

    backdrop.querySelectorAll('.vault-chip-btn').forEach((chip) => {
      chip.addEventListener('click', () => {
        audioEngine.playSfx('tileClick');
        const tok = chip.dataset.tok;
        const cur = input.value.trim();
        input.value = cur ? `${cur}-${tok}` : tok;
      });
    });

    const submit = () => {
      const val = input.value.trim().toUpperCase();
      const target = String(puzzle.correctAnswer || '').trim().toUpperCase();
      if (!val) return handleWrong('Please enter the code first!');
      if (val === target) {
        handleWin();
      } else {
        handleWrong('Almost! Check your Clue Log or tap Show Hint.');
      }
    };
    bodyEl.querySelector('#puz-code-submit').addEventListener('click', submit);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit();
    });
  } else if (puzzle.type === 'typing') {
    const words = (puzzle.words || ['WELD', 'BOLT', 'GUSSET']).map((w) => w.toUpperCase());
    let idx = 0;
    let streak = 0;

    const renderTyping = () => {
      if (idx >= words.length) {
        handleWin();
        return;
      }
      const targetWord = words[idx];
      const renderBoxes = (typed) =>
        targetWord
          .split('')
          .map((ch, i) => {
            const match = typed[i] === ch;
            return `<span class="word-tile-slot ${match ? 'filled' : ''}" style="${match ? 'background:#16a34a;border-color:#86efac;color:#fff;' : ''}">${escapeHtml(ch)}</span>`;
          })
          .join('');

      bodyEl.innerHTML = `
        <div class="pixel-panel-dark">
          <div style="display:flex;justify-content:space-between;font-size:13px;color:#93c5fd;margin-bottom:10px;">
            <span>Word ${idx + 1} of ${words.length}</span>
            <span style="color:#fde047;">🔥 Streak: ${streak}</span>
          </div>
          <div id="typing-boxes" style="display:flex;justify-content:center;flex-wrap:wrap;gap:6px;margin:14px 0;">
            ${renderBoxes('')}
          </div>
          <input type="text" class="retro-input" id="typing-box" placeholder="Type ${escapeHtml(targetWord)}..." autocomplete="off" />
        </div>
      `;
      const box = bodyEl.querySelector('#typing-box');
      const boxesWrap = bodyEl.querySelector('#typing-boxes');
      setTimeout(() => box.focus(), 20);
      box.addEventListener('input', () => {
        const val = box.value.trim().toUpperCase();
        boxesWrap.innerHTML = renderBoxes(val);
        if (val === targetWord) {
          audioEngine.playSfx('collect');
          idx += 1;
          streak += 1;
          renderTyping();
        }
      });
    };
    renderTyping();
  } else if (puzzle.type === 'connection_matching') {
    // Tactile Click-to-Pair Color Cards!
    const pairs = puzzle.pairs || [];
    const shuffledRights = [...pairs.map((p) => p.right)].sort(() => Math.random() - 0.5);
    const pairColors = ['#fbbf24', '#4ade80', '#38bdf8', '#fb7185', '#c084fc'];
    let selectedLeftIdx = null;
    const matched = {}; // leftIdx -> rightString

    const renderMatch = () => {
      bodyEl.innerHTML = `
        <div style="font-size:13px;color:#bae6fd;margin-bottom:10px;">
          Step 1: Tap a term on the left • Step 2: Tap its matching card on the right!
        </div>
        <div style="display:grid;grid-template-columns:1fr 1.3fr;gap:12px;">
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${pairs
              .map((p, i) => {
                const isMatched = matched[i] !== undefined;
                const col = pairColors[i % pairColors.length];
                return `<button type="button" class="match-card-btn ${selectedLeftIdx === i ? 'selected' : ''}" data-l="${i}"
                  style="${isMatched ? `border-color:${col};background:rgba(255,255,255,0.08);` : ''}">
                  ${isMatched ? `<span style="color:${col};">● </span>` : ''}${escapeHtml(p.left)}
                </button>`;
              })
              .join('')}
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${shuffledRights
              .map((r) => {
                const ownerIdx = Object.keys(matched).find((k) => matched[k] === r);
                const col = ownerIdx !== undefined ? pairColors[Number(ownerIdx) % pairColors.length] : null;
                return `<button type="button" class="match-card-btn" data-r="${escapeHtml(r)}"
                  style="${col ? `border-color:${col};background:rgba(255,255,255,0.08);` : ''}">
                  ${col ? `<span style="color:${col};">● </span>` : ''}${escapeHtml(r)}
                </button>`;
              })
              .join('')}
          </div>
        </div>
        <div style="display:flex;gap:10px;margin-top:14px;">
          <button type="button" class="pixel-btn pixel-btn-sm" id="match-reset-btn">↺ Reset Pairs</button>
          <button type="button" class="pixel-btn pixel-btn-gold" id="puz-match-submit">Check Connections ✓</button>
        </div>
      `;

      bodyEl.querySelectorAll('[data-l]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audioEngine.playSfx('tileClick');
          selectedLeftIdx = Number(btn.dataset.l);
          renderMatch();
        });
      });

      bodyEl.querySelectorAll('[data-r]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (selectedLeftIdx === null) {
            handleWrong('First tap a card on the left side!');
            return;
          }
          audioEngine.playSfx('tileClick');
          const rVal = btn.dataset.r;
          // Remove previous owner of rVal if any
          Object.keys(matched).forEach((k) => {
            if (matched[k] === rVal) delete matched[k];
          });
          matched[selectedLeftIdx] = rVal;
          selectedLeftIdx = null;
          fbEl.innerHTML = '';
          renderMatch();
        });
      });

      bodyEl.querySelector('#match-reset-btn').addEventListener('click', () => {
        Object.keys(matched).forEach((k) => delete matched[k]);
        selectedLeftIdx = null;
        renderMatch();
      });

      bodyEl.querySelector('#puz-match-submit').addEventListener('click', () => {
        let correctCount = 0;
        pairs.forEach((p, i) => {
          if (matched[i] === p.right) correctCount += 1;
        });
        if (correctCount === pairs.length) {
          handleWin();
        } else {
          handleWrong(`You matched ${correctCount} of ${pairs.length} correctly — swap the mismatched colors!`);
        }
      });
    };

    renderMatch();
  } else if (puzzle.type === 'object_finding') {
    const hotspots = puzzle.hotspots || [];
    const foundIds = new Set();

    const renderAudit = () => {
      bodyEl.innerHTML = `
        <div id="audit-canvas-wrap" style="position:relative;cursor:crosshair;border:3px solid #60a5fa;border-radius:14px;overflow:hidden;background:#071426;">
          ${imageHtml || '<div style="padding:40px;text-align:center;">Click the target areas in the diagram</div>'}
          ${hotspots
            .filter((h) => foundIds.has(h.id))
            .map(
              (h) => `
            <div style="position:absolute;left:${h.xPercent}%;top:${h.yPercent}%;transform:translate(-50%,-50%);
              width:36px;height:36px;border-radius:50%;border:3px solid #4ade80;background:rgba(74,222,128,0.3);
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
              ${foundIds.has(h.id) ? '✓' : '🔍'} ${escapeHtml(h.label)}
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
          if (dist <= (h.tolerance || 16)) {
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
            fbEl.innerHTML = `<div style="color:#86efac;">✓ Found: ${escapeHtml(matched.label)} (${foundIds.size}/${hotspots.length})</div>`;
            renderAudit();
          }
        } else {
          handleWrong('Tap right on one of the warning callouts on the diagram!');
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
        ? '🛠️ FUN TEAM SECRET'
        : '🥚 BONUS TREASURE';

  const html = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
      <div>
        <span class="badge-pill ${egg.category === 'progression' ? 'gold' : 'green'}">${catLabel}</span>
        <h2 class="pixel-heading" style="font-size:20px;margin-top:8px;">${escapeHtml(egg.name)}</h2>
      </div>
      <button type="button" class="pixel-btn pixel-btn-sm" id="egg-close-x">✕</button>
    </div>

    <div class="pixel-panel-dark" style="margin:10px 0;">
      <p style="font-size:15.5px;line-height:1.6;color:#f8fafc;margin:0;">${escapeHtml(egg.clueDescription)}</p>
      ${
        egg.secretAnswer && egg.category === 'progression'
          ? `<div style="margin-top:12px;padding:10px 14px;border-radius:12px;background:#1e3a8a;border:2px solid #fde047;color:#fde047;font-family:'Fredoka',sans-serif;font-size:15px;font-weight:700;">
              🔑 SECRET KEYWORD: ${escapeHtml(egg.secretAnswer)}
            </div>`
          : ''
      }
    </div>

    ${
      needsAnswer
        ? `
      <div style="margin:12px 0;">
        <label style="font-size:13.5px;color:#bae6fd;">Enter secret answer to claim bonus:</label>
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
        <button type="button" class="pixel-btn pixel-btn-green pixel-btn-sm" id="egg-done-btn">Collect &amp; Close</button>
      </div>
    </div>
    <div id="egg-hint-box" style="display:none;margin-top:10px;padding:10px;border-radius:12px;background:#081229;border:2px solid #38bdf8;color:#bae6fd;font-size:13.5px;"></div>
  `;

  const { backdrop, close } = createModalShell(html, onClose);
  backdrop.querySelector('#egg-close-x').addEventListener('click', close);

  const hintBtn = backdrop.querySelector('#egg-hint-btn');
  const hintBox = backdrop.querySelector('#egg-hint-box');
  if (hintBtn) {
    hintBtn.addEventListener('click', () => {
      hintBox.style.display = 'block';
      hintBox.textContent = `💡 Hint: ${egg.hint}`;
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
        fb.innerHTML = `<div style="color:#86efac;">✓ Secret verified! Bonus XP awarded!</div>`;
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
      <h2 class="pixel-heading" style="font-size:20px;margin:0;">📘 CLUE LOG &amp; HINTS</h2>
      <button type="button" class="pixel-btn pixel-btn-sm" id="clue-close-x">✕</button>
    </div>

    ${
      levelHints.length && content.settings?.hintsEnabled !== false
        ? `
      <div class="pixel-panel-dark" style="margin:14px 0;">
        <strong style="color:#fde047;">Current Level Tips (${escapeHtml(level.shortTitle || level.name)}):</strong>
        <ul style="margin:8px 0 0 18px;color:#e0f2fe;font-size:14px;line-height:1.55;">
          ${levelHints.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
        </ul>
        ${level.secretRoomHint ? `<p style="margin:8px 0 0;color:#86efac;font-size:13.5px;">Secret Alcove Tip: ${escapeHtml(level.secretRoomHint)}</p>` : ''}
      </div>
    `
        : ''
    }

    <h3 style="font-size:15px;color:#bae6fd;margin:14px 0 8px;">Collected Clues &amp; Vault Tokens (${clues.length})</h3>
    ${
      clues.length === 0
        ? `<p style="color:#93c5fd;font-size:14px;">No progression clues collected yet. Walk up to objects marked 🔑 CLUE and press E (or click them)!</p>`
        : clues
            .map(
              (c) => `
          <div class="pixel-panel-dark" style="margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong style="color:#fde047;">${escapeHtml(c.name)}</strong>
              ${c.vaultToken ? `<span class="badge-pill gold">Vault Token: ${escapeHtml(c.vaultToken)}</span>` : ''}
            </div>
            <p style="margin:6px 0 0;font-size:13.5px;color:#e0f2fe;">${escapeHtml(c.clueDescription)}</p>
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
