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
  FLIGHT_TIMEOUT: 9
};
