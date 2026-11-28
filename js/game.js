// State machine inti CEPER: MENU -> WEIGH -> PICK -> OVERLAP -> AIM -> FLIGHT -> (NOTICE|PICK|WEIGH) -> GAMEOVER
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const speedFor = p => CONFIG.SPEED_MIN + p * (CONFIG.SPEED_MAX - CONFIG.SPEED_MIN);
const launchSpeed = (p, power) => speedFor(power) / (p.mass || 1); // ceper berat lebih perlahan
const applySkin = (p, key) => { if (p) { p.skin = key; p.mass = skinOf(key).mass; } };
const NAMES =['ANDA', 'LAWAN'];

const G = {
  state: 'MENU', t: 0, stateT: 0, shake: 0, particles: [], timers: [],
  phys: new Physics(CONFIG.BOUNDS),
  score: [0, 0], goal: 12, round: 1, turn: 0,
  w: null, bulletId: 0, targetId: 0, clusters: [], ovl: null, gate: null,
  hand: null, handWarn: false, angle: -Math.PI / 2, power: 0.5,
  flight: null, mouse: { x: 450, y: 300 }, keys: {}, dragging: false, paused: false
};

// penjadual berasaskan masa permainan (dibersihkan bila reset => tiada pemasa tertinggal)
function later(sec, fn) { G.timers.push({ t: sec, fn }); }

function setState(s, phase, hint) {
  G.state = s; G.stateT = 0;
  if (phase !== undefined) $('phase').textContent = phase;
  if (hint !== undefined) $('hint').textContent = hint;
  $('menu').classList.toggle('hidden', s !== 'MENU');
  $('gameover').classList.toggle('hidden', s !== 'GAMEOVER');
  $('controls').classList.toggle('hidden', s === 'MENU' || s === 'GAMEOVER');
  $('btnPause').classList.toggle('hidden', s === 'MENU' || s === 'GAMEOVER');
  if (s === 'MENU' || s === 'GAMEOVER') { G.paused = false; $('pause').classList.add('hidden'); }
  updateHud();
  if (typeof fitCanvas === 'function') fitCanvas();
}

function updateHud() {
  $('s0').textContent = G.score[0];
  $('s1').textContent = G.score[1];
  $('tgt').textContent = G.goal;
  $('rnd').textContent = G.round;
  $('turn').textContent = G.state === 'MENU' ? '-' : NAMES[G.turn];
}

function toast(html, cls, dur) {
  const t = $('toast');
  t.innerHTML = html;
  t.className = cls || '';
  G.toastId = (G.toastId || 0) + 1;
  const id = G.toastId;
  later(dur || 1.5, () => { if (G.toastId === id) t.classList.add('hidden'); });
}

function burst(x, y, n, col) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, s = rand(40, 220);
    G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5, max: 0.5, col });
  }
}

function resetMatch() {
  G.timers = []; G.particles = []; G.score = [0, 0]; G.round = 1; G.turn = 0;
  G.phys.clear(); G.gate = null; G.hand = null; G.ovl = null; G.flight = null; G.w = null;
  G.bulletId = 0; G.targetId = 0; G.clusters = []; G.dragging = false; G.shake = 0;
  $('toast').className = 'hidden';
  G.paused = false; G.keys = {}; $('pause').classList.add('hidden');
}

function checkWin() {
  for (let i = 0; i < 2; i++) {
    if (G.score[i] >= G.goal) {
      G.timers = []; G.phys.hand = null;
      setState('GAMEOVER', 'TAMAT', '');
      $('toast').className = 'hidden';
      $('goTitle').textContent = i === 0 ? 'ANDA MENANG! 🏆' : 'LAWAN MENANG';
      $('goScore').textContent = 'Markah akhir  Anda ' + G.score[0] + ' : ' + G.score[1] + ' Lawan';
      i === 0 ? SFX.win() : SFX.lose();
      return true;
    }
  }
  return false;
}

// ---------- FASA 1: TIMBANG CEPER ----------
function startWeigh() {
  G.phys.clear(); G.gate = null; G.hand = null; G.ovl = null; G.bulletId = 0; G.targetId = 0;
  G.w = { who: 0, stage: 'run', pos: 0, res: [null, null], msg: '', t: 0, aiAt: rand(0.9, 1.7) };
  setState('WEIGH', 'FASA 1 — TIMBANG CEPER', 'Tekan SPACE / klik bila penanda di zon emas!');
  $('turn').textContent = NAMES[0];
}

function weighZone(pos) {
  const d = Math.abs(pos - 0.5);
  return d < 0.06 ? 2 : d < 0.17 ? 1 : 0;
}

function weighPress() {
  const w = G.w;
  if (G.state !== 'WEIGH' || !w || w.stage !== 'run') return;
  if (w.who === 1) { // AI: pilih keputusan rawak berwajaran
    const r = Math.random();
    const sg = Math.random() < 0.5 ? -1 : 1;
    w.pos = 0.5 + sg * (r < 0.25 ? rand(0, 0.05) : r < 0.6 ? rand(0.07, 0.16) : rand(0.19, 0.48));
  }
  const res = weighZone(w.pos);
  w.res[w.who] = res;
  w.stage = 'result';
  w.t = 0;
  w.msg = NAMES[w.who] + ': ' + (res === 2 ? 'Lekat di belakang tapak tangan! +2' : res === 1 ? 'Sambut lambungan kedua! +1' : 'Semua jatuh! 0 mata');
  G.score[w.who] += res;
  res === 0 ? SFX.drop() : SFX.catchSound(res);
  updateHud();
  if (checkWin()) return;
  later(1.5, weighNext);
}

function weighNext() {
  const w = G.w;
  if (G.state !== 'WEIGH') return;
  if (w.who === 0) {
    w.who = 1; w.stage = 'run'; w.t = 0; w.pos = 0; w.msg = '';
    w.aiAt = rand(0.9, 1.7);
    $('turn').textContent = NAMES[1];
    return;
  }
  if (w.res[0] === w.res[1]) { // seri: timbang semula
    toast('Seri! Timbang semula', '', 1.4);
    w.res = [null, null]; w.who = 0; w.stage = 'run'; w.t = 0; w.msg = '';
    $('turn').textContent = NAMES[0];
    return;
  }
  G.turn = w.res[0] > w.res[1] ? 0 : 1;
  toast((G.turn === 0 ? 'Anda' : 'Lawan') + ' mula dahulu!', '', 1.4);
  later(1.2, startScatter);
}

function updateWeigh(dt) {
  const w = G.w; if (!w) return;
  w.t += dt;
  if (w.stage === 'run') {
    if (w.who === 0) {
      w.pos = 0.5 - 0.5 * Math.cos(w.t * 3.4);
      if (w.t > 9) weighPress(); // tiada soft-lock
    } else {
      w.pos = 0.5 - 0.5 * Math.cos(w.t * 3.8);
      if (w.t >= w.aiAt) weighPress();
    }
  }
}

// ---------- FASA 2: SELERAK ----------
function sampleAnchors(n) {
  const B = CONFIG.BOUNDS, m = CONFIG.R * 3;
  let minD = CONFIG.R * 4, out = [], tries = 0;
  while (out.length < n) {
    const p = { x: rand(B.x0 + m, B.x1 - m), y: rand(B.y0 + m, B.y1 - m) };
    if (out.every(q => Math.hypot(q.x - p.x, q.y - p.y) >= minD)) out.push(p);
    if (++tries % 200 === 0) minD *= 0.9;
  }
  return out;
}

function startScatter() {
  const P = G.phys, r = CONFIG.R;
  P.clear(); G.gate = null; G.hand = null; G.ovl = null;
  const k = Math.random() < 0.65 ? [2, 2, 3, 4][Math.floor(Math.random() * 4)] : 1;
  const nAnch = k > 1 ? 1 + CONFIG.PIECES - k : CONFIG.PIECES;
  const anchors = sampleAnchors(nAnch);
  const ids = [1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
  const add = (x, y, group) => P.pieces.push({ id: ids.pop(), x, y, vx: 0, vy: 0, r, restN: 99, group: group || null, skin: 'kicap', mass: 1 });
  let i = 0;
  if (k > 1) {
    const c = anchors[i++], a = Math.random() * 6.283;
    let offs;
    if (k === 2) offs = [[-0.55, 0], [0.55, 0]];
    else if (k === 3) offs = [0, 1, 2].map(j => [0.64 * Math.cos(j * 2.094), 0.64 * Math.sin(j * 2.094)]);
    else offs = [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]];
    const ca = Math.cos(a), sa = Math.sin(a);
    for (const o of offs) add(c.x + (o[0] * ca - o[1] * sa) * r, c.y + (o[0] * sa + o[1] * ca) * r, 'C');
  }
  while (ids.length) add(anchors[i].x, anchors[i].y), i++;
  SFX.click();
  nextPick();
}

// ---------- FASA 2b: PILIH PELURU ----------
function nextPick() {
  if (G.phys.pieces.length < 2) { endRound(); return; }
  G.bulletId = 0; G.targetId = 0; G.hand = null; G.gate = null; G.ovl = null; G.clusters = [];
  setState('PICK', 'FASA 2 — PILIH PELURU', G.turn === 0 ? 'Klik satu ceper (atau tekan nombornya) sebagai Peluru' : 'Lawan memilih peluru...');
  if (G.turn === 1) later(1.1, aiPick);
}

function endRound() {
  G.round++;
  G.phys.clear();
  toast('Pusingan selesai!<small>Timbang ceper semula</small>', 'sah', 1.6);
  later(1.8, startWeigh);
}

// sasaran terbaik: jauh dari halangan di garisan tembakan, sederhana dekat
function bestTarget(bid) {
  const P = G.phys.pieces, b = G.phys.get(bid);
  let best = null, bs = -1e9;
  for (const t of P) {
    if (t.id === bid) continue;
    const dx = t.x - b.x, dy = t.y - b.y, len = Math.hypot(dx, dy) || 1;
    let clear = 1e9;
    for (const o of P) {
      if (o === b || o === t) continue;
      const u = ((o.x - b.x) * dx + (o.y - b.y) * dy) / (len * len);
      if (u < 0 || u > 1.05) continue;
      clear = Math.min(clear, Math.hypot(o.x - (b.x + u * dx), o.y - (b.y + u * dy)));
    }
    const s = Math.min(clear, 200) - len * 0.15;
    if (s > bs) { bs = s; best = t; }
  }
  return best.id;
}

function choosePeluru(id) {
  if (G.state !== 'PICK' || !G.phys.get(id)) return;
  G.bulletId = id;
  G.targetId = bestTarget(id);
  // peluru memakai skin penembak; ceper lain di papan = Kicap biasa
  const sk = G.turn === 0 ? CUSTOM.skin : CUSTOM.aiSkin;
  G.phys.pieces.forEach(p => applySkin(p, 'kicap'));
  applySkin(G.phys.get(id), sk);
  SFX.click();
  G.clusters = findClusters(G.phys.pieces, CONFIG.OVERLAP_THRESHOLD);
  toast('Peluru <b>' + id + '</b> (' + skinOf(sk).short + ') → Sasaran <b>' + G.targetId + '</b>', '', 1.1);
  later(0.9, runNextCluster);
}

function aiPick() {
  if (G.state !== 'PICK') return;
  const P = G.phys.pieces;
  choosePeluru(P[Math.floor(Math.random() * P.length)].id);
}
