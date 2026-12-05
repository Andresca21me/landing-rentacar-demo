# Farallón Rent a Car · landing demo

Landing de demostración para portafolio: una arrendadora de carros **ficticia** en Cali donde **la reserva es la página**. La primera pantalla es un cotizador de tres pasos (fechas, carro, entrega) montado sobre tomas fijas de un sedán renderizado en Blender: al elegir fechas se encienden los faros, cada paso cambia la toma y al reservar el carro se va y se abre WhatsApp con el mensaje listo. Después vienen la flota con filtros y tarifa día/semana/mes, requisitos, preguntas frecuentes y contacto.

> Sitio de demostración. La marca, el número de WhatsApp y los datos de contacto son de ejemplo.

## Stack

- [Vite](https://vite.dev) (sitio estático, sin framework ni librerías de animación)
- Tomas del carro renderizadas en Blender (Cycles) y exportadas a WebP; la marca gigante pasa detrás del carro gracias a un recorte con canal alfa (`public/stage/*-car.webp`)
- Transiciones con CSS de duración fija (fundidos, parpadeo de faros, salida del carro)
- Tipografía: Antonio (títulos), Instrument Serif itálica (acentos), Schibsted Grotesk (texto) y JetBrains Mono (etiquetas), servidas con Fontsource

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # genera dist/
npm run preview
```

## Variables

| Variable | Uso | Valor por defecto |
| --- | --- | --- |
| `VITE_WHATSAPP` | Número que recibe las cotizaciones (solo dígitos, con indicativo) | `573000000000` |

## Despliegue en Render

El repo trae `render.yaml` (Blueprint). En Render: **New → Blueprint**, elige este repositorio y confirma. Crea un *Static Site* que ejecuta `npm ci && npm run build` y publica `dist/`. Si prefieres crearlo a mano: *New → Static Site*, build command `npm ci && npm run build`, publish directory `dist`.

## Accesibilidad

- Con `prefers-reduced-motion`: sin parpadeo, sin deriva de cámara y sin animaciones de entrada.
- El cotizador es un formulario normal: se puede recorrer con teclado y los pasos se marcan con `aria-current`.

## Estructura

```
index.html          contenido y secciones
src/main.js         fuentes y arranque
src/booking.js      cotizador de 3 pasos y mensaje de WhatsApp
src/ui.js           flota, filtros, tarifa y contacto
src/data.js         vehículos y tarifas
src/style.css       estilos
public/stage/       tomas del carro (front-off, front, side, rear, exit) y recortes del carro
```

## Créditos

Modelo 3D basado en ["Gourami - Luxury Saloon"](https://sketchfab.com/3d-models/gourami-luxury-saloon-bf29aca039c447ab913608e3f6818875) de [Fishboe](https://sketchfab.com/ministephen), licencia [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). Cambios: separación en partes animables, eliminación de emblemas, letreros y texto de placas, ajuste de materiales y compresión Draco.
