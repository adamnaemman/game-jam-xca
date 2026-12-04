// FASA 3 — Situasi bertindih: Kapal Terbang (2), Jamban (3), Bunga (4 bawah + 1 atas) & bawa keluar 1 ceper.
// Kapal Terbang / Bunga : lawan pilih jari -> pemain tekan dengan kekuatan tepat -> terpisah (tanpa serak semula)
// Jamban               : 3 ceper di tengah, 1 depan & 1 belakang sejengkal -> jentik depan kena belakang
//                        tanpa langgar 3 tengah (jika gagal: Garip) -> serak semula
// Selepas tiada tindihan: pemain boleh pilih 1 ceper untuk dibawa keluar (TAKEOUT).

const FBOX = { y: 540, h: 52, w: 150, gap: 12 };
const fingerBoxX = i => (CONFIG.W - (4 * FBOX.w + 3 * FBOX.gap)) / 2 + i * (FBOX.w + FBOX.gap);
function fingerBoxAt(p) {
  for (let i = 0; i < 4; i++) {
    const x = fingerBoxX(i);
    if (p.x >= x && p.x <= x + FBOX.w && p.y >= FBOX.y && p.y <= FBOX.y + FBOX.h) return i;
  }
  return -1;
}
const fingerTol = o => CONFIG.FINGERS[o.finger].tol * (o.n >= 4 ? 0.85 : 1); // Bunga lebih sukar

// ---------- pengagih tindihan ----------
// Mulakan penyelesaian tindihan (jika ada). Dipanggil SEBELUM lawan memilih Peluru & Sasaran.
function beginOverlap() {
  G.clusters = findClusters(G.phys.pieces, CONFIG.OVERLAP_THRESHOLD);
  if (!G.clusters.length) return false;
  const c = G.clusters[0];
  if (c.length >= 5 && startFlower()) return true;
  if (!G.flower && c.length === 3 && startJamban(c)) return true;
  startPress(c);
  return true;
}

function runNextCluster() {
  if (G.state !== 'OVERLAP') return;
  if (G.gate) { startAim(); return; } // Jamban sudah disusun: pemain aktif menjentik
  if (beginOverlap()) return;
  // semua tindihan selesai -> (Bunga: buang 1) | (bawa keluar 1) -> lawan pilih Peluru & Sasaran
  if (G.flower) startDiscard('bunga');
  else if (G.ovlDone) startTakeout('pick');
  else nextPick();
}

// ---------- BUNGA (4 bawah + 1 atas) : Susun -> Jari lawan & slider -> Serakan & rest -> Buang 1 (tinggal 4) ----------
function startFlower() {
  const P = G.phys, r = CONFIG.R, B = CONFIG.BOUNDS;
  const cl = findClusters(P.pieces, CONFIG.OVERLAP_THRESHOLD).find(c => c.length >= 5);
  if (!cl) return false;
  const top = cl.find(p => p.top) || cl[cl.length - 1];
  const bottoms = cl.filter(p => p !== top);
  const cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2;
  const offs = [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]];
  bottoms.forEach((p, i) => { p.x = cx + offs[i][0] * r; p.y = cy + offs[i][1] * r; p.top = false; });
  top.x = cx; top.y = cy; top.top = true;
  cl.forEach(p => { p.group = 'C'; p.vx = 0; p.vy = 0; p.restN = 99; });
  G.flower = true; G.settle = null; G.bulletId = 0; G.targetId = 0; G.hand = null; G.gate = null; G.clusters = [];
  const o = G.ovl = { kind: 'press', stage: 'arrange', name: 'Bunga', n: cl.length, ids: cl.map(p => p.id), cx, cy, rad: r * 2.2, t: 0, finger: -1, pw: 0, aiAt: rand(1.0, 1.8) };
  setState('OVERLAP', 'PHASE 3 — BUNGA · 1/4 ARRANGE', 'Flower arrangement: 4 caps on the bottom + 1 cap on top');
  toast('BUNGA (Flower)!<small>4 caps on the bottom + 1 on top — your opponent picks your finger</small>', '', 1.8);
  later(2.0, () => { if (G.state === 'OVERLAP' && G.ovl === o && o.stage === 'arrange') beginFingerStage(o); });
  return true;
}

function beginFingerStage(o) {
  o.stage = 'finger'; o.t = 0;
  const opp = NAMES[1 - G.turn];
  setState('OVERLAP', 'PHASE 3 — ' + o.name.toUpperCase() + ' · ' + (G.flower ? '2/4 ' : '') + 'PICK FINGER',
    G.turn === 1 ? 'Pick a finger for OPPONENT to press ' + o.name + ' (click a box or press 1–4)' : opp + ' is picking your finger to press ' + o.name + '...');
}

// ---------- Kapal Terbang / Bunga ----------
function startPress(c) {
  const n = c.length, name = clusterName(n);
  if (n >= 5) G.flower = true; // Bunga yang tidak terpisah (cth. selepas Garip) tetap tamat dengan buang 1 ceper
  const cx = c.reduce((s, p) => s + p.x, 0) / n, cy = c.reduce((s, p) => s + p.y, 0) / n;
  const rad = Math.max(...c.map(p => Math.hypot(p.x - cx, p.y - cy))) + CONFIG.R;
  G.ovl = { kind: 'press', stage: 'finger', name, n, ids: c.map(p => p.id), cx, cy, rad, t: 0, finger: -1, pw: 0, aiAt: rand(1.0, 1.8) };
  beginFingerStage(G.ovl);
}

function pickFinger(i) {
  const o = G.ovl;
  if (G.state !== 'OVERLAP' || !o || o.kind !== 'press' || o.stage !== 'finger' || i < 0 || i > 3) return;
  o.finger = i; o.stage = 'press'; o.t = 0; o.pw = 0; o.aiPressAt = rand(1.0, 1.8);
  const f = CONFIG.FINGERS[i];
  SFX.click();
  setState('OVERLAP', 'PHASE 3 — ' + o.name.toUpperCase() + ' · ' + (G.flower ? '2/4 ' : '') + 'PRESS (' + f.name + ')',
    G.turn === 0 ? 'Press SPACE / click when the marker is in the green zone (exact strength)' : 'Opponent is pressing with ' + f.name + '...');
  toast(NAMES[1 - G.turn] + ' picked <b>' + f.name + '</b><small>' + f.level + ' — press zone ' + Math.round(fingerTol(o) * 200) + '%</small>', '', 1.3);
}

function aiFinger() { // AI sebagai lawan: kerap pilih jari yang lebih sukar
  pickFinger(Math.random() < 0.55 ? 2 + Math.floor(Math.random() * 2) : Math.floor(Math.random() * 2));
}

function overlapKey(n) { if (G.turn === 1 && n >= 1 && n <= 4) pickFinger(n - 1); }

function overlapPointer(p) {
  const o = G.ovl;
  if (G.state !== 'OVERLAP' || !o || o.kind !== 'press') return;
  if (o.stage === 'finger' && G.turn === 1) pickFinger(fingerBoxAt(p));
  else if (o.stage === 'press' && G.turn === 0) applyPress();
}

function overlapFire() { if (G.state === 'OVERLAP' && G.turn === 0) applyPress(); }

function applyPress() {
  const o = G.ovl;
  if (G.state !== 'OVERLAP' || !o || o.kind !== 'press' || o.stage !== 'press') return;
  const f = CONFIG.FINGERS[o.finger], tol = fingerTol(o), pw = o.pw;
  o.stage = 'done';
  if (Math.abs(pw - f.ideal) > tol) {
    garip((pw < f.ideal ? 'Press too weak' : 'Press too strong') + ' — ' + o.name + ' did not separate');
    return;
  }
  if (o.n >= 5) { spreadFlower(o, pw, f); return; }
  const P = G.phys, B = CONFIG.BOUNDS, r = CONFIG.R, n = o.n;
  const ps = o.ids.map(id => P.get(id));
  const R = r * (n === 2 ? 1.25 + 0.9 * pw : 2.4 + 0.8 * pw); // kuat tekan => lebih jauh terpisah
  const cx = Math.min(B.x1 - R - r, Math.max(B.x0 + R + r, o.cx));
  const cy = Math.min(B.y1 - R - r, Math.max(B.y0 + R + r, o.cy));
  const ang = ps.map((p, i) => Math.hypot(p.x - o.cx, p.y - o.cy) < 1 ? i * 2.4 : Math.atan2(p.y - o.cy, p.x - o.cx));
  if (n === 2) {
    ps[0].x = cx + Math.cos(ang[0]) * R; ps[0].y = cy + Math.sin(ang[0]) * R;
    ps[1].x = cx - Math.cos(ang[0]) * R; ps[1].y = cy - Math.sin(ang[0]) * R;
  } else {
    const order = ps.map((_, i) => i).sort((a, b) => ang[a] - ang[b]);
    order.forEach((idx, k) => {
      const a = ang[order[0]] + k * 6.283 / n;
      ps[idx].x = cx + Math.cos(a) * R; ps[idx].y = cy + Math.sin(a) * R;
    });
  }
  ps.forEach(p => { p.group = null; p.top = false; p.vx = 0; p.vy = 0; });
  relax();
  burst(o.cx, o.cy, 18, '#8dff9a');
  SFX.clink(0.4 + pw * 0.5);
  G.ovlDone = true;
  toast(o.name + ' separated!<small>' + f.name + ' · press ' + Math.round(pw * 100) + '%</small>', 'sah', 1.0);
  later(1.1, runNextCluster);
}

function updateOverlap(dt) {
  const o = G.ovl;
  if (!o || o.kind !== 'press') return;
  o.t += dt;
  if (o.stage === 'finger') {
    if (G.turn === 0 && o.t >= o.aiAt) aiFinger();
    else if (G.turn === 1 && o.t > 8) pickFinger(Math.floor(Math.random() * 4));
  } else if (o.stage === 'press') {
    o.pw = 0.5 - 0.5 * Math.cos(o.t * 3.0);
    if (G.turn === 1 && o.t >= o.aiPressAt) { // AI menekan: ketepatan bergantung pada jari
      const f = CONFIG.FINGERS[o.finger], tol = fingerTol(o);
      const ok = Math.random() < (tol >= 0.14 ? 0.9 : tol >= 0.11 ? 0.8 : tol >= 0.09 ? 0.65 : 0.5);
      o.pw = Math.max(0, Math.min(1, f.ideal + (ok ? rand(-0.5, 0.5) * tol : (Math.random() < 0.5 ? -1 : 1) * tol * 1.7)));
      applyPress();
    } else if (G.turn === 0 && o.t > 10) { o.stage = 'done'; garip('Time is up — ' + o.name + ' did not separate'); }
  }
}

// Bunga: tekanan memberi halaju keluar; fizik berjalan sehingga semua ceper masuk rest state
function spreadFlower(o, pw, f) {
  const r = CONFIG.R, ps = o.ids.map(id => G.phys.get(id));
  const dist = r * (2.0 + 2.5 * pw); // kuat tekan => lebih jauh terserak
  const axis = Math.floor(Math.random() * 4) * Math.PI / 2; // ceper atas ke arah antara 2 ceper bawah
  ps.forEach(p => {
    let a = Math.atan2(p.y - o.cy, p.x - o.cx);
    if (Math.hypot(p.x - o.cx, p.y - o.cy) < 1) a = axis;
    const v = dist * CONFIG.FRICTION * rand(0.95, 1.05);
    p.group = null; p.top = false; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.restN = 0;
  });
  G.settle = { t: 0 };
  burst(o.cx, o.cy, 18, '#8dff9a');
  SFX.clink(0.4 + pw * 0.5);
  setState('SETTLE', 'PHASE 3 — BUNGA · 3/4 SCATTER', 'Caps are moving — waiting for all to stop, then checking for overlaps...');
  toast('Bunga scattered!<small>' + f.name + ' · press ' + Math.round(pw * 100) + '%</small>', 'sah', 1.2);
}

function updateSettle(dt) {
  const s = G.settle; if (!s) return;
  s.t += dt;
  const n = Math.ceil(dt / (1 / 120));
  for (let k = 0; k < n; k++) {
    for (const e of G.phys.step(dt / n)) {
      if (e.t === 'pp') SFX.clink(e.s / 700); else if (e.t === 'wall') SFX.thud(e.s / 700);
    }
  }
  if ((s.t > 0.3 && G.phys.allResting()) || s.t > CONFIG.FLIGHT_TIMEOUT) {
    G.phys.stopAll();
    G.settle = null;
    settleDone();
  }
}

function settleDone() {
  const cl = findClusters(G.phys.pieces, CONFIG.OVERLAP_THRESHOLD);
  if (!cl.length) { startDiscard('bunga'); return; } // tiada tindihan: buang 1 ceper (wajib)
  toast('Still overlapping!<small>Press again</small>', '', 1.2);
  startPress(cl[0]);
}

// ---------- Jamban ----------
function startJamban(c) {
  const P = G.phys, r = CONFIG.R;
  const others = P.pieces.filter(p => !c.includes(p));
  if (others.length !== 2) return false; // perlu tepat 1 depan + 1 belakang
  // depan/belakang ialah peranan SUSUNAN Jamban (bukan pemilihan Peluru/Sasaran biasa oleh lawan)
  const front = others[Math.floor(Math.random() * 2)];
  const back = others.find(p => p !== front);
  const Rc = r * 1.64, D = Rc + CONFIG.SPAN + r, m = Rc + r * 1.5; // D = pusat depan -> pusat tengah (celah sejengkal)
  const L = 2 * D * m / Math.sqrt(D * D - m * m);                  // anjakan sisi supaya ada lorong jentikan
  const sx = Math.random() < 0.5 ? -1 : 1, sy = Math.random() < 0.5 ? -1 : 1;
  const cx = CONFIG.W / 2, cy = CONFIG.H / 2 - sy * L / 2;
  c.forEach((p, j) => {
    const a = j * 2.094 + 0.5;
    p.x = cx + Math.cos(a) * r * 0.64; p.y = cy + Math.sin(a) * r * 0.64; p.group = 'C'; p.top = false;
  });
  front.x = cx - sx * D; front.y = cy;
  back.x = cx + sx * D; back.y = cy + sy * L;
  P.pieces.forEach(p => { p.vx = 0; p.vy = 0; p.restN = 99; });
  G.bulletId = front.id; G.targetId = back.id;
  G.gate = { pillars: c.map(p => p.id), frontId: front.id, backId: back.id, cx, cy, D, Rc, sx, sy };
  G.ovl = { kind: 'jamban', name: 'Jamban', t: 0 };
  setState('OVERLAP', 'PHASE 3 — JAMBAN (GATE)',
    'Flick cap ' + front.id + ' (front) to hit cap ' + back.id + ' (back) without touching the 3 middle caps');
  toast('JAMBAN (Gate)!<small>Flick cap ' + front.id + ' (front) to hit cap ' + back.id + ' (back), one span (Jengkal) from the 3 middle caps</small>', '', 1.8);
  later(2.0, runNextCluster);
  return true;
}

function jambanSuccess() {
  G.phys.hand = null; G.hand = null; G.gate = null; G.flight = null;
  setState('RESOLVE', 'JAMBAN CLEARED!', NAMES[G.turn] + ' passed the 3 middle caps — caps re-scattered');
  toast('JAMBAN CLEARED!<small>Caps re-scattered</small>', 'sah', 1.4);
  SFX.sah();
  later(1.5, () => {
    if (G.state !== 'RESOLVE') return;
    const P = G.phys, anchors = sampleAnchors(P.pieces.length);
    P.pieces.forEach((p, i) => { p.x = anchors[i].x; p.y = anchors[i].y; p.vx = 0; p.vy = 0; p.restN = 99; p.group = null; p.top = false; });
    SFX.click();
    if (findClusters(P.pieces, CONFIG.OVERLAP_THRESHOLD).length) nextPick(); else startTakeout('pick');
  });
}

// ---------- Bawa keluar 1 ceper (bila tiada lagi tindihan) ----------
function takeEligible() {
  return G.phys.pieces.filter(p => G.takeNext !== 'aim' || (p.id !== G.bulletId && p.id !== G.targetId));
}

function startTakeout(next) {
  G.takeNext = next; G.ovl = null; G.ovlDone = false;
  if (!takeEligible().length) { finishTakeout(); return; }
  const id = ++G.takeId;
  setState('TAKEOUT', 'PHASE 3 — TAKE OUT 1 CAP',
    G.turn === 0 ? 'No more overlaps — click 1 cap to take it out, or Skip' : 'Opponent is choosing a cap to take out...');
  toast('No more overlaps<small>' + NAMES[G.turn] + ' may take out 1 cap</small>', '', 1.5);
  if (G.turn === 1) later(1.6, aiTakeout);
  else later(12, () => { if (G.state === 'TAKEOUT' && G.takeId === id) skipTakeout(); });
}

function takeoutPiece(pid) {
  if (G.state !== 'TAKEOUT' || !takeEligible().some(p => p.id === pid)) return;
  const p = G.phys.get(pid);
  G.phys.pieces = G.phys.pieces.filter(q => q.id !== pid);
  burst(p.x, p.y, 16, '#ffd24a'); SFX.thud(0.7);
  setState('RESOLVE', 'CAP TAKEN OUT', 'Cap ' + pid + ' taken out by ' + NAMES[G.turn]);
  toast('Cap <b>' + pid + '</b> taken out', '', 1.1);
  later(1.2, () => { if (G.state === 'RESOLVE') finishTakeout(); });
}

function skipTakeout() {
  if (G.state !== 'TAKEOUT') return;
  toast('No cap taken out', '', 0.9);
  finishTakeout();
}

function aiTakeout() {
  if (G.state !== 'TAKEOUT') return;
  const e = takeEligible();
  if (Math.random() < 0.5 && e.length) takeoutPiece(e[Math.floor(Math.random() * e.length)].id); else skipTakeout();
}

function finishTakeout() {
  if (G.phys.pieces.length < 2) { endRound(); return; }
  if (G.takeNext === 'aim') startAim(); else nextPick();
}

// ---------- UI Fasa 3 (dipanggil dari render.js) ----------
function drawOverlapUI(c) {
  const st = G.state, o = G.ovl, g = G.gate;
  if (g && (st === 'OVERLAP' || st === 'AIM')) {
    const f = G.phys.get(g.frontId), b = G.phys.get(g.backId), r = CONFIG.R;
    if (f && b) {
      c.setLineDash([8, 6]); c.strokeStyle = 'rgba(141,255,154,.7)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]);
      const x1 = f.x + g.sx * r, x2 = g.cx - g.sx * g.Rc, y = f.y + 52;
      c.strokeStyle = '#ffd24a'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x1, y); c.lineTo(x2, y);
      [x1, x2].forEach(x => { c.moveTo(x, y - 8); c.lineTo(x, y + 8); });
      c.stroke();
      R.text(c, '1 JENGKAL (SPAN)', (x1 + x2) / 2, y + 18, 13, '#ffd24a');
      R.text(c, 'FRONT', f.x, f.y - r - 12, 12, '#ffd24a');
      R.text(c, 'BACK', b.x, b.y - r - 12, 12, '#ff7a6a');
      R.text(c, '3 MIDDLE CAPS — DO NOT TOUCH', g.cx, g.cy + (g.sy > 0 ? -g.Rc - 22 : g.Rc + 26), 12, '#8dff9a');
    }
  }
  if (st === 'OVERLAP' && o && o.kind === 'press') {
    const pulse = 1 + 0.1 * Math.sin(G.t * 7);
    c.strokeStyle = '#8dff9a'; c.lineWidth = 3; c.setLineDash([6, 6]);
    c.beginPath(); c.arc(o.cx, o.cy, (o.rad + 22) * pulse, 0, 6.283); c.stroke(); c.setLineDash([]);
    R.text(c, o.name.toUpperCase() + (o.n >= 4 ? ' (4 BOTTOM + 1 TOP)' : ''), o.cx, o.cy - o.rad - 40, 18, '#8dff9a');
    if (o.stage === 'arrange') R.text(c, 'BUNGA ARRANGEMENT: 4 BOTTOM + 1 TOP', 450, 520, 15, '#e6b84a');
    else if (o.stage === 'finger') {
      const mine = G.turn === 1;
      R.text(c, mine ? 'PICK A FINGER FOR OPPONENT (1–4)' : 'OPPONENT IS PICKING YOUR FINGER...', 450, 520, 14, '#e6b84a');
      CONFIG.FINGERS.forEach((f, i) => {
        const x = fingerBoxX(i), hov = mine && fingerBoxAt(G.mouse) === i;
        c.fillStyle = hov ? '#4f9a55' : '#3e2310'; c.strokeStyle = '#e6b84a'; c.lineWidth = 2;
        c.fillRect(x, FBOX.y, FBOX.w, FBOX.h); c.strokeRect(x, FBOX.y, FBOX.w, FBOX.h);
        R.text(c, (i + 1) + '. ' + f.name, x + FBOX.w / 2, FBOX.y + 18, 14);
        R.text(c, f.level + ' · ' + Math.round(f.tol * 200 * (o.n >= 4 ? 0.85 : 1)) + '%', x + FBOX.w / 2, FBOX.y + 38, 11, '#e6b84a');
      });
    } else if (o.stage === 'press' || o.stage === 'done') {
      const f = CONFIG.FINGERS[o.finger], tol = fingerTol(o), bx = 250, by = 548, bw = 400;
      R.text(c, 'FINGER: ' + f.name.toUpperCase() + ' (' + f.level + ')', 450, 520, 14, '#e6b84a');
      c.fillStyle = '#2a1608'; c.fillRect(bx - 4, by - 4, bw + 8, 30);
      c.fillStyle = '#7a3a2a'; c.fillRect(bx, by, bw, 22);
      c.fillStyle = '#4fbf5a'; c.fillRect(bx + bw * (f.ideal - tol), by, bw * tol * 2, 22);
      c.fillStyle = '#fff'; c.fillRect(bx + bw * o.pw - 2, by - 8, 4, 38);
      R.text(c, 'PRESS', bx - 44, by + 11, 13, '#e6b84a');
      R.text(c, G.turn === 0 ? 'SPACE / CLICK = PRESS' : 'Opponent is pressing...', bx + bw + 70, by + 11, 13, '#e6b84a');
    }
  }
  if (G.flower) drawFlowerSteps(c);
  if (st === 'TAKEOUT') {
    R.text(c, G.turn === 0 ? 'TAKE OUT 1 CAP — click one (or Skip)' : 'Opponent is choosing a cap to take out...', 450, 50, 17, '#ffd24a');
    takeEligible().forEach(p => {
      c.strokeStyle = 'rgba(255,210,74,' + (0.35 + 0.25 * Math.sin(G.t * 6)) + ')'; c.lineWidth = 2;
      c.beginPath(); c.arc(p.x, p.y, p.r + 5, 0, 6.283); c.stroke();
    });
  }
}

function flowerStep() {
  const st = G.state, o = G.ovl;
  if (st === 'SETTLE') return 3;
  if (st === 'DISCARD') return 4;
  if (st === 'OVERLAP' && o) return o.stage === 'arrange' ? 1 : 2;
  return 0;
}

function drawFlowerSteps(c) {
  const cur = flowerStep(); if (!cur) return;
  const labels = ['1 Arrange', '2 Finger & Press', '3 Scatter', '4 Discard 1 (4 left)'];
  const xs = [140, 330, 500, 700];
  labels.forEach((t, i) => R.text(c, (i + 1 === cur ? '▶ ' : '') + t, xs[i], 20, 12, i + 1 === cur ? '#ffd24a' : '#9a8a6a'));
}
