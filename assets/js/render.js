/*
 * Mesin render bersama. Dipakai oleh halaman depan (pratinjau tema)
 * dan halaman booth (pratinjau, unduh, cetak).
 */
window.SK = window.SK || {};

(function () {
  /* Persegi panjang bersudut membulat (dengan cadangan untuk browser lama). */
  SK.rr = function (ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  /* Ukuran dan posisi semua slot foto untuk satu layout. */
  SK.geometry = function (L) {
    const W = L.pad * 2 + L.cols * L.pw + (L.cols - 1) * L.gap;
    const H = L.pad * 2 + L.rows * L.ph + (L.rows - 1) * L.gap + L.footer;
    const slots = [];
    for (let r = 0; r < L.rows; r++) {
      for (let c = 0; c < L.cols; c++) {
        slots.push({ x: L.pad + c * (L.pw + L.gap), y: L.pad + r * (L.ph + L.gap), w: L.pw, h: L.ph });
      }
    }
    const photosEnd = L.pad + L.rows * L.ph + (L.rows - 1) * L.gap;
    return { W, H, pad: L.pad, slots, photosEnd, textTop: photosEnd, textBottom: H - L.pad / 2 };
  };

  SK.slotCount = L => L.cols * L.rows;

  /*
   * Potong bagian tengah gambar supaya pas dengan slot (mode "cover").
   * anchorY < 0.5 menggeser potongan ke atas supaya wajah tidak terpotong.
   */
  SK.coverCrop = function (srcW, srcH, dstW, dstH, anchorY) {
    if (anchorY === undefined) anchorY = 0.38;
    const srcRatio = srcW / srcH, dstRatio = dstW / dstH;
    let sw = srcW, sh = srcH;
    if (srcRatio > dstRatio) sw = srcH * dstRatio;
    else sh = srcW / dstRatio;
    return { sx: (srcW - sw) / 2, sy: (srcH - sh) * anchorY, sw, sh };
  };

  /* Terapkan filter ke canvas (mengubah canvas itu langsung). */
  SK.applyFilter = function (cv, p) {
    if (!p || !Object.keys(p).length) return cv;
    const ctx = cv.getContext('2d');
    const img = ctx.getImageData(0, 0, cv.width, cv.height);
    const d = img.data;
    const sat = p.sat === undefined ? 1 : p.sat;
    const con = p.con === undefined ? 1 : p.con;
    const bri = p.bri || 0;
    const sepia = p.sepia || 0;
    const t = p.tint || [0, 0, 0];
    const fade = p.fade || 0;
    const fadeK = (255 - fade) / 255;
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2];
      if (sat !== 1) {
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        r = l + (r - l) * sat;
        g = l + (g - l) * sat;
        b = l + (b - l) * sat;
      }
      if (sepia) {
        const sr = 0.393 * r + 0.769 * g + 0.189 * b;
        const sg = 0.349 * r + 0.686 * g + 0.168 * b;
        const sb = 0.272 * r + 0.534 * g + 0.131 * b;
        r = r + (sr - r) * sepia;
        g = g + (sg - g) * sepia;
        b = b + (sb - b) * sepia;
      }
      if (con !== 1) {
        r = (r - 128) * con + 128;
        g = (g - 128) * con + 128;
        b = (b - 128) * con + 128;
      }
      r += bri + t[0];
      g += bri + t[1];
      b += bri + t[2];
      if (fade) {
        r = fade + r * fadeK;
        g = fade + g * fadeK;
        b = fade + b * fadeK;
      }
      d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  };

  /* Foto bayangan (siluet) untuk pratinjau tema di halaman depan. */
  SK.placeholder = function (w, h, i) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const x = cv.getContext('2d');
    const hue = (i * 57 + 200) % 360;
    const grd = x.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, 'hsl(' + hue + ',70%,82%)');
    grd.addColorStop(1, 'hsl(' + ((hue + 40) % 360) + ',65%,62%)');
    x.fillStyle = grd;
    x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.6)';
    x.beginPath();
    x.arc(w / 2, h * 0.42, Math.min(w, h) * 0.17, 0, Math.PI * 2);
    x.fill();
    x.beginPath();
    x.ellipse(w / 2, h * 1.0, w * 0.32, h * 0.3, 0, 0, Math.PI * 2);
    x.fill();
    return cv;
  };

  SK.formatDate = function (d) {
    d = d || new Date();
    try {
      return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return d.toDateString();
    }
  };

  SK.fontCss = function (id, size) {
    const f = SK.fonts.find(x => x.id === id) || SK.fonts[0];
    return f.css.replace('{s}', Math.round(size));
  };

  /*
   * Gambar satu komposisi penuh di titik (0,0) dengan ukuran W x H milik layout.
   * Opsi o:
   *   layout, theme, themeColor, photos[] (canvas/null), caption, font,
   *   showDate, stickers[], selected (indeks stiker), forEdit (tampilkan "+" dan garis pilihan)
   */
  SK.render = function (ctx, o) {
    const L = o.layout, g = SK.geometry(L), th = o.theme;
    ctx.save();
    ctx.clearRect(0, 0, g.W, g.H);
    th.bg(ctx, g, o);

    const fr = th.frame || { color: '#000', width: 0, radius: 6 };
    g.slots.forEach((s, i) => {
      const ph = o.photos && o.photos[i];
      ctx.save();
      SK.rr(ctx, s.x, s.y, s.w, s.h, fr.radius);
      ctx.clip();
      if (ph) {
        ctx.drawImage(ph, s.x, s.y, s.w, s.h);
      } else {
        ctx.fillStyle = 'rgba(128,128,128,.28)';
        ctx.fillRect(s.x, s.y, s.w, s.h);
        if (o.forEdit) {
          ctx.fillStyle = 'rgba(255,255,255,.85)';
          ctx.font = '700 ' + Math.round(Math.min(s.w, s.h) * 0.3) + 'px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('+', s.x + s.w / 2, s.y + s.h / 2);
        }
      }
      ctx.restore();
      if (fr.width > 0) {
        ctx.strokeStyle = fr.color;
        ctx.lineWidth = fr.width;
        SK.rr(ctx, s.x - fr.width / 2, s.y - fr.width / 2, s.w + fr.width, s.h + fr.width, fr.radius + fr.width / 2);
        ctx.stroke();
      }
    });

    // teks di bagian bawah
    const ink = th.ink(o);
    const caption = (o.caption || '').trim();
    const regionH = g.textBottom - g.textTop;
    const maxW = g.W - g.pad * 2;
    let capSize = Math.max(28, Math.min(regionH * 0.36, 78));
    const dateText = o.showDate ? SK.formatDate() : '';
    const dateSize = Math.max(20, capSize * 0.5);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (caption) {
      ctx.font = SK.fontCss(o.font, capSize);
      while (ctx.measureText(caption).width > maxW && capSize > 16) {
        capSize -= 2;
        ctx.font = SK.fontCss(o.font, capSize);
      }
    }
    const lines = (caption ? 1 : 0) + (dateText ? 1 : 0);
    const gapY = 10;
    const totalH = (caption ? capSize : 0) + (dateText ? dateSize : 0) + (lines === 2 ? gapY : 0);
    let y = g.textTop + (regionH - totalH) / 2;
    if (caption) {
      ctx.font = SK.fontCss(o.font, capSize);
      ctx.fillText(caption, g.W / 2, y + capSize / 2);
      y += capSize + gapY;
    }
    if (dateText) {
      ctx.globalAlpha = 0.85;
      ctx.font = SK.fontCss(o.font === 'sans' ? 'mono' : o.font, dateSize).replace(/^(italic )?\d+ /, '$1500 ');
      ctx.fillText(dateText, g.W / 2, y + dateSize / 2);
      ctx.globalAlpha = 1;
    }

    // stiker
    (o.stickers || []).forEach((st, i) => {
      ctx.font = Math.round(st.size) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000';
      ctx.fillText(st.emoji, st.x * g.W, st.y * g.H);
      if (o.forEdit && i === o.selected) {
        const half = st.size * 0.62;
        ctx.save();
        ctx.setLineDash([12, 10]);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#2d4beb';
        ctx.strokeRect(st.x * g.W - half, st.y * g.H - half, half * 2, half * 2);
        ctx.restore();
      }
    });
    ctx.restore();
    return g;
  };
})();
