// Fasa 3 (tindihan), Fasa 4 (menembak), penyelesaian & Garip

function pieceFree(x, y, minD, ignore) {
  const B = CONFIG.BOUNDS, r = CONFIG.R;
  if (x < B.x0 + r || x > B.x1 - r || y < B.y0 + r || y > B.y1 - r) return false;
  return G.phys.pieces.every(p => (ignore && ignore.includes(p.id)) || Math.hypot(p.x - x, p.y - y) >= minD);
}

function relax() {
  for (let i = 0; i < 60; i++) G.phys.step(1 / 120);
  G.phys.stopAll();
}

function runNextCluster() {
  if (G.state !== 'PICK' && G.state !== 'OVERLAP') return;
  G.clusters = findClusters(G.phys.pieces, CONFIG.OVERLAP_THRESHOLD);
  if (!G.clusters.length) { startAim(); return; }
  const c = G.clusters[0];
  if (c.length === 3 && makeGate(c)) return;
  startPress(c);
}

// ----- Kapal Terbang (2) / Bunga (4): tekan titik tengah -----
function startPress(c) {
  const n = c.length, r = CONFIG.R;
  const cx = c.reduce((s, p) => s + p.x, 0) / n, cy = c.reduce((s, p) => s + p.y, 0) / n;
  const rad = Math.max(...c.map(p => Math.hypot(p.x - cx, p.y - cy))) + r;
  const name = n === 2 ? 'Kapal Terbang' : n === 3 ? 'Jamban' : 'Bunga';
  G.ovl = { kind: 'press', name, ids: c.map(p => p.id), cx, cy, rad, t: 0, aiAt: rand(1.0, 1.8) };
  setState('OVERLAP', 'FASA 3 — ' + name.toUpperCase(),
    G.turn === 0 ? 'Klik tepat di titik tengah tindihan untuk memisahkan' : 'Lawan cuba memisahkan ' + name + '...');
}

function pressAt(x, y) {
  const o = G.ovl;
  if (G.state !== 'OVERLAP' || !o || o.kind !== 'press') return;
  if (Math.hypot(x - o.cx, y - o.cy) > CONFIG.R * 0.8) { garip('Gagal memisahkan ' + o.name); return; }
  const P = G.phys;
  const B = CONFIG.BOUNDS, r = CONFIG.R;
  o.ids.forEach((id, i) => {
    const p = P.get(id);
    let dx = p.x - o.cx, dy = p.y - o.cy, d = Math.hypot(dx, dy);
    if (d < 1) { const a = i * 2.4; dx = Math.cos(a); dy = Math.sin(a); d = 1; }
    const nd = Math.max(d * 2.4, r * 1.5);
    p.x = Math.min(B.x1 - r, Math.max(B.x0 + r, o.cx + dx / d * nd));
    p.y = Math.min(B.y1 - r, Math.max(B.y0 + r, o.cy + dy / d * nd));
    p.group = null;
  });
  relax();
  burst(o.cx, o.cy, 14, '#8dff9a');
  SFX.clink(0.6);
  o.kind = 'done';
  toast('Terpisah!', 'sah', 0.9);
  later(1.0, runNextCluster);
}

function updateOverlap(dt) {
  const o = G.ovl;
  if (!o || o.kind !== 'press') return;
  o.t += dt;
  if (G.turn === 1) {
    if (o.t >= o.aiAt) {
      if (Math.random() < 0.85) pressAt(o.cx, o.cy);
      else pressAt(o.cx + 60, o.cy + 40);
    }
  } else if (o.t > 9) garip('Masa tamat — gagal memisahkan ' + o.name);
}

// ----- Jamban (3): susun celah >= 1.6 x diameter, tembak melalui celah -----
function makeGate(c) {
  const r = CONFIG.R, P = G.phys, B = CONFIG.BOUNDS;
  const bid = G.bulletId, tid = G.targetId;
  const pillars = c.filter(p => p.id !== bid && p.id !== tid).slice(0, 2);
  if (pillars.length < 2) return false;
  const free = c.find(p => !pillars.includes(p));
  const b = P.get(bid), t = P.get(tid);
  const L = r * 9;
  if (free === b || free === t) {
    const other = free === b ? t : b;
    let dx = free.x - other.x, dy = free.y - other.y, d = Math.hypot(dx, dy);
    if (d < L) {
      let ok = false;
      const base = d < 1 ? 0 : Math.atan2(dy, dx);
      for (let i = 0; i < 24 && !ok; i++) {
        const a = base + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.26;
        const nx = other.x + Math.cos(a) * L, ny = other.y + Math.sin(a) * L;
        if (nx > B.x0 + r && nx < B.x1 - r && ny > B.y0 + r && ny < B.y1 - r) { free.x = nx; free.y = ny; ok = true; }
      }
      if (!ok) return false;
    }
  }
  // kedudukan celah di tengah garisan peluru -> sasaran
  const mx = (b.x + t.x) / 2, my = (b.y + t.y) / 2;
  const d = Math.hypot(t.x - b.x, t.y - b.y) || 1;
  const nx = -(t.y - b.y) / d, ny = (t.x - b.x) / d;
  const off = r * (1 + CONFIG.GATE_GAP_MULT); // separuh jarak pusat: r + celah/2 (celah = 1.7 x diameter)
  const h = r * (1 + CONFIG.GATE_GAP_MULT * 1.0);
  const a1 = { x: mx + nx * h, y: my + ny * h }, a2 = { x: mx - nx * h, y: my - ny * h };
  if (!pieceFree(a1.x, a1.y, 0, null) || !pieceFree(a2.x, a2.y, 0, null)) return false;
  pillars[0].x = a1.x; pillars[0].y = a1.y;
  pillars[1].x = a2.x; pillars[1].y = a2.y;
  if (free && free !== b && free !== t) { // ceper lebihan: alih ke ruang kosong
    for (let i = 0; i < 300; i++) {
      const x = rand(B.x0 + r, B.x1 - r), y = rand(B.y0 + r, B.y1 - r);
      if (pieceFree(x, y, r * 3, [free.id])) { free.x = x; free.y = y; break; }
    }
  }
  c.forEach(p => { p.group = null; });
  relax();
  G.gate = { pillars: pillars.map(p => p.id) };
  G.ovl = { kind: 'gate', name: 'Jamban', cx: mx, cy: my, rad: h + r, t: 0 };
  setState('OVERLAP', 'FASA 3 — JAMBAN', 'Tembak peluru melalui celah antara dua tiang tanpa melanggarnya');
  toast('JAMBAN!<small>Celah ' + CONFIG.GATE_GAP_MULT + '× diameter — jangan langgar tiang</small>', '', 1.5);
  later(1.7, runNextCluster);
  return true;
}

// ----- Fasa 4: menembak -----
function handWarnFn(h) {
  for (const p of G.phys.pieces) {
    const d = Math.hypot(p.x - h.x, p.y - h.y);
    if (p.id === G.targetId ? d < h.r + p.r - 1 : d < h.r + p.r + 4) return true;
  }
  return false;
}

function placeHand(t, b) {
  const B = CONFIG.BOUNDS, hr = CONFIG.HAND_R;
  const dx = t.x - b.x, dy = t.y - b.y, d = Math.hypot(dx, dy) || 1;
  const base = Math.atan2(dy, dx);
  let best = null;
  for (let i = 0; i < 25; i++) {
    const a = base + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.3;
    const dist = t.r + hr + 6;
    const h = {
      x: Math.min(B.x1 - hr, Math.max(B.x0 + hr, t.x + Math.cos(a) * dist)),
      y: Math.min(B.y1 - hr, Math.max(B.y0 + hr, t.y + Math.sin(a) * dist)), r: hr
    };
    if (!best) best = h;
    if (!handWarnFn(h)) { best = h; break; }
  }
  G.hand = best;
}

function startAim() {
  const b = G.phys.get(G.bulletId), t = G.phys.get(G.targetId);
  if (!b || !t) { nextPick(); return; }
  G.phys.pieces.forEach(p => { p.group = null; });
  G.ovl = null;
  placeHand(t, b);
  G.handWarn = handWarnFn(G.hand);
  G.angle = Math.atan2(t.y - b.y, t.x - b.x);
  G.power = 0; G.aimT = 0;
  if (G.turn === 1) {
    const dist = Math.hypot(t.x - b.x, t.y - b.y);
    const want = (dist * surf().friction * 1.25 + 120) * (b.mass || 1); // kelajuan efektif -> kuasa mentah
    const err = Math.random() < 0.18 ? rand(-0.22, 0.22) : rand(-0.045, 0.045);
    G.ai = { fireAt: rand(1.2, 2.0), desired: Math.max(0.05, Math.min(0.95, (want - CONFIG.SPEED_MIN) / (CONFIG.SPEED_MAX - CONFIG.SPEED_MIN))) };
    G.angle += err;
    G.handWarn = false;
  }
  setState('AIM', 'FASA 4 — MENEMBAK',
    G.turn === 0 ? 'Larras (tetikus/◀▶), seret ✋, SPACE bila kuasa sesuai' : 'Lawan membidik...');
}

function updateAim(dt) {
  G.aimT += dt;
  G.power = 0.5 - 0.5 * Math.cos(G.aimT * 3.2);
  if (G.turn === 0) {
    if (G.keys.ArrowLeft) G.angle -= 1.6 * dt;
    if (G.keys.ArrowRight) G.angle += 1.6 * dt;
    G.handWarn = handWarnFn(G.hand);
  } else if ((G.aimT > G.ai.fireAt && Math.abs(G.power - G.ai.desired) < 0.06) || G.aimT > 3.8) {
    G.power = G.ai.desired; fire();
  }
}

function fire() {
  if (G.state !== 'AIM') return;
  if (G.handWarn) { garip('Tangan menyentuh ceper di papan'); return; }
  const b = G.phys.get(G.bulletId);
  const sp = launchSpeed(b, G.power);
  b.vx = Math.cos(G.angle) * sp; b.vy = Math.sin(G.angle) * sp; b.restN = 0;
  G.phys.hand = { x: G.hand.x, y: G.hand.y, r: G.hand.r };
  G.flight = { t: 0, hit: false, garip: null };
  SFX.flick(G.power);
  setState('FLIGHT', 'FASA 4 — JENTIKAN!', '');
}

function updateFlight(dt) {
  const f = G.flight, n = Math.ceil(dt / (1 / 120));
  for (let k = 0; k < n; k++) {
    f.t += dt / n;
    const ev = G.phys.step(dt / n);
    for (const e of ev) {
      if (e.t === 'pp') {
        const mA = e.a === G.bulletId || e.a === G.targetId, mB = e.b === G.bulletId || e.b === G.targetId;
        if (mA && mB) {
          if (!f.hit) { f.hit = true; burst(G.phys.get(e.a).x, G.phys.get(e.a).y, 10, '#ffd24a'); }
        } else if (mA || mB) {
          if (!f.garip) f.garip = 'Terkena ceper ketiga';
        }
        SFX.clink(e.s / 700);
      } else if (e.t === 'wall') SFX.thud(e.s / 700);
      else if (e.t === 'hand') SFX.thud(e.s / 700);
    }
  }
  if ((f.t > 0.2 && G.phys.allResting()) || f.t > CONFIG.FLIGHT_TIMEOUT) {
    G.phys.stopAll();
    resolveShot();
  }
}

function resolveShot() {
  const f = G.flight;
  G.phys.hand = null;
  let reason = f.garip;
  if (!reason && !f.hit) reason = 'Peluru tersasar langsung';
  if (reason) { garip(reason); return; }
  const P = G.phys;
  P.pieces = P.pieces.filter(p => p.id !== G.bulletId && p.id !== G.targetId);
  G.score[G.turn]++;
  G.hand = null; G.gate = null;
  setState('RESOLVE', 'SAH!', NAMES[G.turn] + ' +1 mata');
  toast('SAH! +1 mata', 'sah', 1.3);
  SFX.sah();
  if (checkWin()) return;
  later(1.5, () => {
    if (G.state !== 'RESOLVE') return;
    if (G.phys.pieces.length < 2) endRound(); else nextPick();
  });
}

function garip(reason) {
  G.phys.hand = null; G.hand = null; G.ovl = null; G.flight = null;
  G.turn = 1 - G.turn;
  setState('RESOLVE', 'GARIP!', reason);
  toast('GARIP!<small>' + reason + '</small>', 'garip', 1.7);
  SFX.garip();
  G.shake = 1;
  later(1.9, () => { if (G.state === 'RESOLVE') nextPick(); });
}
