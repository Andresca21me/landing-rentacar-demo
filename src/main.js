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
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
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
}

if (!reduced) setBeats(0);
boot();
