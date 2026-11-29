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
