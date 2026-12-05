import '@fontsource-variable/antonio';
import '@fontsource-variable/schibsted-grotesk';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './style.css';
import { initUI } from './ui.js';
import { initBooking } from './booking.js';
import { initViewer } from './viewer.js';

const viewer = initViewer();
const booking = initBooking({ onStep: (s) => viewer.step(s) });
initUI({ onPick: (i) => booking.pick(i) });

// Barra de navegación: fondo sólido al salir de la primera pantalla
const nav = document.getElementById('nav');
const stage = document.getElementById('inicio');
new IntersectionObserver(([e]) => nav.classList.toggle('nav--solid', e.intersectionRatio < 0.85), { threshold: [0.85] }).observe(stage);
