// Pelukisan: papan kayu jati, Tikar Mengkuang, ceper, tangan penghadang, anak panah, bar kuasa
const R = {
  board: null,

  buildBoard() {
    const W = CONFIG.W, H = CONFIG.H, B = CONFIG.BOUNDS;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    // papan kayu jati
    c.fillStyle = '#4a2a14'; c.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 60) {
      c.fillStyle = (x / 60) % 2 ? '#55311a' : '#43260f'; c.fillRect(x, 0, 60, H);
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x, 0, 2, H);
    }
    c.strokeStyle = 'rgba(0,0,0,.14)';
    for (let i = 0; i < 140; i++) {
      const x = Math.random() * W, y = Math.random() * H;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 40 + Math.random() * 60, y + Math.random() * 3 - 1.5); c.stroke();
    }
    // corak songket emas
    c.fillStyle = 'rgba(230,184,74,.8)';
    const dia = (x, y) => { c.beginPath(); c.moveTo(x, y - 7); c.lineTo(x + 7, y); c.lineTo(x, y + 7); c.lineTo(x - 7, y); c.closePath(); c.fill(); };
    for (let x = B.x0; x <= B.x1; x += 38) { dia(x, 36); dia(x, H - 36); }
    for (let y = B.y0; y <= B.y1; y += 38) { dia(34, y); dia(W - 34, y); }
    // permukaan arena (ikut pilihan Customize)
    c.save();
    c.beginPath(); c.rect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0); c.clip();
    (this.surfaces[CUSTOM.arena] || this.surfaces.mengkuang).call(this, c, B);
    c.restore();
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 10; c.strokeRect(B.x0 + 5, B.y0 + 5, B.x1 - B.x0 - 10, B.y1 - B.y0 - 10);
    c.strokeStyle = '#e6b84a'; c.lineWidth = 4; c.strokeRect(B.x0 - 2, B.y0 - 2, B.x1 - B.x0 + 4, B.y1 - B.y0 + 4);
    this.board = cv;
  },

  // ---- 3 permukaan arena (procedural) ----
  surfaces: {
    mengkuang(c, B) {
      const g = 16;
      for (let gy = B.y0; gy < B.y1; gy += g) {
        for (let gx = B.x0; gx < B.x1; gx += g) {
          const a = ((gx - B.x0) / g + (gy - B.y0) / g) % 2 === 0;
          c.fillStyle = a ? '#d9b269' : '#c99d52';
          c.fillRect(gx, gy, g, g);
          c.strokeStyle = a ? 'rgba(120,80,20,.35)' : 'rgba(255,230,160,.3)';
          c.beginPath();
          if (a) { c.moveTo(gx, gy + g / 2); c.lineTo(gx + g, gy + g / 2); } else { c.moveTo(gx + g / 2, gy); c.lineTo(gx + g / 2, gy + g); }
          c.stroke();
        }
      }
    },
    kopitiam(c, B) {
      const w = B.x1 - B.x0, h = B.y1 - B.y0;
      const bg = c.createLinearGradient(B.x0, B.y0, B.x1, B.y1);
      bg.addColorStop(0, '#f4f4f1'); bg.addColorStop(0.5, '#e3e5e6'); bg.addColorStop(1, '#cfd3d6');
      c.fillStyle = bg; c.fillRect(B.x0, B.y0, w, h);
      // urat marmar
      for (let i = 0; i < 16; i++) {
        let x = B.x0 + Math.random() * w, y = B.y0 + Math.random() * h, a = Math.random() * 6.283;
        c.strokeStyle = 'rgba(' + (90 + Math.random() * 40 | 0) + ',' + (100 + Math.random() * 40 | 0) + ',115,' + (0.1 + Math.random() * 0.18) + ')';
        c.lineWidth = 0.6 + Math.random() * 1.4;
        c.beginPath(); c.moveTo(x, y);
        for (let k = 0; k < 14; k++) { a += (Math.random() - 0.5) * 1.1; x += Math.cos(a) * 26; y += Math.sin(a) * 26; c.lineTo(x, y); }
        c.stroke();
      }
      // kilauan cahaya
      const sh = c.createLinearGradient(B.x0, B.y1, B.x1, B.y0);
      sh.addColorStop(0.28, 'rgba(255,255,255,0)'); sh.addColorStop(0.42, 'rgba(255,255,255,.55)');
      sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(0.7, 'rgba(255,255,255,.25)'); sh.addColorStop(0.76, 'rgba(255,255,255,0)');
      c.fillStyle = sh; c.fillRect(B.x0, B.y0, w, h);
      c.lineWidth = 1;
    },
    simen(c, B) {
      const w = B.x1 - B.x0, h = B.y1 - B.y0;
      c.fillStyle = '#8b8d8e'; c.fillRect(B.x0, B.y0, w, h);
      for (let i = 0; i < 5500; i++) {
        const v = 90 + Math.random() * 90 | 0;
        c.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 2) + ',' + (0.25 + Math.random() * 0.4) + ')';
        const s = Math.random() < 0.1 ? 3 : Math.random() < 0.4 ? 2 : 1;
        c.fillRect(B.x0 + Math.random() * w, B.y0 + Math.random() * h, s, s);
      }
      // tompokan lembap
      for (let i = 0; i < 14; i++) {
        const x = B.x0 + Math.random() * w, y = B.y0 + Math.random() * h, r = 40 + Math.random() * 90;
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, Math.random() < 0.5 ? 'rgba(60,60,60,.14)' : 'rgba(200,200,200,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      // retakan kecil
      c.strokeStyle = 'rgba(30,30,30,.55)'; c.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) {
        let x = B.x0 + Math.random() * w, y = B.y0 + Math.random() * h, a = Math.random() * 6.283;
        c.beginPath(); c.moveTo(x, y);
        for (let k = 0; k < 9; k++) { a += (Math.random() - 0.5) * 1.3; x += Math.cos(a) * 14; y += Math.sin(a) * 14; c.lineTo(x, y); }
        c.stroke();
      }
      c.lineWidth = 1;
    }
  },

  // ---- ceper dengan gerigi logam & label ikut skin ----
  cap(c, x, y, r, label, glow, skinKey) {
    const L = skinOf(skinKey || 'kicap').look;
    c.save(); c.translate(x, y);
    if (glow) { c.shadowColor = glow; c.shadowBlur = 18; }
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(3, 5, r, r * 0.9, 0, 0, 6.283); c.fill();
    c.shadowBlur = glow ? 18 : 0;
    // gerigi (crimped edge)
    c.beginPath();
    const n = 14;
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * 6.283, rr = i % 2 ? r - 3 : r;
      c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath();
    const gr = c.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
    gr.addColorStop(0, L.rim[0]); gr.addColorStop(1, L.rim[1]);
    c.fillStyle = gr; c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = L.outline; c.globalAlpha = 0.5; c.lineWidth = 1; c.stroke(); c.globalAlpha = 1;
    // muka label
    const fr = r - 6;
    const g2 = c.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, fr);
    g2.addColorStop(0, L.face[0]); g2.addColorStop(1, L.face[1]);
    c.fillStyle = g2; c.beginPath(); c.arc(0, 0, fr, 0, 6.283); c.fill();
    c.save(); c.beginPath(); c.arc(0, 0, fr, 0, 6.283); c.clip();
    this.capLabel(c, L, fr);
    c.restore();
    c.strokeStyle = L.accent; c.lineWidth = Math.max(1, r * 0.06);
    c.beginPath(); c.arc(0, 0, fr - 1.5, 0, 6.283); c.stroke();
    // nombor
    c.fillStyle = L.ink; c.strokeStyle = L.outline; c.lineWidth = 3;
    c.font = 'bold ' + Math.round(r * 0.9) + 'px Verdana'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.strokeText(label, 0, 1); c.fillText(label, 0, 1);
    c.restore();
  },

  // corak label di dalam muka ceper (sudah di-clip ke bulatan)
  capLabel(c, L, fr) {
    c.fillStyle = L.accent; c.strokeStyle = L.accent;
    if (L.label === 'kicap') { // jalur emas retro + titik
      c.globalAlpha = 0.9; c.fillRect(-fr, -fr * 0.62, fr * 2, fr * 0.1); c.fillRect(-fr, fr * 0.52, fr * 2, fr * 0.1);
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * fr * 0.3, fr * 0.78, fr * 0.05, 0, 6.283); c.fill(); }
      c.beginPath(); c.arc(0, -fr * 0.82, fr * 0.07, 0, 6.283); c.fill();
      c.globalAlpha = 1;
    } else if (L.label === 'sos') { // kelopak tomato + sinar kuning
      c.globalAlpha = 0.85;
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - 0.14) * fr, Math.sin(a - 0.14) * fr); c.lineTo(Math.cos(a + 0.14) * fr, Math.sin(a + 0.14) * fr); c.closePath(); c.fill();
      }
      c.globalAlpha = 1; c.fillStyle = L.face[0]; c.beginPath(); c.arc(0, 0, fr * 0.55, 0, 6.283); c.fill();
    } else { // oren: jalur gelombang putih + biru
      c.globalAlpha = 0.95; c.lineWidth = fr * 0.14; c.strokeStyle = L.accent;
      for (const k of [-0.6, 0.6]) { c.beginPath(); for (let i = -10; i <= 10; i++) { const px = i * fr * 0.1, py = k * fr + Math.sin(i * 0.9) * fr * 0.09; i === -10 ? c.moveTo(px, py) : c.lineTo(px, py); } c.stroke(); }
      c.strokeStyle = L.accent2; c.lineWidth = fr * 0.1;
      c.beginPath(); c.arc(0, 0, fr * 0.62, 0, 6.283); c.stroke();
      c.globalAlpha = 1;
    }
  },

  text(c, s, x, y, size, col, align) {
    c.font = 'bold ' + size + 'px "Trebuchet MS",Verdana,sans-serif';
    c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.7)'; c.strokeText(s, x, y);
    c.fillStyle = col || '#fff3d6'; c.fillText(s, x, y);
  },

  draw(c) {
    const W = CONFIG.W, H = CONFIG.H;
    if (!this.board) this.buildBoard();
    c.save();
    if (G.shake > 0) c.translate((Math.random() - 0.5) * G.shake * 22, (Math.random() - 0.5) * G.shake * 22);
    c.drawImage(this.board, 0, 0);
    const st = G.state;
    if (st === 'MENU') {
      [[240, 200, 1], [650, 170, 2], [420, 380, 3], [640, 420, 4], [230, 440, 5]].forEach(a => this.cap(c, a[0], a[1], CONFIG.R * 1.3, a[2], null, CUSTOM.skin));
    } else if (st === 'WEIGH') this.drawWeigh(c);
    else this.drawTable(c);
    for (const p of G.particles) {
      c.globalAlpha = Math.max(0, p.life / p.max); c.fillStyle = p.col;
      c.beginPath(); c.arc(p.x, p.y, 3, 0, 6.283); c.fill();
    }
    c.globalAlpha = 1;
    c.restore();
  },

  drawWeigh(c) {
    const w = G.w; if (!w) return;
    this.text(c, 'TIMBANG CEPER', 450, 100, 26, '#e6b84a');
    // tapak tangan
    c.fillStyle = '#e0a878'; c.beginPath(); c.ellipse(450, 235, 120, 72, 0, 0, 6.283); c.fill();
    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(450, 245, 100, 52, 0, 0, 6.283); c.fill();
    const res = w.res[w.who];
    const off = w.stage === 'result' || w.stage === 'ai' && res !== null ? (res === 0 ? 120 : res === 1 ? -26 : 0) : 0;
    for (let i = 0; i < 5; i++) {
      const bob = res === 1 ? Math.sin(G.t * 8 + i) * 4 : 0;
      this.cap(c, 390 + i * 30, 215 + (i % 2) * 22 + off + bob, CONFIG.R * 0.8, i + 1, null, CUSTOM.skin);
    }
    // bar
    const x0 = 200, bw = 500, y = 400;
    c.fillStyle = '#2a1608'; c.fillRect(x0 - 4, y - 4, bw + 8, 36);
    c.fillStyle = '#7a3a2a'; c.fillRect(x0, y, bw, 28);
    c.fillStyle = '#2f8a3a'; c.fillRect(x0 + bw * (0.5 - 0.17), y, bw * 0.34, 28);
    c.fillStyle = '#e6b84a'; c.fillRect(x0 + bw * (0.5 - 0.06), y, bw * 0.12, 28);
    const mx = x0 + bw * w.pos;
    c.fillStyle = '#fff'; c.fillRect(mx - 3, y - 12, 6, 52);
    this.text(c, 'Emas = Lekat (2)   Hijau = Sambut (1)   Merah = Jatuh (0)', 450, 450, 14);
    this.text(c, 'ANDA: ' + (w.res[0] === null ? '-' : w.res[0]) + '     LAWAN: ' + (w.res[1] === null ? '-' : w.res[1]), 450, 490, 22, '#e6b84a');
    if (w.msg) this.text(c, w.msg, 450, 345, 20, '#8dff9a');
  },

  drawTable(c) {
    const P = G.phys.pieces, st = G.state, B = CONFIG.BOUNDS;
    const bullet = G.phys.get(G.bulletId), target = G.phys.get(G.targetId);
    const show = st === 'AIM' || st === 'FLIGHT' || st === 'RESOLVE';
    // celah jamban
    if (G.gate) {
      const a = G.phys.get(G.gate.pillars[0]), b = G.phys.get(G.gate.pillars[1]);
      if (a && b) {
        c.setLineDash([8, 6]); c.strokeStyle = '#8dff9a'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]);
        this.text(c, 'CELAH', (a.x + b.x) / 2, (a.y + b.y) / 2 - 12, 14, '#8dff9a');
      }
    }
    // bayang ruang kosong sasaran + tangan
    if (G.hand && (st === 'AIM' || st === 'FLIGHT')) {
      const h = G.hand;
      c.fillStyle = G.handWarn ? 'rgba(255,60,40,.35)' : 'rgba(255,220,170,.35)';
      c.strokeStyle = G.handWarn ? '#ff5a4a' : '#e6b84a'; c.lineWidth = 3;
      c.beginPath(); c.arc(h.x, h.y, h.r, 0, 6.283); c.fill(); c.stroke();
      c.font = '38px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000';
      c.fillText('✋', h.x, h.y + 2);
      if (G.handWarn) this.text(c, 'TERLALU HAMPIR!', h.x, h.y - h.r - 10, 13, '#ff5a4a');
    }
    for (const p of P) {
      let glow = null;
      if (p.id === G.bulletId) glow = '#ffd24a';
      else if (p.id === G.targetId) glow = '#ff4a3a';
      if (G.gate && G.gate.pillars.indexOf(p.id) >= 0) glow = '#8dff9a';
      this.cap(c, p.x, p.y, p.r, p.id, glow, p.skin || CUSTOM.skin);
      if (st === 'PICK' && G.turn === 0 && Math.hypot(G.mouse.x - p.x, G.mouse.y - p.y) < p.r + 6) {
        c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, p.r + 6, 0, 6.283); c.stroke();
      this.cap(c, p.x, p.y, p.r, p.id, glow);
      if (humanCanPick() && Math.hypot(G.mouse.x - p.x, G.mouse.y - p.y) < p.r + 6 && p.id !== G.bulletId) {
        c.strokeStyle = st === 'DISCARD' ? '#ff7a6a' : '#fff'; c.lineWidth = 3;
        c.beginPath(); c.arc(p.x, p.y, p.r + 6, 0, 6.283); c.stroke();
      }
      if (st === 'DISCARD') { // semua ceper boleh dibuang: kerlipan lembut
        c.strokeStyle = 'rgba(255,122,106,' + (0.35 + 0.25 * Math.sin(G.t * 6)) + ')'; c.lineWidth = 2;
        c.beginPath(); c.arc(p.x, p.y, p.r + 5, 0, 6.283); c.stroke();
      }
    }
    if (bullet) this.text(c, 'PELURU', bullet.x, bullet.y - bullet.r - 12, 12, '#ffd24a');
    if (target && st !== 'RESOLVE' && st !== 'PICK') {
      const pulse = 1 + 0.12 * Math.sin(G.t * 8);
      c.strokeStyle = '#ff4a3a'; c.lineWidth = 3;
      c.beginPath(); c.arc(target.x, target.y, (target.r + 8) * pulse, 0, 6.283); c.stroke();
      this.text(c, 'SASARAN', target.x, target.y - target.r - 14, 12, '#ff7a6a');
    }
    // petunjuk tindihan
    if (st === 'OVERLAP' && G.ovl) {
      const o = G.ovl, pulse = 1 + 0.1 * Math.sin(G.t * 7);
      c.strokeStyle = '#8dff9a'; c.lineWidth = 3; c.setLineDash([6, 6]);
      c.beginPath(); c.arc(o.cx, o.cy, (o.rad + 22) * pulse, 0, 6.283); c.stroke(); c.setLineDash([]);
      this.text(c, o.name.toUpperCase(), o.cx, o.cy - o.rad - 44, 20, '#8dff9a');
      if (G.turn === 0) {
        c.strokeStyle = '#fff'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(G.mouse.x - 10, G.mouse.y); c.lineTo(G.mouse.x + 10, G.mouse.y); c.moveTo(G.mouse.x, G.mouse.y - 10); c.lineTo(G.mouse.x, G.mouse.y + 10); c.stroke();
      }
    }
    if (st === 'DISCARD') this.text(c, G.turn === 0 ? 'BUANG 1 CEPER — klik satu' : 'Lawan membuang 1 ceper...', 450, 50, 18, '#ff7a6a');
    if (st === 'TARGET') this.text(c, G.targetId ? 'SASARAN DIPILIH' : (G.turn === 1 ? 'PILIH SASARAN untuk lawan — klik satu' : 'Lawan memilih Sasaran...'), 450, 50, 18, '#ff7a6a');
    // anak panah arah + bar kuasa
    if (st === 'AIM' && bullet) {
      const sp = launchSpeed(bullet, G.power), len = Math.max(30, sp / surf().friction);
      const ca = Math.cos(G.angle), sa = Math.sin(G.angle);
      c.setLineDash([4, 8]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(bullet.x, bullet.y); c.lineTo(bullet.x + ca * 900, bullet.y + sa * 900); c.stroke(); c.setLineDash([]);
      const ex = bullet.x + ca * len, ey = bullet.y + sa * len;
      c.strokeStyle = '#ffd24a'; c.fillStyle = '#ffd24a'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(bullet.x + ca * bullet.r, bullet.y + sa * bullet.r); c.lineTo(ex, ey); c.stroke();
      c.beginPath(); c.moveTo(ex + ca * 16, ey + sa * 16); c.lineTo(ex - sa * 10, ey + ca * 10); c.lineTo(ex + sa * 10, ey - ca * 10); c.closePath(); c.fill();
      // bar kuasa
      const bx = 250, by = 548, bw = 400;
      c.fillStyle = '#2a1608'; c.fillRect(bx - 4, by - 4, bw + 8, 26);
      const gr = c.createLinearGradient(bx, 0, bx + bw, 0);
      gr.addColorStop(0, '#4fbf5a'); gr.addColorStop(0.6, '#e6c84a'); gr.addColorStop(1, '#e64a3a');
      c.fillStyle = gr; c.fillRect(bx, by, bw * G.power, 18);
      c.fillStyle = '#fff'; c.fillRect(bx + bw * G.power - 2, by - 6, 4, 30);
      this.text(c, 'KUASA', bx - 36, by + 10, 13, '#e6b84a');
      this.text(c, G.turn === 0 ? 'SPACE = JENTIK' : 'Lawan membidik...', bx + bw + 70, by + 10, 13, '#e6b84a');
    }
  }
};
