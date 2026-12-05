import { FLEET, TYPES, WHATSAPP, money, bestPrice } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

/** Cotizador de tres pasos: fechas, carro y entrega. Arma el mensaje de WhatsApp. */
export function initBooking() {
  const stage = $('#reserva');
  const form = $('#booking');
  const qFrom = $('#qFrom'), qTo = $('#qTo'), qName = $('#qName'), qError = $('#qError');
  const sumText = $('#sumText'), sumTotal = $('#sumTotal');
  const state = { step: 1, type: 'sedan', car: null, place: 'Aeropuerto Alfonso Bonilla Aragón', dest: null };
  const pill = $('#planPill'), pillText = $('#planPillText');

  // ---- Fechas ----
  const today = new Date();
  const plus = (base, n) => { const d = new Date(base); d.setDate(d.getDate() + n); return d; };
  qFrom.min = iso(today);
  qFrom.value = iso(plus(today, 1));
  qTo.value = iso(plus(today, 4));
  const days = () => {
    const a = new Date(qFrom.value), b = new Date(qTo.value);
    return isNaN(a) || isNaN(b) ? 0 : Math.round((b - a) / 86400000);
  };

  $('#quick').addEventListener('click', (e) => {
    const b = e.target.closest('[data-days]');
    if (!b) return;
    qTo.value = iso(plus(new Date(qFrom.value + 'T12:00'), +b.dataset.days));
    render();
  });
  [qFrom, qTo].forEach((el) => el.addEventListener('input', () => {
    qTo.min = qFrom.value;
    render();
  }));

  // ---- Carros ----
  const typesEl = $('#bTypes'), carsEl = $('#bCars');
  typesEl.innerHTML = Object.entries(TYPES).filter(([k]) => k !== 'all')
    .map(([k, v]) => `<button type="button" class="chip" data-type="${k}">${v}</button>`).join('');
  typesEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-type]');
    if (!b) return;
    state.type = b.dataset.type;
    state.car = FLEET.find((c) => c.type === state.type);
    render();
  });
  carsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-car]');
    if (!b) return;
    state.car = FLEET[+b.dataset.car];
    render();
  });

  // ---- Entrega ----
  $('#bPlaces').addEventListener('click', (e) => {
    const b = e.target.closest('[data-place]');
    if (!b) return;
    state.place = b.dataset.place;
    $$('#bPlaces .place').forEach((p) => p.setAttribute('aria-pressed', p === b));
  });

  // ---- Navegación entre pasos ----
  function go(step) {
    if (step > 1 && days() <= 0) step = 1;
    if (step >= 2 && !state.car) state.car = FLEET.find((c) => c.type === state.type);
    state.step = step;
    $$('.step', form).forEach((p) => { p.hidden = +p.dataset.panel !== step; });
    render();
  }
  form.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) return go(+g.dataset.go);
    if (e.target.closest('[data-next]')) go(state.step + 1);
  });

  function quote() {
    const d = days();
    const best = state.car ? bestPrice(state.car, d) : null;
    if (!best) return null;
    const parts = [];
    if (best.m) parts.push(plural(best.m, 'mes', 'meses'));
    if (best.w) parts.push(plural(best.w, 'semana', 'semanas'));
    if (best.d) parts.push(plural(best.d, 'día', 'días'));
    return { d, best, parts };
  }

  function render() {
    const d = days();
    $$('#quick .chip').forEach((c) => c.setAttribute('aria-pressed', +c.dataset.days === d));
    $$('.steps button', form).forEach((b) => {
      const n = +b.dataset.go;
      b.setAttribute('aria-current', n === state.step ? 'step' : 'false');
      b.classList.toggle('is-done', n < state.step);
    });
    // carros del tipo elegido, con el total para las fechas
    $$('.chip', typesEl).forEach((c) => c.setAttribute('aria-pressed', c.dataset.type === state.type));
    carsEl.innerHTML = FLEET.map((c, i) => ({ c, i })).filter(({ c }) => c.type === state.type).map(({ c, i }) => {
      const b = bestPrice(c, d);
      return `<li><button type="button" class="pick" data-car="${i}" aria-pressed="${state.car === c}">
        <span><b>${c.name}</b><small>${c.trans} · ${c.seats} puestos</small></span>
        <span class="pick__price"><b>${b ? money(b.total) : money(c.day)}</b><small>${b ? plural(d, 'día', 'días') : 'por día'}</small></span>
      </button></li>`;
    }).join('');
    // resumen
    const q = quote();
    if (d <= 0) { sumText.textContent = 'La devolución debe ser después de la recogida'; sumTotal.textContent = ''; }
    else if (state.step === 1 || !q) { sumText.textContent = `${plural(d, 'día', 'días')} de alquiler`; sumTotal.textContent = ''; }
    else { sumText.textContent = `${state.car.name} · ${q.parts.join(' + ')}`; sumTotal.textContent = money(q.best.total); }
  }

  // ---- Envío ----
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (state.step !== 3) return go(state.step + 1);
    qError.textContent = '';
    const q = quote();
    if (!q) return go(1);
    if (!qName.value.trim()) { qError.textContent = 'Escribe tu nombre para la reserva.'; qName.focus(); return; }
    const fmt = (v) => new Date(v + 'T12:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
    const msg = [
      `Hola, soy ${qName.value.trim()}. Quiero reservar un carro:`,
      `• Vehículo: ${state.car.name} (${state.car.trans})`,
      `• Recogida: ${fmt(qFrom.value)}`,
      `• Devolución: ${fmt(qTo.value)} (${plural(q.d, 'día', 'días')})`,
      `• Entrega: ${state.place}`,
      ...(state.dest ? [`• Plan: viaje a ${state.dest}`] : []),
      `• Valor estimado: ${money(q.best.total)} (${q.parts.join(' + ')})`,
      '¿Está disponible?',
    ].join('\n');
    $('#doneTitle').textContent = `Listo, ${qName.value.trim().split(' ')[0]}.`;
    go(4);
    const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
    setTimeout(() => window.open(url, '_blank', 'noopener'), 1400);
  });

  go(1);

  const show = () => stage.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const setDest = (dest) => {
    state.dest = dest || null;
    pill.hidden = !state.dest;
    pillText.textContent = state.dest ? `Viaje a ${state.dest}` : '';
  };
  $('#planPillClear').addEventListener('click', () => setDest(null));

  return {
    // Desde la sección de flota: elegir un carro en una tarjeta
    pick(index) {
      state.car = FLEET[index];
      state.type = state.car.type;
      go(2);
      show();
    },
    // Desde la portada: plan sugerido para un destino (días, tipo de carro)
    plan({ days: n, type, dest }) {
      const from = new Date(qFrom.value + 'T12:00');
      qTo.value = iso(plus(isNaN(from) ? plus(today, 1) : from, n));
      state.type = type;
      state.car = FLEET.filter((c) => c.type === type).sort((a, b) => a.day - b.day)[0];
      setDest(dest);
      go(2);
      show();
    },
  };
}
