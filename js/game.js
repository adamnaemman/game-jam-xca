// State machine inti CEPER:
// MENU -> WEIGH -> serak -> [ada tindihan: OVERLAP (jari lawan -> tekanan | Jamban) -> (SETTLE) -> DISCARD|TAKEOUT]
//      -> [tiada tindihan: DISCARD] -> PICK (lawan pilih peluru) -> TARGET (lawan pilih sasaran) -> AIM -> FLIGHT
//      -> RESOLVE (SAH|GARIP|BUANG) -> PICK | (Jamban sah: serak semula -> TAKEOUT) | WEIGH -> GAMEOVER
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const speedFor = p => CONFIG.SPEED_MIN + p * (CONFIG.SPEED_MAX - CONFIG.SPEED_MIN);
const launchSpeed = (p, power) => speedFor(power) / (p.mass || 1); // ceper berat lebih perlahan
const NAMES = ['YOU', 'OPPONENT'];

const G = {
  state: 'MENU', t: 0, stateT: 0, shake: 0, particles: [], timers: [],
  phys: new Physics(CONFIG.BOUNDS),
  score: [0, 0], goal: 12, round: 1, turn: 0,
  w: null, bulletId: 0, targetId: 0, clusters: [], ovl: null, gate: null,
  hand: null, handWarn: false, angle: -Math.PI / 2, power: 0.5,
  flight: null, mouse: { x: 450, y: 300 }, keys: {}, dragging: false, paused: false,
  ovlDone: false, takeId: 0, takeNext: null, flower: false, settle: null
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
  $('btnSkip').classList.toggle('hidden', s !== 'TAKEOUT' || G.turn !== 0);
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
  G.ovlDone = false; G.takeNext = null; G.takeId++; G.flower = false; G.settle = null;
}

function checkWin() {
  for (let i = 0; i < 2; i++) {
    if (G.score[i] >= G.goal) {
      G.timers = []; G.phys.hand = null;
      setState('GAMEOVER', 'GAME OVER', '');
      $('toast').className = 'hidden';
      $('goTitle').textContent = i === 0 ? 'YOU WIN! 🏆' : 'OPPONENT WINS';
      $('goScore').textContent = 'Final score  You ' + G.score[0] + ' : ' + G.score[1] + ' Opponent';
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
  setState('WEIGH', 'PHASE 1 — TOSS THE CAPS', 'Press SPACE / click when the marker is in the gold zone!');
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
  w.msg = NAMES[w.who] + ': ' + (res === 2 ? 'Stuck on the back of the hand! +2' : res === 1 ? 'Caught the second toss! +1' : 'All dropped! 0 points');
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
    toast('Tie! Toss again', '', 1.4);
    w.res = [null, null]; w.who = 0; w.stage = 'run'; w.t = 0; w.msg = '';
    $('turn').textContent = NAMES[0];
    return;
  }
  G.turn = w.res[0] > w.res[1] ? 0 : 1;
  toast((G.turn === 0 ? 'You go first!' : 'Opponent goes first!'), '', 1.4);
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
  P.clear(); G.gate = null; G.hand = null; G.ovl = null; G.flower = false; G.settle = null; G.ovlDone = false;
  const k = Math.random() < 0.65 ? [2, 2, 3, 5][Math.floor(Math.random() * 4)] : 1;
  const nAnch = k > 1 ? 1 + CONFIG.PIECES - k : CONFIG.PIECES;
  const anchors = sampleAnchors(nAnch);
  const ids = [1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
  const sk = CUSTOM.skin, m = skinOf(sk).mass;
  const add = (x, y, group, top) => P.pieces.push({ id: ids.pop(), x, y, vx: 0, vy: 0, r, restN: 99, group: group || null, top: !!top, skin: sk, mass: m });
  let i = 0;
  if (k > 1) {
    const c = anchors[i++], a = Math.random() * 6.283;
    let offs;
    if (k === 2) offs = [[-0.55, 0], [0.55, 0]];
    else if (k === 3) offs = [0, 1, 2].map(j => [0.64 * Math.cos(j * 2.094), 0.64 * Math.sin(j * 2.094)]);
    else offs = [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55], [0, 0]]; // Bunga: 4 bawah + 1 atas (indeks terakhir)
    const ca = Math.cos(a), sa = Math.sin(a);
    offs.forEach((o, j) => add(c.x + (o[0] * ca - o[1] * sa) * r, c.y + (o[0] * sa + o[1] * ca) * r, 'C', k === 5 && j === 4));
  }
  while (ids.length) add(anchors[i].x, anchors[i].y), i++;
  SFX.click();
  const cl = findClusters(P.pieces, CONFIG.OVERLAP_THRESHOLD);
  if (cl.some(c => c.length >= 5) && startFlower()) return; // Bunga: aliran khas 4 langkah (overlap.js)
  if (cl.length) { // ada Kapal Terbang / Jamban / Bunga: terus ke pilihan, tiada ceper dibuang
    toast('Overlap: <b>' + clusterName(cl[0].length) + '</b><small>' + clusterGloss(cl[0].length) + ' — no cap discarded, straight to resolution</small>', 'sah', 1.5);
    nextPick();
  } else startDiscard();
}

function clusterName(n) { return n === 2 ? 'Kapal Terbang' : n === 3 ? 'Jamban' : 'Bunga'; }
const PIECE_COUNT_TXT = { 2: '2 caps', 3: '3 caps', 4: '4 caps', 5: '4 bottom + 1 top' };
// English explanation of each formation (used only in intro toasts)
function clusterGloss(n) { return n === 2 ? 'Airplane: 2 caps' : n === 3 ? 'Gate: 3 caps' : 'Flower: 4 caps + 1 on top'; }

// pemain boleh klik ceper pada keadaan semasa? (DISCARD/TAKEOUT: pemain aktif; PICK & TARGET: LAWAN pemain aktif)
function humanCanPick() {
  if (G.state === 'DISCARD' || G.state === 'TAKEOUT') return G.turn === 0;          // pemain aktif
  if (G.state === 'PICK') return G.turn === 1;                                       // lawan memilih Peluru untuk pemain aktif
  if (G.state === 'TARGET') return G.turn === 1 && !G.targetId;
  return false;
}

function humanChoose(id) {
  if (G.state === 'OVERLAP') { overlapKey(id); return; } // kekunci 1-4 = pilih jari lawan
  if (!humanCanPick()) return;
  if (G.state === 'TAKEOUT') takeoutPiece(id);
  else if (G.state === 'DISCARD') discardPiece(id);
  else if (G.state === 'PICK') choosePeluru(id);
  else chooseTarget(id);
}

// ---------- FASA 2a: BUANG 1 CEPER (jika tiada tindihan) ----------
function startDiscard(mode) {
  const bunga = mode === 'bunga';
  G.bulletId = 0; G.targetId = 0; G.hand = null; G.gate = null; G.ovl = null; G.clusters = [];
  G.settle = null; G.ovlDone = false;
  setState('DISCARD', bunga ? 'PHASE 3 — BUNGA · 4/4 DISCARD 1 (4 LEFT)' : 'PHASE 2 — DISCARD 1 CAP',
    G.turn === 0 ? 'No overlap — click a cap to discard it (or press its number)' + (bunga ? ', leaving 4' : '')
                 : 'No overlap — opponent is discarding 1 cap...');
  toast('No overlap<small>' + NAMES[G.turn] + ' must discard 1 cap first' + (bunga ? ' — 4 caps left' : '') + '</small>', '', 1.6);
  if (G.turn === 1) later(1.4, aiDiscard);
}

function discardPiece(id) {
  if (G.state !== 'DISCARD') return;
  const p = G.phys.get(id); if (!p) return;
  G.phys.pieces = G.phys.pieces.filter(q => q.id !== id);
  burst(p.x, p.y, 16, '#ff7a6a');
  SFX.thud(0.8);
  setState('RESOLVE', 'CAP DISCARDED', 'Cap ' + id + ' discarded by ' + NAMES[G.turn] + (G.phys.pieces.length === 4 ? ' — 4 left, play on as usual' : ''));
  toast('Cap <b>' + id + '</b> discarded', '', 1.2);
  later(1.3, () => { if (G.state === 'RESOLVE') nextPick(); });
}

function aiDiscard() {
  if (G.state !== 'DISCARD') return;
  const P = G.phys.pieces;
  discardPiece(P[Math.floor(Math.random() * P.length)].id);
}

// ---------- FASA 2b: PILIH PELURU ----------
function nextPick() {
  if (G.phys.pieces.length < 2) { endRound(); return; }
  G.bulletId = 0; G.targetId = 0; G.hand = null; G.gate = null; G.ovl = null; G.clusters = [];
  G.ovlDone = false; G.flower = false; G.settle = null;
  if (beginOverlap()) return; // tindihan diselesaikan TERLEBIH DAHULU; Peluru & Sasaran dipilih selepas itu
  setState('PICK', 'PHASE 2 — OPPONENT PICKS SHOOTER', G.turn === 1
    ? 'Opponent\'s turn to flick — you pick the SHOOTER cap for them (click or press a number)'
    : 'Opponent is picking your SHOOTER cap...');
  if (G.turn === 0) later(1.3, aiPick); // AI ialah lawan bila pemain aktif
}

function endRound() {
  G.round++;
  G.phys.clear();
  toast('Round over!<small>Toss the caps again</small>', 'sah', 1.6);
  later(1.8, startWeigh);
}

// kemudahan tembakan (tinggi = mudah): garisan bersih dari halangan dan jarak dekat
function shotEase(bid, tid) {
  const P = G.phys.pieces, b = G.phys.get(bid), t = G.phys.get(tid);
  const dx = t.x - b.x, dy = t.y - b.y, len = Math.hypot(dx, dy) || 1;
  let clear = 1e9;
  for (const o of P) {
    if (o === b || o === t) continue;
    const u = ((o.x - b.x) * dx + (o.y - b.y) * dy) / (len * len);
    if (u < 0 || u > 1.05) continue;
    clear = Math.min(clear, Math.hypot(o.x - (b.x + u * dx), o.y - (b.y + u * dy)));
  }
  return Math.min(clear, 200) - len * 0.15;
}

function choosePeluru(id) {
  if (G.state !== 'PICK' || !G.phys.get(id)) return;
  G.bulletId = id;
  // Kekalkan skin seragam pada semua ceper
  const sk = CUSTOM.skin, m = skinOf(sk).mass;
  G.phys.pieces.forEach(p => { p.skin = sk; p.mass = m; });
  SFX.click();
  const opp = NAMES[1 - G.turn];
  $('hint').textContent = 'Shooter ' + id + ' set for ' + NAMES[G.turn] + ' by ' + opp;
  toast('Shooter <b>' + id + '</b><small>set by ' + opp + ' for ' + NAMES[G.turn] + '</small>', '', 1.1);
  startTarget();
}

// ---------- FASA 2c: LAWAN PILIH SASARAN ----------
function startTarget() {
  const opp = 1 - G.turn;
  G.targetId = 0;
  setState('TARGET', 'PHASE 2 — OPPONENT PICKS TARGET',
    opp === 0 ? 'Opponent is shooting — you pick the TARGET cap for them (click or press a number)' : 'Opponent is picking the Target cap...');
  if (opp === 1) later(1.3, aiTarget);
}

function chooseTarget(id) {
  if (G.state !== 'TARGET' || G.targetId || !G.phys.get(id)) return;
  if (id === G.bulletId) { toast('The Shooter can\'t be the Target', '', 1); return; }
  G.targetId = id;
  SFX.click();
  const opp = 1 - G.turn;
  $('hint').textContent = 'Target ' + id + ' picked by ' + NAMES[opp];
  toast('Shooter <b>' + G.bulletId + '</b> → Target <b>' + id + '</b><small>set by ' + NAMES[opp] + ' for ' + NAMES[G.turn] + '</small>', '', 1.3);
  later(1.2, () => { if (G.state === 'TARGET') startAim(); });
}

// AI (sebagai lawan) memilih sasaran paling sukar, kadangkala rawak
function aiTarget() {
  if (G.state !== 'TARGET' || G.targetId) return;
  const c = G.phys.pieces.filter(p => p.id !== G.bulletId);
  if (!c.length) return;
  let pick;
  if (Math.random() < 0.3) pick = c[Math.floor(Math.random() * c.length)];
  else pick = c.reduce((m, p) => shotEase(G.bulletId, p.id) < shotEase(G.bulletId, m.id) ? p : m, c[0]);
  chooseTarget(pick.id);
}

function aiPick() { // AI (sebagai lawan) menetapkan Peluru: pasangan Peluru->Sasaran paling sukar (70%) atau rawak
  if (G.state !== 'PICK') return;
  const P = G.phys.pieces;
  if (!P.length) return;
  let best = null;
  if (Math.random() < 0.7) {
    let bs = 1e9;
    for (const b of P) for (const t of G.phys.pieces) {
      if (t.id === b.id) continue;
      const s = shotEase(b.id, t.id);
      if (s < bs) { bs = s; best = b; }
    }
  }
  choosePeluru((best || P[Math.floor(Math.random() * P.length)]).id);
}
