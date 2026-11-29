// Gelung utama, input, UI
const cv = $('game'), ctx = cv.getContext('2d');

function fitCanvas() {
  const st = $('stage'), w = st.clientWidth, h = st.clientHeight;
  if (!w || !h) return;
  const s = Math.min(w / CONFIG.W, h / CONFIG.H);
  cv.style.width = Math.floor(CONFIG.W * s) + 'px';
  cv.style.height = Math.floor(CONFIG.H * s) + 'px';
}

function toCanvas(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * CONFIG.W / r.width, y: (e.clientY - r.top) * CONFIG.H / r.height };
}

function startMatch() {
  SFX.unlock();
  resetMatch();
  const sel = document.querySelector('input[name=goal]:checked');
  G.goal = sel ? parseInt(sel.value, 10) : 12;
  startWeigh();
}

function goMenu() {
  resetMatch();
  setState('MENU', 'CEPER', 'Permainan tradisional Melayu');
}

function canPause() { return G.state !== 'MENU' && G.state !== 'GAMEOVER'; }

function setPaused(p) {
  if (p && !canPause()) return;
  G.paused = p;
  G.keys = {}; G.dragging = false; // tiada kekunci tersangkut
  $('pause').classList.toggle('hidden', !p);
}

function humanFire() {
  if (G.paused) return;
  if (G.state === 'WEIGH' && G.w && G.w.who === 0) weighPress();
  else if (G.state === 'AIM' && G.turn === 0) fire();
  else overlapFire();
}

cv.addEventListener('pointerdown', e => {
  SFX.unlock();
  if (G.paused) return;
  const p = toCanvas(e); G.mouse = p;
  if (G.state === 'WEIGH') { humanFire(); return; }
  if (humanCanPick()) {
    const hit = G.phys.pieces.find(q => Math.hypot(q.x - p.x, q.y - p.y) < q.r + 8);
    if (hit) humanChoose(hit.id);
    return;
  }
  if (G.state === 'OVERLAP') { overlapPointer(p); return; }
  if (G.turn !== 0) return;
  if (G.state === 'AIM') {
    if (G.hand && Math.hypot(p.x - G.hand.x, p.y - G.hand.y) < G.hand.r + 12) {
      G.dragging = true; try { cv.setPointerCapture(e.pointerId); } catch (_) { }
    } else aimAt(p);
  }
});

function aimAt(p) {
  const b = G.phys.get(G.bulletId);
  if (b) G.angle = Math.atan2(p.y - b.y, p.x - b.x);
}

cv.addEventListener('pointermove', e => {
  if (G.paused) return;
  const p = toCanvas(e); G.mouse = p;
  if (G.state !== 'AIM' || G.turn !== 0) return;
  if (G.dragging && G.hand) {
    const B = CONFIG.BOUNDS, hr = G.hand.r;
    G.hand.x = Math.min(B.x1 - hr, Math.max(B.x0 + hr, p.x));
    G.hand.y = Math.min(B.y1 - hr, Math.max(B.y0 + hr, p.y));
  } else if (e.pointerType === 'mouse') aimAt(p);
});

['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { G.dragging = false; }));

window.addEventListener('keydown', e => {
  SFX.unlock();
  if (CU.open) { if (e.code === 'Escape') CU.close(false); if (e.code === 'Space') e.preventDefault(); return; }
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (e.code === 'Escape' && !$('howto').classList.contains('hidden')) { $('howto').classList.add('hidden'); return; }
  if (!$('howto').classList.contains('hidden')) return;
  if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
    if (G.paused) setPaused(false); else if (canPause()) setPaused(true);
    return;
  }
  if (G.paused) { if (e.code === 'Space') e.preventDefault(); return; }
  if (e.code === 'Space') {
    e.preventDefault();
    if (G.state === 'MENU') startMatch(); else if (G.state === 'GAMEOVER') startMatch(); else humanFire();
    return;
  }
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { G.keys[e.code] = true; e.preventDefault(); }
  if (/^Digit[1-5]$/.test(e.code)) humanChoose(parseInt(e.code.slice(5), 10));
});
window.addEventListener('keyup', e => { G.keys[e.code] = false; });
window.addEventListener('blur', () => { G.keys = {}; G.dragging = false; });
window.addEventListener('resize', fitCanvas);

function holdBtn(id, key) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); G.keys[key] = true; });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, () => { G.keys[key] = false; }));
}
holdBtn('btnLeft', 'ArrowLeft');
holdBtn('btnRight', 'ArrowRight');
$('btnFire').addEventListener('click', () => { SFX.unlock(); humanFire(); });

function toggleMute() {
  const m = SFX.toggle();
  $('btnMute').textContent = m ? '🔇' : '🔊';
}
$('btnMute').addEventListener('click', toggleMute);
$('btnSkip').addEventListener('click', () => { if (G.turn === 0 && !G.paused) skipTakeout(); });
$('btnPause').addEventListener('click', () => { $('btnPause').blur(); setPaused(true); });
$('btnResume').addEventListener('click', () => setPaused(false));
$('btnRestart').addEventListener('click', startMatch);
$('btnPauseMenu').addEventListener('click', goMenu);
$('btnStart').addEventListener('click', startMatch);
$('btnAgain').addEventListener('click', startMatch);
$('btnMenu').addEventListener('click', goMenu);
$('btnHow').addEventListener('click', () => $('howto').classList.remove('hidden'));
$('btnHowClose').addEventListener('click', () => $('howto').classList.add('hidden'));

// gelung
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.paused) { R.draw(ctx); requestAnimationFrame(frame); return; } // `last` sentiasa dikemas kini => tiada lonjakan dt
  G.t += dt; G.stateT += dt;

  // pemasa
  const due = [], keep = [];
  for (const tm of G.timers) { tm.t -= dt; (tm.t <= 0 ? due : keep).push(tm); }
  G.timers = keep;
  due.forEach(tm => tm.fn());

  switch (G.state) {
    case 'WEIGH': updateWeigh(dt); break;
    case 'OVERLAP': updateOverlap(dt); break;
    case 'SETTLE': updateSettle(dt); break;
    case 'AIM': updateAim(dt); break;
    case 'FLIGHT': if (G.flight) updateFlight(dt); break;
  }
  for (const p of G.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  G.particles = G.particles.filter(p => p.life > 0);
  G.shake = Math.max(0, G.shake - dt * 2.5);

  R.draw(ctx);
  requestAnimationFrame(frame);
}

fitCanvas();
setState('MENU', 'CEPER', 'Permainan tradisional Melayu');
requestAnimationFrame(frame);
