// Synthesizer bunyi Web Audio API (tanpa fail audio luaran)
const SFX = (function () {
  let ac = null, master = null, muted = false;
  const last = {};

  function ensure() {
    if (!ac) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ac = new AC();
        master = ac.createGain();
        master.gain.value = 0.5;
        master.connect(ac.destination);
      } catch (e) { ac = null; }
    }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  }

  function throttle(key, ms) {
    const n = performance.now();
    if (last[key] && n - last[key] < ms) return true;
    last[key] = n;
    return false;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensure() || muted) return;
    const t0 = ac.currentTime + (delay || 0);
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, freq, delay) {
    if (!ensure() || muted) return;
    const t0 = ac.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ac.createBufferSource();
    s.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq || 1500;
    const g = ac.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t0);
  }

  return {
    unlock: ensure,
    isMuted: () => muted,
    toggle() { muted = !muted; if (!muted) ensure(); return muted; },
    flick(p) { noise(0.08, 0.35 + 0.3 * (p || 0), 1800); tone(180 + 200 * (p || 0), 0.1, 'triangle', 0.25, 80); },
    clink(i) {
      if (throttle('clink', 35)) return;
      const v = 0.12 + 0.3 * Math.min(1, i || 0.5);
      tone(2400, 0.22, 'sine', v, 2300);
      tone(3700, 0.16, 'sine', v * 0.6, 3600);
      tone(5200, 0.1, 'sine', v * 0.3);
    },
    thud(i) {
      if (throttle('thud', 50)) return;
      tone(140, 0.12, 'sine', 0.1 + 0.2 * Math.min(1, i || 0.4), 60);
    },
    tick() { tone(900, 0.05, 'square', 0.08); },
    click() { tone(520, 0.06, 'triangle', 0.15, 700); },
    catchSound(n) { tone(660, 0.12, 'triangle', 0.25); if (n > 1) tone(990, 0.18, 'triangle', 0.25, null, 0.1); },
    drop() { tone(300, 0.35, 'sawtooth', 0.15, 90); noise(0.2, 0.2, 800); },
    garip() {
      tone(220, 0.35, 'sawtooth', 0.28, 70);
      tone(165, 0.45, 'square', 0.18, 55, 0.12);
      noise(0.25, 0.2, 500, 0.05);
    },
    sah() { tone(523, 0.15, 'triangle', 0.3); tone(659, 0.15, 'triangle', 0.3, null, 0.12); tone(784, 0.3, 'triangle', 0.3, null, 0.24); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.28, 'triangle', 0.3, null, i * 0.13)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.2, null, i * 0.16)); }
  };
})();
