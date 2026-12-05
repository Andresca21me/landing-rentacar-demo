// Fotos reales de la flota, de Wikimedia Commons (licencias libres, con crédito en el pie de página).
// Se sirven desde el CDN de Wikimedia a 500 px, uno de sus tamaños estándar de miniatura.
const T = 'https://upload.wikimedia.org/wikipedia/commons/thumb/';
const L = {
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
};
// misma codificación que usa Wikimedia en sus URLs (paréntesis incluidos)
const enc = (s) => encodeURIComponent(s).replace(/\(/g, '%28').replace(/\)/g, '%29');
const photo = (path, file, by, lic) => ({
  src: `${T}${path}/${enc(file)}/500px-${enc(file)}`,
  page: `https://commons.wikimedia.org/wiki/File:${enc(file)}`,
  by, lic, licUrl: L[lic],
});

export const PHOTOS = {
  'Kia Picanto': photo('b/be', '2017_Kia_Picanto_GT-Line_S_1.2_Front.jpg', 'Vauxford', 'CC BY-SA 4.0'),
  'Nissan March': photo('b/b1', 'NISSAN_MARCH_(K13)_China_(2).jpg', 'Dinkun Chen', 'CC BY-SA 4.0'),
  'Suzuki Swift': photo('a/a1', '2020_Suzuki_Swift_GL_(A2L,_5-door_hatchback).png', 'PageOrganizer', 'CC BY-SA 4.0'),
  'Chevrolet Onix': photo('5/55', '2023_Chevrolet_Onix_Plus_1.0T_Premier_AT.jpg', 'Just a Man', 'CC BY 4.0'),
  'Nissan Versa': photo('c/cc', 'Nissan_Versa_(N17)_Washington_DC_Metro_Area,_USA.jpg', 'OWS Photography', 'CC BY 4.0'),
  'Nissan Versa New': photo('7/76', '2020_Nissan_Versa_SV_1.6L,_front_2.29.20.jpg', 'Kevauto', 'CC BY-SA 4.0'),
  'Mazda 3 Gama Media': photo('4/4e', 'MAZDA3_SEDAN_(BP)_China_(4).jpg', 'Dinkun Chen', 'CC BY-SA 4.0'),
  'Mazda 2 Sedán': photo('3/3b', 'Mazda2_(DL)_Sedan_in_Bangkok_Thailand_06.jpg', 'M.rJirapat', 'CC BY-SA 4.0'),
  'Hyundai Accent': photo('4/40', 'Hyundai_Accent_1.6_HC_Forge_Gray_(1).jpg', 'Damian B Oh', 'CC BY-SA 4.0'),
  'Mazda 3 Gama Alta': photo('7/71', 'MAZDA3_SEDAN_(BP)_China.jpg', 'Dinkun Chen', 'CC BY-SA 4.0'),
  'Suzuki Vitara': photo('e/e7', 'SUZUKI_VITARA_(LY)_China_(8).jpg', 'Dinkun Chen', 'CC BY-SA 4.0'),
  'Nissan Kicks': photo('0/07', 'Nissan_Kicks_(P16)_DSC_2875.jpg', 'Alexander Migl', 'CC BY-SA 4.0'),
  'Mazda CX-30': photo('9/9a', 'MAZDA_CX-30_China.jpg', 'Dinkun Chen', 'CC BY-SA 4.0'),
  'Hyundai Tucson': photo('f/f1', 'Hyundai_Tucson_(NX4)_1X7A0424.jpg', 'Alexander Migl', 'CC BY-SA 4.0'),
  'Kia Carens': photo('7/74', 'Kia_Carens_2024_Model_2.jpg', 'Ganesh Mohan T', 'CC BY-SA 4.0'),
  'Chevrolet Traverse': photo('8/88', 'Chevrolet_Traverse_LT_2018.jpg', 'RL GNZLZ', 'CC BY-SA 4.0'),
};
