/*
 * Tema digambar langsung dengan canvas, tanpa gambar jadi.
 * Nanti ganti atau tambah tema dengan aset buatanmu sendiri:
 * cukup tambahkan objek baru ke SK.themes dengan fungsi bg(ctx, g, o).
 *   g = { W, H, pad, slots, photosEnd }   o = opsi render (mis. o.themeColor)
 */
window.SK = window.SK || {};

(function () {
  function lum(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  function diamond(ctx, cx, cy, half) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - half);
    ctx.lineTo(cx + half, cy);
    ctx.lineTo(cx, cy + half);
    ctx.lineTo(cx - half, cy);
    ctx.closePath();
  }

  SK.themes = [
    {
      id: 'polos', name: 'Polos', custom: true,
      swatch: '#ffffff',
      frame: { color: 'rgba(0,0,0,.08)', width: 2, radius: 8 },
      ink: o => (lum(o.themeColor || '#ffffff') > 0.55 ? '#16181f' : '#ffffff'),
      bg(ctx, g, o) {
        ctx.fillStyle = o.themeColor || '#ffffff';
        ctx.fillRect(0, 0, g.W, g.H);
      }
    },
    {
      id: 'film', name: 'Film', swatch: '#121212',
      frame: { color: '#000', width: 0, radius: 4 },
      ink: () => '#f4f4f4',
      bg(ctx, g) {
        ctx.fillStyle = '#121212';
        ctx.fillRect(0, 0, g.W, g.H);
        ctx.fillStyle = '#f2f2f2';
        const hw = 16, hh = 26, step = 54;
        const xs = [g.pad / 2 - hw / 2, g.W - g.pad / 2 - hw / 2];
        for (const x of xs) {
          for (let y = 14; y < g.H - hh; y += step) {
            SK.rr(ctx, x, y, hw, hh, 4);
            ctx.fill();
          }
        }
      }
    },
    {
      id: 'tujuhbelas', name: '17-an', swatch: '#c8102e',
      frame: { color: '#ffffff', width: 8, radius: 6 },
      ink: () => '#ffffff',
      bg(ctx, g) {
        ctx.fillStyle = '#c8102e';
        ctx.fillRect(0, 0, g.W, g.H);
        const flagW = 52, flagH = 40;
        const bunting = (stringY, dir) => {
          ctx.strokeStyle = 'rgba(255,255,255,.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, stringY);
          ctx.lineTo(g.W, stringY);
          ctx.stroke();
          let i = 0;
          for (let x = 8; x < g.W - 8; x += flagW + 6, i++) {
            ctx.fillStyle = i % 2 ? '#ffffff' : '#7d0a1d';
            ctx.beginPath();
            ctx.moveTo(x, stringY);
            ctx.lineTo(x + flagW, stringY);
            ctx.lineTo(x + flagW / 2, stringY + dir * flagH);
            ctx.closePath();
            ctx.fill();
          }
        };
        bunting(8, 1);
        bunting(g.H - 8, -1);
      }
    },
    {
      id: 'lebaran', name: 'Lebaran', swatch: '#0f5132',
      frame: { color: '#e3b341', width: 6, radius: 6 },
      ink: () => '#f1c75b',
      bg(ctx, g) {
        ctx.fillStyle = '#0f5132';
        ctx.fillRect(0, 0, g.W, g.H);
        ctx.strokeStyle = 'rgba(227,179,65,.22)';
        ctx.lineWidth = 3;
        const cell = 64;
        for (let y = 0; y < g.H + cell; y += cell) {
          for (let x = 0; x < g.W + cell; x += cell) {
            diamond(ctx, x, y, cell / 2 - 4);
            ctx.stroke();
            diamond(ctx, x + cell / 2, y + cell / 2, cell / 2 - 4);
            ctx.stroke();
          }
        }
        ctx.strokeStyle = '#e3b341';
        ctx.lineWidth = 4;
        const m = g.pad * 0.3;
        SK.rr(ctx, m, m, g.W - m * 2, g.H - m * 2, 10);
        ctx.stroke();
      }
    },
    {
      id: 'wisuda', name: 'Wisuda', swatch: '#14213d',
      frame: { color: '#e5b84b', width: 4, radius: 4 },
      ink: () => '#f2d27a',
      bg(ctx, g) {
        const grd = ctx.createLinearGradient(0, 0, 0, g.H);
        grd.addColorStop(0, '#1b2d55');
        grd.addColorStop(1, '#0f1a33');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, g.W, g.H);
        ctx.strokeStyle = '#e5b84b';
        ctx.lineWidth = 3;
        const m1 = g.pad * 0.22, m2 = g.pad * 0.42;
        SK.rr(ctx, m1, m1, g.W - m1 * 2, g.H - m1 * 2, 6);
        ctx.stroke();
        ctx.lineWidth = 1.5;
        SK.rr(ctx, m2, m2, g.W - m2 * 2, g.H - m2 * 2, 4);
        ctx.stroke();
        ctx.fillStyle = '#e5b84b';
        for (const [x, y] of [[m1, m1], [g.W - m1, m1], [m1, g.H - m1], [g.W - m1, g.H - m1]]) {
          diamond(ctx, x, y, 9);
          ctx.fill();
        }
      }
    },
    {
      id: 'batik', name: 'Batik', swatch: '#1b2a49',
      frame: { color: '#e8dcc0', width: 6, radius: 6 },
      ink: () => '#ece3cc',
      bg(ctx, g) {
        ctx.fillStyle = '#1b2a49';
        ctx.fillRect(0, 0, g.W, g.H);
        ctx.strokeStyle = '#36558f';
        ctx.lineWidth = 3;
        const cell = 96;
        for (let y = 0; y < g.H + cell; y += cell) {
          for (let x = 0; x < g.W + cell; x += cell) {
            // pola kawung: empat elips mengelilingi satu titik
            for (let k = 0; k < 4; k++) {
              ctx.save();
              ctx.translate(x, y);
              ctx.rotate((k * Math.PI) / 2);
              ctx.beginPath();
              ctx.ellipse(24, 0, 26, 13, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
            ctx.fillStyle = '#36558f';
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  ];

  SK.getTheme = id => SK.themes.find(t => t.id === id) || SK.themes[0];
  SK.getLayout = id => SK.layouts.find(l => l.id === id) || SK.layouts[0];
})();
