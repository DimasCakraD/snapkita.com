/* Halaman depan: strip yang "tercetak" satu per satu, pratinjau tema, tombol WhatsApp. */
(function () {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const L = SK.getLayout('strip4');
  const g = SK.geometry(L);
  const n = SK.slotCount(L);

  const placeholders = [];
  for (let i = 0; i < n; i++) placeholders.push(SK.placeholder(L.pw, L.ph, i));

  function opts(themeId, count) {
    return {
      layout: L,
      theme: SK.getTheme(themeId),
      themeColor: '#ffffff',
      photos: placeholders.map((p, i) => (i < count ? p : null)),
      caption: SK.brand.defaultCaption,
      font: 'sans',
      showDate: true,
      stickers: []
    };
  }

  // strip di bagian utama: foto muncul satu per satu sekali saja saat halaman dibuka
  const hero = document.getElementById('heroStrip');
  const hctx = hero.getContext('2d');
  let shown = reduce ? n : 0;
  SK.render(hctx, opts('polos', shown));
  if (!reduce) {
    const timer = setInterval(() => {
      shown++;
      SK.render(hctx, opts('polos', shown));
      if (shown >= n) clearInterval(timer);
    }, 650);
  }

  // pratinjau tiap tema
  const grid = document.getElementById('themeGrid');
  const facGrid = document.getElementById('facultyGrid');
  SK.themes.forEach(t => {
    const a = document.createElement('a');
    a.className = 'theme-card';
    a.href = 'booth.html?tema=' + encodeURIComponent(t.id);
    const cv = document.createElement('canvas');
    cv.width = g.W / 2;
    cv.height = g.H / 2;
    const ctx = cv.getContext('2d');
    ctx.scale(0.5, 0.5);
    SK.render(ctx, opts(t.id, n));
    const label = document.createElement('span');
    label.textContent = t.label || t.name;
    a.append(cv, label);
    (t.group === 'fakultas' ? facGrid : grid).appendChild(a);
  });

  // tombol WhatsApp hanya muncul kalau nomor diisi di config.js
  const wa = SK.brand.whatsapp;
  if (wa) {
    const btn = document.getElementById('waBtn');
    btn.href = 'https://wa.me/' + wa + '?text=' + encodeURIComponent(SK.brand.whatsappText);
    btn.hidden = false;
    document.getElementById('soonTag').hidden = true;
  }

  // kilatan kamera singkat sebelum masuk ke booth
  const start = document.getElementById('startBtn');
  if (!reduce) {
    start.addEventListener('click', e => {
      e.preventDefault();
      const fx = document.createElement('div');
      fx.className = 'flashfx go';
      document.body.appendChild(fx);
      setTimeout(() => { location.href = start.href; }, 220);
    });
  }

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
