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
  const state = { people: 2, bags: 2, period: 'day' };
  const fleetEl = document.getElementById('fleet');
  const periodEl = document.getElementById('period');

  // Tarjetas
  fleetEl.innerHTML = FLEET.map((c, i) => `
    <li class="car" data-type="${c.type}" style="--i:${i}">
      <div class="car__art"><span class="car__tag">${TYPES[c.type]}</span><span class="car__n">${String(i + 1).padStart(2, '0')}</span>${PHOTOS[c.name] ? `<img src="${PHOTOS[c.name].src}" alt="" loading="lazy" decoding="async" width="500" height="300" onerror="this.remove()" />` : ''}${svgCar(c.type)}</div>
      <h3>${c.name}</h3>
      <dl class="car__specs">
        <div><dt>Caja</dt><dd>${c.trans}</dd></div>
        <div><dt>Puestos</dt><dd>${c.seats}</dd></div>
        <div><dt>Maletas</dt><dd>${c.bags}</dd></div>
      </dl>
      <div class="car__foot">
        <p class="car__price"><strong data-price>${money(c.day)}</strong><small data-per>${PERIOD_LABEL.day}</small></p>
        <button class="car__go" data-quote="${i}">Reservar <i aria-hidden="true">→</i></button>
      </div>
      <p class="car__fitnote" data-fitnote></p>
    </li>`).join('');

  const cards = [...fleetEl.children];

  const PERSON = '<svg viewBox="0 0 16 24"><circle cx="8" cy="5" r="4"/><path d="M1 24v-7a7 7 0 0 1 14 0v7Z"/></svg>';
  const BAG = '<svg viewBox="0 0 20 24"><path d="M7 3V1h6v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="1" y="4" width="18" height="18" rx="2"/><path d="M6 8v10M14 8v10" stroke="var(--bg)" stroke-width="1.4"/><circle cx="5" cy="23" r="1"/><circle cx="15" cy="23" r="1"/></svg>';
  const LIMITS = { people: [1, 8], bags: [0, 5] };
  const peopleOut = document.getElementById('fitPeople');
  const bagsOut = document.getElementById('fitBags');
  const peopleIcons = document.getElementById('fitPeopleIcons');
  const bagIcons = document.getElementById('fitBagIcons');
  const fitResult = document.getElementById('fitResult');

  const render = () => {
    let ok = 0;
    cards.forEach((li, i) => {
      const c = FLEET[i];
      const fits = c.seats >= state.people && c.bags >= state.bags;
      if (fits) ok++;
      li.classList.toggle('car--nofit', !fits);
      li.querySelector('[data-fitnote]').textContent = fits ? '' : (c.seats < state.people ? `Solo ${c.seats} puestos` : `Caben ${c.bags} ${c.bags === 1 ? 'maleta' : 'maletas'}`);
      li.querySelector('[data-price]').textContent = money(c[state.period]);
      li.querySelector('[data-per]').textContent = PERIOD_LABEL[state.period];
    });
    peopleOut.textContent = state.people;
    bagsOut.textContent = state.bags;
    peopleIcons.innerHTML = Array.from({ length: 8 }, (_, i) => `<span class="${i < state.people ? 'on' : ''}">${PERSON}</span>`).join('');
    bagIcons.innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="${i < state.bags ? 'on' : ''}">${BAG}</span>`).join('');
    fitResult.innerHTML = `Te sirven <b>${ok}</b> de ${FLEET.length} carros`;
  };

  document.getElementById('fit').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fit]');
    if (!b) return;
    const k = b.dataset.fit;
    const [lo, hi] = LIMITS[k];
    state[k] = Math.min(hi, Math.max(lo, state[k] + +b.dataset.d));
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
  render();

  fleetEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-quote]');
    if (b && onPick) onPick(+b.dataset.quote);
  });

  // Requisitos: lista para marcar
  const reqs = document.getElementById('reqs');
  if (reqs) {
    const boxes = [...reqs.querySelectorAll('input')];
    const bar = document.getElementById('reqsBar');
    const text = document.getElementById('reqsText');
    const go = document.getElementById('reqsGo');
    const update = () => {
      const n = boxes.filter((b) => b.checked).length;
      bar.style.width = `${(n / boxes.length) * 100}%`;
      const done = n === boxes.length;
      text.textContent = done ? 'Tienes todo. Reservar te toma un minuto.' : n === 0 ? 'Marca lo que ya tienes.' : `Llevas ${n} de ${boxes.length}.`;
      go.hidden = !done;
      reqs.closest('.section').classList.toggle('is-ready', done);
    };
    reqs.addEventListener('change', update);
    update();
  }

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
