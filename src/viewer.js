// Visor del carro: 24 tomas renderizadas alrededor del carro (cada 15°) en 4 colores.
// Se gira arrastrando, con las flechas del teclado o cuando avanza la reserva.
const N = 24;
const NAMES = { azul: 'Azul', rojo: 'Rojo', blanco: 'Blanco', plata: 'Plata' };
const STEP_FRAME = { 1: 0, 2: 3, 3: 9, 4: 9 };
const src = (color, i) => `/car/${color}/${String(i).padStart(2, '0')}.webp`;

export function initViewer() {
  const stage = document.getElementById('viewerStage');
  const img = document.getElementById('carImg');
  const swatches = document.getElementById('swatches');
  const nameEl = document.getElementById('swatchName');
  const viewer = document.getElementById('viewer');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cache = {};
  let color = 'azul';
  let frame = 0;
  let spin = null;

  const preload = (c) => {
    if (cache[c]) return;
    cache[c] = Array.from({ length: N }, (_, i) => { const im = new Image(); im.decoding = 'async'; im.src = src(c, i); return im; });
  };
  const show = (i) => {
    frame = ((i % N) + N) % N;
    img.src = src(color, frame);
  };
  // gira hasta una toma por el camino más corto, una toma cada 45 ms
  const spinTo = (target) => {
    cancelAnimationFrame(spin);
    if (reduced) return show(target);
    let last = 0;
    const tick = (t) => {
      if (frame === target) return;
      if (t - last > 45) {
        const d = ((target - frame + N + N / 2) % N) - N / 2;
        show(frame + Math.sign(d));
        last = t;
      }
      spin = requestAnimationFrame(tick);
    };
    spin = requestAnimationFrame(tick);
  };

  // arrastrar
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    cancelAnimationFrame(spin);
    drag = { x: e.clientX, f: frame, id: e.pointerId };
    stage.setPointerCapture(e.pointerId);
    viewer.classList.add('is-dragging');
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const per = Math.max(10, stage.clientWidth / 36);
    show(drag.f - Math.round((e.clientX - drag.x) / per));
  });
  const end = () => { drag = null; viewer.classList.remove('is-dragging'); viewer.classList.add('was-dragged'); };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(frame + 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(frame - 1); }
  });

  // colores
  swatches.addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (!b) return;
    color = b.dataset.color;
    swatches.querySelectorAll('[data-color]').forEach((x) => x.setAttribute('aria-checked', x === b));
    nameEl.textContent = NAMES[color];
    preload(color);
    show(frame);
  });

  // precarga: primero el color inicial; los demás cuando la página esté quieta
  preload('azul');
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1500));
  idle(() => ['rojo', 'blanco', 'plata'].forEach(preload));

  return {
    step(s) {
      viewer.classList.toggle('is-leaving', s === 4);
      if (s === 4) return;
      spinTo(STEP_FRAME[s] ?? 0);
    },
  };
}
