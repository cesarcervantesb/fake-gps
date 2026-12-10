# Fake GPS — landing page

Sitio estático de Fake GPS compilado con **Vite**. Dos idiomas (español e inglés) con HTML
pre-renderizado por idioma, sin framework de UI y sin traducción en el navegador.

## Requisitos

- Node.js 20.19+ (probado con 26)
- npm

## Comandos

```bash
npm install
npm run dev        # genera el HTML y arranca Vite en modo desarrollo
npm run build      # genera, compila a dist/ y verifica el resultado
npm run preview    # sirve dist/ localmente
npm run typecheck  # TypeScript sin emitir
```

`npm run dev` y `npm run build` ejecutan antes `scripts/gen.mjs`, que renderiza las plantillas
de `templates/` con los textos de `locales/`. Los HTML generados (`index.html`, `404.html`,
`aviso_privacidad.html`, `es/` y `en/`) están en `.gitignore`: no se editan a mano.

Si cambias una plantilla mientras `npm run dev` está corriendo, ejecuta `npm run gen` (o
reinicia el servidor) para volver a generarlos.

## Estructura

```
templates/          plantillas EJS (fuente del markup)
locales/            es.json, en.json y config.json
scripts/gen.mjs     renderiza el HTML y el sitemap
scripts/verify-build.mjs  falla el build si falta un archivo crítico
src/                TypeScript y CSS (tokens, base, landing, privacy)
public/             imágenes, app-ads.txt, sellers.json y .well-known
```

## Idiomas

- `es`. Por defecto.
- `en`. Para cualquier navegador que no sea español.

La raíz `/` detecta el idioma en este orden: preferencia guardada en `localStorage`
(`fakegps-lang`) y, si no existe, `navigator.languages`. El selector del header guarda la
elección para las siguientes visitas.

| URL | Contenido |
| --- | --- |
| `/` | Redirige a `/es/` o `/en/` |
| `/es/` y `/en/` | Landing |
| `/es/aviso_privacidad.html` | Privacidad (español) |
| `/en/privacy-policy.html` | Privacy notice (inglés) |
| `/aviso_privacidad.html` | Ruta antigua, contenido en español |

Para añadir un idioma: crea `locales/<código>.json` con las mismas claves, añade el código a
`locales/config.json` y agrega las rutas correspondientes en `scripts/gen.mjs` y
`vite.config.ts`.

## Configuración

`locales/config.json`:

- `siteUrl`: dominio público. Se usa en `canonical`, `hreflang`, Open Graph y `sitemap.xml`.
  **Cámbialo antes de desplegar si el dominio final no es el que está ahí.**
- `playStoreUrl`, `email`, `year`.

## Deploy en Render

Sitio estático:

- Build command: `npm ci && npm run build`
- Publish directory: `dist`

El blueprint de `render.yaml` ya declara esos valores. Lo que se publica en la raíz del
dominio (`/app-ads.txt`, `/sellers.json`, `/.well-known/assetlinks.json`) sale de `public/` y
`npm run build` falla si alguno no llega a `dist/`.

## Notas

- Las imágenes se conservan en `public/images` (icono y capturas). Los iconos de features son
  SVG propios y el badge de Google Play es el asset oficial de `public/images`.
- Todo el movimiento respeta `prefers-reduced-motion`.
- La galería es un carrusel con scroll-snap nativo, flechas, puntos y lightbox en `<dialog>` (sin librerías).
