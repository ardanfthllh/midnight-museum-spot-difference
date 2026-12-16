// scenes.js — the four galleries of The Midnight Museum.
//
// Every gallery is drawn by ONE function into a 600x480 panel. The left
// picture calls it with alt(i) === false for all i; the right picture calls
// it with alt(i) === true, and each of the 7 numbered branches changes
// exactly one detail. So the two pictures can never drift apart anywhere
// except the 7 intended differences listed in `diffs` (panel coordinates).
'use strict';

/* ---------- tiny canvas helpers (shared by all galleries) ---------- */
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, fill, rot) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function tri(c, x1, y1, x2, y2, x3, y3, fill) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, color, width) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.stroke();
}
function txt(c, s, x, y, size, color, align, font) {
  c.fillStyle = color;
  c.font = 'bold ' + size + 'px ' + (font || '"Trebuchet MS", Verdana, sans-serif');
  c.textAlign = align || 'center';
  c.textBaseline = 'middle';
  c.fillText(s, x, y);
}
function star(c, x, y, r, fill, rot) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (rot || -Math.PI / 2) + i * Math.PI / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
}
function vgrad(c, x, y, w, h, top, bottom) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function banner(c, s, x, y, w, bg, fg) {
  c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, x + 3, y + 4, w, 44, 10); c.fill();
  c.fillStyle = bg; rr(c, x, y, w, 44, 10); c.fill();
  c.strokeStyle = fg; c.lineWidth = 3; rr(c, x + 4, y + 4, w - 8, 36, 7); c.stroke();
  txt(c, s, x + w / 2, y + 23, 27, fg, 'center', 'Georgia, serif');
}
function clockFace(c, x, y, r, hourAngle, minAngle) {
  circ(c, x, y, r + 5, '#7c4a12');
  circ(c, x, y, r, '#fff8e6');
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    circ(c, x + Math.sin(a) * (r - 7), y - Math.cos(a) * (r - 7), i % 3 === 0 ? 3.4 : 2, '#5b4326');
  }
  line(c, x, y, x + Math.sin(hourAngle) * r * 0.52, y - Math.cos(hourAngle) * r * 0.52, '#33241a', 6);
  line(c, x, y, x + Math.sin(minAngle) * r * 0.78, y - Math.cos(minAngle) * r * 0.78, '#b91c1c', 4);
  circ(c, x, y, 5, '#33241a');
}
function plaque(c, s, x, y, w) {
  c.fillStyle = '#5b4326'; rr(c, x, y, w, 34, 6); c.fill();
  c.fillStyle = '#f5d98b'; rr(c, x + 3, y + 3, w - 6, 28, 4); c.fill();
  txt(c, s, x + w / 2, y + 18, 19, '#4a3208');
}
function plantPot(c, x, y, flowerColor) {
  tri(c, x - 26, y, x + 26, y, x + 17, y + 42, '#b45309');
  c.fillStyle = '#92400e'; c.fillRect(x - 29, y - 8, 58, 12);
  for (let i = -2; i <= 2; i++) {
    line(c, x, y - 6, x + i * 17, y - 44 - (2 - Math.abs(i)) * 9, '#15803d', 6);
    circ(c, x + i * 17, y - 48 - (2 - Math.abs(i)) * 9, 9, flowerColor);
    circ(c, x + i * 17, y - 48 - (2 - Math.abs(i)) * 9, 3.6, '#fff7cc');
  }
}
function spotlights(c, xs) {
  for (const x of xs) {
    const g = c.createLinearGradient(0, 0, 0, 300);
    g.addColorStop(0, 'rgba(255,240,170,.30)');
    g.addColorStop(1, 'rgba(255,240,170,0)');
    c.fillStyle = g;
    tri(c, x - 9, 0, x + 9, 0, x + 78, 300, null); c.fill();
    tri(c, x - 9, 0, x + 9, 0, x - 78, 300, null); c.fill();
    c.fillStyle = '#1f2937'; rr(c, x - 13, 0, 26, 17, 4); c.fill();
    circ(c, x, 19, 6, '#fde68a');
  }
}

/* ================= Gallery 1 · Dinosaur Hall ================= */
function drawDinoHall(c, alt) {
  vgrad(c, 0, 0, 600, 480, '#0f766e', '#134e4a');
  // arched windows with night sky
  for (const wx of [52, 452]) {
    c.fillStyle = '#f5d98b'; rr(c, wx, 58, 96, 168, 46); c.fill();
    c.fillStyle = '#172554'; rr(c, wx + 7, 65, 82, 154, 40); c.fill();
    circ(c, wx + 66, 96, 15, '#fef9c3');
    circ(c, wx + 58, 90, 13, '#172554');
    star(c, wx + 26, 92, 7, '#fff'); star(c, wx + 40, 140, 5, '#fde68a');
    star(c, wx + 68, 168, 6, '#fff'); star(c, wx + 24, 196, 5, '#bae6fd');
    line(c, wx + 48, 65, wx + 48, 219, '#f5d98b', 5);
    line(c, wx + 7, 145, wx + 89, 145, '#f5d98b', 5);
  }
  banner(c, '🦖 DINOSAUR HALL', 168, 16, 264, '#78350f', '#fde68a');
  spotlights(c, [190, 410]);
  // floor
  vgrad(c, 0, 392, 600, 88, '#a16207', '#713f12');
  for (let i = 0; i < 8; i++) line(c, i * 86 - 30, 480, i * 86 + 40, 392, 'rgba(0,0,0,.18)', 4);
  ell(c, 300, 448, 270, 26, 'rgba(0,0,0,.20)');

  // --- long-neck dinosaur (right) ---
  const longColor = alt(3) ? '#f97316' : '#8b5cf6';       // diff 4: colour flip
  const longDark = alt(3) ? '#c2410c' : '#6d28d9';
  line(c, 452, 318, 540, 352, longColor, 30);              // tail
  ell(c, 438, 322, 82, 52, longColor);                     // body
  c.beginPath(); c.moveTo(486, 300);
  c.quadraticCurveTo(528, 210, 500, 138);
  c.strokeStyle = longColor; c.lineWidth = 34; c.lineCap = 'round'; c.stroke();
  ell(c, 498, 128, 30, 21, longColor);                     // head
  circ(c, 508, 120, 5.5, '#1f2937'); circ(c, 510, 118, 2, '#fff');
  c.beginPath(); c.arc(512, 134, 9, 0.15, 1.5);
  c.strokeStyle = longDark; c.lineWidth = 3.5; c.stroke();
  for (const lx of [392, 432, 472]) {                      // legs
    c.fillStyle = longDark; rr(c, lx - 13, 352, 27, 62, 10); c.fill();
    ell(c, lx + 2, 416, 19, 8, longDark);
  }
  for (const [sx, sy, sr] of [[410, 300, 13], [452, 332, 16], [478, 292, 10], [425, 345, 9]]) {
    circ(c, sx, sy, sr, 'rgba(255,255,255,.35)');
  }
  tri(c, 470, 276, 486, 244, 496, 280, longDark);          // back plates
  tri(c, 430, 272, 446, 240, 456, 276, longDark);
  tri(c, 392, 282, 406, 252, 418, 286, longDark);

  // --- T. rex (left / centre) ---
  line(c, 168, 330, 58, 388, '#16a34a', 34);               // tail
  ell(c, 212, 318, 86, 64, '#22c55e', -0.25);              // body
  ell(c, 232, 342, 52, 40, '#bbf7d0', -0.25);              // belly
  for (const lx of [196, 252]) {                           // legs
    c.fillStyle = '#16a34a'; rr(c, lx - 16, 356, 34, 58, 12); c.fill();
    ell(c, lx + 8, 416, 26, 10, '#15803d');
    tri(c, lx + 26, 408, lx + 40, 416, lx + 24, 420, '#fef9c3');
  }
  line(c, 282, 322, 312, 348, '#16a34a', 15);              // tiny arm
  // thick neck joining head to body (no floating heads in this museum)
  c.beginPath();
  c.moveTo(238, 210); c.lineTo(300, 226); c.lineTo(292, 330); c.lineTo(218, 316);
  c.closePath(); c.fillStyle = '#22c55e'; c.fill();
  ell(c, 258, 292, 34, 44, '#bbf7d0', 0.2);
  tri(c, 310, 346, 326, 354, 308, 360, '#fef9c3');
  // head
  c.fillStyle = '#22c55e'; rr(c, 238, 168, 118, 74, 30); c.fill();
  c.fillStyle = '#16a34a'; rr(c, 268, 228, 92, 30, 14); c.fill();   // jaw
  c.fillStyle = '#7f1d1d'; rr(c, 286, 222, 66, 16, 8); c.fill();    // mouth
  for (let i = 0; i < 6; i++) tri(c, 292 + i * 11, 222, 298 + i * 11, 222, 295 + i * 11, 236, '#fff');
  for (let i = 0; i < 5; i++) tri(c, 298 + i * 11, 240, 304 + i * 11, 240, 301 + i * 11, 228, '#fff');
  circ(c, 352, 196, 5, '#14532d');                          // nostril
  circ(c, 282, 196, 13, '#fff'); circ(c, 286, 197, 6.5, '#1f2937'); circ(c, 288, 194, 2.4, '#fff');
  line(c, 262, 176, 300, 184, '#15803d', 8);                // brow
  for (const [sx, sy] of [[176, 282], [206, 262], [150, 312]]) circ(c, sx, sy, 11, 'rgba(20,83,45,.45)');
  tri(c, 196, 256, 214, 222, 230, 258, '#15803d');          // back spikes
  tri(c, 158, 282, 172, 250, 190, 284, '#15803d');
  if (!alt(0)) {                                            // diff 1: party hat
    tri(c, 252, 172, 292, 172, 272, 104, '#ec4899');
    tri(c, 262, 140, 282, 140, 272, 104, '#facc15');
    circ(c, 272, 100, 11, '#38bdf8');
    star(c, 272, 156, 8, '#fff');
  }

  // pterodactyl hanging from the ceiling (diff 6: extra one appears)
  function ptero(x, y, s, col) {
    tri(c, x, y, x - 52 * s, y - 20 * s, x - 14 * s, y + 8 * s, col);
    tri(c, x, y, x + 52 * s, y - 20 * s, x + 14 * s, y + 8 * s, col);
    ell(c, x, y + 4 * s, 12 * s, 8 * s, col);
    tri(c, x + 8 * s, y - 2 * s, x + 34 * s, y + 2 * s, x + 8 * s, y + 7 * s, '#f59e0b');
    circ(c, x + 6 * s, y, 2.6 * s, '#111827');
  }
  line(c, 392, 60, 392, 92, 'rgba(255,255,255,.5)', 2);
  ptero(392, 100, 1, '#f59e0b');
  if (alt(5)) { line(c, 120, 60, 120, 84, 'rgba(255,255,255,.5)', 2); ptero(120, 92, 0.8, '#38bdf8'); }

  // wall clock (diff 2: the time changed)
  clockFace(c, 178, 108, 27, alt(1) ? 5.6 : 0.5, alt(1) ? 2.4 : 5.9);

  // egg nest (diff 5: one egg gone)
  ell(c, 96, 438, 56, 20, '#92400e');
  ell(c, 96, 430, 50, 16, '#b45309');
  const eggs = alt(4) ? [[74, 418], [118, 418]] : [[66, 420], [96, 410], [126, 420]];
  for (const [ex, ey] of eggs) {
    ell(c, ex, ey, 17, 22, '#fef3c7');
    circ(c, ex - 5, ey - 6, 4, '#f59e0b'); circ(c, ex + 6, ey + 4, 3.4, '#f59e0b');
  }
  // plaque (diff 3: the year changed)
  plaque(c, alt(2) ? 'EST. 1824' : 'EST. 1924', 196, 432, 118);
  // flower pot (diff 7: flower colour)
  plantPot(c, 548, 424, alt(6) ? '#38bdf8' : '#ef4444');
  // fossil footprints on the floor
  for (const [fx, fy] of [[356, 452], [404, 438], [452, 454]]) {
    ell(c, fx, fy, 13, 7, 'rgba(0,0,0,.28)');
    circ(c, fx - 10, fy - 8, 4.5, 'rgba(0,0,0,.28)');
    circ(c, fx, fy - 11, 4.5, 'rgba(0,0,0,.28)');
    circ(c, fx + 10, fy - 8, 4.5, 'rgba(0,0,0,.28)');
  }
}

/* ================= Gallery 2 · Ocean Room ================= */
function drawOceanRoom(c, alt) {
  vgrad(c, 0, 0, 600, 480, '#0369a1', '#082f49');
  // light rays + bubbles
  for (const x of [110, 300, 490]) {
    c.fillStyle = 'rgba(186,230,253,.13)';
    tri(c, x - 26, 0, x + 26, 0, x + 90, 480, null); c.fill();
    tri(c, x - 26, 0, x + 26, 0, x - 90, 480, null); c.fill();
  }
  for (let i = 0; i < 26; i++) {
    const bx = (i * 137) % 590 + 5, by = (i * 89) % 430 + 20;
    c.beginPath(); c.arc(bx, by, 3 + (i % 4) * 2, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(224,242,254,.55)'; c.lineWidth = 2; c.stroke();
  }
  banner(c, '🐙 OCEAN ROOM', 182, 16, 236, '#164e63', '#a5f3fc');
  // sandy floor
  vgrad(c, 0, 418, 600, 62, '#fde68a', '#d97706');
  for (let i = 0; i < 14; i++) ell(c, 24 + i * 44, 446 + (i % 3) * 10, 15, 5, 'rgba(146,64,14,.35)');

  // --- big whale (centre) ---
  ell(c, 292, 238, 168, 84, '#2563eb');
  ell(c, 300, 278, 140, 48, alt(0) ? '#fda4af' : '#dbeafe');   // diff 1: belly colour
  tri(c, 440, 218, 512, 160, 500, 238, '#1d4ed8');              // tail fluke
  tri(c, 440, 252, 512, 312, 498, 236, '#1d4ed8');
  tri(c, 268, 306, 318, 362, 356, 302, '#1e40af');              // flipper
  circ(c, 196, 222, 11, '#fff'); circ(c, 192, 223, 6, '#111827'); circ(c, 190, 220, 2.2, '#fff');
  c.beginPath(); c.arc(176, 252, 34, 0.25, 1.7);
  c.strokeStyle = '#172554'; c.lineWidth = 5; c.stroke();
  circ(c, 168, 246, 10, 'rgba(244,114,182,.65)');               // cheek
  for (const [sx, sy] of [[330, 196], [382, 222], [292, 182]]) circ(c, sx, sy, 9, 'rgba(255,255,255,.30)');
  // water spout
  for (const dx of [-26, 0, 26]) {
    c.beginPath(); c.moveTo(262, 158);
    c.quadraticCurveTo(262 + dx, 104, 262 + dx * 1.7, 128);
    c.strokeStyle = '#bae6fd'; c.lineWidth = 7; c.lineCap = 'round'; c.stroke();
    circ(c, 262 + dx * 1.7, 126, 7, '#e0f2fe');
  }

  // --- turtle (lower left) ---
  ell(c, 118, 348, 62, 42, '#16a34a');
  ell(c, 118, 342, 50, 33, '#15803d');
  circ(c, 186, 338, 19, '#4ade80');
  circ(c, 192, 332, 4.5, '#111827');
  c.beginPath(); c.arc(190, 344, 8, 0.2, 1.6); c.strokeStyle = '#14532d'; c.lineWidth = 3; c.stroke();
  ell(c, 74, 382, 24, 11, '#4ade80', 0.5);
  ell(c, 152, 386, 24, 11, '#4ade80', -0.4);
  if (!alt(1)) star(c, 118, 340, 21, '#facc15');                 // diff 2: shell star gone
  else { circ(c, 100, 330, 9, '#166534'); circ(c, 140, 352, 9, '#166534'); circ(c, 118, 322, 7, '#166534'); }

  // --- fish school (top left); diff 3: lead fish colour ---
  function fish(x, y, s, col, flip) {
    const d = flip ? -1 : 1;
    ell(c, x, y, 26 * s, 15 * s, col);
    tri(c, x - 24 * s * d, y, x - 44 * s * d, y - 15 * s, x - 44 * s * d, y + 15 * s, col);
    circ(c, x + 14 * s * d, y - 3 * s, 4 * s, '#111827');
    c.beginPath(); c.arc(x + 2 * s, y, 12 * s, -1.1, 1.1);
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 3 * s; c.stroke();
  }
  fish(96, 118, 1.15, alt(2) ? '#facc15' : '#ef4444', false);
  fish(168, 86, 0.85, '#fb923c', false);
  fish(58, 176, 0.8, '#f472b6', false);
  fish(150, 162, 0.7, '#a78bfa', false);
  fish(516, 356, 0.9, '#34d399', true);
  fish(452, 392, 0.7, '#facc15', true);

  // --- jellyfish (top right); diff 4: an extra one drifts in ---
  function jelly(x, y, col) {
    c.beginPath(); c.arc(x, y, 27, Math.PI, 0); c.closePath();
    c.fillStyle = col; c.fill();
    circ(c, x - 9, y - 12, 4, '#111827'); circ(c, x + 9, y - 12, 4, '#111827');
    c.beginPath(); c.arc(x, y - 6, 7, 0.2, Math.PI - 0.2);
    c.strokeStyle = '#111827'; c.lineWidth = 2.6; c.stroke();
    for (let i = -2; i <= 2; i++) {
      c.beginPath(); c.moveTo(x + i * 11, y + 2);
      c.quadraticCurveTo(x + i * 11 + 8, y + 22, x + i * 11 - 4, y + 44);
      c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
    }
  }
  jelly(508, 116, 'rgba(244,114,182,.92)');
  if (alt(3)) jelly(428, 92, 'rgba(167,139,250,.92)');

  // --- treasure chest (lower right); diff 5: lid open vs shut ---
  const chestX = 470, chestY = 418;
  if (alt(4)) {
    c.save(); c.translate(chestX, chestY - 34); c.rotate(-0.85);
    c.fillStyle = '#92400e'; rr(c, -52, -30, 104, 32, 14); c.fill();
    c.fillStyle = '#b45309'; c.fillRect(-52, -8, 104, 8);
    c.restore();
    for (let i = 0; i < 9; i++) circ(c, chestX - 40 + i * 10, chestY - 36 - (i % 3) * 6, 8, '#facc15');
    star(c, chestX, chestY - 52, 11, '#fde047');
  } else {
    c.fillStyle = '#92400e'; rr(c, chestX - 52, chestY - 64, 104, 34, 16); c.fill();
    c.fillStyle = '#b45309'; c.fillRect(chestX - 52, chestY - 40, 104, 9);
  }
  c.fillStyle = '#78350f'; rr(c, chestX - 52, chestY - 32, 104, 46, 6); c.fill();
  c.fillStyle = '#f59e0b'; c.fillRect(chestX - 8, chestY - 32, 16, 46);
  circ(c, chestX, chestY - 14, 11, '#facc15');
  circ(c, chestX, chestY - 14, 4.5, '#78350f');
  for (const gx of [-38, 34]) { circ(c, chestX + gx, chestY + 22, 8, '#facc15'); }

  // --- anchor (diff 6: it vanishes) ---
  if (!alt(5)) {
    const ax = 330, ay = 396;
    line(c, ax, ay - 42, ax, ay + 26, '#475569', 9);
    line(c, ax - 26, ay - 26, ax + 26, ay - 26, '#475569', 8);
    c.beginPath(); c.arc(ax, ay - 2, 34, 0.25 * Math.PI, 0.75 * Math.PI);
    c.strokeStyle = '#475569'; c.lineWidth = 9; c.stroke();
    tri(c, ax - 40, ay + 8, ax - 18, ay + 22, ax - 44, ay + 30, '#475569');
    tri(c, ax + 40, ay + 8, ax + 18, ay + 22, ax + 44, ay + 30, '#475569');
    c.beginPath(); c.arc(ax, ay - 54, 11, 0, Math.PI * 2);
    c.strokeStyle = '#64748b'; c.lineWidth = 6; c.stroke();
  }
  // coral + seaweed + starfish
  function coral(x, y, col) {
    for (let i = -2; i <= 2; i++) {
      line(c, x, y, x + i * 13, y - 34 - (2 - Math.abs(i)) * 10, col, 9);
      circ(c, x + i * 13, y - 36 - (2 - Math.abs(i)) * 10, 7, col);
    }
  }
  coral(52, 452, '#fb7185'); coral(238, 458, '#f97316'); coral(566, 452, '#c084fc');
  for (const wx of [210, 392, 548]) {
    c.beginPath(); c.moveTo(wx, 470);
    c.quadraticCurveTo(wx - 14, 420, wx + 6, 386);
    c.strokeStyle = '#16a34a'; c.lineWidth = 8; c.lineCap = 'round'; c.stroke();
  }
  star(c, 150, 448, 17, '#fb923c', 0.4);
  star(c, 420, 456, 13, '#f472b6', -0.3);
  // depth plaque (diff 7: the number changed)
  plaque(c, alt(6) ? 'DEPTH 90 m' : 'DEPTH 40 m', 36, 250, 132);
}

/* ================= Gallery 3 · Space Wing ================= */
function drawSpaceWing(c, alt) {
  vgrad(c, 0, 0, 600, 480, '#1e1b4b', '#0b0620');
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173) % 596 + 2, sy = (i * 97) % 400 + 6;
    if (i % 9 === 0) star(c, sx, sy, 6, '#fde68a');
    else circ(c, sx, sy, 1.6 + (i % 3), 'rgba(255,255,255,.85)');
  }
  banner(c, '🚀 SPACE WING', 188, 16, 224, '#312e81', '#c7d2fe');
  // moon surface
  vgrad(c, 0, 414, 600, 66, '#cbd5e1', '#64748b');
  for (const [cx, cy, cr] of [[70, 446, 26], [250, 462, 18], [470, 448, 30], [560, 466, 15]]) {
    ell(c, cx, cy, cr, cr * 0.34, 'rgba(71,85,105,.55)');
    ell(c, cx, cy - 3, cr * 0.8, cr * 0.26, 'rgba(226,232,240,.7)');
  }

  // --- ringed planet (top right); diff 2: rings vanish ---
  circ(c, 500, 128, 46, alt(1) ? '#38bdf8' : '#f59e0b');
  c.save(); c.beginPath(); c.arc(500, 128, 46, 0, Math.PI * 2); c.clip();
  c.fillStyle = 'rgba(255,255,255,.35)';
  c.fillRect(454, 104, 92, 13); c.fillRect(454, 132, 92, 10); c.fillRect(454, 152, 92, 8);
  circ(c, 482, 146, 10, 'rgba(185,28,28,.5)');
  c.restore();
  if (!alt(1)) {
    c.beginPath(); c.ellipse(500, 136, 82, 20, -0.32, 0, Math.PI * 2);
    c.strokeStyle = '#fde68a'; c.lineWidth = 11; c.stroke();
    c.beginPath(); c.ellipse(500, 136, 96, 24, -0.32, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(253,230,138,.45)'; c.lineWidth = 5; c.stroke();
  }
  circ(c, 408, 84, 17, '#a78bfa'); circ(c, 402, 78, 5, 'rgba(255,255,255,.5)');
  circ(c, 66, 210, 24, '#34d399'); circ(c, 58, 200, 7, 'rgba(255,255,255,.45)');

  // --- comet (diff 7: it streaks away / appears) ---
  if (!alt(6)) {
    for (let i = 0; i < 4; i++) {
      line(c, 118 - i * 4, 92 + i * 9, 196, 128 + i * 3, 'rgba(125,211,252,' + (0.75 - i * 0.16) + ')', 6 - i);
    }
    circ(c, 202, 134, 14, '#e0f2fe'); circ(c, 202, 134, 8, '#7dd3fc');
  }

  // --- rocket (centre); diff 1: nose + fins colour ---
  const nose = alt(0) ? '#14b8a6' : '#ef4444';
  tri(c, 252, 330, 196, 420, 258, 408, nose);                    // fins
  tri(c, 348, 330, 404, 420, 342, 408, nose);
  c.fillStyle = '#f1f5f9'; rr(c, 250, 176, 100, 238, 46); c.fill();
  c.beginPath(); c.moveTo(250, 206);
  c.quadraticCurveTo(300, 96, 350, 206); c.closePath();
  c.fillStyle = nose; c.fill();
  circ(c, 300, 140, 9, '#fff7cc');
  c.fillStyle = '#cbd5e1'; c.fillRect(250, 352, 100, 20);
  txt(c, 'MM-1', 300, 338, 24, '#334155');
  circ(c, 300, 248, 34, '#64748b');
  circ(c, 300, 248, 27, '#7dd3fc');
  circ(c, 290, 238, 9, 'rgba(255,255,255,.85)');
  circ(c, 300, 256, 12, '#fbbf24');                              // pilot face
  circ(c, 296, 253, 2.2, '#111827'); circ(c, 304, 253, 2.2, '#111827');
  c.beginPath(); c.arc(300, 258, 5, 0.2, Math.PI - 0.2);
  c.strokeStyle = '#92400e'; c.lineWidth = 2.2; c.stroke();
  // exhaust flames
  tri(c, 268, 414, 332, 414, 300, 472, '#f97316');
  tri(c, 282, 414, 318, 414, 300, 456, '#facc15');
  for (const [px, py, pr] of [[238, 452, 16], [362, 452, 16], [262, 468, 12], [340, 468, 12]]) {
    circ(c, px, py, pr, 'rgba(226,232,240,.85)');
  }

  // --- astronaut (left); diff 4: backpack colour ---
  const pack = alt(3) ? '#ec4899' : '#38bdf8';
  c.fillStyle = pack; rr(c, 96, 292, 34, 62, 10); c.fill();
  star(c, 113, 316, 10, '#fff');
  c.fillStyle = '#f8fafc'; rr(c, 122, 288, 56, 76, 20); c.fill();   // suit
  circ(c, 150, 262, 31, '#e2e8f0');                                  // helmet
  circ(c, 150, 264, 23, '#fbbf24');                                  // face
  circ(c, 142, 260, 3.4, '#111827'); circ(c, 158, 260, 3.4, '#111827');
  c.beginPath(); c.arc(150, 268, 8, 0.2, Math.PI - 0.2);
  c.strokeStyle = '#92400e'; c.lineWidth = 3; c.stroke();
  circ(c, 134, 272, 5, 'rgba(244,114,182,.7)'); circ(c, 166, 272, 5, 'rgba(244,114,182,.7)');
  line(c, 128, 306, 92, 262, '#f8fafc', 17);                         // waving arm
  circ(c, 90, 258, 11, '#e2e8f0');
  line(c, 174, 310, 204, 342, '#f8fafc', 17);
  circ(c, 208, 346, 11, '#e2e8f0');
  c.fillStyle = '#e2e8f0'; rr(c, 128, 360, 20, 48, 8); c.fill();     // legs
  rr(c, 154, 360, 20, 48, 8); c.fill();
  ell(c, 136, 412, 17, 8, '#ef4444'); ell(c, 166, 412, 17, 8, '#ef4444');
  circ(c, 150, 312, 8, '#ef4444'); circ(c, 150, 332, 8, '#22c55e');  // chest lights

  // --- flag on the moon (right); diff 3: flag colour ---
  line(c, 470, 322, 470, 428, '#94a3b8', 6);
  c.fillStyle = alt(2) ? '#22c55e' : '#ef4444';
  c.beginPath(); c.moveTo(470, 324);
  c.quadraticCurveTo(502, 312, 534, 326);
  c.quadraticCurveTo(502, 340, 470, 352); c.closePath(); c.fill();
  star(c, 498, 332, 10, '#fff');
  ell(c, 470, 430, 30, 8, 'rgba(71,85,105,.5)');

  // --- UFO (top left); diff 5: dome alien appears / vanishes ---
  ell(c, 108, 96, 58, 19, '#94a3b8');
  ell(c, 108, 88, 46, 15, '#cbd5e1');
  c.beginPath(); c.arc(108, 84, 27, Math.PI, 0); c.closePath();
  c.fillStyle = 'rgba(125,211,252,.75)'; c.fill();
  if (!alt(4)) {
    circ(c, 108, 68, 13, '#4ade80');
    ell(c, 102, 66, 4.5, 7, '#111827', -0.4); ell(c, 114, 66, 4.5, 7, '#111827', 0.4);
    line(c, 102, 52, 96, 40, '#4ade80', 3.5); line(c, 114, 52, 120, 40, '#4ade80', 3.5);
    circ(c, 96, 39, 4, '#facc15'); circ(c, 120, 39, 4, '#facc15');
  }
  for (let i = 0; i < 5; i++) circ(c, 66 + i * 21, 100, 5.5, i % 2 ? '#facc15' : '#f472b6');
  c.fillStyle = 'rgba(253,224,71,.20)';
  tri(c, 82, 112, 134, 112, 160, 196, null); c.fill();
  tri(c, 82, 112, 134, 112, 56, 196, null); c.fill();

  // control panel (diff 6: big button colour) + mission plaque
  c.fillStyle = '#334155'; rr(c, 36, 414, 118, 52, 10); c.fill();
  circ(c, 66, 440, 15, alt(5) ? '#22c55e' : '#ef4444');
  circ(c, 66, 440, 15, null);
  c.strokeStyle = '#e2e8f0'; c.lineWidth = 3;
  c.beginPath(); c.arc(66, 440, 15, 0, Math.PI * 2); c.stroke();
  circ(c, 102, 432, 8, '#facc15'); circ(c, 126, 432, 8, '#38bdf8');
  circ(c, 102, 454, 8, '#a78bfa'); circ(c, 126, 454, 8, '#f472b6');
  plaque(c, alt(6) && false ? '' : 'APOLLO 11', 452, 436, 118);
}

/* ================= Gallery 4 · Garden Court ================= */
function drawGardenCourt(c, alt) {
  vgrad(c, 0, 0, 600, 480, '#7dd3fc', '#e0f2fe');
  // rainbow (diff 7: it fades away)
  if (!alt(6)) {
    const bands = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a78bfa'];
    bands.forEach((col, i) => {
      c.beginPath(); c.arc(430, 330, 208 - i * 15, Math.PI, Math.PI * 1.72);
      c.strokeStyle = col; c.lineWidth = 14; c.stroke();
    });
  }
  // clouds
  function cloud(x, y, s) {
    ell(c, x, y, 44 * s, 22 * s, '#ffffff');
    ell(c, x - 30 * s, y + 6 * s, 30 * s, 17 * s, '#ffffff');
    ell(c, x + 32 * s, y + 6 * s, 32 * s, 18 * s, '#ffffff');
  }
  cloud(300, 66, 1); cloud(520, 110, 0.8); cloud(120, 150, 0.7);
  banner(c, '🌻 GARDEN COURT', 176, 16, 248, '#166534', '#fef9c3');
  // lawn
  vgrad(c, 0, 330, 600, 150, '#4ade80', '#16a34a');
  ell(c, 300, 470, 330, 42, 'rgba(20,83,45,.25)');
  // path to the fountain
  tri(c, 268, 480, 332, 480, 314, 392, '#fde68a');
  tri(c, 268, 480, 286, 392, 314, 392, '#fcd34d');

  // --- sun (top left); diff 1: sunglasses vanish ---
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    line(c, 84 + Math.cos(a) * 48, 92 + Math.sin(a) * 48,
            84 + Math.cos(a) * 64, 92 + Math.sin(a) * 64, '#f59e0b', 7);
  }
  circ(c, 84, 92, 46, '#facc15');
  circ(c, 84, 92, 46, null);
  if (!alt(0)) {
    c.fillStyle = '#111827'; rr(c, 48, 76, 32, 22, 9); c.fill();
    rr(c, 88, 76, 32, 22, 9); c.fill();
    line(c, 80, 84, 88, 84, '#111827', 5);
    line(c, 54, 82, 70, 82, 'rgba(255,255,255,.7)', 4);
  } else {
    circ(c, 68, 86, 5.5, '#92400e'); circ(c, 100, 86, 5.5, '#92400e');
  }
  c.beginPath(); c.arc(84, 100, 17, 0.25, Math.PI - 0.25);
  c.strokeStyle = '#92400e'; c.lineWidth = 4.5; c.stroke();
  circ(c, 56, 104, 8, 'rgba(244,114,182,.65)'); circ(c, 112, 104, 8, 'rgba(244,114,182,.65)');

  // --- big apple tree (left); diff 2: apples turn golden ---
  c.fillStyle = '#92400e'; rr(c, 128, 268, 30, 118, 12); c.fill();
  line(c, 140, 292, 96, 240, '#92400e', 15);
  line(c, 148, 286, 196, 232, '#92400e', 15);
  circ(c, 142, 196, 76, '#16a34a');
  circ(c, 88, 232, 48, '#22c55e'); circ(c, 198, 230, 50, '#22c55e');
  circ(c, 142, 152, 52, '#4ade80');
  const apple = alt(1) ? '#facc15' : '#ef4444';
  for (const [ax, ay] of [[102, 182], [150, 140], [196, 196], [128, 232], [176, 246], [84, 222], [214, 238]]) {
    circ(c, ax, ay, 11, apple);
    line(c, ax, ay - 10, ax + 3, ay - 17, '#78350f', 3);
    ell(c, ax + 8, ay - 14, 7, 4, '#15803d', -0.5);
  }
  // swing hanging from the tree
  line(c, 196, 262, 188, 330, '#78350f', 3.5);
  line(c, 224, 268, 224, 330, '#78350f', 3.5);
  c.fillStyle = '#b45309'; rr(c, 178, 330, 58, 10, 4); c.fill();

  // --- fountain (centre); diff 3: a duck appears ---
  ell(c, 330, 404, 104, 30, '#94a3b8');
  ell(c, 330, 396, 94, 25, '#38bdf8');
  ell(c, 330, 392, 70, 17, '#7dd3fc');
  c.fillStyle = '#cbd5e1'; rr(c, 316, 318, 28, 72, 9); c.fill();
  ell(c, 330, 322, 44, 14, '#94a3b8');
  ell(c, 330, 317, 37, 11, '#38bdf8');
  circ(c, 330, 292, 13, '#cbd5e1');
  for (const dx of [-30, -14, 14, 30]) {
    c.beginPath(); c.moveTo(330, 284);
    c.quadraticCurveTo(330 + dx, 252, 330 + dx * 1.55, 316);
    c.strokeStyle = 'rgba(56,189,248,.85)'; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
  }
  for (let i = 0; i < 8; i++) circ(c, 272 + i * 17, 388 + (i % 2) * 8, 3.6, 'rgba(255,255,255,.9)');
  if (alt(2)) {
    ell(c, 386, 384, 24, 15, '#facc15');                       // duck body
    circ(c, 404, 368, 12, '#facc15');
    tri(c, 414, 366, 430, 371, 414, 376, '#f97316');
    circ(c, 407, 365, 2.8, '#111827');
    tri(c, 366, 378, 350, 366, 362, 390, '#eab308');
  }

  // --- bench + cat (right); diff 4: the cat naps elsewhere ---
  c.fillStyle = '#92400e';
  for (const by of [330, 350]) { rr(c, 452, by, 128, 13, 5); c.fill(); }
  rr(c, 452, 376, 128, 13, 5); c.fill();
  c.fillStyle = '#78350f';
  rr(c, 462, 389, 12, 34, 4); c.fill(); rr(c, 556, 389, 12, 34, 4); c.fill();
  rr(c, 458, 322, 10, 62, 4); c.fill(); rr(c, 564, 322, 10, 62, 4); c.fill();
  if (!alt(3)) {
    ell(c, 516, 362, 34, 17, '#fb923c');                       // cat body
    circ(c, 546, 350, 16, '#fb923c');
    tri(c, 536, 340, 532, 324, 546, 334, '#fb923c');
    tri(c, 550, 336, 556, 322, 560, 338, '#fb923c');
    line(c, 486, 358, 458, 338, '#fb923c', 9);                 // tail
    circ(c, 550, 348, 3, '#111827');
    line(c, 554, 356, 562, 358, '#9a3412', 2.4);
    for (const sx of [500, 518, 534]) line(c, sx, 350, sx - 3, 366, '#ea580c', 4);
  }

  // --- butterflies; diff 5: the big one changes colour ---
  function butterfly(x, y, s, col) {
    ell(c, x - 15 * s, y - 9 * s, 16 * s, 11 * s, col, -0.6);
    ell(c, x + 15 * s, y - 9 * s, 16 * s, 11 * s, col, 0.6);
    ell(c, x - 13 * s, y + 10 * s, 13 * s, 9 * s, col, 0.6);
    ell(c, x + 13 * s, y + 10 * s, 13 * s, 9 * s, col, -0.6);
    ell(c, x, y, 5 * s, 15 * s, '#1f2937');
    line(c, x, y - 13 * s, x - 10 * s, y - 24 * s, '#1f2937', 2.6 * s);
    line(c, x, y - 13 * s, x + 10 * s, y - 24 * s, '#1f2937', 2.6 * s);
    circ(c, x - 16 * s, y - 10 * s, 4 * s, '#fff');
    circ(c, x + 16 * s, y - 10 * s, 4 * s, '#fff');
  }
  butterfly(392, 168, 1.25, alt(4) ? '#38bdf8' : '#ec4899');
  butterfly(262, 118, 0.8, '#a78bfa');
  butterfly(512, 246, 0.85, '#f97316');

  // --- flower beds; diff 6: one sunflower grows huge ---
  function flower(x, y, s, petal) {
    line(c, x, y, x, y - 26 * s, '#15803d', 4.5 * s);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      circ(c, x + Math.cos(a) * 11 * s, y - 32 * s + Math.sin(a) * 11 * s, 8 * s, petal);
    }
    circ(c, x, y - 32 * s, 7.5 * s, '#fef08a');
  }
  const bed = ['#ef4444', '#ec4899', '#a78bfa', '#fb923c', '#f472b6', '#38bdf8'];
  for (let i = 0; i < 6; i++) flower(36 + i * 38, 462, 0.95, bed[i]);
  for (let i = 0; i < 4; i++) flower(446 + i * 42, 464, 0.95, bed[(i + 2) % 6]);
  flower(238, 466, alt(5) ? 2.1 : 1.0, '#facc15');            // the sunflower
  // birds + watering can + plaque
  for (const [bx, by] of [[452, 84], [492, 64]]) {
    c.beginPath(); c.arc(bx - 11, by, 11, Math.PI * 1.15, Math.PI * 1.95);
    c.strokeStyle = '#1e3a8a'; c.lineWidth = 3.6; c.stroke();
    c.beginPath(); c.arc(bx + 11, by, 11, Math.PI * 1.05, Math.PI * 1.85);
    c.stroke();
  }
  c.fillStyle = '#0ea5e9'; rr(c, 84, 404, 44, 34, 7); c.fill();
  tri(c, 84, 412, 52, 392, 88, 398, '#0284c7');
  c.beginPath(); c.arc(106, 404, 17, Math.PI, 0);
  c.strokeStyle = '#0284c7'; c.lineWidth = 6; c.stroke();
  plaque(c, 'EST. 1901', 36, 338, 112);
}

/* ================= gallery table ================= */
const GALLERIES = [
  {
    id: 'dino', name: 'Dinosaur Hall', draw: drawDinoHall, seconds: 90,
    diffs: [
      { x: 272, y: 136, r: 44, label: 'the T. rex lost its party hat!' },
      { x: 178, y: 108, r: 40, label: 'the hall clock jumped to a new time!' },
      { x: 255, y: 444, r: 36, label: 'the plaque now reads EST. 1824!' },
      { x: 440, y: 318, r: 52, label: 'the long-neck turned orange!' },
      { x: 96, y: 418, r: 46, label: 'one dinosaur egg is missing!' },
      { x: 120, y: 96, r: 46, label: 'a second pterodactyl swooped in!' },
      { x: 548, y: 398, r: 44, label: 'the pot flowers turned blue!' },
    ],
  },
  {
    id: 'ocean', name: 'Ocean Room', draw: drawOceanRoom, seconds: 90,
    diffs: [
      { x: 300, y: 282, r: 52, label: 'the whale’s belly turned pink!' },
      { x: 118, y: 342, r: 46, label: 'the turtle lost its golden shell star!' },
      { x: 96, y: 118, r: 44, label: 'the lead fish turned yellow!' },
      { x: 428, y: 100, r: 46, label: 'an extra jellyfish drifted in!' },
      { x: 470, y: 392, r: 50, label: 'the treasure chest popped open!' },
      { x: 330, y: 392, r: 48, label: 'the anchor vanished!' },
      { x: 102, y: 267, r: 46, label: 'the depth sign now says 90 m!' },
    ],
  },
  {
    id: 'space', name: 'Space Wing', draw: drawSpaceWing, seconds: 90,
    diffs: [
      { x: 300, y: 158, r: 46, label: 'the rocket nose turned teal!' },
      { x: 500, y: 130, r: 58, label: 'the ringed planet lost its rings!' },
      { x: 500, y: 334, r: 46, label: 'the moon flag turned green!' },
      { x: 112, y: 320, r: 44, label: 'the astronaut’s backpack turned pink!' },
      { x: 108, y: 66, r: 44, label: 'the little alien left the UFO!' },
      { x: 66, y: 440, r: 38, label: 'the big red button turned green!' },
      { x: 160, y: 112, r: 52, label: 'the comet streaked away!' },
    ],
  },
  {
    id: 'garden', name: 'Garden Court', draw: drawGardenCourt, seconds: 90,
    diffs: [
      { x: 84, y: 92, r: 50, label: 'the sun lost its sunglasses!' },
      { x: 150, y: 200, r: 54, label: 'the apples turned to gold!' },
      { x: 392, y: 380, r: 46, label: 'a duck moved into the fountain!' },
      { x: 516, y: 356, r: 50, label: 'the bench cat wandered off!' },
      { x: 392, y: 168, r: 46, label: 'the big butterfly turned blue!' },
      { x: 238, y: 420, r: 50, label: 'one sunflower grew enormous!' },
      { x: 398, y: 138, r: 66, label: 'the rainbow faded away!' },
    ],
  },
];

// Exposed for main.js (classic scripts, no modules, file:// friendly).
window.MM = { GALLERIES: GALLERIES, PANEL_W: 600, PANEL_H: 480 };
