/**
 * Reproductor de una secuencia de imágenes controlada por el scroll.
 * Carga primero un cuadro de cada 8 para mostrar algo enseguida y luego
 * rellena el resto. Entre dos cuadros hace una mezcla suave para que el
 * movimiento se vea continuo con cualquier velocidad de scroll.
 */
const BG = '#020305';

export function createSequence(canvas, { count, src, portrait = false, layout, onFirst, onProgress }) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const imgs = new Array(count).fill(null);
  let loaded = 0;
  let current = 0; // cuadro fraccional que se quiere mostrar
  let prog = 0;
  let drawn = -1;
  let dirty = true;

  // Orden de carga: 0, 8, 16... luego 4, 12... luego 2, 6... luego impares
  const order = [];
  const seen = new Set();
  for (const step of [8, 4, 2, 1]) {
    for (let i = 0; i < count; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
  }
  if (!seen.has(count - 1)) order.push(count - 1);

  let next = 0;
  const PARALLEL = 6;
  function loadNext() {
    if (next >= order.length) return;
    const i = order[next++];
    const img = new Image();
    img.decoding = 'async';
    img.src = src(i);
    img.onload = async () => {
      try { await img.decode(); } catch { /* ya cargada */ }
      imgs[i] = img;
      loaded++;
      if (i === 0 && onFirst) onFirst();
      if (onProgress) onProgress(loaded / count);
      dirty = true;
      loadNext();
    };
    img.onerror = () => loadNext();
  }
  for (let k = 0; k < PARALLEL; k++) loadNext();

  // Cuadro cargado más cercano (hacia atrás y hacia adelante)
  function nearest(i) {
    if (imgs[i]) return i;
    for (let d = 1; d < count; d++) {
      if (i - d >= 0 && imgs[i - d]) return i - d;
      if (i + d < count && imgs[i + d]) return i + d;
    }
    return -1;
  }

  const size = { w: 1, h: 1, dpr: 1 };
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    size.w = w; size.h = h; size.dpr = dpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    dirty = true;
  }

  // Encaje de la imagen. En horizontal cubre la pantalla, y `layout(p)` puede
  // achicarla y correrla para dejar espacio al texto. En vertical ocupa el ancho.
  function rect(img) {
    const cw = canvas.width, ch = canvas.height;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    if (portrait && ch / cw > 1.1) {
      const s = (cw / iw) * 1.75;
      const w = iw * s, h = ih * s;
      return [(cw - w) / 2, ch * 0.3 - h / 2, w, h];
    }
    const { scale = 1, cx = 0.5 } = layout ? layout(prog) : {};
    const s = Math.max(cw / iw, ch / ih) * scale;
    const w = iw * s, h = ih * s;
    return [cw * cx - w / 2, (ch - h) / 2, w, h];
  }

  // Funde los bordes de la imagen con el fondo cuando no cubre toda la pantalla
  function feather([x, y, w, h]) {
    const cw = canvas.width, ch = canvas.height;
    const fx = w * 0.14, fy = h * 0.16;
    const fade = (x0, y0, x1, y1, rx, ry, rw, rh) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, BG); g.addColorStop(1, 'rgba(2,3,5,0)');
      ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh);
    };
    ctx.fillStyle = BG;
    if (x > 0) { ctx.fillRect(0, 0, Math.ceil(x), ch); fade(x, 0, x + fx, 0, x - 1, 0, fx + 1, ch); }
    if (x + w < cw) { ctx.fillStyle = BG; ctx.fillRect(Math.floor(x + w), 0, cw, ch); fade(x + w, 0, x + w - fx, 0, x + w - fx, 0, fx + 1, ch); }
    if (y > 0) { ctx.fillStyle = BG; ctx.fillRect(0, 0, cw, Math.ceil(y)); fade(0, y, 0, y + fy, 0, y - 1, cw, fy + 1); }
    if (y + h < ch) { ctx.fillStyle = BG; ctx.fillRect(0, Math.floor(y + h), cw, ch); fade(0, y + h, 0, y + h - fy, 0, y + h - fy, cw, fy + 1); }
  }

  function draw() {
    const f = Math.max(0, Math.min(count - 1, current));
    const a = Math.floor(f), b = Math.min(count - 1, a + 1), t = f - a;
    const ia = nearest(a);
    if (ia < 0) return;
    const ib = imgs[b] ? b : ia;
    const key = ia + ib * 1000 + Math.round(t * 20) / 20 + Math.round(prog * 2000) * 1e6;
    if (!dirty && key === drawn) return;
    drawn = key; dirty = false;
    ctx.globalAlpha = 1;
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const r = rect(imgs[ia]);
    ctx.drawImage(imgs[ia], ...r);
    if (ib !== ia && t > 0.04) {
      ctx.globalAlpha = t;
      ctx.drawImage(imgs[ib], ...r);
      ctx.globalAlpha = 1;
    }
    feather(r);
  }

  let raf = 0;
  function loop() { draw(); raf = requestAnimationFrame(loop); }

  resize();
  window.addEventListener('resize', resize);

  return {
    set(p) { prog = p; current = p * (count - 1); },
    start() { if (!raf) loop(); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    drawNow() { dirty = true; draw(); },
    get ready() { return !!imgs[0]; },
  };
}
