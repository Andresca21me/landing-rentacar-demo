# Farallón Rent a Car · landing demo

Landing de demostración para portafolio: una arrendadora de carros **ficticia** en Cali, con un sedán 3D que se anima con el scroll (sale de la oscuridad, la cámara lo rodea mostrando los beneficios, se acerca al exosto con humo y el carro arranca y sale de cuadro). Después vienen la flota con filtros y tarifa día/semana/mes, un cotizador que abre WhatsApp con el mensaje listo, requisitos, preguntas frecuentes y contacto.

> Sitio de demostración. La marca, el número de WhatsApp y los datos de contacto son de ejemplo.

## Stack

- [Vite](https://vite.dev) (sitio estático, sin framework)
- [Three.js](https://threejs.org): GLTF + Draco, foco con rejilla (`SpotLight.map`), piso con reflejo, humo con partículas instanciadas, bloom, viñeta y grano
- [GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) + [Lenis](https://lenis.darkroom.engineering) para el scroll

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

## Rendimiento y accesibilidad

- En móvil: sin reflejo del piso, menos partículas, sombras a 1024 px y resolución limitada.
- Con `prefers-reduced-motion`: sin scroll suave ni animación; se muestra una sola imagen fija del carro y los textos apilados.
- Sin WebGL: la página funciona igual con un fondo estático.
- La escena deja de renderizar cuando sale de la pantalla.

## Estructura

```
index.html          contenido y secciones
src/main.js         scroll, textos de la escena, arranque
src/scene.js        escena 3D y guion de cámara (KEYS)
src/smoke.js        humo y niebla a ras de piso
src/textures.js     rejilla del foco y ruido procedural
src/ui.js           flota, filtros, cotizador y WhatsApp
src/data.js         vehículos y tarifas
public/models/      sedan.glb (Draco + WebP)
public/draco/       decodificador Draco
```

## Créditos

Modelo 3D basado en ["Gourami - Luxury Saloon"](https://sketchfab.com/3d-models/gourami-luxury-saloon-bf29aca039c447ab913608e3f6818875) de [Fishboe](https://sketchfab.com/ministephen), licencia [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). Cambios: separación en partes animables, eliminación de emblemas, letreros y texto de placas, ajuste de materiales y compresión Draco.
