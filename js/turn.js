// Fasa 4 (menembak), penyelesaian & Garip (logik tindihan Fasa 3 ada dalam overlap.js)

function pieceFree(x, y, minD, ignore) {
  const B = CONFIG.BOUNDS, r = CONFIG.R;
  if (x < B.x0 + r || x > B.x1 - r || y < B.y0 + r || y > B.y1 - r) return false;
  return G.phys.pieces.every(p => (ignore && ignore.includes(p.id)) || Math.hypot(p.x - x, p.y - y) >= minD);
}

function relax() {
  for (let i = 0; i < 60; i++) G.phys.step(1 / 120);
  G.phys.stopAll();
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
  if (!G.gate) G.phys.pieces.forEach(p => { p.group = null; });
  G.ovl = null;
  if (G.gate) { G.hand = null; G.handWarn = false; } // Jamban: tiada tangan penghadang
  else { placeHand(t, b); G.handWarn = handWarnFn(G.hand); }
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
    G.gate ? (G.turn === 0 ? 'JAMBAN — larras ke ceper belakang, SPACE bila kuasa sesuai (jangan langgar 3 ceper tengah)' : 'Lawan membidik melalui Jamban...')
           : (G.turn === 0 ? 'Larras (tetikus/◀▶), seret ✋, SPACE bila kuasa sesuai' : 'Lawan membidik...'));
    G.turn === 0 ? 'Laras (tetikus/◀▶), seret ✋, SPACE bila kuasa sesuai' : 'Lawan membidik...');
}

function updateAim(dt) {
  G.aimT += dt;
  G.power = 0.5 - 0.5 * Math.cos(G.aimT * 3.2);
  if (G.turn === 0) {
    if (G.keys.ArrowLeft) G.angle -= 1.6 * dt;
    if (G.keys.ArrowRight) G.angle += 1.6 * dt;
    G.handWarn = G.hand ? handWarnFn(G.hand) : false;
  } else if ((G.aimT > G.ai.fireAt && Math.abs(G.power - G.ai.desired) < 0.06) || G.aimT > 3.8) {
    G.power = G.ai.desired; fire();
  }
}

function fire() {
  if (G.state !== 'AIM') return;
  if (G.handWarn && G.hand) { garip('Tangan menyentuh ceper di papan'); return; }
  const b = G.phys.get(G.bulletId);
  const sp = launchSpeed(b, G.power);
  b.vx = Math.cos(G.angle) * sp; b.vy = Math.sin(G.angle) * sp; b.restN = 0;
  G.phys.hand = G.hand ? { x: G.hand.x, y: G.hand.y, r: G.hand.r } : null;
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
          if (!f.garip) {
            const ids = [e.a, e.b], mid = G.gate && ids.some(id => G.gate.pillars.includes(id));
            f.garip = mid ? 'Melanggar ceper tengah Jamban' : 'Terkena ceper ketiga';
          }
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
  if (G.gate) { jambanSuccess(); return; } // Jamban sah: tiada mata, serak semula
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
  G.phys.hand = null; G.hand = null; G.ovl = null; G.flight = null; G.gate = null; G.ovlDone = false; G.flower = false; G.settle = null;
  G.turn = 1 - G.turn;
  setState('RESOLVE', 'GARIP!', reason);
  toast('GARIP!<small>' + reason + '</small>', 'garip', 1.7);
  SFX.garip();
  G.shake = 1;
  later(1.9, () => { if (G.state === 'RESOLVE') nextPick(); });
}
