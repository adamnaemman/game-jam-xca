# CEPER — Tutup Botol (Permainan Tradisional Melayu)

**Jam code:** `xsolla-game-jam-28-nov`

Buka `index.html` terus dalam pelayar (tiada build/server diperlukan).

## Cara main
1. **Timbang Ceper** — Space/klik bila penanda di zon emas (Lekat 2, Sambut 1, Jatuh 0). Skor lebih tinggi mula dahulu.
2. **Pilih Peluru** — klik ceper atau tekan 1–5. Sasaran ditanda merah.
3. **Tindihan** — Kapal Terbang (2) & Bunga (4): klik titik tengah. Jamban (3): tembak melalui celah (1.7× diameter).
4. **Tembak** — larras dengan tetikus/◀▶, seret ✋ ke belakang sasaran, Space bila kuasa sesuai.
5. **GARIP!** — tersasar, kena ceper ketiga, tangan menyentuh ceper, atau gagal tindihan → giliran bertukar.
6. Capai sasaran mata (10/12/15) untuk menang. `M` = mute.

## Fail
- `index.html` — entri & metadata jam code
- `css/style.css` — tema kayu jati / songket / daun pisang
- `js/config.js` — tetapan; `js/audio.js` — synthesizer Web Audio
- `js/physics.js` — fizik bulatan, rest state, `overlapRatio`
- `js/game.js` — state machine, timbang, pilih; `js/turn.js` — tindihan, tembak, Garip
- `js/render.js` — lukisan; `js/main.js` — gelung & input
