import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource-variable/big-shoulders-display';
import '@fontsource-variable/hanken-grotesk';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource-variable/antonio';
import '@fontsource-variable/schibsted-grotesk';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/unbounded';
import '@fontsource-variable/familjen-grotesk';

// boceto: ?tipo=a|b|c cambia la combinación tipográfica
const tipo = new URLSearchParams(location.search).get('tipo');
if (tipo) document.documentElement.dataset.type = tipo;
import './style.css';
import { initUI } from './ui.js';
import { initBooking } from './booking.js';

const booking = initBooking();
initUI({ onPick: (i) => booking.pick(i) });

// Barra de navegación: fondo sólido al salir de la primera pantalla
const nav = document.getElementById('nav');
const stage = document.getElementById('inicio');
new IntersectionObserver(([e]) => nav.classList.toggle('nav--solid', e.intersectionRatio < 0.85), { threshold: [0.85] }).observe(stage);
