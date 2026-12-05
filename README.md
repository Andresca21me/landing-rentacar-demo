# Colautos Rentacar · propuesta de rediseño (demo)

Landing de demostración para portafolio: una propuesta de sitio nuevo para Colautos Rentacar, alquiler de carros en Cali. La portada pregunta **¿A dónde vas?**: se elige un destino desde Cali (Cali, Lago Calima, Eje Cafetero, Pacífico o Popayán) y el carro rueda por el paisaje ilustrado de esa ruta. Una tarjeta arma el plan (kilómetros, tiempo, carro sugerido, días y precio) y lo pasa al cotizador de tres pasos, que abre WhatsApp con el mensaje listo. Después vienen la flota (con "¿cuántos van y cuántas maletas?"), los requisitos para marcar, preguntas frecuentes y contacto.

> No es el sitio oficial de Colautos (colautosrentacar.com). No recibe reservas ni pagos y el número de WhatsApp es de ejemplo.

## Stack

- [Vite](https://vite.dev) (sitio estático, sin framework ni librerías de animación)
- Paisajes en SVG por capas generados con `tools/scenes.py`; el movimiento es un bucle de CSS (solo `transform`), no depende del scroll
- Carro: render lateral en Blender (Cycles) con las ruedas aparte para que giren (`public/drive/`)
- Tipografía: Antonio (títulos), Instrument Serif itálica (acentos), Schibsted Grotesk (texto) y JetBrains Mono (etiquetas), servidas con Fontsource
- Colores tomados del sitio actual: azul del logo `#1c446c`, azul de títulos `#2c4cc4`, amarillo `#fbdb48`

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

- Con `prefers-reduced-motion` el paisaje queda quieto, no hay recorrido automático y los destinos cambian sin animación.
- Los destinos son un grupo de opciones navegable con flechas; el cotizador es un formulario normal y los pasos se marcan con `aria-current`.

## Estructura

```
index.html          contenido y secciones
src/main.js         fuentes y arranque
src/trip.js         portada: destinos, paisaje, plan sugerido
src/scenes.js       paisajes generados (no editar; ver tools/scenes.py)
src/booking.js      cotizador de 3 pasos y mensaje de WhatsApp
src/ui.js           flota, "¿cuántos van?", tarifa, requisitos y contacto
src/data.js         vehículos y tarifas
src/photos.js       fotos de la flota (Wikimedia Commons) y sus créditos
src/style.css       estilos
public/drive/       carrocería y rueda del carro de la portada
tools/scenes.py     generador de los paisajes
```

Las distancias y tiempos de las rutas son aproximados.

## Créditos

Modelo 3D basado en ["Gourami - Luxury Saloon"](https://sketchfab.com/3d-models/gourami-luxury-saloon-bf29aca039c447ab913608e3f6818875) de [Fishboe](https://sketchfab.com/ministephen), licencia [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). Cambios: separación en partes animables, eliminación de emblemas, letreros y texto de placas, ajuste de materiales y compresión Draco.
