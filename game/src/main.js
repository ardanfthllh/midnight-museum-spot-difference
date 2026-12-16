// main.js — game loop, input and HUD for The Midnight Museum.
//
// Hook-first by design: the first gallery is already on screen and playable
// the instant the page loads. No menu, no start button. Click a difference
// on EITHER picture; green rings mark it on both, the counter drops, and a
// toast names what the midnight prankster changed.
//
// Controls: mouse / touch click · H hint lantern · P pause · R restart
// gallery · M mute · arrow keys move the magnifier, Enter picks.
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const els = {
  galleryName: document.getElementById('galleryName'),
  counter: document.getElementById('counter'),
  timerLabel: document.getElementById('timerLabel'),
  timerBar: document.getElementById('timerBar'),
  score: document.getElementById('score'),
  combo: document.getElementById('combo'),
  hintBtn: document.getElementById('hintBtn'),
  pauseBtn: document.getElementById('pauseBtn'),
  toast: document.getElementById('toast'),
  overlay: document.getElementById('overlay'),
  overlayCard: document.getElementById('overlayCard'),
};

const PANEL_W = window.MM.PANEL_W;   // 600
const PANEL_H = window.MM.PANEL_H;   // 480
const PANELS = [
  { x: 10, y: 56, label: '🖼  ORIGINAL' },
  { x: 630, y: 56, label: '🔍  THE COPY — what changed?' },
];
const TOTAL_HINTS = 3;
const WRONG_PENALTY = 5;             // seconds
const HINT_PENALTY = 8;              // seconds

const state = {
  galleryIndex: 0,
  found: new Set(),
  score: 0,
  galleryStartScore: 0,
  combo: 0,                          // consecutive finds without a miss
  hintsLeft: TOTAL_HINTS,
  timeLeft: 90,
  wrongs: 0,
  stars: [],                         // per gallery, 0..3
  paused: false,
  over: false,                       // overlay is up (clear / time up / final)
  frozen: false,                     // screenshot mode: no ticking timer
  hintGlow: null,                    // {diffIndex, until}
  marks: [],                         // transient X marks {side,x,y,until}
  particles: [],                     // sparkle bursts on a find
  magnifier: { side: 1, x: 300, y: 240, visible: false },
  toastTimer: 0,
};

function gallery() { return window.MM.GALLERIES[state.galleryIndex]; }
function remaining() { return gallery().diffs.length - state.found.size; }
function comboPoints() { return Math.min(100 + Math.max(0, state.combo) * 25, 250); }

/* ---------------- HUD ---------------- */
function updateHud() {
  const g = gallery();
  els.galleryName.textContent =
    'Gallery ' + (state.galleryIndex + 1) + ' of 4 · ' + g.name;
  els.counter.textContent =
    state.found.size + ' of ' + g.diffs.length + ' found · ' + remaining() + ' remain';
  const secs = Math.max(0, Math.ceil(state.timeLeft));
  els.timerLabel.textContent = '⏳ ' + secs + 's' + (state.paused ? ' · paused' : '');
  els.timerBar.style.width = Math.max(0, (state.timeLeft / g.seconds) * 100) + '%';
  els.timerBar.className = state.timeLeft <= 15 ? 'low' : '';
  els.timerBar.id = 'timerBar';
  els.score.textContent = 'Score ' + state.score;
  els.combo.textContent = 'Combo ×' + (state.combo + 1) +
    (state.combo > 0 ? ' · +' + comboPoints() : '');
  els.hintBtn.textContent = '🏮 Hint (H) · ' + state.hintsLeft;
  els.pauseBtn.textContent = state.paused ? '▶ Resume (P)' : '⏸ Pause (P)';
}

function showToast(message, bad) {
  els.toast.textContent = message;
  els.toast.className = 'show' + (bad ? ' bad' : '');
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => { els.toast.className = ''; }, 2600);
}

/* ---------------- rendering ---------------- */
function drawPanelFrame(panel) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  roundRect(panel.x - 4, panel.y - 4, PANEL_W + 8, PANEL_H + 8, 16); ctx.fill();
  ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 5;
  roundRect(panel.x - 4, panel.y - 4, PANEL_W + 8, PANEL_H + 8, 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,190,.8)'; ctx.lineWidth = 1.6;
  roundRect(panel.x + 2, panel.y + 2, PANEL_W - 4, PANEL_H - 4, 12); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffd968';
  ctx.font = 'bold 25px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(panel.label, panel.x + PANEL_W / 2, 28);
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFoundRing(x, y, r, now) {
  const pulse = 1 + Math.sin(now / 320) * 0.045;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(10,60,25,.85)'; ctx.lineWidth = 11; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = '#d9ffe4'; ctx.lineWidth = 2.4;
  ctx.setLineDash([10, 8]); ctx.stroke();
  ctx.setLineDash([]);
  // little check badge at the top of the ring
  ctx.beginPath(); ctx.arc(x, y - r * pulse, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#16a34a'; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 6, y - r * pulse);
  ctx.lineTo(x - 1.5, y - r * pulse + 5);
  ctx.lineTo(x + 7, y - r * pulse - 5);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}

function drawHintGlow(x, y, r, now) {
  const t = (Math.sin(now / 160) + 1) / 2;
  ctx.save();
  const grad = ctx.createRadialGradient(x, y, 4, x, y, r * 1.7);
  grad.addColorStop(0, 'rgba(253,224,71,' + (0.35 + t * 0.3) + ')');
  grad.addColorStop(1, 'rgba(253,224,71,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * (0.9 + t * 0.18), 0, Math.PI * 2);
  ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5;
  ctx.setLineDash([12, 9]); ctx.stroke();
  ctx.restore();
}

function drawMagnifier(panel) {
  const m = state.magnifier;
  const x = panel.x + m.x, y = panel.y + m.y;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = '#ffd968'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 21, y + 21); ctx.lineTo(x + 42, y + 42); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y);
  ctx.moveTo(x, y - 11); ctx.lineTo(x, y + 11);
  ctx.stroke();
  ctx.restore();
}

function render(now) {
  // backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, '#241a4d'); bg.addColorStop(1, '#171036');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
  // wallpaper diamonds
  ctx.fillStyle = 'rgba(255,217,104,.07)';
  for (let x = 24; x < canvas.width; x += 48) {
    for (let y = 18; y < canvas.height; y += 48) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -4, 8, 8); ctx.restore();
    }
  }

  const g = gallery();
  PANELS.forEach((panel, side) => {
    drawPanelFrame(panel);
    ctx.save();
    roundRect(panel.x, panel.y, PANEL_W, PANEL_H, 12); ctx.clip();
    ctx.translate(panel.x, panel.y);
    // side 0 = original (no alt branches), side 1 = the copy (all 7)
    g.draw(ctx, (i) => side === 1);
    ctx.restore();

    // hint glow under the rings
    if (state.hintGlow && now < state.hintGlow.until) {
      const d = g.diffs[state.hintGlow.diffIndex];
      drawHintGlow(panel.x + d.x, panel.y + d.y, d.r, now);
    }
    // found rings on BOTH pictures
    for (const i of state.found) {
      const d = g.diffs[i];
      drawFoundRing(panel.x + d.x, panel.y + d.y, d.r, now);
    }
    // wrong-click X marks
    for (const mark of state.marks) {
      if (mark.side !== side || now > mark.until) continue;
      const x = panel.x + mark.x, y = panel.y + mark.y, s = 17;
      ctx.save();
      ctx.strokeStyle = 'rgba(60,0,0,.7)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s);
      ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s);
      ctx.stroke();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s);
      ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s);
      ctx.stroke();
      ctx.restore();
    }
    if (state.magnifier.visible && state.magnifier.side === side) drawMagnifier(panel);
  });

  // sparkle particles
  for (const p of state.particles) {
    const life = (p.until - now) / 650;
    if (life <= 0) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, life));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * life + 1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  if (state.paused && !state.over) {
    ctx.fillStyle = 'rgba(10,6,28,.66)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffd968';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('⏸  Paused', canvas.width / 2, canvas.height / 2 - 24);
    ctx.fillStyle = '#efe9ff';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('The prankster waits… press P to keep hunting.', canvas.width / 2, canvas.height / 2 + 30);
  }
}

/* ---------------- game flow ---------------- */
function startGallery(index, keepScore) {
  state.galleryIndex = index;
  state.found = new Set();
  state.combo = 0;
  state.wrongs = 0;
  state.timeLeft = gallery().seconds;
  state.paused = false;
  state.over = false;
  state.hintGlow = null;
  state.marks = [];
  state.particles = [];
  if (!keepScore) state.score = 0;
  state.galleryStartScore = state.score;
  els.overlay.className = '';
  updateHud();
}

function starsForGallery() {
  let stars = 1;
  if (state.timeLeft >= 18) stars = 2;
  if (state.timeLeft >= 38 && state.wrongs <= 2) stars = 3;
  return stars;
}

function showOverlay(html) {
  els.overlayCard.innerHTML = html;
  els.overlay.className = 'show';
  state.over = true;
  const btn = els.overlayCard.querySelector('button');
  if (btn) btn.focus();
}

function galleryCleared() {
  const stars = starsForGallery();
  state.stars[state.galleryIndex] = stars;
  const timeBonus = Math.round(state.timeLeft) * 5;
  state.score += timeBonus;
  updateHud();
  const last = state.galleryIndex === window.MM.GALLERIES.length - 1;
  if (last) { museumCleared(); return; }
  window.MuseumAudio.galleryClear();
  showOverlay(
    '<h2>✨ ' + gallery().name + ' restored!</h2>' +
    '<div class="stars">' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + '</div>' +
    '<p>All 7 swaps found with ' + Math.ceil(state.timeLeft) + 's to spare.<br>' +
    'Time bonus <b>+' + timeBonus + '</b> · Score <b>' + state.score + '</b></p>' +
    '<p>The next gallery is already on the wall…</p>' +
    '<button type="button" id="nextBtn">Next gallery →</button>'
  );
  document.getElementById('nextBtn').addEventListener('click', () => {
    window.MuseumAudio.click();
    startGallery(state.galleryIndex + 1, true);
    showToast('Gallery ' + (state.galleryIndex + 1) + ': ' + gallery().name + ' — 7 swaps hide here!');
  });
}

function museumCleared() {
  window.MuseumAudio.museumClear();
  const totalStars = state.stars.reduce((a, b) => a + (b || 0), 0);
  showOverlay(
    '<h2>🏆 The museum is restored!</h2>' +
    '<div class="stars">' + '★'.repeat(Math.min(12, totalStars)) + '</div>' +
    '<p>Every gallery is back the way it should be —<br>the midnight prankster has been foiled.</p>' +
    '<p class="big">Final score: ' + state.score + '</p>' +
    '<p>' + totalStars + ' of 12 stars · ' + state.hintsLeft + ' hint lantern' +
    (state.hintsLeft === 1 ? '' : 's') + ' left glowing</p>' +
    '<button type="button" id="againBtn">↻ Play again</button>'
  );
  document.getElementById('againBtn').addEventListener('click', () => {
    window.MuseumAudio.click();
    state.hintsLeft = TOTAL_HINTS;
    state.stars = [];
    startGallery(0, false);
    showToast('A new night, a new prankster. 7 swaps hide in the Dinosaur Hall!');
  });
}

function timeUp() {
  window.MuseumAudio.timeUp();
  showOverlay(
    '<h2>🌅 Dawn breaks!</h2>' +
    '<p>The museum opens in a minute and ' + remaining() + ' swap' +
    (remaining() === 1 ? ' is' : 's are') + ' still hiding in the ' + gallery().name + '.</p>' +
    '<p>Rewind the night and try this gallery again —<br>your score rolls back to ' +
    state.galleryStartScore + '.</p>' +
    '<button type="button" id="retryBtn">↻ Retry ' + gallery().name + '</button>'
  );
  document.getElementById('retryBtn').addEventListener('click', () => {
    window.MuseumAudio.click();
    state.score = state.galleryStartScore;
    startGallery(state.galleryIndex, true);
    showToast('Back to midnight. 7 swaps, ' + gallery().seconds + ' seconds — go!');
  });
}

function burst(panel, d) {
  const colors = ['#4ade80', '#fde047', '#7dd3fc', '#f9a8d4', '#ffffff'];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    state.particles.push({
      x: panel.x + d.x + Math.cos(a) * d.r * 0.7,
      y: panel.y + d.y + Math.sin(a) * d.r * 0.7,
      r: 3 + (i % 4),
      color: colors[i % colors.length],
      until: performance.now() + 650,
    });
  }
}

function pick(side, px, py) {
  if (state.paused || state.over) return;
  window.MuseumAudio.unlock();
  const g = gallery();
  // nearest difference wins if rings overlap
  let best = -1, bestDist = Infinity;
  g.diffs.forEach((d, i) => {
    const dist = Math.hypot(px - d.x, py - d.y);
    if (dist <= d.r + 6 && dist < bestDist) { best = i; bestDist = dist; }
  });

  if (best >= 0 && state.found.has(best)) {
    window.MuseumAudio.already();
    showToast('Already found that one — ' + remaining() + ' to go!');
    return;
  }
  if (best >= 0) {
    const points = comboPoints();
    state.found.add(best);
    state.score += points;
    state.combo += 1;
    if (state.hintGlow && state.hintGlow.diffIndex === best) state.hintGlow = null;
    burst(PANELS[0], g.diffs[best]);
    burst(PANELS[1], g.diffs[best]);
    window.MuseumAudio.found(state.combo);
    updateHud();
    if (remaining() === 0) { galleryCleared(); return; }
    showToast('✓ +' + points + ' — ' + g.diffs[best].label + ' ' + remaining() + ' remain!');
    return;
  }
  // a genuine miss
  state.combo = 0;
  state.wrongs += 1;
  state.timeLeft = Math.max(0, state.timeLeft - WRONG_PENALTY);
  state.marks.push({ side: side, x: px, y: py, until: performance.now() + 900 });
  window.MuseumAudio.wrong();
  updateHud();
  showToast('✗ Nothing changed there! −' + WRONG_PENALTY + 's, combo broken.', true);
  if (state.timeLeft <= 0) timeUp();
}

function useHint() {
  if (state.paused || state.over) return;
  window.MuseumAudio.unlock();
  if (state.hintsLeft <= 0) {
    showToast('No hint lanterns left — trust your eyes!', true);
    return;
  }
  const unfound = gallery().diffs
    .map((d, i) => i)
    .filter((i) => !state.found.has(i));
  if (unfound.length === 0) return;
  const pickIndex = unfound[Math.floor(Math.random() * unfound.length)];
  state.hintsLeft -= 1;
  state.timeLeft = Math.max(0, state.timeLeft - HINT_PENALTY);
  state.hintGlow = { diffIndex: pickIndex, until: performance.now() + 3200 };
  window.MuseumAudio.hint();
  updateHud();
  showToast('🏮 The lantern glows near a swap… (−' + HINT_PENALTY + 's)');
  if (state.timeLeft <= 0) timeUp();
}

function togglePause() {
  if (state.over) return;
  state.paused = !state.paused;
  window.MuseumAudio.click();
  updateHud();
}

function restartGallery() {
  if (state.over && state.galleryIndex === window.MM.GALLERIES.length - 1 &&
      state.found.size === gallery().diffs.length) return;
  state.score = state.galleryStartScore;
  startGallery(state.galleryIndex, true);
  showToast(gallery().name + ' reset — 7 swaps, fresh eyes!');
}

/* ---------------- input ---------------- */
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  for (let side = 0; side < PANELS.length; side++) {
    const panel = PANELS[side];
    const px = p.x - panel.x, py = p.y - panel.y;
    if (px >= 0 && px <= PANEL_W && py >= 0 && py <= PANEL_H) {
      state.magnifier = { side: side, x: px, y: py, visible: false };
      pick(side, px, py);
      return;
    }
  }
});

els.hintBtn.addEventListener('click', useHint);
els.pauseBtn.addEventListener('click', togglePause);

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') { useHint(); return; }
  if (key === 'p') { togglePause(); return; }
  if (key === 'r') { restartGallery(); return; }
  if (key === 'm') {
    const muted = window.MuseumAudio.toggleMute();
    showToast(muted ? '🔇 Sound off' : '🔊 Sound on');
    return;
  }
  const step = event.shiftKey ? 42 : 18;
  const m = state.magnifier;
  if (key === 'arrowleft' || key === 'arrowright' ||
      key === 'arrowup' || key === 'arrowdown') {
    event.preventDefault();
    m.visible = true;
    if (key === 'arrowleft') {
      m.x -= step;
      if (m.x < 0 && m.side === 1) { m.side = 0; m.x = PANEL_W + m.x; }
    }
    if (key === 'arrowright') {
      m.x += step;
      if (m.x > PANEL_W && m.side === 0) { m.side = 1; m.x = m.x - PANEL_W; }
    }
    if (key === 'arrowup') m.y -= step;
    if (key === 'arrowdown') m.y += step;
    m.x = Math.max(0, Math.min(PANEL_W, m.x));
    m.y = Math.max(0, Math.min(PANEL_H, m.y));
    return;
  }
  if (key === 'enter' || key === ' ') {
    if (state.over) return;               // let the overlay button take it
    event.preventDefault();
    m.visible = true;
    pick(m.side, m.x, m.y);
  }
});

/* ---------------- screenshot modes (deterministic) ---------------- */
// ?shot=dino|ocean|space|garden — that gallery with 3 swaps already ringed,
// 4 still hiding, counter mid-hunt. ?shot=win — the final score screen.
function applyShotMode() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return false;
  const index = window.MM.GALLERIES.findIndex((g) => g.id === shot);
  state.frozen = true;
  if (shot === 'win') {
    state.galleryIndex = 3;
    state.found = new Set([0, 1, 2, 3, 4, 5, 6]);
    state.stars = [3, 3, 2, 3];
    state.score = 3425;
    state.hintsLeft = 1;
    state.timeLeft = 41;
    state.combo = 7;
    updateHud();
    museumCleared();
    return true;
  }
  if (index < 0) return false;
  state.galleryIndex = index;
  state.found = new Set([0, 1, 2]);
  state.score = 850 + index * 725;
  state.combo = 3;
  state.hintsLeft = 2;
  state.timeLeft = 63;
  state.galleryStartScore = state.score;
  updateHud();
  showToast('✓ ' + gallery().diffs[2].label + ' 4 remain!');
  return true;
}

/* ---------------- main loop ---------------- */
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!state.paused && !state.over && !state.frozen) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      updateHud();
      timeUp();
    } else if (Math.floor(state.timeLeft * 4) !== Math.floor((state.timeLeft + dt) * 4)) {
      updateHud();                        // refresh the bar ~4×/second
    }
  }
  state.particles = state.particles.filter((p) => p.until > now);
  state.marks = state.marks.filter((m) => m.until > now);
  render(now);
  window.requestAnimationFrame(frame);
}

startGallery(0, false);
if (!applyShotMode()) {
  // First thing the player reads: the hook, and exactly what to do.
  showToast('☾ The prankster struck at midnight — click 7 swaps before dawn!');
}
window.requestAnimationFrame(frame);
