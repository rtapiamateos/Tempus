![Tempus](docs/banner.webp)

# Tempus

**Cinco pronósticos, una decisión.** Tempus compara las previsiones de varios modelos meteorológicos para el mismo sitio y te dice en qué están de acuerdo y en qué no. Pensado para salidas a la montaña (valle de Benasque, Cerler, Pirineo aragonés) y también para el día a día en Zaragoza, barrio a barrio.

## Qué hace

- **Consenso entre fuentes**: mediana de todos los modelos, con un indicador de acuerdo (alto, medio o bajo) y las fuentes que se salen marcadas.
- **Fuentes**: Yr/MET Norway, ECMWF, AROME (Météo-France), ICON (DWD) y GFS (NOAA) sin configurar nada. AEMET y OpenWeather se activan con tu propia clave gratuita.
- **7 días**, gráfica por horas de las próximas 48 h y comparación lado a lado por día.
- **Modo montaña**: pronóstico en el pueblo o en la cima (corregido por altitud), cota de nieve, isocero, rachas y boletín de aludes de AEMET.
- **Zonas**: tabla comparativa de todos los lugares de una zona.
- **Mapa** topográfico (OpenTopoMap) o clásico, con capas de temperatura, lluvia, viento y nieve.
- **Nivi**, un chat que entiende preguntas como «¿Va a nevar en Cerler el finde?», te lleva al sitio y responde con el consenso.
- Avisos derivados (no oficiales), favoritos, salida y puesta de sol, modo oscuro, español e inglés, PWA con caché sin conexión.

## Privacidad y claves

No hay backend. Todo va del navegador a las APIs públicas. Las claves de AEMET y OpenWeather son **opcionales**: cada persona pone la suya en Ajustes y se guarda sólo en su navegador (`localStorage`). No se suben a ningún sitio salvo a la propia API.

## Desarrollo

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # vitest
npm run build     # typecheck + build de producción en dist/
npm run assets    # regenera public/img desde design/ (Python + Pillow + numpy)
```

Stack: React 19, TypeScript, Vite, React Router (HashRouter), TanStack Query, Zustand, MapLibre GL, vite-plugin-pwa, Vitest.

### Estructura

```
design/            originales de diseño (sprites, mascota, ilustraciones, mockups)
scripts/           pipeline de assets (quita el fondo, recorta sprites, exporta WebP)
public/img/        assets procesados que usa la app
src/
  app/             layout, cabecera, barra lateral, navegación
  components/      iconos, animación del tiempo, píldoras de fuente
  features/        home, place, zone, map, chat, search, settings
  i18n/            textos ES/EN
  lib/
    sources/       un adaptador por API (Open-Meteo, MET Norway, AEMET, OpenWeather)
    forecast/      agregación diaria, consenso, avisos, caché
    geo/           lugares y zonas, geocodificación, rutas
    chat/          intérprete de preguntas y respuestas de Nivi
```

## Despliegue

Cada push a `main` ejecuta los tests, compila y publica en GitHub Pages (`.github/workflows/deploy.yml`). En el repositorio: Settings → Pages → Source: **GitHub Actions**.

## Créditos de datos

Open-Meteo (CC BY 4.0) · MET Norway (CC BY 4.0) · AEMET · OpenWeather · ECMWF · Météo-France · DWD · NOAA · © OpenStreetMap, OpenTopoMap (CC-BY-SA), CARTO.
