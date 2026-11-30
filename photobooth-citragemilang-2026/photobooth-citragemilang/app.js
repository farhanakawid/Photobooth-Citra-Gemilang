/* Virtual Photobooth Citra Gemilang 2026 — logik aplikasi */
(() => {
'use strict';
const CFG = Object.assign({ UPLOAD_URL: '', FILE_PREFIX: 'CitraGemilang2026', JPEG_QUALITY: 0.92 }, window.APP_CONFIG || {});
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

// Saiz bingkai dan kedudukan tingkap lutsinar (piksel), sama untuk kedua-dua warna
const FRAMES = {
  potret:   { w: 1080, h: 1440, win: [56, 330, 968, 912] },
  landskap: { w: 1440, h: 1080, win: [60, 206, 1320, 734] }
};
const THEMES = { ungu: '#6a22d0', biru: '#1246c9' };
const ZOOM_FILL = 30;          // kedudukan gelangsar = "penuhi tingkap"
const ZOOM_MAX = 3;            // zum masuk sehingga 3x
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};

let theme = THEMES[store.get('pb_theme', 'ungu')] ? store.get('pb_theme', 'ungu') : 'ungu';
let orient = 'potret';

/* ---------- gambar bingkai ---------- */
const frameCache = {};
function frameImg(t = theme, o = orient) {
  const k = `${t}-${o}`;
  if (!frameCache[k]) { const i = new Image(); i.decoding = 'async'; i.src = `assets/frame-${k}.png`; frameCache[k] = i; }
  return frameCache[k];
}
Object.keys(THEMES).forEach(t => Object.keys(FRAMES).forEach(o => frameImg(t, o)));

/* ---------- skrin ---------- */
function show(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  window.scrollTo(0, 0);
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.tm); toast.tm = setTimeout(() => t.classList.remove('on'), 2800);
}

/* ---------- tema ---------- */
function applyTheme(t) {
  theme = t; store.set('pb_theme', t);
  document.body.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]').setAttribute('content', THEMES[t]);
  $$('[data-theme-btn]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeBtn === t)));
  $$('[data-thumb]').forEach(img => { img.src = `assets/frame-${t}-${img.dataset.thumb}.png`; });
  const hero = $('#hero'); if (hero) hero.src = `assets/frame-${t}-landskap.png`;
}
$$('[data-theme-btn]').forEach(b => b.addEventListener('click', () => applyTheme(b.dataset.themeBtn)));
applyTheme(theme);

/* ---------- pemasangan (PWA) ---------- */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredPrompt = e;
  if (!isStandalone()) $('#installBtn').classList.remove('hidden');
});
$('#installBtn').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  try { await deferredPrompt.userChoice; } catch (e) {}
  deferredPrompt = null; $('#installBtn').classList.add('hidden');
});
window.addEventListener('appinstalled', () => $('#installBtn').classList.add('hidden'));
if (isIOS && !isStandalone()) $('#iosTip').classList.remove('hidden');
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ---------- kamera ---------- */
const video = document.createElement('video');
video.muted = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
const preview = $('#preview'), pctx = preview.getContext('2d');
let stream = null, facing = 'user', source = null; // source: 'live' | 'still' | null
let stillImg = null, busy = false, loopOn = false;
const zoomEl = $('#zoom');

async function startCamera() {
  stopCamera();
  source = null;
  $('#stillNote').classList.add('hidden');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { camFailed(); return; }
  // Minta gambar asli kamera (4:3). Tiada paksaan bentuk tinggi supaya telefon tidak memotong gambar.
  const tries = [
    { audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1440 } } },
    { audio: false, video: { facingMode: { ideal: facing } } },
    { audio: false, video: true }
  ];
  for (const c of tries) {
    try { stream = await navigator.mediaDevices.getUserMedia(c); break; } catch (e) { stream = null; }
  }
  if (!stream) { camFailed(); return; }
  video.srcObject = stream;
  try { await video.play(); } catch (e) {}
  source = 'live';
  $('#camError').classList.add('hidden');
  $('#shutter').disabled = false;
  try {
    const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    $('#switchBtn').classList.toggle('hidden', cams.length < 2);
  } catch (e) {}
}
function stopCamera() {
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null; video.srcObject = null;
}
function camFailed() {
  source = stillImg ? 'still' : null;
  $('#camError').classList.remove('hidden');
  $('#switchBtn').classList.add('hidden');
  $('#shutter').disabled = !stillImg;
}

/* ---------- lukisan: gambar dalam tingkap + bingkai di atas ---------- */
const blurCanvas = document.createElement('canvas');
function srcSize(src) {
  return src === video ? [video.videoWidth, video.videoHeight] : [src.naturalWidth || src.width, src.naturalHeight || src.height];
}
function zoomScale(sw, sh, ww, wh, z) {
  const contain = Math.min(ww / sw, wh / sh), cover = Math.max(ww / sw, wh / sh);
  if (z <= ZOOM_FILL) return contain * Math.pow(cover / contain, z / ZOOM_FILL);
  return cover * Math.pow(ZOOM_MAX, (z - ZOOM_FILL) / (100 - ZOOM_FILL));
}
// Lukis satu bingkai lengkap pada kanvas bersaiz W x H. Digunakan untuk pratonton DAN gambar akhir,
// jadi gambar yang disimpan sama seperti pratonton.
function compose(ctx, W, H, src, mirror, z) {
  const F = FRAMES[orient], k = W / F.w;
  const [wx, wy, ww, wh] = F.win.map(v => v * k);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#111'; ctx.fillRect(wx, wy, ww, wh);
  const [sw, sh] = src ? srcSize(src) : [0, 0];
  if (sw && sh) {
    const s = zoomScale(sw, sh, ww, wh, z), dw = sw * s, dh = sh * s;
    const cover = Math.max(ww / sw, wh / sh);
    ctx.save();
    ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
    ctx.translate(wx + ww / 2, wy + wh / 2);
    if (mirror) ctx.scale(-1, 1);
    if (dw < ww - 0.5 || dh < wh - 0.5) {
      // Salinan kabur memenuhi ruang kosong di tepi
      const bw = 40, bh = Math.max(1, Math.round(40 * sh / sw));
      blurCanvas.width = bw; blurCanvas.height = bh;
      const b = blurCanvas.getContext('2d'); b.imageSmoothingQuality = 'low'; b.drawImage(src, 0, 0, bw, bh);
      const cw = sw * cover * 1.08, ch = sh * cover * 1.08;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(blurCanvas, -cw / 2, -ch / 2, cw, ch);
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    }
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  } else {
    ctx.fillStyle = 'rgba(255,248,234,.7)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.round(34 * k)}px system-ui, sans-serif`;
    ctx.fillText('Menunggu kamera…', wx + ww / 2, wy + wh / 2);
  }
  const fr = frameImg();
  if (fr.complete && fr.naturalWidth) ctx.drawImage(fr, 0, 0, W, H);
}
function currentSrc() { return source === 'live' ? video : source === 'still' ? stillImg : null; }
function mirrored() { return source === 'live' && facing === 'user'; }

function sizePreview() {
  const F = FRAMES[orient];
  const k = Math.min(1, 900 / Math.max(F.w, F.h));
  preview.width = Math.round(F.w * k); preview.height = Math.round(F.h * k);
}
function loop() {
  if (!$('#camera').classList.contains('active')) { loopOn = false; return; }
  const src = currentSrc();
  compose(pctx, preview.width, preview.height, src && srcSize(src)[0] ? src : null, mirrored(), +zoomEl.value);
  requestAnimationFrame(loop);
}
function startLoop() { if (!loopOn) { loopOn = true; requestAnimationFrame(loop); } }

async function openCamera(o) {
  orient = o; sizePreview(); zoomEl.value = ZOOM_FILL; stillImg = null;
  show('camera'); startLoop(); await startCamera();
}
$$('.frame-card').forEach(b => b.addEventListener('click', () => openCamera(b.dataset.orient)));
$('#backBtn').addEventListener('click', () => { stopCamera(); stillImg = null; show('home'); });
$('#switchBtn').addEventListener('click', () => { facing = facing === 'user' ? 'environment' : 'user'; zoomEl.value = ZOOM_FILL; startCamera(); });
$('#liveBtn').addEventListener('click', () => { stillImg = null; zoomEl.value = ZOOM_FILL; startCamera(); });

$('#galleryInput').addEventListener('change', e => {
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f) return;
  const img = new Image();
  img.onload = () => {
    stopCamera(); stillImg = img; source = 'still'; zoomEl.value = ZOOM_FILL;
    $('#stillNote').classList.remove('hidden'); $('#camError').classList.add('hidden');
    $('#shutter').disabled = false;
  };
  img.onerror = () => toast('Gambar ini tidak dapat dibuka.');
  img.src = URL.createObjectURL(f);
});

/* ---------- ambil gambar ---------- */
const sleep = ms => new Promise(r => setTimeout(r, ms));
$('#shutter').addEventListener('click', async () => {
  if (busy || !currentSrc()) return;
  busy = true; $('#shutter').disabled = true;
  if (source === 'live') {
    const cd = $('#countdown'); cd.classList.remove('hidden');
    for (const n of [3, 2, 1]) { cd.textContent = n; await sleep(1000); }
    cd.classList.add('hidden');
  }
  const f = $('#flash'); f.classList.add('on');
  requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on')));
  // Bekukan satu bingkai video pada resolusi penuh kamera
  let src = currentSrc();
  if (src === video) {
    const c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight;
    c.getContext('2d').drawImage(video, 0, 0); src = c;
  }
  const F = FRAMES[orient], out = document.createElement('canvas');
  out.width = F.w; out.height = F.h;
  compose(out.getContext('2d'), F.w, F.h, src, mirrored(), +zoomEl.value);
  const blob = await new Promise(r => out.toBlob(r, 'image/jpeg', CFG.JPEG_QUALITY));
  busy = false; $('#shutter').disabled = false;
  if (!blob) { toast('Maaf, gambar gagal dihasilkan. Cuba lagi.'); return; }
  stopCamera();
  showResult(blob, makeName());
});

function pad(n) { return String(n).padStart(2, '0'); }
function makeName() {
  const d = new Date();
  const date = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const time = `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `${CFG.FILE_PREFIX}_${theme}_${orient}_${date}_${time}.jpg`;
}

/* ---------- skrin hasil & simpan ---------- */
let lastBlob = null, lastName = '', lastUrl = '';
function showResult(blob, name) {
  lastBlob = blob; lastName = name;
  if (lastUrl) URL.revokeObjectURL(lastUrl);
  lastUrl = URL.createObjectURL(blob);
  $('#resultImg').src = lastUrl;
  const save = $('#saveBtn');
  if (isIOS) {
    save.textContent = 'Simpan ke Foto';
    $('#saveTip').innerHTML = 'Tekan <b>Simpan ke Foto</b>, kemudian pilih <b>Save Image</b> (Simpan Imej). Atau tekan lama pada gambar dan pilih <b>Save to Photos</b>.';
  } else {
    save.textContent = 'Muat Turun';
    $('#saveTip').textContent = 'Gambar akan disimpan dalam folder Muat Turun (Downloads) peranti anda.';
  }
  show('result');
  queueUpload(blob, name);
}
$('#saveBtn').addEventListener('click', async () => {
  if (!lastBlob) return;
  const file = new File([lastBlob], lastName, { type: 'image/jpeg' });
  if (isIOS) {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    toast('Tekan lama pada gambar, kemudian pilih Save to Photos.');
    return;
  }
  const a = document.createElement('a');
  a.href = lastUrl; a.download = lastName; document.body.appendChild(a); a.click(); a.remove();
  toast('Gambar dimuat turun.');
});
$('#retakeBtn').addEventListener('click', () => openCamera(orient));

/* ---------- Google Drive: giliran muat naik (berfungsi tanpa internet) ---------- */
const DB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('photobooth-cg', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('queue', { keyPath: 'name' });
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async run(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const tx = db.transaction('queue', mode), req = fn(tx.objectStore('queue'));
      tx.oncomplete = () => res(req ? req.result : undefined);
      tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
    });
  },
  put(item) { return this.run('readwrite', s => s.put(item)); },
  del(name) { return this.run('readwrite', s => s.delete(name)); },
  all() { return this.run('readonly', s => s.getAll()); }
};

function setStatus(state, text) {
  $$('[data-status]').forEach(el => { el.dataset.state = state; el.textContent = text; });
}
async function queueUpload(blob, name) {
  if (!CFG.UPLOAD_URL) { setStatus('off', 'Gambar disimpan dalam peranti ini sahaja (Google Drive belum disambung).'); return; }
  try {
    const buf = await blob.arrayBuffer();               // ArrayBuffer lebih selamat untuk Safari
    await DB.put({ name, type: 'image/jpeg', data: buf, at: Date.now() });
  } catch (e) { setStatus('waiting', 'Tidak dapat menyimpan gambar untuk dimuat naik.'); return; }
  processQueue();
}
function toBase64(buf) {
  const bytes = new Uint8Array(buf); let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
let uploading = false;
async function processQueue() {
  if (!CFG.UPLOAD_URL || uploading) return;
  let items = [];
  try { items = await DB.all(); } catch (e) { return; }
  if (!items.length) return;
  if (!navigator.onLine) { setStatus('waiting', `Menunggu internet — ${items.length} gambar akan dimuat naik ke Google Drive.`); return; }
  uploading = true;
  items.sort((a, b) => a.at - b.at);
  let done = 0;
  for (const it of items) {
    setStatus('saving', `Menyimpan ke Google Drive… (${items.length - done} lagi)`);
    try {
      const res = await fetch(CFG.UPLOAD_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // elak semakan CORS tambahan
        body: JSON.stringify({ name: it.name, mimeType: 'image/jpeg', data: toBase64(it.data) })
      });
      const j = await res.json();
      if (!j || !j.ok) throw new Error((j && j.error) || 'gagal');
      await DB.del(it.name); done++;
    } catch (e) {
      uploading = false;
      const left = items.length - done;
      setStatus('waiting', `Menunggu — ${left} gambar akan dicuba semula secara automatik.`);
      return;
    }
  }
  uploading = false;
  setStatus('saved', done === 1 ? 'Disimpan ke Google Drive.' : `Disimpan ke Google Drive (${done} gambar).`);
}
window.addEventListener('online', processQueue);
window.addEventListener('offline', () => DB.all().then(i => { if (i.length) setStatus('waiting', `Menunggu internet — ${i.length} gambar akan dimuat naik ke Google Drive.`); }).catch(() => {}));
document.addEventListener('visibilitychange', () => { if (!document.hidden) processQueue(); });
setInterval(processQueue, 30000);
processQueue();
})();
