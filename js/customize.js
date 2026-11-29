// Skrin Customize: pilih Arena & Ceper, bar statistik, pratonton langsung (fizik sebenar)
const CU = {
  tab: 'arena', draft: null, pv: null, bg: null, raf: 0, last: 0, open: false,

  show() {
    this.draft = { arena: CUSTOM.arena, skin: CUSTOM.skin };
    this.open = true;
    $('custom').classList.remove('hidden');
    this.setTab('arena');
    this.resetPreview();
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(t => this.loop(t));
  },

  close(save) {
    if (save) {
      const changedArena = this.draft.arena !== CUSTOM.arena;
      CUSTOM.arena = this.draft.arena;
      CUSTOM.skin = this.draft.skin;
      saveCustom();
      if (changedArena) R.board = null; // bina semula latar papan
      // Segerakkan skin & mass pada semua ceper aktif di papan permainan
      if (typeof G !== 'undefined' && G.phys && G.phys.pieces) {
        const m = skinOf(CUSTOM.skin).mass;
        G.phys.pieces.forEach(p => { p.skin = CUSTOM.skin; p.mass = m; });
      }
    }
    this.open = false;
    cancelAnimationFrame(this.raf);
    $('custom').classList.add('hidden');
  },

  setTab(t) {
    this.tab = t;
    $('tabArena').classList.toggle('on', t === 'arena');
    $('tabSkin').classList.toggle('on', t === 'skin');
    this.renderList();
  },

  statBars(stats) {
    return stats.map(s => '<div class="stat"><span>' + s[0] + '</span><i><u style="width:' + Math.round(s[1] * 100) + '%"></u></i></div>').join('');
  },

  renderList() {
    const list = $('custList'); list.innerHTML = '';
    const src = this.tab === 'arena' ? ARENA_CONFIG : CEPER_SKINS_CONFIG;
    for (const key of Object.keys(src)) {
      const it = src[key];
      const b = document.createElement('button');
      b.className = 'opt' + (this.draft[this.tab] === key ? ' sel' : '');
      const th = document.createElement('canvas'); th.width = 56; th.height = 56;
      this.drawThumb(th.getContext('2d'), key);
      const d = document.createElement('div');
      d.innerHTML = '<b>' + it.name + '</b><small>' + it.desc + '</small>' + this.statBars(it.stats) +
        (this.tab === 'skin' ? '<div class="stat"><span>Jisim</span><small>' + it.mass.toFixed(2) + '</small></div>' : '');
      b.appendChild(th); b.appendChild(d);
      b.addEventListener('click', () => {
        this.draft[this.tab] = key;
        if (this.tab === 'skin' && this.pv) {
          const m = skinOf(key).mass;
          this.pv.pieces.forEach(p => { p.skin = key; p.mass = m; });
        }
        this.renderList();
        this.resetPreview();
      });
      list.appendChild(b);
    }
    this.updateInfo();
  },

  updateInfo() {
    const a = ARENA_CONFIG[this.draft.arena], s = skinOf(this.draft.skin);
    $('custInfo').innerHTML = '<b>' + a.name + '</b> + <b>' + s.name + '</b><br>Jisim ' + s.mass.toFixed(2) + ' · Geseran ' + a.friction.toFixed(1);
  },

  drawThumb(c, key) {
    if (this.tab === 'arena') {
      c.save(); c.beginPath(); c.rect(0, 0, 56, 56); c.clip();
      c.scale(56 / 200, 56 / 200);
      R.surfaces[key].call(R, c, { x0: 0, y0: 0, x1: 200, y1: 200 });
      c.restore();
    } else {
      R.cap(c, 28, 28, 22, '', null, key);
    }
  },

  // ---- pratonton langsung ----
  makeBg() {
    const W = 360, H = 200, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    R.surfaces[this.draft.arena].call(R, c, { x0: 0, y0: 0, x1: W, y1: H });
    this.bg = cv;
  },

  resetPreview() {
    this.makeBg();
    const P = new Physics({ x0: 6, y0: 6, x1: 354, y1: 194 });
    P.surface = ARENA_CONFIG[this.draft.arena];
    const r = 16, sk = this.draft.skin, m = skinOf(sk).mass;
    const mk = (id, x) => ({ id, x, y: 100, vx: 0, vy: 0, r, restN: 99, group: null, skin: sk, mass: m });
    // SEMUA 3 ceper dalam pratonton menggunakan skin yang dipilih
    P.pieces = [mk(1, 60), mk(2, 240), mk(3, 290)];
    this.pv = P; this.shot = false;
    this.updateInfo();
  },

  shoot() {
    if (!this.pv) return;
    this.resetPreview();
    const p = this.pv.pieces[0];
    p.vx = 700 / p.mass; p.vy = (Math.random() - 0.5) * 40; p.restN = 0; // impuls sama, jisim berbeza
  },

  loop(now) {
    if (!this.open) return;
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    const P = this.pv, n = Math.ceil(dt / (1 / 120));
    for (let i = 0; i < n; i++) P.step(dt / n);
    const cv = $('prevCv'), c = cv.getContext('2d');
    c.drawImage(this.bg, 0, 0);
    for (const p of P.pieces) R.cap(c, p.x, p.y, p.r, p.id === 1 ? '▶' : '', null, p.skin);
    this.raf = requestAnimationFrame(t => this.loop(t));
  }
};

$('btnCustom').addEventListener('click', () => CU.show());
$('btnCustomSave').addEventListener('click', () => CU.close(true));
$('tabArena').addEventListener('click', () => CU.setTab('arena'));
$('tabSkin').addEventListener('click', () => CU.setTab('skin'));
$('btnPrevShot').addEventListener('click', () => CU.shoot());
$('btnPrevReset').addEventListener('click', () => CU.resetPreview());
