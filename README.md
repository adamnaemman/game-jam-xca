# CEPER — Tutup Botol (Permainan Tradisional Melayu)

**Jam code:** `xsolla-game-jam-28-nov`

Buka `index.html` terus dalam pelayar (tiada build/server diperlukan).

## Cara main
1. **Timbang Ceper** — Space/klik bila penanda di zon emas (Lekat 2, Sambut 1, Jatuh 0). Skor lebih tinggi mula dahulu.
2. **Urutan** — tindihan (jika ada) diselesaikan dahulu; hanya selepas itu lawan memilih Peluru & Sasaran.
   **Buang 1 Ceper** — jika tiada tindihan (Kapal Terbang/Jamban/Bunga), pemenang timbang buang 1 ceper dahulu.
   **Peluru & Sasaran** — dipilih oleh *lawan* untuk pemain aktif (bukan pemain aktif, bukan sistem). AI memilih sendiri; bila AI menjentik, anda klik / tekan 1–5. Jamban: hanya 2 ceper di luar 3 ceper tengah.
3. **Tindihan (Fasa 3)** — Kapal Terbang (2) & Bunga (4 bawah + 1 atas): lawan pilih jari, pemain tekan dengan kekuatan tepat hingga terpisah (tiada serak semula). Jamban (3): depan & belakang sejengkal dari 3 ceper tengah; jentik depan kena belakang tanpa langgar tengah, kemudian serak semula. Bila tiada tindihan lagi, boleh bawa keluar 1 ceper.
4. **Tembak** — larras dengan tetikus/◀▶, seret ✋ ke belakang sasaran, Space bila kuasa sesuai.
5. **GARIP!** — tersasar, kena ceper ketiga, tangan menyentuh ceper, atau gagal tindihan → giliran bertukar.
6. Capai sasaran mata (10/12/15) untuk menang. `M` = mute.

## Fail
- `index.html` — entri & metadata jam code
- `css/style.css` — tema kayu jati / songket / daun pisang
- `js/config.js` — tetapan; `js/audio.js` — synthesizer Web Audio
- `js/physics.js` — fizik bulatan, rest state, `overlapRatio`
- `js/game.js` — state machine, timbang, pilih; `js/overlap.js` — Fasa 3 (tindihan); `js/turn.js` — tembak, Garip
- `js/render.js` — lukisan; `js/main.js` — gelung & input
