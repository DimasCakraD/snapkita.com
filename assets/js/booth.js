/* Halaman booth: atur, ambil foto, edit, unduh. */
(function () {
  'use strict';
  const JSBASE = (document.currentScript && document.currentScript.src) || location.href;

  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const sleepRaw = ms => new Promise(r => setTimeout(r, ms));

  const state = {
    layoutId: 'strip4',
    themeId: 'polos',
    themeColor: '#ffffff',
    major: '',      // jurusan terpilih (hanya berlaku untuk tema fakultas)
    filterId: 'asli',
    caption: SK.brand.defaultCaption,
    font: 'sans',
    showDate: true,
    source: 'camera',
    facing: 'user',
    mirror: true,
    timer: 3,
    sound: true,
    photos: [],     // kanvas foto asli per slot (sudah dipotong sesuai slot)
    filtered: [],   // kanvas foto setelah filter, ukuran slot
    stickers: [],   // { emoji, x, y (0..1), size (px kanvas) }
    sel: -1,
    stickerCat: 0,
    stream: null,
    native: false,
    running: false,
    cancel: false,
    cur: -1,
    target: null,   // indeks slot saat mengulang satu foto
    fromEdit: false
  };

  /* ---------- preferensi ---------- */
  const PREF_KEYS = ['layoutId', 'themeId', 'themeColor', 'major', 'caption', 'font', 'showDate', 'timer', 'sound', 'mirror'];
  try {
    const saved = JSON.parse(localStorage.getItem('snapkita.prefs') || '{}');
    PREF_KEYS.forEach(k => { if (saved[k] !== undefined) state[k] = saved[k]; });
  } catch (e) { /* abaikan */ }
  function savePrefs() {
    try {
      const o = {};
      PREF_KEYS.forEach(k => { o[k] = state[k]; });
      localStorage.setItem('snapkita.prefs', JSON.stringify(o));
    } catch (e) { /* abaikan */ }
  }

  const params = new URLSearchParams(location.search);
  if (params.get('tema') && SK.themes.some(t => t.id === params.get('tema'))) state.themeId = params.get('tema');
  if (params.get('layout') && SK.layouts.some(l => l.id === params.get('layout'))) state.layoutId = params.get('layout');
  if (params.get('sumber') === 'unggah') state.source = 'upload';
  if (!SK.layouts.some(l => l.id === state.layoutId)) state.layoutId = 'strip4';
  if (!SK.themes.some(t => t.id === state.themeId)) state.themeId = 'polos';
  { // jurusan hanya sah kalau milik fakultas dari tema yang sedang dipakai
    const f0 = SK.getFaculty(state.themeId);
    if (!f0 || !f0.majors.some(m => m.n === state.major)) state.major = '';
  }

  const layout = () => SK.getLayout(state.layoutId);
  const theme = () => SK.getTheme(state.themeId);
  const geo = () => SK.geometry(layout());
  const slotCount = () => SK.slotCount(layout());

  /* ---------- util ---------- */
  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 3800);
  }

  function show(name) {
    ['Setup', 'Cam', 'Edit'].forEach(v => { $('#view' + v).hidden = v !== name; });
    if (name !== 'Cam') stopCamera();
    $('#restartBtn').hidden = name === 'Setup';
    window.scrollTo(0, 0);
  }

  function resetPhotos() {
    const n = slotCount();
    state.photos = new Array(n).fill(null);
    state.filtered = new Array(n).fill(null);
    state.clips = new Array(n).fill(null);
  }
  const hasAnyPhoto = () => state.photos.some(Boolean);
  const emptyCount = () => state.photos.filter(p => !p).length;

  /* ---------- pilihan layout dan tema ---------- */
  function layoutIcon(L) {
    const g = SK.geometry(L);
    let rects = '';
    g.slots.forEach(s => {
      rects += '<rect x="' + s.x + '" y="' + s.y + '" width="' + s.w + '" height="' + s.h + '" rx="20" fill="#2d4beb"/>';
    });
    return '<svg viewBox="0 0 ' + g.W + ' ' + g.H + '" aria-hidden="true"><rect x="15" y="15" width="' + (g.W - 30) +
      '" height="' + (g.H - 30) + '" rx="50" fill="#fff" stroke="#15171f" stroke-width="30"/>' + rects + '</svg>';
  }

  function buildLayoutChips() {
    const box = $('#layoutChips');
    box.innerHTML = '';
    SK.layouts.forEach(L => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('aria-pressed', String(L.id === state.layoutId));
      b.innerHTML = layoutIcon(L) + '<span>' + L.name + '</span>';
      b.addEventListener('click', () => {
        if (state.layoutId === L.id) return;
        state.layoutId = L.id;
        savePrefs();
        resetPhotos();
        state.stickers = [];
        buildLayoutChips();
        buildThemePicker($('#setupThemes'), $('#setupSwatches'));
        buildFakultas($('#setupFak'));
      });
      box.appendChild(b);
    });
  }

  function themeThumb(t) {
    const L = layout(), g = geo();
    const scale = 0.22;
    const cv = document.createElement('canvas');
    cv.width = Math.round(g.W * scale);
    cv.height = Math.round(g.H * scale);
    const ctx = cv.getContext('2d');
    ctx.scale(scale, scale);
    const photos = [];
    for (let i = 0; i < slotCount(); i++) photos.push(SK.placeholder(Math.round(L.pw / 4), Math.round(L.ph / 4), i));
    SK.render(ctx, {
      layout: L, theme: t, themeColor: state.themeColor, photos: photos,
      caption: SK.brand.defaultCaption, font: state.font, showDate: false, stickers: []
    });
    return cv;
  }

  function buildSwatches(box) {
    box.innerHTML = '';
    SK.polosColors.forEach(c => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.style.background = c;
      b.setAttribute('aria-label', 'Warna ' + c);
      b.setAttribute('aria-pressed', String(state.themeColor.toLowerCase() === c));
      b.addEventListener('click', () => setThemeColor(c));
      box.appendChild(b);
    });
    const inp = document.createElement('input');
    inp.type = 'color';
    inp.value = state.themeColor;
    inp.setAttribute('aria-label', 'Pilih warna sendiri');
    inp.style.cssText = 'width:34px;height:34px;border:2px solid var(--line);border-radius:50%;padding:0;background:none';
    inp.addEventListener('input', () => setThemeColor(inp.value, true));
    box.appendChild(inp);
  }

  function setThemeColor(c, skipRebuild) {
    state.themeColor = c;
    savePrefs();
    $$('#setupSwatches .swatch, #editSwatches .swatch').forEach(b => {
      b.setAttribute('aria-pressed', String(b.style.background && rgbToHex(b.style.background) === c.toLowerCase()));
    });
    if (!skipRebuild) { /* tombol warna sudah diperbarui di atas */ }
    refreshThemeThumbs();
    requestRender();
  }

  function rgbToHex(rgb) {
    const m = rgb.match(/\d+/g);
    if (!m) return rgb;
    return '#' + m.slice(0, 3).map(n => ('0' + parseInt(n, 10).toString(16)).slice(-2)).join('');
  }

  function buildThemePicker(row, swatchBox) {
    row.innerHTML = '';
    SK.themes.filter(t => t.group !== 'fakultas').forEach(t => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'theme-pick';
      b.dataset.theme = t.id;
      b.setAttribute('aria-pressed', String(t.id === state.themeId));
      b.appendChild(themeThumb(t));
      const s = document.createElement('span');
      s.textContent = t.name;
      b.appendChild(s);
      b.addEventListener('click', () => {
        state.themeId = t.id;
        savePrefs();
        $$('.theme-pick').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.theme === state.themeId)));
        updateSwatchVisibility();
        refreshFak();
        requestRender();
      });
      row.appendChild(b);
    });
    buildSwatches(swatchBox);
    updateSwatchVisibility();
  }

  function refreshThemeThumbs() {
    $$('.theme-pick').forEach(b => {
      const t = SK.getTheme(b.dataset.theme);
      if (!t.custom) return;
      const old = $('canvas', b);
      b.replaceChild(themeThumb(t), old);
    });
  }

  function updateSwatchVisibility() {
    const custom = theme().custom;
    $('#setupSwatches').hidden = !custom;
    $('#editSwatches').hidden = !custom;
  }

  /* ---------- frame fakultas dan jurusan ---------- */
  function setCaption(t) {
    state.caption = t;
    const inp = $('#captionInput');
    if (inp) inp.value = t;
  }

  function setFakultas(themeId) {
    if (themeId === state.themeId) return;
    const prevMajor = state.major;
    state.themeId = themeId;
    state.major = '';
    // teks bawah yang berasal dari jurusan sebelumnya dikembalikan ke bawaan
    if (prevMajor && state.caption === prevMajor) setCaption(SK.brand.defaultCaption);
    savePrefs();
    $$('.theme-pick').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.theme === state.themeId)));
    updateSwatchVisibility();
    refreshFak();
    if (!$('#viewEdit').hidden) buildStickerUi();
    requestRender();
  }

  function setMajor(name) {
    const old = state.major;
    state.major = name;
    if (name) setCaption(name);
    else if (old && state.caption === old) setCaption(SK.brand.defaultCaption);
    savePrefs();
    if (!$('#viewEdit').hidden) buildStickerUi();
    requestRender();
  }

  /* Kategori stiker "jurusan" selalu di urutan pertama selama tema fakultas dipakai. */
  let majorKey = '';
  function syncMajorStickers() {
    const f = SK.getFaculty(state.themeId);
    const idx = SK.stickers.findIndex(c => c.major);
    if (!f) {
      if (idx >= 0) {
        SK.stickers.splice(idx, 1);
        if (state.stickerCat === idx) state.stickerCat = 0;
        else if (state.stickerCat > idx) state.stickerCat--;
      }
      majorKey = '';
      return;
    }
    const cat = { name: state.major || f.short, items: SK.majorStickers(f, state.major), major: true };
    if (idx >= 0) SK.stickers[idx] = cat; else SK.stickers.unshift(cat);
    const key = state.themeId + '|' + state.major;
    if (key !== majorKey) { state.stickerCat = 0; majorKey = key; }
  }

  function buildFakultas(box) {
    if (!box) return;
    box.innerHTML = '';
    const title = document.createElement('p');
    title.className = 'fak-title';
    title.textContent = 'Frame fakultas';
    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.style.margin = '0 0 10px';
    hint.textContent = 'Pilih fakultas, lalu pilih jurusanmu.';
    const row = document.createElement('div');
    row.className = 'theme-row fak-row';
    SK.faculties.forEach(f => {
      const t = SK.getTheme(f.themeId);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'theme-pick';
      b.dataset.theme = t.id;
      b.setAttribute('aria-pressed', String(t.id === state.themeId));
      b.setAttribute('aria-label', 'Frame fakultas ' + f.name);
      b.appendChild(themeThumb(t));
      const s = document.createElement('span');
      s.textContent = f.short;
      b.appendChild(s);
      b.addEventListener('click', () => setFakultas(t.id));
      row.appendChild(b);
    });
    const wrap = document.createElement('div');
    wrap.className = 'field fak-wrap';
    wrap.hidden = true;
    const sel = document.createElement('select');
    sel.className = 'fak-major';
    sel.id = 'fakMajor-' + (box.id || 'x');
    const lab = document.createElement('label');
    lab.htmlFor = sel.id;
    lab.textContent = 'Jurusan';
    sel.addEventListener('change', () => setMajor(sel.value));
    const note = document.createElement('p');
    note.className = 'note';
    note.style.margin = '0';
    note.textContent = 'Teks bawah bisa kamu ganti sendiri, misalnya dengan nama kampus.';
    wrap.append(lab, sel, note);
    box.append(title, hint, row, wrap);
    refreshFak();
  }

  function refreshFak() {
    const f = SK.getFaculty(state.themeId);
    $$('.fak-wrap').forEach(w => { w.hidden = !f; });
    if (!f) return;
    $$('.fak-major').forEach(sel => {
      if (sel.dataset.fac !== f.id) {
        sel.innerHTML = '';
        const first = document.createElement('option');
        first.value = '';
        first.textContent = 'Pilih jurusan';
        sel.appendChild(first);
        f.majors.forEach(m => {
          const o = document.createElement('option');
          o.value = m.n;
          o.textContent = m.n;
          sel.appendChild(o);
        });
        sel.dataset.fac = f.id;
      }
      sel.value = state.major;
    });
  }

  /* ---------- sumber foto ---------- */
  function setSource(src) {
    state.source = src;
    $('#srcCamera').setAttribute('aria-selected', String(src === 'camera'));
    $('#srcUpload').setAttribute('aria-selected', String(src === 'upload'));
    $('#camBox').hidden = src !== 'camera';
    $('#uploadBox').hidden = src !== 'upload';
  }

  /* ---------- kamera ---------- */
  const video = $('#video');

  function stopCamera() {
    if (state.stream) {
      state.stream.getTracks().forEach(t => t.stop());
      state.stream = null;
    }
    video.srcObject = null;
  }

  function camErrorText(e) {
    const n = e && e.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') return 'Izin kamera belum diberikan. Aktifkan lewat ikon gembok di address bar, lalu coba lagi.';
    if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'Kamera tidak ditemukan di perangkat ini.';
    if (n === 'NotReadableError') return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.';
    return 'Kamera belum bisa dibuka di sini.';
  }

  function setNativeMode(text) {
    state.native = true;
    video.hidden = true;
    const m = $('#camMsg');
    m.hidden = false;
    m.innerHTML = '';
    const p = document.createElement('p');
    p.textContent = text + ' Kamu masih bisa memotret lewat kamera bawaan HP, satu foto per ketukan.';
    m.appendChild(p);
    renderCamUi();
  }

  async function startCamera() {
    stopCamera();
    state.native = false;
    video.hidden = false;
    $('#camMsg').hidden = true;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setNativeMode(window.isSecureContext ? 'Browser ini belum mendukung kamera langsung.' : 'Kamera langsung butuh alamat HTTPS.');
      return;
    }
    try {
      state.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: state.facing }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      });
      video.srcObject = state.stream;
      await video.play();
      video.classList.toggle('mirror', state.mirror);
      renderCamUi();
      if (navigator.mediaDevices.enumerateDevices) {
        navigator.mediaDevices.enumerateDevices().then(list => {
          $('#switchBtn').hidden = list.filter(d => d.kind === 'videoinput').length < 2;
        }).catch(() => {});
      }
    } catch (e) {
      setNativeMode(camErrorText(e));
    }
  }

  function prepareCamStage() {
    const s = geo().slots[0];
    const stage = $('#camStage');
    const ratio = s.w / s.h;
    stage.style.aspectRatio = s.w + ' / ' + s.h;
    stage.style.width = 'min(100%, 520px, ' + (62 * ratio).toFixed(2) + 'dvh)';
    $('#shotPreview').hidden = true;
    $('#count').textContent = '';
    $('#timerSel').value = String(state.timer);
    $('#mirrorChk').checked = state.mirror;
    $('#soundChk').checked = state.sound;
  }

  function buildDots() {
    const d = $('#dots');
    d.innerHTML = '';
    for (let i = 0; i < slotCount(); i++) d.appendChild(document.createElement('i'));
    updateDots();
  }

  function updateDots() {
    $$('#dots i').forEach((el, i) => {
      el.className = state.photos[i] ? 'done' : (i === state.cur ? 'now' : '');
    });
  }

  function nextMissing() {
    return state.photos.findIndex(p => !p);
  }

  function renderCamUi() {
    const btn = $('#shootBtn');
    $('#camOpts').hidden = state.native;
    if (state.running) {
      btn.textContent = 'Batal';
      btn.classList.remove('primary');
      $('#camBackBtn').hidden = true;
      $('#switchBtn').disabled = true;
      return;
    }
    btn.classList.add('primary');
    $('#camBackBtn').hidden = false;
    $('#switchBtn').disabled = false;
    const n = slotCount();
    if (state.target !== null) {
      btn.textContent = state.native ? 'Ambil ulang foto ' + (state.target + 1) : 'Ambil ulang foto ' + (state.target + 1);
    } else if (state.native) {
      const i = nextMissing();
      btn.textContent = 'Ambil foto ' + (i + 1) + ' dari ' + n;
    } else {
      btn.textContent = hasAnyPhoto() ? 'Lanjutkan hitung mundur' : 'Mulai hitung mundur';
    }
  }

  function goCamera() {
    resetPhotos();
    state.stickers = [];
    state.sel = -1;
    state.target = null;
    state.fromEdit = false;
    state.cur = -1;
    show('Cam');
    prepareCamStage();
    buildDots();
    startCamera();
  }

  function retake(i) {
    state.target = i;
    state.fromEdit = true;
    state.cur = i;
    show('Cam');
    prepareCamStage();
    buildDots();
    startCamera();
  }

  /* ---------- klip untuk GIF: 2 detik per slot (0,7 dtk sebelum + 1 jepretan + 1,2 dtk sesudah), 10 fps ---------- */
  const PRE = 7, POST = 12;
  let rollId = 0, rollBuf = [];
  const gifScale = g => Math.min(1, Math.sqrt(1.1e6 / (g.W * g.H)));
  function grabClip(slot, sc) {
    const w = Math.round(slot.w * sc), h = Math.round(slot.h * sc);
    const c = SK.coverCrop(video.videoWidth, video.videoHeight, slot.w, slot.h);
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const x = cv.getContext('2d');
    if (state.mirror) { x.translate(w, 0); x.scale(-1, 1); }
    x.drawImage(video, c.sx, c.sy, c.sw, c.sh, 0, 0, w, h);
    return cv;
  }
  function startRoll(slot, sc) {
    stopRoll();
    rollId = setInterval(() => { rollBuf.push(grabClip(slot, sc)); if (rollBuf.length > PRE) rollBuf.shift(); }, 100);
  }
  function stopRoll() {
    clearInterval(rollId);
    rollId = 0;
    const b = rollBuf;
    rollBuf = [];
    return b;
  }

  function sleep(ms) {
    return new Promise((resolve, reject) => {
      let waited = 0;
      const tick = () => {
        if (state.cancel) return reject('cancel');
        if (waited >= ms) return resolve();
        waited += 100;
        setTimeout(tick, 100);
      };
      tick();
    });
  }

  let actx = null;
  function beep(freq, dur) {
    if (!state.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = freq;
      g.gain.value = 0.07;
      o.connect(g);
      g.connect(actx.destination);
      o.start();
      o.stop(actx.currentTime + dur);
    } catch (e) { /* abaikan */ }
  }

  async function countdown(sec) {
    const c = $('#count');
    for (let k = sec; k >= 1; k--) {
      c.textContent = String(k);
      beep(660, 0.06);
      await sleep(1000);
    }
    c.textContent = '';
  }

  function doFlash() {
    const f = $('#flashfx');
    f.classList.remove('go');
    void f.offsetWidth;
    f.classList.add('go');
    beep(1100, 0.12);
  }

  function grabFrame(slot) {
    const vw = video.videoWidth, vh = video.videoHeight;
    const c = SK.coverCrop(vw, vh, slot.w, slot.h);
    const outW = Math.round(Math.min(c.sw, slot.w * 2));
    const outH = Math.round(outW * slot.h / slot.w);
    const cv = document.createElement('canvas');
    cv.width = outW;
    cv.height = outH;
    const x = cv.getContext('2d');
    if (state.mirror) {
      x.translate(outW, 0);
      x.scale(-1, 1);
    }
    x.drawImage(video, c.sx, c.sy, c.sw, c.sh, 0, 0, outW, outH);
    return cv;
  }

  function showShot(cv) {
    const img = $('#shotPreview');
    img.src = cv.toDataURL('image/jpeg', 0.7);
    img.style.transform = state.mirror ? 'none' : 'none';
    img.hidden = false;
  }

  async function runSequence() {
    if (state.running) return;
    const slots = geo().slots;
    const indices = state.target !== null
      ? [state.target]
      : slots.map((_, i) => i).filter(i => !state.photos[i]);
    if (!indices.length) { finishCapture(); return; }
    state.running = true;
    state.cancel = false;
    renderCamUi();
    try {
      for (const i of indices) {
        state.cur = i;
        updateDots();
        const sc = gifScale(geo());
        startRoll(slots[i], sc);
        await countdown(state.timer);
        doFlash();
        state.photos[i] = grabFrame(slots[i]);
        const clip = stopRoll();
        clip.push(grabClip(slots[i], sc));
        state.filtered[i] = null;
        showShot(state.photos[i]);
        updateDots();
        for (let k = 0; k < POST; k++) { await sleep(100); clip.push(grabClip(slots[i], sc)); }
        state.clips[i] = clip;
        $('#shotPreview').hidden = true;
      }
    } catch (e) {
      stopRoll();
      if (e !== 'cancel') throw e;
      state.running = false;
      state.cur = -1;
      $('#count').textContent = '';
      $('#shotPreview').hidden = true;
      updateDots();
      renderCamUi();
      return;
    }
    state.running = false;
    state.cur = -1;
    finishCapture(indices);
  }

  function finishCapture(only) {
    state.target = null;
    buildFiltered(only);
    goEdit();
  }

  /* ---------- foto dari galeri atau kamera bawaan HP ---------- */
  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('gagal')); };
      img.src = url;
    });
  }

  async function fileToCanvas(file, slot) {
    let src;
    try {
      src = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch (e) {
      src = await loadImage(file);
    }
    const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
    const c = SK.coverCrop(w, h, slot.w, slot.h);
    const outW = Math.round(Math.min(c.sw, slot.w * 2));
    const outH = Math.round(outW * slot.h / slot.w);
    const cv = document.createElement('canvas');
    cv.width = outW;
    cv.height = outH;
    cv.getContext('2d').drawImage(src, c.sx, c.sy, c.sw, c.sh, 0, 0, outW, outH);
    if (src.close) src.close();
    return cv;
  }

  /*
   * mode: 'new'  = sesi baru, isi dari slot pertama
   *       'fill' = isi slot kosong berurutan
   *       angka  = ganti satu slot tertentu
   */
  async function ingest(fileList, mode) {
    const files = Array.from(fileList || []).filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp)$/i.test(f.name));
    if (!files.length) { toast('Pilih file gambar, misalnya JPG, PNG, atau WebP.'); return; }
    const slots = geo().slots;
    if (mode === 'new') {
      resetPhotos();
      state.stickers = [];
      state.sel = -1;
    }
    let targets;
    if (typeof mode === 'number') targets = [mode];
    else if (mode === 'new') targets = slots.map((_, i) => i);
    else targets = slots.map((_, i) => i).filter(i => !state.photos[i]);
    const changed = [];
    let failed = 0;
    for (let k = 0; k < Math.min(files.length, targets.length); k++) {
      const i = targets[k];
      try {
        state.photos[i] = await fileToCanvas(files[k], slots[i]);
        state.filtered[i] = null;
        if (state.clips) state.clips[i] = null;
        changed.push(i);
      } catch (e) {
        failed++;
      }
    }
    if (failed) toast('Sebagian foto tidak bisa dibuka. Format seperti HEIC sering belum didukung browser, coba JPG atau PNG.');
    if (!changed.length) return;
    buildFiltered(changed);
    if (mode === 'new' && emptyCount() > 0 && !failed) {
      toast('Baru ' + (slotCount() - emptyCount()) + ' dari ' + slotCount() + ' foto. Isi sisanya di tab Foto.');
    }
    if ($('#viewEdit').hidden) goEdit(); else { buildFilterThumbs(); buildPhotosList(); requestRender(); }
  }

  /* ---------- filter ---------- */
  function currentFilter() {
    return SK.filters.find(f => f.id === state.filterId) || SK.filters[0];
  }

  function buildFiltered(only) {
    const slots = geo().slots;
    const idx = only || slots.map((_, i) => i);
    const f = currentFilter();
    idx.forEach(i => {
      const raw = state.photos[i];
      if (!raw) { state.filtered[i] = null; return; }
      const cv = document.createElement('canvas');
      cv.width = slots[i].w;
      cv.height = slots[i].h;
      cv.getContext('2d').drawImage(raw, 0, 0, cv.width, cv.height);
      SK.applyFilter(cv, f.p);
      state.filtered[i] = cv;
    });
  }

  function buildFilterThumbs() {
    const grid = $('#filterGrid');
    grid.innerHTML = '';
    const first = state.photos.find(Boolean);
    SK.filters.forEach(f => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'filter';
      b.dataset.filter = f.id;
      b.setAttribute('aria-pressed', String(f.id === state.filterId));
      const cv = document.createElement('canvas');
      cv.width = 96;
      cv.height = 96;
      const ctx = cv.getContext('2d');
      if (first) {
        const c = SK.coverCrop(first.width, first.height, 1, 1);
        ctx.drawImage(first, c.sx, c.sy, c.sw, c.sh, 0, 0, 96, 96);
        SK.applyFilter(cv, f.p);
      } else {
        ctx.fillStyle = '#ccd';
        ctx.fillRect(0, 0, 96, 96);
      }
      const s = document.createElement('span');
      s.textContent = f.name;
      b.append(cv, s);
      b.addEventListener('click', () => {
        state.filterId = f.id;
        $$('.filter').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filter === f.id)));
        buildFiltered();
        requestRender();
      });
      grid.appendChild(b);
    });
  }

  /* ---------- tampilan edit ---------- */
  let raf = 0;
  function requestRender() {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; drawPreview(); });
  }

  function renderOpts(extra) {
    return Object.assign({
      layout: layout(), theme: theme(), themeColor: state.themeColor,
      photos: state.filtered, caption: state.caption, font: state.font,
      showDate: state.showDate, stickers: state.stickers
    }, extra || {});
  }

  function drawPreview() {
    const cv = $('#preview');
    if ($('#viewEdit').hidden) return;
    SK.render(cv.getContext('2d'), renderOpts({ forEdit: true, selected: state.sel }));
    updateExportState();
  }

  /* ---------- GIF strip hidup: semua slot diputar bersamaan, 2 detik berulang ---------- */
  let gifBusy = false, lastGif = null;
  async function exportGif() {
    if (gifBusy) return;
    gifBusy = true;
    const btn = $('#gifBtn'), label = btn.textContent;
    btn.disabled = true;
    try {
      const mod = await import(new URL('gifenc.esm.js', JSBASE).href)
        .catch(() => import('https://cdn.jsdelivr.net/npm/gifenc@1.0.3/dist/gifenc.esm.js'));
      const { GIFEncoder, quantize, applyPalette } = mod;
      const g = geo(), sc = gifScale(g), q = state.gifQ === 'hd' ? 1 : 0.6;
      const W = Math.round(g.W * sc * q), H = Math.round(g.H * sc * q);
      const N = Math.max.apply(null, state.clips.map(c => c ? c.length : 0));
      const f = currentFilter();
      const full = document.createElement('canvas');
      full.width = g.W; full.height = g.H;
      const fx = full.getContext('2d', { willReadFrequently: true });
      const out = document.createElement('canvas');
      out.width = W; out.height = H;
      const ox = out.getContext('2d', { willReadFrequently: true });
      ox.imageSmoothingQuality = 'high';
      const frameAt = t => {
        const photos = state.filtered.map((still, i) => {
          const clip = state.clips[i];
          if (!clip) return still;
          const src = clip[Math.min(t, clip.length - 1)];
          const cv = document.createElement('canvas');
          cv.width = src.width; cv.height = src.height;
          cv.getContext('2d').drawImage(src, 0, 0);
          return SK.applyFilter(cv, f.p);
        });
        SK.render(fx, renderOpts({ photos: photos }));
        if (sc * q === 1) return fx.getImageData(0, 0, W, H);
        ox.drawImage(full, 0, 0, W, H);
        return ox.getImageData(0, 0, W, H);
      };
      // satu palet bersama dari beberapa frame, supaya warna tidak berkedip
      const parts = [];
      for (const t of [0, N >> 2, N >> 1, (3 * N) >> 2]) {
        const d = frameAt(t).data, p = new Uint8ClampedArray(d.length >> 2);
        for (let a = 0, b = 0; a < d.length; a += 16, b += 4) { p[b] = d[a]; p[b + 1] = d[a + 1]; p[b + 2] = d[a + 2]; p[b + 3] = 255; }
        parts.push(p);
      }
      const all = new Uint8ClampedArray(parts.reduce((n, p) => n + p.length, 0));
      let o = 0;
      parts.forEach(p => { all.set(p, o); o += p.length; });
      const palette = quantize(all, 256);
      const gif = GIFEncoder();
      for (let t = 0; t < N; t++) {
        const d = frameAt(t).data;
        gif.writeFrame(applyPalette(d, palette), W, H, t === 0 ? { palette: palette, delay: 100, repeat: 0 } : { delay: 100 });
        btn.textContent = 'Membuat GIF ' + Math.round((t + 1) / N * 100) + '%';
        await new Promise(r => setTimeout(r, 0));
      }
      gif.finish();
      const blob = new Blob([gif.bytes()], { type: 'image/gif' });
      const img = $('#gifOut'), a = $('#gifSave');
      if (img.dataset.u) URL.revokeObjectURL(img.dataset.u);
      const url = URL.createObjectURL(blob);
      img.dataset.u = url;
      img.src = url;
      img.hidden = false;
      a.href = url;
      a.download = 'snapkita-' + Date.now() + '.gif';
      a.hidden = false;
      lastGif = blob;
      try { $('#gifShare').hidden = !(navigator.canShare && navigator.canShare({ files: [new File([blob], 'snapkita.gif', { type: 'image/gif' })] })); } catch (e) { $('#gifShare').hidden = true; }
      toast('GIF siap (' + (blob.size / 1048576).toFixed(1) + ' MB). Ketuk Simpan GIF.');
    } catch (err) {
      toast('GIF gagal dibuat. Coba lagi.');
    } finally {
      btn.textContent = label;
      btn.disabled = false;
      gifBusy = false;
    }
  }

  function updateExportState() {
    const missing = emptyCount();
    const warn = $('#fillWarn');
    warn.hidden = missing === 0;
    warn.textContent = missing ? 'Masih ada ' + missing + ' slot kosong. Isi dulu lewat tab Foto sebelum mengunduh.' : '';
    ['#downloadBtn', '#shareBtn', '#sheetBtn', '#gifBtn'].forEach(s => { $(s).disabled = missing > 0; });
  }

  function goEdit() {
    show('Edit');
    const g = geo();
    const cv = $('#preview');
    cv.width = g.W;
    cv.height = g.H;
    buildFilterThumbs();
    buildThemePicker($('#editThemes'), $('#editSwatches'));
    buildFakultas($('#editFak'));
    buildStickerUi();
    buildFontChips();
    $('#captionInput').value = state.caption;
    $('#dateChk').checked = state.showDate;
    buildPhotosList();
    const isStrip = layout().kind === 'strip';
    $('#sheetBtn').hidden = !isStrip;
    $('#gifOpts').hidden = !(state.clips || []).some(Boolean);
    $('#gifShare').hidden = true;
    $('#gifOut').hidden = true;
    $('#gifSave').hidden = true;
    $('#sheetNote').hidden = !isStrip;
    $('#shareBtn').hidden = !(navigator.share && navigator.canShare);
    switchTab('filter');
    state.sel = -1;
    updateStickerCtl();
    drawPreview();
  }

  function switchTab(name) {
    $$('#editTabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
    $$('.tabpanel').forEach(p => { p.hidden = p.id !== 'tab-' + name; });
    if (name === 'stiker') buildStickerUi(); // paket stiker jurusan mengikuti tema yang sedang dipilih
  }

  /* ---------- stiker ---------- */
  function buildStickerUi() {
    syncMajorStickers();
    const cats = $('#stickerCats');
    cats.innerHTML = '';
    SK.stickers.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = c.name;
      b.setAttribute('aria-pressed', String(i === state.stickerCat));
      b.style.minHeight = '38px';
      b.addEventListener('click', () => {
        state.stickerCat = i;
        buildStickerUi();
      });
      cats.appendChild(b);
    });
    const grid = $('#emojiGrid');
    grid.innerHTML = '';
    SK.stickers[state.stickerCat].items.forEach(em => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = em;
      b.setAttribute('aria-label', 'Tambah stiker ' + em);
      b.addEventListener('click', () => addSticker(em));
      grid.appendChild(b);
    });
    const g = geo();
    const range = $('#stickerSize');
    range.min = String(Math.round(g.W * 0.06));
    range.max = String(Math.round(g.W * 0.5));
  }

  function addSticker(em) {
    if (state.stickers.length >= 30) { toast('Maksimal 30 stiker.'); return; }
    const g = geo();
    state.stickers.push({
      emoji: em,
      x: 0.5 + (Math.random() - 0.5) * 0.3,
      y: (g.photosEnd / 2) / g.H + (Math.random() - 0.5) * 0.1,
      size: Math.round(g.W * 0.18)
    });
    state.sel = state.stickers.length - 1;
    updateStickerCtl();
    requestRender();
  }

  function updateStickerCtl() {
    const has = state.sel >= 0 && state.stickers[state.sel];
    $('#stickerCtl').hidden = !has;
    $('#stickerHint').hidden = !!has;
    $('#stickerClear').hidden = state.stickers.length === 0;
    if (has) $('#stickerSize').value = String(Math.round(state.stickers[state.sel].size));
  }

  function pointerToCanvas(e) {
    const cv = $('#preview');
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * cv.width, y: (e.clientY - r.top) / r.height * cv.height };
  }

  function hitSticker(p) {
    const g = geo();
    for (let i = state.stickers.length - 1; i >= 0; i--) {
      const s = state.stickers[i];
      const half = s.size * 0.62;
      if (Math.abs(p.x - s.x * g.W) <= half && Math.abs(p.y - s.y * g.H) <= half) return i;
    }
    return -1;
  }

  let drag = null;
  function bindPreviewPointer() {
    const cv = $('#preview');
    cv.addEventListener('pointerdown', e => {
      const p = pointerToCanvas(e);
      const i = hitSticker(p);
      state.sel = i;
      if (i >= 0) {
        const g = geo(), s = state.stickers[i];
        drag = { dx: p.x - s.x * g.W, dy: p.y - s.y * g.H };
        cv.setPointerCapture(e.pointerId);
        // bawa stiker ke paling depan
        state.stickers.push(state.stickers.splice(i, 1)[0]);
        state.sel = state.stickers.length - 1;
        switchTab('stiker');
      }
      updateStickerCtl();
      requestRender();
    });
    cv.addEventListener('pointermove', e => {
      if (!drag || state.sel < 0) return;
      const g = geo(), p = pointerToCanvas(e), s = state.stickers[state.sel];
      s.x = Math.min(1, Math.max(0, (p.x - drag.dx) / g.W));
      s.y = Math.min(1, Math.max(0, (p.y - drag.dy) / g.H));
      requestRender();
    });
    const end = () => { drag = null; };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
  }

  /* ---------- teks ---------- */
  function buildFontChips() {
    const box = $('#fontChips');
    box.innerHTML = '';
    SK.fonts.forEach(f => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = f.name;
      b.style.font = SK.fontCss(f.id, 15);
      b.setAttribute('aria-pressed', String(f.id === state.font));
      b.addEventListener('click', () => {
        state.font = f.id;
        savePrefs();
        buildFontChips();
        requestRender();
      });
      box.appendChild(b);
    });
  }

  /* ---------- daftar foto ---------- */
  function buildPhotosList() {
    const list = $('#photosList');
    list.innerHTML = '';
    const n = slotCount();
    for (let i = 0; i < n; i++) {
      const row = document.createElement('div');
      row.className = 'photo-row';
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 48;
      const ctx = cv.getContext('2d');
      if (state.photos[i]) {
        const c = SK.coverCrop(state.photos[i].width, state.photos[i].height, 64, 48);
        ctx.drawImage(state.photos[i], c.sx, c.sy, c.sw, c.sh, 0, 0, 64, 48);
      }
      const label = document.createElement('span');
      label.textContent = state.photos[i] ? 'Foto ' + (i + 1) : 'Foto ' + (i + 1) + ' (kosong)';
      label.style.fontWeight = '700';
      const btns = document.createElement('div');
      btns.className = 'btns';
      const retakeBtn = document.createElement('button');
      retakeBtn.type = 'button';
      retakeBtn.className = 'btn small';
      retakeBtn.textContent = 'Ulangi';
      retakeBtn.addEventListener('click', () => retake(i));
      const swapBtn = document.createElement('button');
      swapBtn.type = 'button';
      swapBtn.className = 'btn small ghost';
      swapBtn.textContent = 'Ganti';
      swapBtn.addEventListener('click', () => { pendingSlot = i; $('#fileOne').click(); });
      btns.append(retakeBtn, swapBtn);
      row.append(cv, label, btns);
      list.appendChild(row);
    }
    $('#fillBtn').hidden = emptyCount() === 0;
  }
  let pendingSlot = null;

  /* ---------- unduh dan bagikan ---------- */
  function makeExport(sheet) {
    const g = geo();
    const cv = document.createElement('canvas');
    cv.width = sheet ? g.W * 2 : g.W;
    cv.height = g.H;
    const ctx = cv.getContext('2d');
    SK.render(ctx, renderOpts({ forEdit: false }));
    if (sheet) {
      ctx.save();
      ctx.translate(g.W, 0);
      SK.render(ctx, renderOpts({ forEdit: false }));
      ctx.restore();
    }
    return cv;
  }

  function stamp() {
    const d = new Date();
    const p = n => ('0' + n).slice(-2);
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  function toBlob(cv) {
    return new Promise(resolve => cv.toBlob(resolve, 'image/png'));
  }

  async function download(sheet) {
    const blob = await toBlob(makeExport(sheet));
    if (!blob) { toast('Gagal membuat file. Coba lagi.'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'snapkita-' + (sheet ? '4R-' : '') + stamp() + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Foto diunduh.');
  }

  async function share() {
    const blob = await toBlob(makeExport(false));
    if (!blob) return;
    const file = new File([blob], 'snapkita-' + stamp() + '.png', { type: 'image/png' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Foto dari SnapKita' });
      } else {
        toast('Perangkat ini belum bisa membagikan file. Pakai tombol Unduh.');
      }
    } catch (e) { /* pengguna membatalkan */ }
  }

  /* ---------- pasang event ---------- */
  function bind() {
    $('#srcCamera').addEventListener('click', () => setSource('camera'));
    $('#srcUpload').addEventListener('click', () => setSource('upload'));
    $('#startCamBtn').addEventListener('click', goCamera);
    $('#pickBtn').addEventListener('click', () => $('#fileInput').click());
    $('#fileInput').addEventListener('change', e => {
      const files = e.target.files;
      const mode = !$('#viewEdit').hidden ? 'fill' : 'new';
      ingest(files, mode);
      e.target.value = '';
    });
    $('#fileOne').addEventListener('change', e => {
      const f = e.target.files;
      if (pendingSlot !== null && f && f.length) ingest([f[0]], pendingSlot);
      pendingSlot = null;
      e.target.value = '';
    });
    $('#fillBtn').addEventListener('click', () => $('#fileInput').click());

    const drop = $('#dropZone');
    ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e => ingest(e.dataTransfer.files, 'new'));

    $('#shootBtn').addEventListener('click', () => {
      if (state.running) { state.cancel = true; return; }
      if (state.native) {
        const i = state.target !== null ? state.target : nextMissing();
        pendingNative = i;
        $('#fileNative').click();
        return;
      }
      runSequence();
    });
    let pendingNative = null;
    $('#fileNative').addEventListener('change', async e => {
      const f = e.target.files;
      e.target.value = '';
      if (pendingNative === null || !f || !f.length) return;
      const i = pendingNative;
      pendingNative = null;
      try {
        state.photos[i] = await fileToCanvas(f[0], geo().slots[i]);
        state.filtered[i] = null;
        if (state.clips) state.clips[i] = null;
      } catch (err) {
        toast('Foto tidak bisa dibuka. Coba lagi.');
        return;
      }
      updateDots();
      if (state.target !== null) { finishCapture([i]); return; }
      if (emptyCount() === 0) finishCapture(); else renderCamUi();
    });

    $('#camBackBtn').addEventListener('click', () => {
      state.target = null;
      if (state.fromEdit && hasAnyPhoto()) { goEdit(); return; }
      show('Setup');
    });
    $('#switchBtn').addEventListener('click', () => {
      state.facing = state.facing === 'user' ? 'environment' : 'user';
      state.mirror = state.facing === 'user';
      $('#mirrorChk').checked = state.mirror;
      startCamera();
    });
    $('#timerSel').addEventListener('change', e => { state.timer = parseInt(e.target.value, 10); savePrefs(); });
    $('#mirrorChk').addEventListener('change', e => {
      state.mirror = e.target.checked;
      video.classList.toggle('mirror', state.mirror);
      savePrefs();
    });
    $('#soundChk').addEventListener('change', e => { state.sound = e.target.checked; savePrefs(); });

    $$('#editTabs button').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    $('#captionInput').addEventListener('input', e => { state.caption = e.target.value; savePrefs(); requestRender(); });
    $('#dateChk').addEventListener('change', e => { state.showDate = e.target.checked; savePrefs(); requestRender(); });
    $('#stickerSize').addEventListener('input', e => {
      if (state.sel >= 0 && state.stickers[state.sel]) {
        state.stickers[state.sel].size = parseInt(e.target.value, 10);
        requestRender();
      }
    });
    $('#stickerDel').addEventListener('click', () => {
      if (state.sel >= 0) state.stickers.splice(state.sel, 1);
      state.sel = -1;
      updateStickerCtl();
      requestRender();
    });
    $('#stickerClear').addEventListener('click', () => {
      state.stickers = [];
      state.sel = -1;
      updateStickerCtl();
      requestRender();
    });

    $('#downloadBtn').addEventListener('click', () => download(false));
    $('#sheetBtn').addEventListener('click', () => download(true));
    $('#shareBtn').addEventListener('click', share);
    $('#gifBtn').addEventListener('click', exportGif);
    $$('#gifQ .chip').forEach(b => b.addEventListener('click', () => {
      state.gifQ = b.dataset.q;
      $$('#gifQ .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    }));
    $('#gifShare').addEventListener('click', async () => {
      try { await navigator.share({ files: [new File([lastGif], 'snapkita-' + Date.now() + '.gif', { type: 'image/gif' })], title: 'Strip foto SnapKita' }); } catch (e) { /* dibatalkan */ }
    });
    $('#restartBtn').addEventListener('click', () => {
      if (hasAnyPhoto() && !confirm('Mulai dari awal? Foto yang sudah diambil akan dihapus.')) return;
      resetPhotos();
      state.stickers = [];
      state.sel = -1;
      show('Setup');
    });

    bindPreviewPointer();
    window.addEventListener('beforeunload', stopCamera);
  }

  /* ---------- mulai ---------- */
  resetPhotos();
  buildLayoutChips();
  buildThemePicker($('#setupThemes'), $('#setupSwatches'));
  buildFakultas($('#setupFak'));
  setSource(state.source);
  if (!window.isSecureContext) $('#httpsNote').hidden = false;
  bind();
  show('Setup');

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
