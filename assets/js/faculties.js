/*
 * Frame fakultas + daftar jurusan + paket stiker per jurusan.
 *
 * Cara kerja:
 * - Setiap fakultas menjadi satu tema (id "f-<fakultas>") yang ditambahkan ke SK.themes
 *   dengan group "fakultas". Gambarnya canvas murni: warna dasar, pola ikon berulang,
 *   garis tepi, dan footer yang dibuat lebih tenang supaya teks tetap terbaca.
 * - Jurusan tidak menggambar frame baru. Memilih jurusan hanya mengisi teks bawah
 *   dan menampilkan paket stiker jurusan itu.
 *
 * Mau frame buatanmu sendiri? Ganti fungsi bg() sebuah tema dengan ctx.drawImage()
 * dari file di assets/frames/. Data jurusan dan stiker di bawah tidak perlu diubah.
 */
window.SK = window.SK || {};

(function () {
  const PI = Math.PI;

  /* ---------- ikon garis (dipakai berulang sebagai pola) ---------- */
  /* Semua ikon digambar di titik (0,0) dengan "jari-jari" s. Warna dan tebal garis diatur pemanggil. */
  function line(c, pts, close) {
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    if (close) c.closePath();
    c.stroke();
  }
  function circ(c, x, y, r, fill) {
    c.beginPath();
    c.arc(x, y, r, 0, PI * 2);
    if (fill) c.fill(); else c.stroke();
  }
  function glyph(ch, k) {
    return function (c, s) {
      c.font = '700 ' + Math.round(s * (k || 2.1)) + 'px Georgia, "Times New Roman", serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(ch, 0, s * 0.08);
    };
  }

  const ICON = {
    // ekonomi dan bisnis
    coin(c, s) { circ(c, 0, 0, s); circ(c, 0, 0, s * 0.62); line(c, [[0, -s * 0.3], [0, s * 0.3]]); },
    candle(c, s) {
      [[-s * 0.45, -s * 0.5, s * 0.8], [s * 0.45, -s * 0.2, s * 0.8]].forEach(function (k) {
        line(c, [[k[0], -s], [k[0], s]]);
        c.fillRect(k[0] - s * 0.26, k[1], s * 0.52, k[2]);
      });
    },
    trend(c, s) {
      line(c, [[-s, s * 0.55], [-s * 0.3, -s * 0.1], [s * 0.2, s * 0.3], [s * 0.95, -s * 0.6]]);
      line(c, [[s * 0.5, -s * 0.6], [s * 0.95, -s * 0.6], [s * 0.95, -s * 0.15]]);
    },
    // teknik
    gear(c, s) {
      circ(c, 0, 0, s * 0.62);
      circ(c, 0, 0, s * 0.22);
      for (let k = 0; k < 8; k++) {
        c.save();
        c.rotate(k * PI / 4);
        c.strokeRect(-s * 0.16, -s, s * 0.32, s * 0.36);
        c.restore();
      }
    },
    square(c, s) {
      line(c, [[-s, s], [s, s], [-s, -s]], true);
      line(c, [[-s * 0.55, s * 0.62], [s * 0.4, s * 0.62], [-s * 0.55, -s * 0.32]], true);
    },
    nut(c, s) {
      const p = [];
      for (let k = 0; k < 6; k++) p.push([Math.cos(k * PI / 3) * s, Math.sin(k * PI / 3) * s]);
      line(c, p, true);
      circ(c, 0, 0, s * 0.42);
    },
    // ilmu komputer
    code(c, s) {
      line(c, [[-s * 0.25, -s * 0.6], [-s * 0.95, 0], [-s * 0.25, s * 0.6]]);
      line(c, [[s * 0.25, -s * 0.6], [s * 0.95, 0], [s * 0.25, s * 0.6]]);
      line(c, [[s * 0.14, -s * 0.8], [-s * 0.14, s * 0.8]]);
    },
    prompt(c, s) {
      SK.rr(c, -s, -s * 0.75, s * 2, s * 1.5, s * 0.18);
      c.stroke();
      line(c, [[-s * 0.55, -s * 0.28], [-s * 0.15, 0], [-s * 0.55, s * 0.28]]);
      line(c, [[s * 0.05, s * 0.3], [s * 0.55, s * 0.3]]);
    },
    bits(c, s) {
      const q = s * 0.8;
      c.fillRect(-s * 0.9, -s * 0.9, q, q);
      c.strokeRect(s * 0.1, -s * 0.9, q, q);
      c.strokeRect(-s * 0.9, s * 0.1, q, q);
      c.fillRect(s * 0.1, s * 0.1, q, q);
    },
    // kedokteran dan kesehatan
    cross(c, s) {
      const a = s * 0.32;
      line(c, [[-a, -s], [a, -s], [a, -a], [s, -a], [s, a], [a, a], [a, s], [-a, s], [-a, a], [-s, a], [-s, -a], [-a, -a]], true);
    },
    ecg(c, s) {
      line(c, [[-s, 0], [-s * 0.45, 0], [-s * 0.25, -s * 0.85], [s * 0.05, s * 0.85], [s * 0.3, 0], [s, 0]]);
    },
    capsule(c, s) {
      c.rotate(-0.7);
      SK.rr(c, -s, -s * 0.45, s * 2, s * 0.9, s * 0.45);
      c.stroke();
      line(c, [[0, -s * 0.45], [0, s * 0.45]]);
    },
    // hukum
    scales(c, s) {
      line(c, [[0, -s], [0, s]]);
      line(c, [[-s * 0.5, s], [s * 0.5, s]]);
      line(c, [[-s, -s * 0.6], [s, -s * 0.6]]);
      [-s * 0.82, s * 0.82].forEach(function (x) {
        line(c, [[x, -s * 0.6], [x - s * 0.32, s * 0.2]]);
        line(c, [[x, -s * 0.6], [x + s * 0.32, s * 0.2]]);
        c.beginPath();
        c.arc(x, s * 0.2, s * 0.32, 0, PI);
        c.stroke();
      });
    },
    pillar(c, s) {
      c.strokeRect(-s * 0.85, -s, s * 1.7, s * 0.25);
      c.strokeRect(-s * 0.85, s * 0.75, s * 1.7, s * 0.25);
      [-s * 0.5, 0, s * 0.5].forEach(function (x) { line(c, [[x, -s * 0.75], [x, s * 0.75]]); });
    },
    gavel(c, s) {
      c.rotate(0.6);
      c.strokeRect(-s * 0.75, -s * 0.95, s * 1.5, s * 0.6);
      line(c, [[0, -s * 0.35], [0, s * 0.95]]);
      line(c, [[-s * 0.45, s * 0.95], [s * 0.45, s * 0.95]]);
    },
    // ilmu sosial dan politik
    bubble(c, s) {
      SK.rr(c, -s, -s * 0.75, s * 2, s * 1.35, s * 0.4);
      c.stroke();
      line(c, [[-s * 0.5, s * 0.58], [-s * 0.68, s], [-s * 0.1, s * 0.58]]);
      [-s * 0.45, 0, s * 0.45].forEach(function (x) { circ(c, x, -s * 0.08, s * 0.1, true); });
    },
    globe(c, s) {
      circ(c, 0, 0, s);
      c.beginPath();
      c.ellipse(0, 0, s * 0.45, s, 0, 0, PI * 2);
      c.stroke();
      line(c, [[-s, 0], [s, 0]]);
      line(c, [[-s * 0.87, -s * 0.5], [s * 0.87, -s * 0.5]]);
      line(c, [[-s * 0.87, s * 0.5], [s * 0.87, s * 0.5]]);
    },
    megaphone(c, s) {
      line(c, [[-s * 0.9, -s * 0.3], [-s * 0.3, -s * 0.3], [s * 0.8, -s * 0.9], [s * 0.8, s * 0.9], [-s * 0.3, s * 0.3], [-s * 0.9, s * 0.3]], true);
      line(c, [[-s * 0.6, s * 0.3], [-s * 0.45, s * 0.95], [-s * 0.1, s * 0.95], [-s * 0.15, s * 0.3]]);
    },
    // ilmu budaya
    book(c, s) {
      line(c, [[0, -s * 0.55], [-s, -s * 0.8], [-s, s * 0.6], [0, s * 0.85]], true);
      line(c, [[0, -s * 0.55], [s, -s * 0.8], [s, s * 0.6], [0, s * 0.85]], true);
      line(c, [[-s * 0.7, -s * 0.35], [-s * 0.25, -s * 0.22]]);
      line(c, [[-s * 0.7, s * 0.05], [-s * 0.25, s * 0.18]]);
      line(c, [[s * 0.7, -s * 0.35], [s * 0.25, -s * 0.22]]);
      line(c, [[s * 0.7, s * 0.05], [s * 0.25, s * 0.18]]);
    },
    swirl(c, s) {
      const pts = [];
      for (let t = 0; t <= PI * 3.6; t += 0.2) {
        const r = s * (0.12 + 0.88 * t / (PI * 3.6));
        pts.push([Math.cos(t) * r, Math.sin(t) * r]);
      }
      line(c, pts);
    },
    flower(c, s) {
      for (let k = 0; k < 4; k++) {
        c.save();
        c.rotate(k * PI / 2);
        c.beginPath();
        c.ellipse(0, -s * 0.52, s * 0.28, s * 0.48, 0, 0, PI * 2);
        c.stroke();
        c.restore();
      }
      circ(c, 0, 0, s * 0.16, true);
    },
    // keguruan dan pendidikan
    pencil(c, s) {
      c.rotate(-0.8);
      c.strokeRect(-s, -s * 0.28, s * 1.35, s * 0.56);
      line(c, [[s * 0.35, -s * 0.28], [s, 0], [s * 0.35, s * 0.28]]);
      line(c, [[-s * 0.65, -s * 0.28], [-s * 0.65, s * 0.28]]);
    },
    apple(c, s) {
      circ(c, 0, s * 0.18, s * 0.78);
      line(c, [[0, -s * 0.6], [s * 0.1, -s]]);
      c.beginPath();
      c.ellipse(s * 0.42, -s * 0.82, s * 0.3, s * 0.14, -0.5, 0, PI * 2);
      c.stroke();
    },
    aplus: glyph('A+', 1.45),
    // pertanian
    leaf(c, s) {
      c.beginPath();
      c.moveTo(-s * 0.8, s * 0.8);
      c.bezierCurveTo(-s * 0.95, -s * 0.3, -s * 0.1, -s * 0.9, s * 0.8, -s * 0.8);
      c.bezierCurveTo(s * 0.9, -s * 0.1, s * 0.1, s * 0.95, -s * 0.8, s * 0.8);
      c.stroke();
      line(c, [[-s * 0.8, s * 0.8], [s * 0.5, -s * 0.5]]);
    },
    wheat(c, s) {
      line(c, [[0, s], [0, -s * 0.6]]);
      for (let k = 0; k < 3; k++) {
        const y = -s * 0.5 + k * s * 0.42;
        c.beginPath();
        c.ellipse(-s * 0.3, y, s * 0.15, s * 0.3, -0.5, 0, PI * 2);
        c.stroke();
        c.beginPath();
        c.ellipse(s * 0.3, y, s * 0.15, s * 0.3, 0.5, 0, PI * 2);
        c.stroke();
      }
      c.beginPath();
      c.ellipse(0, -s * 0.95, s * 0.14, s * 0.28, 0, 0, PI * 2);
      c.stroke();
    },
    drop(c, s) {
      c.beginPath();
      c.moveTo(0, -s);
      c.bezierCurveTo(s * 0.2, -s * 0.4, s * 0.8, -s * 0.1, s * 0.8, s * 0.3);
      c.arc(0, s * 0.3, s * 0.8, 0, PI);
      c.bezierCurveTo(-s * 0.8, -s * 0.1, -s * 0.2, -s * 0.4, 0, -s);
      c.stroke();
    },
    // MIPA
    atom(c, s) {
      circ(c, 0, 0, s * 0.16, true);
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.ellipse(0, 0, s, s * 0.38, k * PI / 3, 0, PI * 2);
        c.stroke();
      }
    },
    flask(c, s) {
      line(c, [[-s * 0.25, -s], [-s * 0.25, -s * 0.25], [-s * 0.85, s * 0.8], [s * 0.85, s * 0.8], [s * 0.25, -s * 0.25], [s * 0.25, -s]]);
      line(c, [[-s * 0.42, -s], [s * 0.42, -s]]);
      line(c, [[-s * 0.55, s * 0.25], [s * 0.55, s * 0.25]]);
    },
    pi: glyph('π'),
    sigma: glyph('Σ'),
    // psikologi
    psi: glyph('Ψ'),
    bulb(c, s) {
      circ(c, 0, -s * 0.25, s * 0.6);
      line(c, [[-s * 0.28, s * 0.45], [s * 0.28, s * 0.45]]);
      line(c, [[-s * 0.2, s * 0.72], [s * 0.2, s * 0.72]]);
      line(c, [[-s * 0.28, s * 0.35], [-s * 0.28, s * 0.45]]);
      line(c, [[s * 0.28, s * 0.35], [s * 0.28, s * 0.45]]);
    },
    heart(c, s) {
      c.beginPath();
      c.moveTo(0, s * 0.85);
      c.bezierCurveTo(-s * 1.3, -s * 0.1, -s * 0.6, -s * 1.0, 0, -s * 0.35);
      c.bezierCurveTo(s * 0.6, -s * 1.0, s * 1.3, -s * 0.1, 0, s * 0.85);
      c.stroke();
    },
    // seni rupa dan desain
    palette(c, s) {
      c.beginPath();
      c.ellipse(0, 0, s, s * 0.8, 0, 0, PI * 2);
      c.stroke();
      circ(c, s * 0.38, s * 0.28, s * 0.17);
      circ(c, -s * 0.45, -s * 0.05, s * 0.13, true);
      circ(c, -s * 0.12, -s * 0.45, s * 0.13, true);
      circ(c, s * 0.35, -s * 0.28, s * 0.13, true);
    },
    brush(c, s) {
      c.rotate(0.8);
      line(c, [[-s, 0], [s * 0.2, 0]]);
      c.strokeRect(s * 0.2, -s * 0.18, s * 0.3, s * 0.36);
      c.beginPath();
      c.moveTo(s * 0.5, -s * 0.18);
      c.bezierCurveTo(s * 0.85, -s * 0.2, s, 0, s, s * 0.05);
      c.bezierCurveTo(s * 0.9, s * 0.2, s * 0.7, s * 0.18, s * 0.5, s * 0.18);
      c.stroke();
    },
    shapes(c, s) {
      circ(c, -s * 0.45, -s * 0.4, s * 0.4, true);
      c.strokeRect(s * 0.1, -s * 0.8, s * 0.75, s * 0.75);
      line(c, [[-s * 0.8, s * 0.9], [s * 0.05, s * 0.9], [-s * 0.38, s * 0.15]], true);
      circ(c, s * 0.55, s * 0.55, s * 0.3);
    }
  };

  /* ---------- pembuat tema ---------- */
  function rgba(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function makeTheme(d) {
    const icons = d.icons.map(function (k) { return ICON[k]; });
    return {
      id: 'f-' + d.id,
      name: d.short,
      label: d.name,
      group: 'fakultas',
      swatch: d.bg,
      frame: { color: d.line, width: d.frameW || 5, radius: d.radius === undefined ? 8 : d.radius },
      ink: function () { return d.ink; },
      bg: function (ctx, g) {
        ctx.fillStyle = d.bg;
        ctx.fillRect(0, 0, g.W, g.H);

        if (d.grid) { // garis kisi ala kertas blueprint
          ctx.strokeStyle = rgba(d.pat, 0.1);
          ctx.lineWidth = 2;
          for (let x = 0; x <= g.W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, g.H); ctx.stroke(); }
          for (let y = 0; y <= g.H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(g.W, y); ctx.stroke(); }
        }

        // pola ikon berulang, baris ganjil bergeser setengah kotak
        const cols = Math.max(4, Math.round(g.W / 66));
        const cw = g.W / cols, ch = cw * 0.92, s = cw * 0.3;
        ctx.save();
        ctx.globalAlpha = (d.patAlpha || 0.3) * 0.5; // tekstur latar saja, ikon utama ada di deretan tepi
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        let n = 0;
        for (let r = 0, y = ch / 2; y < g.H + ch; y += ch, r++) {
          for (let k = 0; k <= cols; k++) {
            const x = (k + (r % 2 ? 0 : 0.5)) * cw;
            const col = d.colors ? d.colors[n % d.colors.length] : d.pat;
            ctx.strokeStyle = col;
            ctx.fillStyle = col;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(((n * 7) % 5 - 2) * 0.1);
            icons[n % icons.length](ctx, s);
            ctx.restore();
            n++;
          }
        }
        ctx.restore();

        // footer dibuat lebih tenang supaya teks mudah dibaca
        const y0 = g.photosEnd - 6;
        const grd = ctx.createLinearGradient(0, y0, 0, y0 + 44);
        grd.addColorStop(0, rgba(d.bg, 0));
        grd.addColorStop(1, rgba(d.bg, 0.93));
        ctx.fillStyle = grd;
        ctx.fillRect(0, y0, g.W, 44);
        ctx.fillStyle = rgba(d.bg, 0.93);
        ctx.fillRect(0, y0 + 44, g.W, g.H - y0 - 44);

        // deretan ikon fakultas yang mengelilingi strip: atas, bawah, kiri, kanan
        ctx.save();
        ctx.globalAlpha = 0.95;
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const rr = g.pad * 0.5, rs = Math.min(15, rr * 0.62);
        let k = 0;
        const put = function (x, y) {
          const col = d.colors ? d.colors[k % d.colors.length] : (d.ring || d.pat);
          ctx.strokeStyle = col;
          ctx.fillStyle = col;
          ctx.save();
          ctx.translate(x, y);
          icons[k % icons.length](ctx, rs);
          ctx.restore();
          k++;
        };
        const nx = Math.max(2, Math.round((g.W - 2 * rr) / 56));
        for (let i = 0; i <= nx; i++) {
          const x = rr + i * (g.W - 2 * rr) / nx;
          put(x, rr);
          put(x, g.H - rr);
        }
        const ny = Math.max(2, Math.round((g.H - 2 * rr) / 56));
        for (let j = 1; j < ny; j++) {
          const y = rr + j * (g.H - 2 * rr) / ny;
          put(rr, y);
          put(g.W - rr, y);
        }
        ctx.restore();

        // garis tepi tipis di paling luar
        ctx.strokeStyle = d.line;
        ctx.lineWidth = d.borderW || 3;
        const m = 5;
        SK.rr(ctx, m, m, g.W - m * 2, g.H - m * 2, d.radius === 0 ? 2 : 12);
        ctx.stroke();
      }
    };
  }

  /* ---------- data fakultas ---------- */
  /* major: { n: nama jurusan, s: stiker tambahan khusus jurusan (opsional) } */
  const F = [
    {
      id: 'feb', short: 'FEB', name: 'Ekonomi dan Bisnis',
      bg: '#12285a', pat: '#e8b84a', ink: '#f5d98b', line: '#e8b84a', icons: ['coin', 'candle', 'trend'],
      stickers: ['📈', '📊', '💼', '💰', '🧾', '🧮', '🏦', '💳'],
      majors: [
        { n: 'Manajemen', s: ['🤝', '🗂️'] },
        { n: 'Akuntansi', s: ['🧾', '🧮'] },
        { n: 'Ekonomi Pembangunan', s: ['🏗️', '🌐'] },
        { n: 'Bisnis Digital', s: ['📱', '🛒'] },
        { n: 'Ekonomi Syariah', s: ['🕌', '🤲'] },
        { n: 'Keuangan dan Perbankan', s: ['🏦', '💵'] }
      ]
    },
    {
      id: 'teknik', short: 'Teknik', name: 'Teknik',
      bg: '#14509c', pat: '#ffffff', ink: '#ffffff', line: '#ffffff', grid: true, patAlpha: 0.32, icons: ['gear', 'square', 'nut'],
      stickers: ['⚙️', '🔧', '🏗️', '⛑️', '📐', '🔌', '🧰', '🚧'],
      majors: [
        { n: 'Teknik Sipil', s: ['🌉', '🏗️'] },
        { n: 'Teknik Mesin', s: ['🔩', '🚗'] },
        { n: 'Teknik Elektro', s: ['⚡', '🔋'] },
        { n: 'Teknik Industri', s: ['🏭', '📦', '📋', '🚚'] },
        { n: 'Teknik Kimia', s: ['⚗️', '🧪'] },
        { n: 'Arsitektur', s: ['🏠', '🏢'] },
        { n: 'Teknik Lingkungan', s: ['♻️', '🌿'] },
        { n: 'Teknik Pertambangan', s: ['⛏️', '⛰️'] }
      ]
    },
    {
      id: 'komputer', short: 'Komputer', name: 'Ilmu Komputer',
      bg: '#0b0f14', pat: '#2bd96b', ink: '#37e37a', line: '#2bd96b', radius: 2, patAlpha: 0.34, icons: ['code', 'prompt', 'bits'],
      stickers: ['💻', '🖥️', '⌨️', '🖱️', '🤖', '🛰️', '🕹️', '📡'],
      majors: [
        { n: 'Teknik Informatika', s: ['👾', '🐛'] },
        { n: 'Sistem Informasi', s: ['🗄️', '📊'] },
        { n: 'Teknologi Informasi', s: ['🌐', '🔒'] },
        { n: 'Sains Data', s: ['📈', '🔎'] },
        { n: 'Rekayasa Perangkat Lunak', s: ['🧩', '🐛'] },
        { n: 'Ilmu Komputer', s: ['🧠', '🔢'] }
      ]
    },
    {
      id: 'kesehatan', short: 'Kesehatan', name: 'Kedokteran dan Kesehatan',
      bg: '#e4f6f4', pat: '#0d9488', ink: '#0f5f59', line: '#0d9488', radius: 14, patAlpha: 0.36, icons: ['cross', 'ecg', 'capsule'],
      stickers: ['🩺', '💉', '💊', '🦷', '🧬', '🏥', '❤️', '🩹'],
      majors: [
        { n: 'Kedokteran', s: ['🩺', '🧠'] },
        { n: 'Kedokteran Gigi', s: ['🦷', '😁'] },
        { n: 'Farmasi', s: ['💊', '🧴'] },
        { n: 'Keperawatan', s: ['🩹', '🏥'] },
        { n: 'Kesehatan Masyarakat', s: ['😷', '🧼'] },
        { n: 'Kebidanan', s: ['👶', '🍼'] },
        { n: 'Gizi', s: ['🥗', '🍎'] },
        { n: 'Fisioterapi', s: ['🏃', '💪'] }
      ]
    },
    {
      id: 'hukum', short: 'Hukum', name: 'Hukum',
      bg: '#5b1424', pat: '#d4af5a', ink: '#ecd08a', line: '#d4af5a', radius: 2, icons: ['scales', 'pillar', 'gavel'],
      stickers: ['⚖️', '🏛️', '🔨', '📜', '📚', '🖋️', '🔍', '🤝'],
      majors: [
        { n: 'Ilmu Hukum' },
        { n: 'Hukum Pidana', s: ['🚔', '🔒'] },
        { n: 'Hukum Perdata', s: ['📝', '🏠'] },
        { n: 'Hukum Tata Negara', s: ['🇮🇩', '🗳️'] },
        { n: 'Hukum Bisnis', s: ['💼', '📑'] }
      ]
    },
    {
      id: 'fisip', short: 'FISIP', name: 'Ilmu Sosial dan Politik',
      bg: '#ff9a3c', pat: '#0b3c5d', ink: '#0b2a45', line: '#0b3c5d', patAlpha: 0.3, icons: ['bubble', 'globe', 'megaphone'],
      stickers: ['🎤', '🌍', '📰', '📢', '🤝', '🗳️', '📷', '💬'],
      majors: [
        { n: 'Ilmu Komunikasi', s: ['🎬', '📺'] },
        { n: 'Hubungan Internasional', s: ['✈️', '🌐'] },
        { n: 'Administrasi Publik', s: ['🏢', '🗂️'] },
        { n: 'Administrasi Bisnis', s: ['💼', '📈'] },
        { n: 'Sosiologi', s: ['👥', '🏘️'] },
        { n: 'Ilmu Politik', s: ['🗳️', '🏛️'] },
        { n: 'Ilmu Pemerintahan', s: ['🏛️', '📋'] },
        { n: 'Kesejahteraan Sosial', s: ['🤲', '❤️'] }
      ]
    },
    {
      id: 'budaya', short: 'Budaya', name: 'Ilmu Budaya',
      bg: '#e9dcc3', pat: '#6b4a2b', ink: '#4a3118', line: '#6b4a2b', patAlpha: 0.32, icons: ['book', 'swirl', 'flower'],
      stickers: ['📖', '🏯', '🎭', '🖋️', '📜', '🗿', '🏺', '🎶'],
      majors: [
        { n: 'Sastra Indonesia', s: ['✍️', '📚'] },
        { n: 'Sastra Inggris', s: ['🇬🇧', '☕'] },
        { n: 'Sastra Jepang', s: ['🎌', '🍣'] },
        { n: 'Ilmu Sejarah', s: ['⏳', '🗺️'] },
        { n: 'Antropologi', s: ['🧭', '🏕️'] },
        { n: 'Arkeologi', s: ['⛏️', '🏺'] },
        { n: 'Filsafat', s: ['🤔', '💭'] }
      ]
    },
    {
      id: 'fkip', short: 'FKIP', name: 'Keguruan dan Pendidikan',
      bg: '#1f4d3a', pat: '#f1efe6', ink: '#f6f4ea', line: '#c9a36b', frameW: 9, borderW: 8, radius: 4, patAlpha: 0.3, icons: ['pencil', 'apple', 'aplus'],
      stickers: ['✏️', '🍎', '🎒', '📏', '🖍️', '🔔', '📓', '🏫'],
      majors: [
        { n: 'PGSD', s: ['🧒', '🎨'] },
        { n: 'Pendidikan Matematika', s: ['➗', '📐'] },
        { n: 'Pendidikan Bahasa Indonesia', s: ['📖', '✍️'] },
        { n: 'Pendidikan Bahasa Inggris', s: ['🔤', '🗣️'] },
        { n: 'Pendidikan Biologi', s: ['🔬', '🌿'] },
        { n: 'PAUD', s: ['🧸', '🎈'] },
        { n: 'Pendidikan Jasmani', s: ['⚽', '🏃'] },
        { n: 'Pendidikan IPS', s: ['🌏', '🗺️'] }
      ]
    },
    {
      id: 'pertanian', short: 'Pertanian', name: 'Pertanian',
      bg: '#2e7d32', pat: '#f4d03f', ink: '#fff2b0', line: '#f4d03f', patAlpha: 0.34, icons: ['leaf', 'wheat', 'drop'],
      stickers: ['🌱', '🌾', '🌽', '🚜', '🐄', '🐟', '🌳', '🍅'],
      majors: [
        { n: 'Agroteknologi', s: ['🌿', '🌱'] },
        { n: 'Agribisnis', s: ['📈', '🛒'] },
        { n: 'Peternakan', s: ['🐄', '🐔'] },
        { n: 'Perikanan', s: ['🐟', '🎣'] },
        { n: 'Kehutanan', s: ['🌳', '🦌'] },
        { n: 'Ilmu Tanah', s: ['🌱', '🌍'] },
        { n: 'Teknologi Pangan', s: ['🍞', '🥫'] }
      ]
    },
    {
      id: 'mipa', short: 'MIPA', name: 'MIPA dan Sains',
      bg: '#3b2a7a', pat: '#9fe3ff', ink: '#d8f3ff', line: '#9fe3ff', patAlpha: 0.34, icons: ['atom', 'flask', 'pi', 'sigma'],
      stickers: ['🧪', '🔬', '🧬', '🔭', '🧲', '💡', '⚗️', '🧮'],
      majors: [
        { n: 'Matematika', s: ['➗', '♾️'] },
        { n: 'Fisika', s: ['⚛️', '🧲'] },
        { n: 'Kimia', s: ['⚗️', '🧫'] },
        { n: 'Biologi', s: ['🧬', '🦠'] },
        { n: 'Statistika', s: ['📊', '🎲'] },
        { n: 'Astronomi', s: ['🔭', '🌌'] },
        { n: 'Bioteknologi', s: ['🧬', '🧫'] }
      ]
    },
    {
      id: 'psikologi', short: 'Psikologi', name: 'Psikologi',
      bg: '#e8e0fa', pat: '#7a5cc7', ink: '#3f2b7d', line: '#7a5cc7', radius: 14, patAlpha: 0.34, icons: ['psi', 'bulb', 'heart'],
      stickers: ['🧠', '🧩', '💭', '💡', '🛋️', '🤗', '🔍', '🌈'],
      majors: [
        { n: 'Psikologi' },
        { n: 'Psikologi Klinis', s: ['🛋️', '🩺'] },
        { n: 'Psikologi Industri dan Organisasi', s: ['🏢', '👥'] },
        { n: 'Psikologi Pendidikan', s: ['🎒', '📚'] },
        { n: 'Psikologi Sosial', s: ['👥', '💬'] }
      ]
    },
    {
      id: 'fsrd', short: 'Seni & Desain', name: 'Seni Rupa dan Desain',
      bg: '#fff7e6', pat: '#1c1c1c', ink: '#1c1c1c', line: '#1c1c1c', frameW: 6, patAlpha: 0.45, radius: 6,
      colors: ['#ff5a5f', '#ffb400', '#00a699', '#7b61ff', '#ff7a1a'], icons: ['palette', 'brush', 'shapes'],
      stickers: ['🎨', '🖌️', '✏️', '📐', '🖼️', '🎬', '📸', '✂️'],
      majors: [
        { n: 'Desain Komunikasi Visual', s: ['🖥️', '🔤'] },
        { n: 'Desain Interior', s: ['🛋️', '🏠'] },
        { n: 'Desain Produk', s: ['📦', '🪑'] },
        { n: 'Seni Murni', s: ['🖼️', '🎭'] },
        { n: 'Fotografi', s: ['📷', '🎞️'] },
        { n: 'Film dan Televisi', s: ['🎬', '🎥'] },
        { n: 'Kriya', s: ['🧵', '🏺'] },
        { n: 'Animasi', s: ['🎞️', '🖍️'] }
      ]
    }
  ];

  F.forEach(function (d) {
    d.themeId = 'f-' + d.id;
    SK.themes.push(makeTheme(d));
  });

  SK.faculties = F;
  SK.getFaculty = function (themeId) {
    return F.find(function (f) { return f.themeId === themeId; }) || null;
  };

  /* Stiker untuk satu fakultas, ditambah stiker khusus jurusan di urutan paling depan. */
  SK.majorStickers = function (f, majorName) {
    const m = f.majors.find(function (x) { return x.n === majorName; });
    const list = ((m && m.s) || []).concat(f.stickers);
    const seen = {};
    return list.filter(function (e) {
      if (seen[e]) return false;
      seen[e] = true;
      return true;
    }).slice(0, 12);
  };
})();
