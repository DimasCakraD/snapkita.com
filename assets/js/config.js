/*
 * SnapKita - konfigurasi
 * Ubah nama, nomor WhatsApp, layout, filter, dan stiker di sini.
 */
window.SK = window.SK || {};

SK.brand = {
  name: 'SnapKita',
  defaultCaption: 'SnapKita',
  // Isi dengan nomor format internasional tanpa tanda + (contoh: 6281234567890).
  // Kalau kosong, tombol "Tanya paket acara" di halaman depan disembunyikan.
  whatsapp: '',
  whatsappText: 'Halo, saya mau tanya paket photobooth untuk acara.'
};

/*
 * Semua layout dirancang untuk kertas foto 4R (10x15 cm) pada 300 dpi.
 * - kind "strip": ukuran 600x1800 px (2x6 inci). Dua strip muat di satu lembar 4R.
 * - kind "sheet": ukuran 1200x1800 px (4x6 inci), satu lembar penuh.
 */
SK.layouts = [
  { id: 'strip4', name: 'Strip 4 foto', cols: 1, rows: 4, pw: 500, ph: 375, pad: 50, gap: 25, footer: 125, kind: 'strip' },
  { id: 'strip3', name: 'Strip 3 foto', cols: 1, rows: 3, pw: 500, ph: 500, pad: 50, gap: 25, footer: 150, kind: 'strip' },
  { id: 'strip2', name: 'Strip 2 foto', cols: 1, rows: 2, pw: 500, ph: 700, pad: 50, gap: 25, footer: 275, kind: 'strip' },
  { id: 'grid4', name: 'Kotak 4 foto', cols: 2, rows: 2, pw: 525, ph: 700, pad: 60, gap: 30, footer: 250, kind: 'sheet' },
  { id: 'single', name: 'Satu foto', cols: 1, rows: 1, pw: 1080, ph: 1380, pad: 60, gap: 0, footer: 300, kind: 'sheet' }
];

/*
 * Filter dipakai lewat pengolahan piksel (bukan ctx.filter) supaya jalan
 * di semua browser, termasuk Safari.
 *  sat: saturasi (1 = asli)   con: kontras (1 = asli)   bri: kecerahan (-255..255)
 *  sepia: 0..1                tint: [r,g,b] tambahan     fade: angkat warna hitam (0..255)
 */
SK.filters = [
  { id: 'asli', name: 'Asli', p: {} },
  { id: 'cerah', name: 'Cerah', p: { bri: 14, sat: 1.15, con: 1.05 } },
  { id: 'hitamputih', name: 'Hitam putih', p: { sat: 0, con: 1.15 } },
  { id: 'sepia', name: 'Sepia', p: { sepia: 1, con: 1.05 } },
  { id: 'vintage', name: 'Vintage', p: { sat: 0.8, con: 0.9, bri: 10, tint: [18, 6, -14], fade: 20 } },
  { id: 'hangat', name: 'Hangat', p: { sat: 1.1, tint: [16, 4, -12] } },
  { id: 'dingin', name: 'Dingin', p: { sat: 0.95, tint: [-12, 2, 16] } },
  { id: 'pudar', name: 'Pudar', p: { sat: 0.7, con: 0.85, bri: 16 } },
  { id: 'kontras', name: 'Kontras', p: { sat: 1.25, con: 1.25 } }
];

/* Stiker memakai emoji. Hindari emoji bendera karena tidak tampil di Windows. */
SK.stickers = [
  { name: 'Pesta', items: ['🎉', '🎊', '🥳', '🎈', '🎂', '🎁', '✨', '🎶'] },
  { name: 'Wajah', items: ['😎', '🤩', '😂', '😍', '🥰', '😜', '🤪', '😇'] },
  { name: 'Cinta', items: ['💖', '💕', '💍', '🌸', '🌹', '🎀', '💐', '💌'] },
  { name: 'Wisuda', items: ['🎓', '📜', '🏆', '⭐', '🌟', '📚', '🥇', '🎯'] },
  { name: 'Lebaran', items: ['🌙', '🕌', '🏮', '🌾', '🍚', '🥮', '🕋', '🤲'] },
  { name: 'Lucu', items: ['🐱', '🐶', '🐰', '🦄', '🧋', '🍜', '🍢', '🍦'] }
];

SK.fonts = [
  { id: 'sans', name: 'Tegas', css: '800 {s}px system-ui, "Segoe UI", Roboto, Arial, sans-serif' },
  { id: 'serif', name: 'Klasik', css: 'italic 600 {s}px Georgia, "Times New Roman", serif' },
  { id: 'mono', name: 'Mesin ketik', css: '700 {s}px "Courier New", Courier, monospace' }
];

SK.polosColors = ['#ffffff', '#111111', '#ffd6e5', '#cfe3ff', '#fff2a8', '#d9d2ff', '#c9f1dc'];
