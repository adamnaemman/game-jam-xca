// Tetapan global permainan CEPER
const CONFIG = {
  JAM_CODE: 'xsolla-game-jam-28-nov',
  W: 900, H: 600,
  // kawasan main (Tikar Mengkuang)
  BOUNDS: { x0: 70, y0: 70, x1: 830, y1: 530 },
  R: 26,                 // jejari ceper
  HAND_R: 32,            // jejari tangan penghadang
  FRICTION: 1.8,         // geseran tikar (redaman eksponen / saat)
  WALL_REST: 0.55,       // lantunan dinding papan
  PIECE_REST: 0.85,      // lantunan antara ceper
  REST_SPEED: 8,         // bawah ini = berhenti (sleep)
  SPEED_MIN: 120,
  SPEED_MAX: 1500,
  OVERLAP_THRESHOLD: 0.35, // overlapRatio minimum untuk dianggap bertindih
  GATE_GAP_MULT: 1.7,    // celah Jamban >= 1.6 x diameter (guna 1.7 untuk selamat)
  PIECES: 5,
  SPAN: 104,             // 1 jengkal = 4 x jejari ceper (unit papan), jarak tepi-ke-tepi Jamban
  JAMBAN_LAT: 108,       // anjakan sisi garisan depan-belakang supaya boleh melepasi 3 ceper tengah
  // jari pemain untuk menekan Kapal Terbang / Bunga: ideal = kekuatan tekanan yang tepat, tol = lebar zon sah
  FINGERS: [
    { name: 'Telunjuk', ideal: 0.55, tol: 0.15, level: 'Mudah' },
    { name: 'Jari Hantu', ideal: 0.72, tol: 0.12, level: 'Sederhana' },
    { name: 'Jari Manis', ideal: 0.42, tol: 0.10, level: 'Sukar' },
    { name: 'Kelingking', ideal: 0.30, tol: 0.08, level: 'Paling sukar' }
  ],
  FLIGHT_TIMEOUT: 9
};

// ---------- CUSTOMIZE: Arena & Skin Ceper (tambah item baharu di sini sahaja) ----------
// friction = redaman eksponen/saat, wallRest/pieceRest = lantunan, roughness = kekasaran (hingar arah)
// stats = [label, 0..1] untuk bar paparan di menu Customize
const ARENA_CONFIG = {
  mengkuang: {
    name: 'Tikar Mengkuang', desc: 'Anyaman buluh tradisional. Seimbang & terkawal.',
    friction: 1.8, wallRest: 0.55, pieceRest: 0.85, roughness: 0,
    stats: [['Geseran', 0.5], ['Lantunan', 0.6], ['Kekasaran', 0.05]]
  },
  kopitiam: {
    name: 'Meja Kopitiam', desc: 'Marmar licin berkilat. Ceper meluncur jauh!',
    friction: 0.9, wallRest: 0.75, pieceRest: 0.92, roughness: 0,
    stats: [['Geseran', 0.2], ['Lantunan', 0.9], ['Kekasaran', 0.05]]
  },
  simen: {
    name: 'Lantai Simen Anjung', desc: 'Simen kasar. Cepat berhenti, lantunan tidak menentu.',
    friction: 2.7, wallRest: 0.4, pieceRest: 0.7, roughness: 1,
    stats: [['Geseran', 0.9], ['Lantunan', 0.4], ['Kekasaran', 0.95]]
  }
};

// mass = jisim. Kelajuan lancar = speedFor(kuasa) / mass (impuls jentikan tetap)
const CEPER_SKINS_CONFIG = {
  kicap: {
    name: 'Tutup Botol Kicap', short: 'Kicap', desc: 'Merah gelap & emas. Jisim sederhana, seimbang.', mass: 1.0,
    look: { rim: ['#e4e7ea', '#5f656b'], face: ['#5a1a14', '#1c0a08'], accent: '#e6b84a', ink: '#ffd36a', outline: '#000', label: 'kicap' },
    stats: [['Kelajuan', 0.6], ['Berat', 0.6], ['Daya Rempuh', 0.6]]
  },
  sos: {
    name: 'Tutup Botol Sos', short: 'Sos', desc: 'Merah terang. Berat — sukar dilancar, tapi merempuh kuat.', mass: 1.35,
    look: { rim: ['#f0f2f4', '#8e959b'], face: ['#ff4b36', '#b3160c'], accent: '#ffe14a', ink: '#ffffff', outline: '#6b0a04', label: 'sos' },
    stats: [['Kelajuan', 0.45], ['Berat', 0.9], ['Daya Rempuh', 0.95]]
  },
  oren: {
    name: 'Tutup Botol Oren', short: 'Oren', desc: 'Jingga retro. Ringan & pantas, tapi mudah terpelanting.', mass: 0.75,
    look: { rim: ['#f4f1ec', '#9aa0a4'], face: ['#ffb03a', '#e06a00'], accent: '#ffffff', accent2: '#1f5fbf', ink: '#ffffff', outline: '#1f4a8f', label: 'oren' },
    stats: [['Kelajuan', 0.95], ['Berat', 0.35], ['Daya Rempuh', 0.3]]
  }
};

const CUSTOM = { arena: 'mengkuang', skin: 'kicap', aiSkin: 'kicap' };
(function loadCustom() {
  try {
    const s = JSON.parse(localStorage.getItem('ceper.custom') || '{}');
    if (ARENA_CONFIG[s.arena]) CUSTOM.arena = s.arena;
    if (CEPER_SKINS_CONFIG[s.skin]) CUSTOM.skin = s.skin;
  } catch (_) { }
})();
function saveCustom() {
  try { localStorage.setItem('ceper.custom', JSON.stringify({ arena: CUSTOM.arena, skin: CUSTOM.skin })); } catch (_) { }
}
const surf = () => ARENA_CONFIG[CUSTOM.arena];
const skinOf = k => CEPER_SKINS_CONFIG[k] || CEPER_SKINS_CONFIG.kicap;
