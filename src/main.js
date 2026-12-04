import '@fontsource-variable/archivo/standard.css';
import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initUI } from './ui.js';
import { createSequence } from './sequence.js';

gsap.registerPlugin(ScrollTrigger);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
document.documentElement.classList.toggle('reduced', reduced);
document.documentElement.classList.toggle('mobile', mobile);

initUI();

/* ---------- Scroll suave ---------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.12, smoothWheel: true, wheelMultiplier: 1 });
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
  hero: [-1, -1, 0.08, 0.15],
  km: [0.22, 0.27, 0.34, 0.38],
  247: [0.39, 0.43, 0.49, 0.52],
  aero: [0.54, 0.58, 0.63, 0.66],
  exhaust: [0.69, 0.72, 0.8, 0.83],
  go: [0.9, 0.95, 2, 2],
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

/* ---------- Secuencia del carro (render de Blender) ---------- */
const canvas = document.getElementById('scene');
const loaderEl = document.getElementById('loader');
const loaderBar = document.getElementById('loaderBar');
const stage = document.querySelector('.stage');

const FRAMES = 180;
const portrait = matchMedia('(max-aspect-ratio: 1/1)').matches;
const variant = mobile || portrait ? 'm' : 'd';

// Encuadre por tramo en escritorio: [progreso, escala, centro x] para dejar sitio al texto
const LAYOUT = [[0, 0.8, 0.66], [0.15, 0.8, 0.66], [0.22, 0.84, 0.62], [0.38, 0.84, 0.62], [0.43, 0.84, 0.38], [0.52, 0.84, 0.38],
  [0.57, 0.84, 0.62], [0.66, 0.84, 0.62], [0.72, 1, 0.5], [1, 1, 0.5]];
const sm = (t) => t * t * (3 - 2 * t);
function layoutAt(p) {
  for (let i = 0; i < LAYOUT.length - 1; i++) {
    const [p0, s0, c0] = LAYOUT[i], [p1, s1, c1] = LAYOUT[i + 1];
    if (p <= p1) { const t = sm(Math.min(1, Math.max(0, (p - p0) / (p1 - p0)))); return { scale: s0 + (s1 - s0) * t, cx: c0 + (c1 - c0) * t }; }
  }
  return { scale: 1, cx: 0.5 };
}

function boot() {
  const seq = createSequence(canvas, {
    count: FRAMES,
    portrait,
    layout: innerWidth > 900 ? layoutAt : null,
    src: (i) => `/seq/${variant}/f${String(i).padStart(3, '0')}.webp`,
    onFirst: () => {
      seq.drawNow();
      document.documentElement.classList.add('scene-ready');
    },
    onProgress: (f) => {
      loaderBar.style.transform = `scaleX(${Math.min(1, f * 4)})`;
      if (f >= 0.12 && loaderEl.isConnected) {
        loaderEl.classList.add('done');
        setTimeout(() => loaderEl.remove(), 900);
      }
    },
  });

  if (reduced) {
    seq.set(0);
    window.addEventListener('resize', () => seq.drawNow());
    return;
  }

  ScrollTrigger.create({
    trigger: stage,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => { seq.set(self.progress); setBeats(self.progress); },
  });
  ScrollTrigger.create({
    trigger: stage,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => (self.isActive ? seq.start() : seq.stop()),
  });
  if (ScrollTrigger.isInViewport(stage)) seq.start();
  setupSnap();
}

/* ---------- Asistencia de scroll ----------
 * Cuando la persona deja de hacer scroll dentro de la escena, la página
 * termina sola el movimiento hasta la siguiente toma (en la dirección en
 * que iba), para que ninguna escena quede a medias sin importar la velocidad.
 */
// Puntos de reposo en el progreso de la escena (0..1)
const STOPS = [0, 0.307, 0.458, 0.603, 0.76, 0.97, 1];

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
    // Termina el movimiento en la siguiente toma en la dirección del scroll.
    // Nunca devuelve a la persona, salvo que apenas se haya movido desde una toma.
    let goal = dir > 0 ? (STOPS.find((s) => s > p) ?? 1) : ([...STOPS].reverse().find((s) => s < p) ?? 0);
    const prev = dir > 0 ? ([...STOPS].reverse().find((s) => s <= p) ?? 0) : (STOPS.find((s) => s >= p) ?? 1);
    if (Math.abs(prev - from) < 0.006 && Math.abs(p - prev) < 0.025) goal = prev;
    const dist = Math.abs(goal - p) * len;
    snapping = true;
    lenis.scrollTo(top + goal * len, {
      duration: Math.min(1.1, Math.max(0.45, dist / 1400)),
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
    timer = setTimeout(snap, 150);
  });
  // si la persona vuelve a mover la rueda o el dedo, se cancela la asistencia
  const cancel = () => { snapping = false; };
  window.addEventListener('wheel', cancel, { passive: true });
  window.addEventListener('touchstart', cancel, { passive: true });
}

if (!reduced) setBeats(0);
boot();
