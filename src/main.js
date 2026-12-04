import '@fontsource-variable/archivo/standard.css';
import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initUI } from './ui.js';

gsap.registerPlugin(ScrollTrigger);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
document.documentElement.classList.toggle('reduced', reduced);
document.documentElement.classList.toggle('mobile', mobile);

initUI();

/* ---------- Scroll suave ---------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ duration: 1.0, smoothWheel: true, wheelMultiplier: 0.8 });
  lenis.on('scroll', ScrollTrigger.update);
  window.__lenis = lenis;
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: id === '#inicio' ? 0 : -70 });
    });
  });
}

/* ---------- Barra de navegación ---------- */
const nav = document.getElementById('nav');
ScrollTrigger.create({
  start: 60,
  end: 'max',
  onToggle: (self) => nav.classList.toggle('nav--solid', self.isActive),
});

/* ---------- Textos de la escena (entran y salen con el scroll) ---------- */
// [entra desde, entra hasta, sale desde, sale hasta] en progreso 0..1 de la escena
const BEATS = {
  hero: [-1, -1, 0.07, 0.13],
  km: [0.15, 0.19, 0.27, 0.31],
  247: [0.31, 0.35, 0.42, 0.46],
  aero: [0.46, 0.5, 0.55, 0.58],
  exhaust: [0.6, 0.63, 0.71, 0.74],
  go: [0.88, 0.93, 2, 2],
};
const beatEls = [...document.querySelectorAll('[data-beat]')].map((el) => ({ el, r: BEATS[el.dataset.beat] }));
const clamp01 = (t) => Math.min(1, Math.max(0, t));

function setBeats(p) {
  beatEls.forEach(({ el, r }) => {
    const a = r[0] < 0 ? 1 : clamp01((p - r[0]) / (r[1] - r[0]));
    const b = 1 - clamp01((p - r[2]) / (r[3] - r[2]));
    const o = Math.min(a, b);
    el.style.opacity = o.toFixed(3);
    el.style.transform = `translate3d(0, ${((1 - a) * 30 - (1 - b) * 30).toFixed(1)}px, 0)`;
    el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
  });
}

/* ---------- Escena 3D ---------- */
const canvas = document.getElementById('scene');
const loaderEl = document.getElementById('loader');
const loaderBar = document.getElementById('loaderBar');
const stage = document.querySelector('.stage');

function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

async function boot() {
  if (!webglOK()) {
    document.documentElement.classList.add('no-webgl');
    loaderEl.remove();
    return;
  }
  const { createScene } = await import('./scene.js');
  let scene;
  try {
    scene = await createScene(canvas, {
      mobile,
      reduced,
      onProgress: (f) => { loaderBar.style.transform = `scaleX(${f})`; },
    });
  } catch (err) {
    console.error(err);
    document.documentElement.classList.add('no-webgl');
    loaderEl.remove();
    return;
  }
  await scene.warmup();
  loaderEl.classList.add('done');
  setTimeout(() => loaderEl.remove(), 900);
  document.documentElement.classList.add('scene-ready');

  if (reduced) {
    // Una sola imagen fija del carro, sin animación de scroll
    scene.setProgress(0.02);
    scene.renderOnce();
    window.addEventListener('resize', () => { scene.resize(); scene.renderOnce(); });
    return;
  }

  scene.intro(gsap);
  if (new URLSearchParams(location.search).has('debug')) {
    // Panel de diagnóstico: FPS, resolución y GPU
    const box = document.createElement('pre');
    box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;margin:0;padding:6px 8px;font:11px/1.3 monospace;background:#000c;color:#9f9;border-radius:6px;pointer-events:none';
    document.body.appendChild(box);
    const gl = window.__dbg.renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'n/d';
    let n = 0, t0 = performance.now(), worst = 0, prev = t0;
    const stats = (window.__stats = {});
    const tick = (now) => {
      worst = Math.max(worst, now - prev); prev = now; n++;
      if (now - t0 > 1000) {
        Object.assign(stats, { fps: Math.round((n * 1000) / (now - t0)), worstMs: Math.round(worst), tier: scene.tier, dpr: window.__dbg.renderer.getPixelRatio(), size: `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`, gpu });
        box.textContent = JSON.stringify(stats, null, 1);
        n = 0; t0 = now; worst = 0;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  ScrollTrigger.create({
    trigger: stage,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => { scene.setProgress(self.progress); setBeats(self.progress); },
  });
  // Solo renderizar cuando la escena está a la vista
  ScrollTrigger.create({
    trigger: stage,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => (self.isActive ? scene.start() : scene.stop()),
  });
  if (ScrollTrigger.isInViewport(stage)) scene.start();
  setupSnap();
}

/* ---------- Asistencia de scroll ----------
 * Cuando la persona deja de hacer scroll dentro de la escena, la página
 * termina sola el movimiento hasta la siguiente toma (en la dirección en
 * que iba), para que ninguna escena quede a medias sin importar la velocidad.
 */
// Puntos de reposo en el progreso de la escena (0..1)
const STOPS = [0, 0.23, 0.385, 0.525, 0.665, 0.955, 1];

function setupSnap() {
  if (!lenis) return;
  let timer = 0;
  let dir = 1;
  let snapping = false;

  const stageRange = () => {
    const top = stage.offsetTop;
    return { top, len: stage.offsetHeight - innerHeight };
  };

  let startP = null; // dónde estaba la escena cuando empezó el gesto

  const currentP = () => {
    const { top, len } = stageRange();
    return (lenis.scroll - top) / len;
  };

  const snap = () => {
    const { top, len } = stageRange();
    const p = currentP();
    const from = startP ?? p;
    startP = null;
    if (p <= 0.002 || p >= 0.998) return; // fuera de la escena: scroll libre
    if (STOPS.some((s) => Math.abs(s - p) < 0.006)) return; // ya está en una toma
    // Siguiente toma desde donde empezó el gesto, para no saltarse ninguna.
    const ahead = dir > 0 ? STOPS.filter((s) => s > from + 0.006) : STOPS.filter((s) => s < from - 0.006).reverse();
    let goal = ahead[0] ?? (dir > 0 ? 1 : 0);
    // Si el gesto fue muy largo (pasó más de dos tomas), quedarse en la más cercana en la dirección
    const passed = ahead.filter((s) => (dir > 0 ? s < p : s > p)).length;
    if (passed > 2) {
      goal = dir > 0 ? (STOPS.find((s) => s >= p) ?? 1) : ([...STOPS].reverse().find((s) => s <= p) ?? 0);
    }
    const dist = Math.abs(goal - p) * len;
    snapping = true;
    lenis.scrollTo(top + goal * len, {
      duration: Math.min(1.8, Math.max(0.7, dist / 800)),
      easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
      onComplete: () => { snapping = false; },
    });
  };

  lenis.on('scroll', (e) => {
    if (e.direction) dir = e.direction;
    if (snapping) return;
    if (startP === null) {
      // la posición de inicio del gesto: restar el primer paso
      startP = currentP() - (e.velocity || 0) / stageRange().len;
    }
    clearTimeout(timer);
    timer = setTimeout(snap, 220);
  });
  // si la persona vuelve a mover la rueda o el dedo, se cancela la asistencia
  const cancel = () => { snapping = false; };
  window.addEventListener('wheel', cancel, { passive: true });
  window.addEventListener('touchstart', cancel, { passive: true });
}

if (!reduced) setBeats(0);
boot();
