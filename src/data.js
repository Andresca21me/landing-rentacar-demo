// Flota de ejemplo (precios en COP). Tipos: eco, sedan, suv, family. bags = maletas grandes aproximadas
export const FLEET = [
  { name: 'Kia Picanto', trans: 'Mecánico', type: 'eco', seats: 5, day: 150000, week: 980000, month: 3600000 , bags: 1 },
  { name: 'Nissan March', trans: 'Automático', type: 'eco', seats: 5, day: 180000, week: 1155000, month: 4500000 , bags: 1 },
  { name: 'Suzuki Swift', trans: 'Automático', type: 'eco', seats: 5, day: 200000, week: 1330000, month: 4990000 , bags: 1 },
  { name: 'Chevrolet Onix', trans: 'Automático', type: 'sedan', seats: 5, day: 200000, week: 1330000, month: 4990000 , bags: 3 },
  { name: 'Nissan Versa', trans: 'Automático', type: 'sedan', seats: 5, day: 200000, week: 1330000, month: 4990000 , bags: 3 },
  { name: 'Nissan Versa New', trans: 'Automático', type: 'sedan', seats: 5, day: 230000, week: 1505000, month: 5700000 , bags: 3 },
  { name: 'Mazda 3 Gama Media', trans: 'Automático', type: 'sedan', seats: 5, day: 230000, week: 1505000, month: 5700000 , bags: 2 },
  { name: 'Mazda 2 Sedán', trans: 'Automático', type: 'sedan', seats: 5, day: 250000, week: 1610000, month: 5700000 , bags: 2 },
  { name: 'Hyundai Accent', trans: 'Automático', type: 'sedan', seats: 5, day: 250000, week: 1610000, month: 5700000 , bags: 3 },
  { name: 'Mazda 3 Gama Alta', trans: 'Automático', type: 'sedan', seats: 5, day: 280000, week: 1890000, month: 6990000 , bags: 2 },
  { name: 'Suzuki Vitara', trans: 'Automático', type: 'suv', seats: 5, day: 300000, week: 1960000, month: 7800000 , bags: 2 },
  { name: 'Nissan Kicks', trans: 'Automático', type: 'suv', seats: 5, day: 300000, week: 1960000, month: 7800000 , bags: 3 },
  { name: 'Mazda CX-30', trans: 'Automático', type: 'suv', seats: 5, day: 350000, week: 2240000, month: 8100000 , bags: 2 },
  { name: 'Hyundai Tucson', trans: 'Automático', type: 'suv', seats: 5, day: 450000, week: 3010000, month: 10500000 , bags: 4 },
  { name: 'Kia Carens', trans: 'Automático', type: 'family', seats: 7, day: 380000, week: 2450000, month: 8900000 , bags: 3 },
  { name: 'Chevrolet Traverse', trans: 'Automático', type: 'family', seats: 8, day: 550000, week: 3500000, month: 11950000 , bags: 5 },
];

export const TYPES = {
  all: 'Todos',
  eco: 'Económicos',
  sedan: 'Sedanes',
  suv: 'SUV',
  family: '7 y 8 puestos',
};

export const PERIOD_LABEL = { day: 'por día', week: 'por semana', month: 'por mes' };

// Número de WhatsApp de la demo. Se puede cambiar con la variable VITE_WHATSAPP en Render.
export const WHATSAPP = (import.meta.env.VITE_WHATSAPP || '573000000000').replace(/\D/g, '');

export const money = (n) =>
  '$' + Math.round(n).toLocaleString('es-CO', { maximumFractionDigits: 0 });

/**
 * Tarifa más baja para un número de días combinando mes (30), semana (7) y día.
 * Prueba también redondear hacia arriba a la semana o al mes siguiente.
 */
export function bestPrice(car, days) {
  if (!car || days <= 0) return null;
  const options = [];
  for (let m = 0; m <= Math.ceil(days / 30); m++) {
    const restM = Math.max(0, days - m * 30);
    for (let w = 0; w <= Math.ceil(restM / 7); w++) {
      const d = Math.max(0, restM - w * 7);
      options.push({ m, w, d, total: m * car.month + w * car.week + d * car.day });
    }
  }
  options.sort((a, b) => a.total - b.total);
  return options[0];
}
