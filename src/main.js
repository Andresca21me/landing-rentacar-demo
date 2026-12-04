import '@fontsource-variable/archivo/standard.css';
import './style.css';
import { initUI } from './ui.js';
import { initBooking } from './booking.js';

const booking = initBooking();
initUI({ onPick: (i) => booking.pick(i) });

// Barra de navegación: fondo sólido al salir de la primera pantalla
const nav = document.getElementById('nav');
const stage = document.getElementById('inicio');
new IntersectionObserver(([e]) => nav.classList.toggle('nav--solid', e.intersectionRatio < 0.85), { threshold: [0.85] }).observe(stage);
