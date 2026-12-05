import { FLEET, TYPES, PERIOD_LABEL, WHATSAPP, money } from './data.js';
import { PHOTOS } from './photos.js';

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

export function initUI({ onPick } = {}) {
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
      <div class="car__art"><span class="car__tag">${TYPES[c.type]}</span><span class="car__n">${String(i + 1).padStart(2, '0')}</span>${PHOTOS[c.name] ? `<img src="${PHOTOS[c.name].src}" alt="" loading="lazy" decoding="async" width="500" height="300" onerror="this.remove()" />` : ''}${svgCar(c.type)}</div>
      <h3>${c.name}</h3>
      <dl class="car__specs">
        <div><dt>Caja</dt><dd>${c.trans}</dd></div>
        <div><dt>Puestos</dt><dd>${c.seats}</dd></div>
        <div><dt>Km</dt><dd>Libre</dd></div>
      </dl>
      <div class="car__foot">
        <p class="car__price"><strong data-price>${money(c.day)}</strong><small data-per>${PERIOD_LABEL.day}</small></p>
        <button class="car__go" data-quote="${i}">Reservar <i aria-hidden="true">→</i></button>
      </div>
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

  fleetEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-quote]');
    if (b && onPick) onPick(+b.dataset.quote);
  });

  // Créditos de las fotos
  const credits = document.getElementById('photoCredits');
  if (credits) {
    credits.innerHTML = FLEET.filter((c) => PHOTOS[c.name]).map((c) => {
      const p = PHOTOS[c.name];
      return `<li>${c.name}: <a href="${p.page}" target="_blank" rel="noopener">foto</a> de ${p.by}, <a href="${p.licUrl}" target="_blank" rel="noopener">${p.lic}</a></li>`;
    }).join('');
  }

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
    document.querySelectorAll('.car, .reqs li, .section__head, details, .contact > *').forEach((el) => {
      el.classList.add('reveal');
      io.observe(el);
    });
  }
}
