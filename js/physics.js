// Enjin fizik bulatan 2D ringan untuk CEPER
// Menyokong: geseran tikar, lantunan dinding, perlanggaran bulatan, tangan penghadang (statik),
// sleep/rest state automatik, dan pengesanan tindihan (overlapRatio).

const REST_FRAMES = 12;

// putar vektor halaju sebanyak sudut a (radian)
function rotVel(p, a) {
  const c = Math.cos(a), s = Math.sin(a), x = p.vx * c - p.vy * s;
  p.vy = p.vx * s + p.vy * c; p.vx = x;
}

class Physics {
  constructor(bounds) {
    this.b = bounds;
    this.pieces = [];
    this.hand = null; // {x,y,r} - halangan statik
  }

  clear() { this.pieces = []; this.hand = null; }
  get(id) { return this.pieces.find(p => p.id === id); }

  // satu langkah simulasi; pulangkan senarai peristiwa perlanggaran
  step(dt) {
    const ev = [];
    const B = this.b, P = this.pieces;
    const S = this.surface || surf(); // {friction, wallRest, pieceRest, roughness}
    const damp = Math.exp(-S.friction * dt);
    const rough = S.roughness || 0;

    for (const p of P) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= damp; p.vy *= damp;
      // permukaan tidak rata: arah sedikit tersasar semasa bergesel
      if (rough && (p.vx * p.vx + p.vy * p.vy) > 900) rotVel(p, (Math.random() - 0.5) * rough * dt * 6);
      let hit = false;
      if (p.x - p.r < B.x0) { p.x = B.x0 + p.r; if (p.vx < 0) { ev.push({ t: 'wall', s: -p.vx }); p.vx = -p.vx * S.wallRest; hit = true; } }
      if (p.x + p.r > B.x1) { p.x = B.x1 - p.r; if (p.vx > 0) { ev.push({ t: 'wall', s: p.vx }); p.vx = -p.vx * S.wallRest; hit = true; } }
      if (p.y - p.r < B.y0) { p.y = B.y0 + p.r; if (p.vy < 0) { ev.push({ t: 'wall', s: -p.vy }); p.vy = -p.vy * S.wallRest; hit = true; } }
      if (p.y + p.r > B.y1) { p.y = B.y1 - p.r; if (p.vy > 0) { ev.push({ t: 'wall', s: p.vy }); p.vy = -p.vy * S.wallRest; hit = true; } }
      if (hit && rough) rotVel(p, (Math.random() - 0.5) * 0.3 * rough);
    }

    for (let i = 0; i < P.length; i++) {
      for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j];
        if (a.group && a.group === b.group) continue; // ceper bertindih dalam kumpulan sama
        let dx = b.x - a.x, dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        const min = a.r + b.r;
        if (d >= min) continue;
        if (d < 1e-4) { const ang = Math.random() * 6.283; dx = Math.cos(ang); dy = Math.sin(ang); d = 1e-4; }
        const nx = dx / d, ny = dy / d;
        const ma = a.mass || 1, mb = b.mass || 1;
        const ov = min - d; // pisahkan ikut jisim: yang ringan beralih lebih banyak
        a.x -= nx * ov * (mb / (ma + mb)); a.y -= ny * ov * (mb / (ma + mb));
        b.x += nx * ov * (ma / (ma + mb)); b.y += ny * ov * (ma / (ma + mb));
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rv < 0) {
          // impuls: j = -(1+e) * vrel / (1/m1 + 1/m2)  => momentum m1v1 + m2v2 terpelihara
          const j2 = -(1 + S.pieceRest) * rv / (1 / ma + 1 / mb);
          a.vx -= j2 * nx / ma; a.vy -= j2 * ny / ma;
          b.vx += j2 * nx / mb; b.vy += j2 * ny / mb;
          if (rough) { rotVel(a, (Math.random() - 0.5) * 0.36 * rough); rotVel(b, (Math.random() - 0.5) * 0.36 * rough); }
          ev.push({ t: 'pp', a: a.id, b: b.id, s: -rv });
        }
      }
    }

    if (this.hand) {
      const h = this.hand;
      for (const p of P) {
        let dx = p.x - h.x, dy = p.y - h.y;
        let d = Math.hypot(dx, dy);
        const min = h.r + p.r;
        if (d >= min) continue;
        if (d < 1e-4) { dx = 1; dy = 0; d = 1; }
        const nx = dx / d, ny = dy / d;
        p.x = h.x + nx * min; p.y = h.y + ny * min;
        const vn = p.vx * nx + p.vy * ny;
        if (vn < 0) {
          p.vx -= (1 + S.pieceRest) * vn * nx;
          p.vy -= (1 + S.pieceRest) * vn * ny;
          ev.push({ t: 'hand', id: p.id, s: -vn });
        }
      }
    }

    // sleep / rest state
    for (const p of P) {
      if (Math.hypot(p.vx, p.vy) < CONFIG.REST_SPEED) {
        p.restN = Math.min(REST_FRAMES + 1, (p.restN || 0) + 1);
        if (p.restN >= REST_FRAMES) { p.vx = 0; p.vy = 0; }
      } else p.restN = 0;
    }
    return ev;
  }

  allResting() {
    return this.pieces.every(p => (p.restN || 0) >= REST_FRAMES && p.vx === 0 && p.vy === 0);
  }

  stopAll() { for (const p of this.pieces) { p.vx = 0; p.vy = 0; p.restN = REST_FRAMES; } }
}

// Nisbah tindihan 0..1: 0 = hanya bersentuh, 1 = pusat sama
function overlapRatio(a, b) {
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  return Math.max(0, Math.min(1, 1 - d / (a.r + b.r)));
}

// Kumpulan ceper bertindih (komponen bersambung) bersaiz >= 2
function findClusters(pieces, threshold) {
  const seen = new Set(), out = [];
  for (const s of pieces) {
    if (seen.has(s.id)) continue;
    const comp = [], stack = [s];
    seen.add(s.id);
    while (stack.length) {
      const c = stack.pop();
      comp.push(c);
      for (const o of pieces) {
        if (!seen.has(o.id) && overlapRatio(c, o) >= threshold) { seen.add(o.id); stack.push(o); }
      }
    }
    if (comp.length >= 2) out.push(comp);
  }
  return out;
}
