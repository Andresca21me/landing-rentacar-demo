import { FLEET, TYPES, PERIOD_LABEL, WHATSAPP, money, bestPrice } from './data.js';

const SILHOUETTES = {
  eco: 'M14 44h6a7 7 0 0 0 14 0h40a7 7 0 0 0 14 0h8c2 0 3-1 3-3v-7c0-3-2-5-5-6l-12-3-12-10c-2-2-4-2-7-2H40c-3 0-5 1-7 3l-9 10-8 2c-3 1-5 3-5 6v7c0 2 1 3 3 3Z',
  sedan: 'M6 44h12a7 7 0 0 0 14 0h46a7 7 0 0 0 14 0h10c2 0 3-1 3-3v-6c0-3-2-5-5-5l-17-3-14-9c-2-1-4-2-7-2H44c-3 0-5 1-7 2l-12 9-14 2c-3 1-5 3-5 6v6c0 2 1 3 3 3Z',
  suv: 'M8 44h10a7 7 0 0 0 14 0h46a7 7 0 0 0 14 0h10c2 0 3-1 3-3V31c0-2-1-4-4-4l-14-2-10-10c-2-2-4-3-7-3H36c-3 0-5 1-6 3l-8 10-11 2c-3 1-5 3-5 6v8c0 2 1 3 3 3Z',
  family: 'M6 44h12a7 7 0 0 0 14 0h46a7 7 0 0 0 14 0h12c2 0 3-1 3-3V26c0-3-2-5-5-6l-12-2-8-6c-2-1-4-2-6-2H28c-3 0-5 1-6 3l-7 9-8 2c-3 1-5 3-5 6v11c0 2 1 3 3 3Z',
};

const svgCar = (type) => `
  <svg viewBox="0 0 120 56" aria-hidden="true" class="car-svg">
    <path d="${SILHOUETTES[type]}" />
    <circle cx="25" cy="44" r="5.5"/><circle cx="85" cy="44" r="5.5"/>
  </svg>`;

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[^\w]+/g, '-');

export function initUI() {
  const state = { type: 'all', period: 'day' };
  const fleetEl = document.getElementById('fleet');
  const filtersEl = document.getElementById('filters');
  const periodEl = document.getElementById('period');

  // Filtros
  filtersEl.innerHTML = Object.entries(TYPES)
    .map(([k, v]) => `<button class="chip" data-type="${k}" aria-pressed="${k === 'all'}">${v}</button>`)
    .join('');

  // Tarjetas
  fleetEl.innerHTML = FLEET.map((c, i) => `
    <li class="car" data-type="${c.type}" style="--i:${i}">
      <div class="car__art">${svgCar(c.type)}<span class="car__tag">${TYPES[c.type]}</span></div>
      <h3>${c.name}</h3>
      <p class="car__meta"><span>${c.trans}</span><span>${c.seats} puestos</span><span>KM libre</span></p>
      <p class="car__price"><strong data-price>${money(c.day)}</strong> <small data-per>${PERIOD_LABEL.day}</small></p>
      <button class="btn btn--line btn--full" data-quote="${slug(c.name)}">Cotizar este carro</button>
    </li>`).join('');

  const cards = [...fleetEl.children];

  const render = () => {
    cards.forEach((li, i) => {
      const c = FLEET[i];
      const show = state.type === 'all' || c.type === state.type;
      li.hidden = !show;
      li.querySelector('[data-price]').textContent = money(c[state.period]);
      li.querySelector('[data-per]').textContent = PERIOD_LABEL[state.period];
    });
  };

  filtersEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-type]');
    if (!b) return;
    state.type = b.dataset.type;
    filtersEl.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', x === b));
    render();
  });

  periodEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-period]');
    if (!b) return;
    state.period = b.dataset.period;
    periodEl.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', x === b));
    periodEl.dataset.active = state.period;
    render();
  });
  periodEl.dataset.active = 'day';

  // ---------- Cotizador ----------
  const form = document.getElementById('quoteForm');
  const qCar = document.getElementById('qCar');
  const qFrom = document.getElementById('qFrom');
  const qTo = document.getElementById('qTo');
  const qPlace = document.getElementById('qPlace');
  const qName = document.getElementById('qName');
  const qDays = document.getElementById('qDays');
  const qTotal = document.getElementById('qTotal');
  const qBreak = document.getElementById('qBreak');
  const qError = document.getElementById('qError');

  qCar.innerHTML = FLEET.map((c) => `<option value="${slug(c.name)}">${c.name} · ${money(c.day)}/día</option>`).join('');

  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const today = new Date();
  const plus = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return d; };
  qFrom.min = iso(today);
  qFrom.value = iso(plus(1));
  qTo.value = iso(plus(4));
  qTo.min = qFrom.value;

  const carBySlug = (s) => FLEET.find((c) => slug(c.name) === s);
  const daysBetween = () => {
    const a = new Date(qFrom.value), b = new Date(qTo.value);
    if (isNaN(a) || isNaN(b)) return 0;
    return Math.round((b - a) / 86400000);
  };

  const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;

  const update = () => {
    qTo.min = qFrom.value;
    const days = daysBetween();
    const car = carBySlug(qCar.value);
    const best = bestPrice(car, days);
    if (!best) {
      qDays.textContent = '—';
      qTotal.textContent = '$0';
      qBreak.textContent = 'Elige fechas válidas para ver el valor estimado.';
      return null;
    }
    const parts = [];
    if (best.m) parts.push(plural(best.m, 'mes', 'meses'));
    if (best.w) parts.push(plural(best.w, 'semana', 'semanas'));
    if (best.d) parts.push(plural(best.d, 'día', 'días'));
    qDays.textContent = plural(days, 'día', 'días');
    qTotal.textContent = money(best.total);
    qBreak.textContent = `Tarifa aplicada: ${parts.join(' + ')}. Valor estimado, sujeto a disponibilidad.`;
    return { car, days, best, parts };
  };

  [qCar, qFrom, qTo].forEach((el) => el.addEventListener('input', update));
  update();

  fleetEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-quote]');
    if (!b) return;
    qCar.value = b.dataset.quote;
    update();
    document.getElementById('cotizar').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    setTimeout(() => qName.focus({ preventScroll: true }), 700);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    qError.textContent = '';
    const r = update();
    if (!r) { qError.textContent = 'La devolución debe ser después de la recogida.'; return; }
    if (!qName.value.trim()) { qError.textContent = 'Escribe tu nombre para la reserva.'; qName.focus(); return; }
    const fmt = (v) => new Date(v + 'T12:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
    const msg = [
      `Hola, soy ${qName.value.trim()}. Quiero reservar un carro:`,
      `• Vehículo: ${r.car.name} (${r.car.trans})`,
      `• Recogida: ${fmt(qFrom.value)}`,
      `• Devolución: ${fmt(qTo.value)} (${plural(r.days, 'día', 'días')})`,
      `• Entrega: ${qPlace.value}`,
      `• Valor estimado: ${money(r.best.total)} (${r.parts.join(' + ')})`,
      '¿Está disponible?',
    ].join('\n');
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  });

  // Contacto
  const wa = document.getElementById('waLink');
  wa.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hola, quiero información para alquilar un carro.')}`;
  wa.textContent = '+' + WHATSAPP.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3 $4');
  document.getElementById('year').textContent = new Date().getFullYear();

  // Aparición de tarjetas
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('.car, .reqs li, .section__head, .quote__intro, .form, details, .contact > *').forEach((el) => {
      el.classList.add('reveal');
      io.observe(el);
    });
  }
}
