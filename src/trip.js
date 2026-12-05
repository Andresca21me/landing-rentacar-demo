// Portada "¿A dónde vas?": se elige un destino desde Cali y el carro rueda por el paisaje de esa ruta.
// El movimiento es un bucle continuo de CSS (solo transform), no depende del scroll.
import { SCENES, TILE } from './scenes.js';
import { FLEET, money, bestPrice } from './data.js';

// Distancias y tiempos aproximados por carretera desde Cali.
export const DESTS = [
  { id: 'cali', name: 'Cali', tab: 'Cali', line: 'La ciudad a tu ritmo, sin depender de nadie.', km: 0, time: 'A tu ritmo', road: 'Urbana', stops: ['Aeropuerto', 'San Antonio', 'Cristo Rey'], type: 'eco', days: 2 },
  { id: 'calima', name: 'Lago Calima', tab: 'Lago Calima', line: 'Viento, vela y fin de semana de lago.', km: 100, time: '2 h', road: 'Pavimentada', stops: ['Cali', 'Buga', 'Darién'], type: 'sedan', days: 3 },
  { id: 'eje', name: 'Eje Cafetero', tab: 'Eje Cafetero', line: 'Cafetales, Salento y las palmas de Cocora.', km: 215, time: '4 h', road: 'Doble calzada', stops: ['Cali', 'Tuluá', 'Armenia', 'Salento'], type: 'suv', days: 4 },
  { id: 'pacifico', name: 'Pacífico', tab: 'Pacífico', line: 'Baja la cordillera hasta ver el mar.', km: 120, time: '3 h', road: 'De montaña', stops: ['Cali', 'San Cipriano', 'Buenaventura'], type: 'suv', days: 3 },
  { id: 'popayan', name: 'Popayán', tab: 'Popayán', line: 'La ciudad blanca, por la Panamericana.', km: 140, time: '3 h', road: 'Panamericana', stops: ['Cali', 'Jamundí', 'Santander', 'Popayán'], type: 'sedan', days: 3 },
];
const TYPE_ONE = { eco: 'Económico', sedan: 'Sedán', suv: 'SUV', family: '7 puestos' };
const LAYERS = ['far', 'mid', 'near'];
const $ = (s, r = document) => r.querySelector(s);
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

export function initTrip({ onReserve } = {}) {
  const root = $('#inicio');
  const scene = $('#scene');
  const sets = $('#sceneSets');
  const tabs = $('#dests');
  const ride = $('#ride');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = { tag: $('#tripTag'), name: $('#tripName'), line: $('#tripLine'), km: $('#tripKm'), kmUnit: $('#tripKmUnit'), time: $('#tripTime'), road: $('#tripRoad'), route: $('#tripRoute'), rec: $('#tripRec'), days: $('#tripDays'), price: $('#tripPrice'), note: $('#tripNote') };
  const state = { dest: null, days: 3 };

  tabs.innerHTML = DESTS.map((d, i) => `<button type="button" class="dest" role="radio" aria-checked="false" data-dest="${d.id}"><b>${String(i + 1).padStart(2, '0')}</b>${d.tab}</button>`).join('');

  // ---- Paisaje: tres capas que se repiten sin costura ----
  function buildSet(id) {
    const set = document.createElement('div');
    set.className = 'set';
    set.dataset.dest = id;
    set.innerHTML = '<div class="set__sky"></div><div class="set__sun"></div>' + SCENES[id].map((inner, i) =>
      `<div class="layer layer--${LAYERS[i]}"><svg viewBox="0 0 ${TILE[0] * 3} ${TILE[1]}" preserveAspectRatio="none"><g id="t-${id}-${i}">${inner}</g><use href="#t-${id}-${i}" x="${TILE[0]}"/><use href="#t-${id}-${i}" x="${TILE[0] * 2}"/></svg></div>`).join('');
    return set;
  }

  // ---- Acelerón al cambiar de destino: todo el bucle va más rápido un momento ----
  let boostRaf = 0;
  function boost() {
    cancelAnimationFrame(boostRaf);
    const t0 = performance.now();
    scene.classList.add('is-boost');
    const ease = (x) => x * x * (3 - 2 * x);
    const tick = (now) => {
      const t = now - t0;
      const k = t < 350 ? ease(t / 350) : t < 1000 ? 1 : t < 1900 ? 1 - ease((t - 1000) / 900) : 0;
      const rate = 1 + 4 * k;
      scene.getAnimations({ subtree: true }).forEach((a) => { if (a.playbackRate !== rate) a.updatePlaybackRate(rate); });
      if (t > 1000) scene.classList.remove('is-boost');
      if (t < 1950) boostRaf = requestAnimationFrame(tick);
    };
    boostRaf = requestAnimationFrame(tick);
  }

  // ---- Tarjeta del plan ----
  const cheapest = (type) => FLEET.filter((c) => c.type === type).sort((a, b) => a.day - b.day)[0];
  function renderPlan() {
    const d = state.dest;
    const car = cheapest(d.type);
    const best = bestPrice(car, state.days);
    el.days.textContent = state.days;
    el.rec.innerHTML = `<b>${TYPE_ONE[d.type]}</b> ${car.name} o similar`;
    el.price.textContent = money(best.total);
    el.note.textContent = `${plural(state.days, 'día', 'días')} · kilometraje libre`;
  }
  let kmRaf = 0;
  function countKm(to, animate) {
    cancelAnimationFrame(kmRaf);
    if (!to) { el.km.textContent = 'Ciudad'; el.kmUnit.textContent = ''; return; }
    el.kmUnit.textContent = 'km aprox.';
    if (!animate) { el.km.textContent = to; return; }
    const t0 = performance.now();
    const tick = (now) => {
      const x = Math.min(1, (now - t0) / 1500);
      el.km.textContent = Math.round(to * (1 - Math.pow(1 - x, 3)));
      if (x < 1) kmRaf = requestAnimationFrame(tick);
    };
    kmRaf = requestAnimationFrame(tick);
  }
  function renderCard(animate) {
    const d = state.dest;
    const i = DESTS.indexOf(d);
    el.tag.textContent = d.km ? `Ruta ${String(i + 1).padStart(2, '0')} · desde Cali` : 'Ruta 01 · sin salir de Cali';
    el.name.textContent = d.name;
    el.line.textContent = d.line;
    el.time.textContent = d.time;
    el.road.textContent = d.road;
    countKm(d.km, animate);
    el.route.innerHTML = d.stops.map((s, k) => `<li style="--k:${k / (d.stops.length - 1)}">${s}</li>`).join('');
    el.route.classList.remove('is-run');
    void el.route.offsetWidth;
    el.route.classList.add('is-run');
    renderPlan();
  }

  function setDest(id, { animate = true } = {}) {
    const d = DESTS.find((x) => x.id === id);
    if (!d || d === state.dest) return;
    state.dest = d;
    state.days = d.days;
    root.dataset.dest = id;
    [...tabs.children].forEach((b) => b.setAttribute('aria-checked', b.dataset.dest === id));
    const tab = tabs.querySelector(`[data-dest="${id}"]`);
    if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: tab.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
    const old = [...sets.children];
    const set = buildSet(id);
    sets.append(set);
    if (animate && !reduced) {
      requestAnimationFrame(() => requestAnimationFrame(() => set.classList.add('is-in')));
      setTimeout(() => old.forEach((o) => o.remove()), 1000);
      boost();
    } else {
      set.classList.add('is-in');
      old.forEach((o) => o.remove());
    }
    renderCard(animate && !reduced);
  }

  // ---- Recorrido automático hasta que la persona toca algo ----
  const TOUR_MS = 6500;
  let tour = 0;
  const stopTour = () => { clearTimeout(tour); tour = 0; root.classList.remove('is-touring'); };
  const nextTour = (left) => {
    if (left <= 0) return stopTour();
    tour = setTimeout(() => {
      const i = DESTS.indexOf(state.dest);
      setDest(DESTS[(i + 1) % DESTS.length].id);
      nextTour(left - 1);
    }, TOUR_MS);
  };

  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dest]');
    if (!b) return;
    stopTour();
    setDest(b.dataset.dest);
  });
  tabs.addEventListener('keydown', (e) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    stopTour();
    const i = (DESTS.indexOf(state.dest) + dir + DESTS.length) % DESTS.length;
    setDest(DESTS[i].id);
    tabs.children[i].focus();
  });
  $('#tripCard').addEventListener('click', (e) => {
    stopTour();
    const s = e.target.closest('[data-days]');
    if (s) { state.days = Math.min(30, Math.max(1, state.days + +s.dataset.days)); renderPlan(); return; }
    if (e.target.closest('#tripGo') && onReserve) {
      onReserve({ days: state.days, type: state.dest.type, dest: state.dest.km ? state.dest.name : null });
    }
  });

  // Tocar el carro: pita y parpadea las luces
  ride.addEventListener('click', () => {
    ride.classList.remove('is-honk');
    void ride.offsetWidth;
    ride.classList.add('is-honk');
  });

  // Fuera de pantalla no se anima nada
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => {
      root.classList.toggle('is-paused', !en.isIntersecting);
      if (!en.isIntersecting) stopTour();
    }, { threshold: 0.05 }).observe(root);
  }

  setDest('cali', { animate: false });
  if (!reduced) {
    root.classList.add('is-touring');
    root.style.setProperty('--tour', TOUR_MS + 'ms');
    nextTour(DESTS.length);
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => window.addEventListener(ev, stopTour, { once: true, passive: true }));
  }
}
