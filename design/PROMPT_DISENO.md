# Tempus — Prompts de diseño para Nano Banana (Gemini)

> Documento para generar **toda** la identidad visual, sprites, ilustraciones y pantallas de referencia de la app.
> Yo implemento la interfaz en código a partir de lo que generes; tú generas las imágenes.

---

## 0. Cómo usar este documento (léelo primero)

**Flujo recomendado**

1. Abre un chat nuevo en Gemini y pega el **Brief maestro (sección 1)** como primer mensaje.
2. Genera primero el **Prompt 1 (Hoja de estilo)**. Cuando te guste, **guárdala**: será tu imagen de referencia.
3. En cada prompt siguiente, **adjunta la hoja de estilo** (y, si aplica, la imagen de la mascota) y escribe: *"Use the attached image as the strict style reference."* Así todo sale coherente.
4. Un prompt = una imagen. Si algo sale mal, pide correcciones en el mismo chat ("make the outlines thinner", "same but without text") en vez de empezar de cero.
5. Exporta todo en **PNG** a la máxima resolución que te dé.

**Por qué los prompts están en inglés**: Nano Banana suele seguir con más precisión las instrucciones en inglés. Las explicaciones están en español.

**Reglas técnicas que debes vigilar**

- **Fondo**: Nano Banana no genera transparencia real. Para sprites e iconos pido **fondo liso magenta puro (#FF00FF)**, que no aparece en ningún icono; yo lo elimino después. Si un resultado trae sombra o degradado en el fondo, pide: *"flat solid #FF00FF background, no shadow, no gradient, no floor"*.
- **Rejillas**: las hojas de sprites piden una rejilla exacta (p. ej. 4×3) con mucho margen entre elementos. Si los elementos se tocan, pide *"more spacing between items"*.
- **Texto**: en las imágenes de iconos y sprites **no debe haber texto**. En los mockups de pantalla el texto puede salir algo raro; da igual, son solo referencia visual.
- **Logos de terceros**: **no** reproduzcas los logos de AEMET, Yr, OpenWeather, ECMWF ni Météo-France. Usamos insignias neutras propias (Prompt 12).
- **Iconos pequeños**: si los iconos de interfaz (Prompt 5) salen borrosos al reducirlos, no pasa nada: yo los redibujo en SVG copiando tu diseño.

**Dónde dejar los archivos**: crea la carpeta `design/` dentro del proyecto con las subcarpetas y nombres indicados en la **sección 3**. No hace falta recortar: yo separo las hojas de sprites.

---

## 1. Brief maestro (pégalo al inicio del chat)

```
You are the lead visual designer for "Tempus", a weather comparison web app (Spanish/English) for mountain lovers and everyday users in Spain.

PRODUCT
- The user searches a place or a zone (e.g. "Benasque", "Cerler", "Valle de Benasque", "Zaragoza").
- The app shows the forecast for the next 7 days from 5 different sources side by side (AEMET, Yr/Met.no, OpenWeather, ECMWF model, AROME model), plus a "consensus" forecast and an "agreement" indicator that tells how much the sources agree.
- Mountain features: snow line, freezing level, wind gusts, summit vs village forecast, avalanche danger, sunrise/sunset, UV, visibility.
- Topographic map with weather layers. A small chat assistant answers questions like "What's the weather in Cerler on Saturday?".
- Mobile-first, works offline in the mountains, light and dark mode.

BRAND
- Name: Tempus (Latin word meaning both "time" and "weather"; it is the root of "tiempo" and "temporal"). Tagline: "Cinco pronósticos, una decisión." / "Five forecasts, one decision."
- Personality: calm, trustworthy, clear, a little bit playful. Like a good mountain guide: confident but friendly.
- Visual concept: "modern alpine cartography". Inspiration: topographic map contour lines, printed trail maps, mountain hut signage, alpenglow light on snowy peaks. Clean and simple, never cluttered.

STYLE RULES (apply to every image)
- Flat vector illustration style, soft rounded shapes, consistent 2-tone shading (one base color + one darker shade), no photorealism, no 3D render, no glossy effects, no heavy gradients.
- Subtle contour-line texture is allowed in large illustrations only, never in icons.
- Outlines: thin dark slate outline (#1F2A37) of uniform weight, rounded line caps.
- Color palette (use only these unless told otherwise):
  - Ink slate #1F2A37 (outlines, text)
  - Snow paper #F6F4EF (light background)
  - Glacier blue #3A7CA5 (primary)
  - Alpenglow coral #E07A5F (accent, sun warmth)
  - Pine green #3D6B4F (nature)
  - Mist grey #C9CED6 (clouds, neutral)
  - Storm grey #6B7280 (dark clouds)
  - Sun yellow #F2C14E
  - Night navy #0F1620 (dark mode background)
  - Ice blue #A9D6E5 (snow, ice, cold)
- Typography reference (for mockups only): "Manrope" for UI text, "IBM Plex Mono" for numbers.
- Never include real brand logos. Never include watermarks.

Confirm you understand. I will send you one asset request at a time.
```

---

## 2. Prompts de assets

### Prompt 1 — Hoja de estilo e identidad (hazlo PRIMERO)

**Para qué sirve**: es la referencia que adjuntarás en todos los demás prompts. Incluye el logo.

```
Create a brand style sheet for "Tempus", landscape 16:9, on a snow paper (#F6F4EF) background, organized like a professional brand guidelines board.

Include:
1. LOGO (top-left, large): a minimal isotype combining a mountain peak with a subtle element that suggests comparison or multiple forecasts (for example: a peak whose silhouette is formed by 5 thin stacked contour lines, a peak with a small sun whose rays are 5 lines, or a letter "T" whose crossbar is a mountain ridge). Geometric, simple, recognizable at 16px. Next to it the wordmark "Tempus" in a rounded geometric sans serif, ink slate color.
2. LOGO VARIANTS: isotype alone; horizontal lockup (isotype + wordmark); white version on night navy #0F1620; single-color version.
3. COLOR PALETTE: swatches with hex codes: #1F2A37, #F6F4EF, #3A7CA5, #E07A5F, #3D6B4F, #C9CED6, #6B7280, #F2C14E, #0F1620, #A9D6E5.
4. SOURCE COLORS ROW: 5 small rounded tags in these colors: #0072B2, #009E73, #E69F00, #CC79A7, #D55E00, plus one ink slate tag for "Consenso".
5. TYPOGRAPHY SAMPLE: "Aa" in Manrope, the numbers "-4° 12° 85%" in IBM Plex Mono.
6. STYLE SAMPLE: 3 example weather icons (sun, cloud with rain, snow) in the flat 2-tone style with thin slate outline, and a small strip of topographic contour-line pattern.
7. UI SAMPLE: one small forecast card with rounded corners (16px radius), soft shadow, showing an icon, "12° / 3°" and a small agreement bar.

Clean grid layout, generous white space, professional brand book look.
```

**Después**: si el logo no te convence, pide 4 variantes solo del logo (*"Give me 4 alternative isotype concepts only, same style"*) y elige una.

---

### Prompt 2 — Icono de app, favicon y PWA

```
Using the attached style reference, create the app icon for "Tempus".
Square 1:1 image. Show the Tempus isotype centered on a glacier blue (#3A7CA5) rounded-square background, isotype in snow paper color (#F6F4EF).
Keep the isotype inside the central 60% of the canvas (safe zone for Android maskable icons).
No text. Flat, no shadows, no gradients.
```

Repite pidiendo: *"Same icon, dark version: night navy #0F1620 background, isotype in ice blue #A9D6E5."*

---

### Prompt 3a — Iconos del tiempo (hoja 1 de 2: día)

Estos son los iconos principales de cada pronóstico. Se usan a 32–96 px.

```
Using the attached style reference, create a weather icon sprite sheet.
Exact grid of 4 columns x 3 rows = 12 icons, each icon centered in its own square cell, large spacing between icons, all icons the same visual size.
Flat solid #FF00FF magenta background. No text, no labels, no cell borders.
Style: flat 2-tone, thin uniform ink slate (#1F2A37) outline, rounded shapes, palette from the style reference.

Row 1: clear sky (sun) | mostly sunny (sun with small cloud) | partly cloudy (sun behind cloud) | overcast (two grey clouds)
Row 2: fog (cloud with 3 horizontal mist lines) | drizzle (cloud with 3 small dots) | light rain (cloud with 3 short drops) | heavy rain (dark cloud with 5 long drops)
Row 3: rain showers with sun (sun, cloud, drops) | thunderstorm (dark cloud with yellow lightning bolt) | thunderstorm with hail (dark cloud, lightning, small white hail balls) | sleet (cloud with drops and snowflakes mixed)
```

### Prompt 3b — Iconos del tiempo (hoja 2 de 2: nieve, viento y noche)

```
Same style, same grid (4 columns x 3 rows, 12 icons), same size and spacing as the previous sheet, flat #FF00FF background, no text.

Row 1: light snow (cloud with 2 snowflakes) | heavy snow (cloud with 5 snowflakes) | snow showers with sun | blizzard (snowflakes blown sideways by wind lines)
Row 2: strong wind (3 curved wind lines) | frost / freezing (snowflake with thermometer) | clear night (crescent moon with 2 small stars) | partly cloudy night (moon behind cloud)
Row 3: rain showers at night (moon, cloud, drops) | snow showers at night (moon, cloud, snowflakes) | hot day (sun with strong rays and thermometer) | unknown / no data (cloud with a question mark shape, grey)
```

---

### Prompt 4 — Piezas sueltas para animar

**Para qué sirve**: Nano Banana no hace animaciones, así que me das las piezas por separado y yo las animo en código (el sol gira, las gotas caen, el rayo parpadea, las nubes se desplazan). Es más ligero y queda mejor que un GIF.

```
Using the attached style reference, create a sprite sheet of separate weather icon PARTS for animation.
Exact grid of 4 columns x 3 rows = 12 items, each isolated and centered in its own cell, large spacing, flat solid #FF00FF background, no text.
Same flat 2-tone style and outline as the weather icons.

Row 1: sun core (circle only, no rays) | sun rays ring (only the rays, no center circle) | crescent moon | small star
Row 2: white fluffy cloud | grey cloud | dark storm cloud | single raindrop
Row 3: single snowflake | lightning bolt | hail ball | horizontal mist band (one wavy line)
```

---

### Prompt 5 — Iconos de datos y montaña (interfaz)

Se usan pequeños (16–24 px) junto a los datos. Deben ser **más simples** que los del tiempo.

```
Using the attached style reference, create a sprite sheet of simple UI pictograms for weather data.
Exact grid of 5 columns x 4 rows = 20 icons, centered in square cells, large spacing, flat solid #FF00FF background, no text.
Style: SIMPLE line icons, single color ink slate (#1F2A37), uniform thick stroke, rounded caps, no fill, no shading. Must stay readable at 20px.

Row 1: thermometer (temperature) | thermometer with wind line (feels like) | wind lines (wind speed) | wind with strong burst (wind gust) | compass arrow (wind direction)
Row 2: raindrop (precipitation) | raindrop with percent sign (precipitation probability) | snow depth (snowflake over a ruler) | snow line (mountain with a horizontal dashed line on the slope) | freezing level (mountain with a thermometer at 0 on a line)
Row 3: water droplet with % (humidity) | gauge (pressure) | eye (visibility) | sun with "UV" shape rays (UV index) | cloud (cloud cover)
Row 4: sunrise (half sun over horizon, arrow up) | sunset (half sun, arrow down) | mountain with altitude arrow (elevation) | avalanche (snow slab sliding down slope) | warning triangle with exclamation (alert)
```

---

### Prompt 6 — Escala de peligro de aludes (1 a 5)

```
Using the attached style reference, create 5 avalanche danger level badges in a single row (5 columns x 1 row), centered cells, large spacing, flat #FF00FF background.
Each badge: a rounded square with a simple mountain slope pictogram and a large number.
Colors (official European scale): 1 = #CCFF66 green-yellow, 2 = #FFFF00 yellow, 3 = #FF9900 orange, 4 = #FF0000 red, 5 = black and red checkerboard pattern.
The numbers 1, 2, 3, 4, 5 must be clearly visible, bold, ink slate or white for contrast. No other text.
```

### Prompt 7 — Insignias de avisos meteorológicos

```
Same style. Create 4 weather warning badges in one row, flat #FF00FF background, large spacing:
1. green circle with a check mark (no warning)
2. yellow rounded triangle with exclamation mark
3. orange rounded triangle with exclamation mark
4. red rounded triangle with exclamation mark
Simple, flat, thin slate outline, no text.
```

---

### Prompt 8 — Marcadores del mapa

```
Using the attached style reference, create a sprite sheet of map markers.
Exact grid of 4 columns x 2 rows = 8 items, centered, large spacing, flat solid #FF00FF background, no text.
All markers: flat, ink slate outline, small soft drop shadow allowed ONLY under the pin tip.

Row 1: location pin (glacier blue teardrop with white circle inside) | selected location pin (larger, alpenglow coral, with white ring glow) | mountain summit marker (small triangle peak shape, slate with white snowcap) | zone marker (rounded hexagon outline, glacier blue, semi-transparent look)
Row 2: cluster bubble (circle, glacier blue, with an empty white center for a number) | "my location" dot (blue dot with light blue halo ring) | favorite marker (pin with a small star) | weather mini-card marker (small rounded rectangle with a pointer at the bottom, white, left area empty for an icon and right area empty for a temperature)
```

---

### Prompt 9 — Mascota del chat (personaje original)

**Concepto**: **"Nivi", una marmota alpina**, animal típico del Pirineo, que hace de guía del tiempo. Lleva gorro de lana con los colores de la marca y un pequeño anemómetro (o un bastón de montaña).

**Paso 1, el personaje**:

```
Using the attached style reference, design an ORIGINAL mascot character for the weather app "Tempus": "Nivi", a friendly alpine marmot who is a mountain weather guide.
Design details: chubby round body, warm brown and cream fur in 2-tone flat shading, small round ears, big expressive dark eyes, two cute front teeth, wearing a knitted beanie in glacier blue (#3A7CA5) with an alpenglow coral (#E07A5F) pompom, and a tiny pine green scarf. Holds a small handheld anemometer (wind meter with 3 cups).
Thin ink slate outline, flat vector, simple enough to read as a 40px avatar.
Show a character turnaround: front view, 3/4 view, side view, back view, in one row.
Flat solid #FF00FF background, no text.
```

**Paso 2, expresiones** (adjunta la imagen del personaje elegido):

```
Using the attached character as the strict reference (same design, same colors, same proportions), create an expression sheet of Nivi the marmot.
Exact grid of 4 columns x 2 rows = 8 poses, head and upper body only, centered, same size, large spacing, flat #FF00FF background, no text.

Row 1: waving hello (happy, one paw raised) | happy with sunglasses (sunny weather) | worried, holding an umbrella (rain / storm) | shivering with frosty cheeks and snowflakes on the beanie (cold / snow)
Row 2: thinking, paw on chin, small dots above head (loading) | confused, head tilted, question mark (did not understand) | pointing to the side (look at the map) | holding onto the beanie because of strong wind (wind warning)
```

**Paso 3, avatar**: *"Same character, a circular avatar portrait (head and beanie only), centered, flat glacier blue circle background, square 1:1 image."*

---

### Prompt 10 — Ilustraciones de estados vacíos y errores

Formato horizontal 4:3, una imagen por estado. Adjunta la hoja de estilo y la mascota.

```
Using the attached style reference and the attached Nivi character, create a spot illustration, 4:3, flat solid #FF00FF background, no text. Simple composition, centered, small ground element only (no full scene).
SCENE: [ver tabla]
```

| Archivo | SCENE (sustitúyelo en el prompt) |
|---|---|
| `empty-welcome` | Nivi standing on a small mountain top looking through binoculars at distant peaks, sunny. |
| `empty-search` | Nivi holding a big paper trail map, looking curious. |
| `error-network` | Nivi holding a broken cable plug, slightly worried, a small grey cloud above. |
| `offline` | Nivi sitting in a small mountain hut doorway with a cup of hot chocolate, a phone showing no signal next to it. |
| `not-found` | Nivi in a foggy landscape, looking left and right, lost, mist bands around. |
| `no-favorites` | Nivi holding an empty star outline, smiling, inviting. |
| `error-404` | Nivi next to a trail signpost pointing in all directions. |
| `loading` | Nivi turning the anemometer, wind lines around, focused. |

---

### Prompt 11 — Paisajes de cabecera (fondos)

Van detrás del nombre del lugar en la vista de pronóstico. Formato **21:9**, **sin** fondo magenta (son fondos completos).

```
Using the attached style reference, create a wide panoramic landscape illustration, 21:9, flat vector, 2-tone layered shading, subtle topographic contour line texture in the sky. Calm, minimal, lots of empty sky space on the upper left for overlay text. No text, no people, no animals.
LANDSCAPE: [ver tabla]
TIME: [day: soft blue sky with warm light | night: night navy sky #0F1620 with stars and moonlight]
```

| Archivo | LANDSCAPE |
|---|---|
| `landscape-high-mountain` | High Pyrenees peaks with glaciers and snow, rocky ridges, alpenglow on summits. |
| `landscape-valley` | Green mountain valley with a small stone village with slate roofs, pine forests, river, peaks behind. |
| `landscape-ski` | Snowy slopes of a ski resort with a chairlift line and pine trees. |
| `landscape-city` | A generic Spanish city on a wide river plain with a large domed basilica and bell towers, bridges, dry hills on the horizon (generic, not an exact landmark copy). |
| `landscape-plains` | Dry agricultural plains with gentle hills, cereal fields, a lone tree. |

Haz cada uno en versión **día** y **noche** (10 imágenes). Si quieres darle un extra al portfolio, pide un paisaje separado por capas (cielo, montañas lejanas, montañas cercanas, primer plano) y le pongo efecto parallax.

---

### Prompt 12 — Insignias de las fuentes (sin logos reales)

```
Using the attached style reference, create 6 small source badges in one row, flat #FF00FF background, large spacing.
Each badge: a rounded pill shape with a simple abstract symbol on the left (no letters, no logos):
1. #0072B2 with a small sun-and-cloud symbol (official national weather service)
2. #009E73 with a small leaf/wave symbol (Norwegian service)
3. #E69F00 with a small globe symbol (global weather service)
4. #CC79A7 with a small satellite/orbit symbol (European global model)
5. #D55E00 with a small mountain-and-grid symbol (high resolution regional model)
6. #1F2A37 ink slate with a small symbol of 5 lines merging into one (consensus)
Flat, no text.
```

(El nombre de cada fuente lo pongo yo en código al lado de la insignia.)

---

### Prompt 13 — Mockups de pantallas (referencia visual)

**Importante**: son **referencia de diseño**, no se usan directamente. Yo los convierto en interfaz real. El texto puede salir imperfecto; fíjate en la composición, la jerarquía visual y el estilo. Adjunta la hoja de estilo.

**Base común** (añádela al principio de cada mockup):

```
Using the attached style reference, create a high-fidelity UI mockup for the "Tempus" weather comparison app. Clean modern UI, Manrope font, numbers in IBM Plex Mono, rounded cards (16px radius), soft subtle shadows, snow paper background (#F6F4EF), ink slate text, glacier blue primary buttons, generous spacing, accessible contrast. Use the flat weather icons from the style reference.
```

Y después la pantalla concreta:

**13.1 Móvil, inicio** (9:19.5):
```
SCREEN: Mobile home screen. Top: Tempus logo and a settings icon. Big search bar "Busca un lugar o zona…". Below: horizontal chips of quick zones ("Valle de Benasque", "Pirineo aragonés", "Zaragoza"). Section "Favoritos" with 2 compact cards (place name, altitude, weather icon, max/min temperature, agreement dot). Section "Cerca de ti" button with location icon. Bottom: a floating round chat button with the marmot avatar.
```

**13.2 Móvil, pronóstico de un lugar: consenso** (9:19.5):
```
SCREEN: Mobile forecast screen for "Benasque, 1.140 m". Top: wide mountain valley landscape header illustration with the place name over it, a star (favorite) button and back arrow. A toggle "Pueblo 1.140 m / Cima 3.404 m". Main card "Consenso": big weather icon, "14° / 2°", text "Parcialmente nuboso", and an agreement indicator: horizontal bar with 5 colored dots almost aligned and the label "Acuerdo alto · 4/5 fuentes". Below: a horizontal scroll of 7 day columns (day name, icon, max/min, precipitation probability, small agreement dot green/yellow/red). Below: a warning banner in yellow "Aviso amarillo por viento en cumbres".
```

**13.3 Móvil, comparación de fuentes** (9:19.5):
```
SCREEN: Mobile comparison screen. Tabs at the top: "Resumen | Comparar | Horas | Montaña". "Comparar" is active. A day selector (Hoy, Mañana, Sáb, Dom...). A table where each row is a source with its colored pill badge (AEMET blue, Yr green, OpenWeather orange, ECMWF pink, AROME vermillion) and columns: weather icon, max/min temperature, precipitation mm, wind km/h with direction arrow. One row has a cell highlighted in soft coral to show that this source disagrees with the others. Bottom row "Consenso" in bold with ink slate badge.
```

**13.4 Móvil, gráfica por horas** (9:19.5):
```
SCREEN: Mobile hourly view. A line chart of temperature for the next 48 hours with 5 thin colored lines (one per source) and a thicker ink slate line with a light shaded band (consensus and spread). Below it, a bar chart of precipitation by hour. A legend with the 5 source pills that can be toggled. Hour row with small weather icons on top of the chart.
```

**13.5 Móvil, panel de montaña** (9:19.5):
```
SCREEN: Mobile mountain panel. Cards in a 2-column grid with line pictograms: "Cota de nieve 1.800 m", "Isoterma 0° 2.300 m", "Racha máx. 65 km/h NO", "Visibilidad 8 km", "Índice UV 6", "Amanecer 08:21 / Atardecer 17:42". A large card "Peligro de aludes" with the orange level 3 badge and short text. A small mountain profile diagram showing temperature at the village and at the summit with a dashed snow line on the slope.
```

**13.6 Móvil, mapa** (9:19.5):
```
SCREEN: Mobile full screen topographic map of the Pyrenees with shaded relief, contour lines, place markers showing small mini-cards (icon + temperature), a summit marker. Floating layer button at top right opening a small panel: "Base: Topográfico / Clásico", "Capas: Viento, Precipitación, Nieve, Temperatura". Bottom sheet partially open with the selected place summary.
```

**13.7 Móvil, chat** (9:19.5):
```
SCREEN: Mobile chat assistant. Header with marmot avatar "Nivi" and a close button. Conversation: user bubble "¿Qué tiempo hará en Cerler el sábado?". Assistant bubble with a rich card inside: small map thumbnail of Cerler, icon, "Sábado: nieve débil, -3° / 4°", agreement "Acuerdo medio 3/5", and a button "Ver comparación". Suggested question chips above the input: "¿Nieva mañana en Benasque?", "Viento en el Aneto", "Zaragoza esta semana". Input bar at the bottom with send button.
```

**13.8 Móvil, ajustes** (9:19.5):
```
SCREEN: Mobile settings. Sections: "Idioma" (Español / English segmented control), "Tema" (Claro / Oscuro / Sistema), "Unidades" (°C/°F, km/h / m/s), "Fuentes de datos" with each source and a toggle, plus optional API key fields for AEMET and OpenWeather with a small info note "Opcional. Se guarda solo en tu navegador.", "Datos sin conexión" with last update time and a "Borrar caché" button. Footer: "Hecho por ... · Ver en GitHub".
```

**13.9 Escritorio, vista principal** (16:9):
```
SCREEN: Desktop layout 1440px wide. Left column (narrow): search bar, zone list, favorites. Center (large): topographic map with markers. Right panel: forecast for the selected place with consensus card, 7-day strip and the source comparison table. Bottom right: chat panel docked and open with the marmot avatar. Top bar with Tempus logo, language switch ES/EN and theme toggle.
```

**13.10 Escritorio, vista de zona** (16:9):
```
SCREEN: Desktop zone view "Valle de Benasque". Map zoomed on the valley with the zone outlined as a soft blue polygon and 5 markers (Benasque, Cerler, Llanos del Hospital, Refugio de la Renclusa, Aneto summit). Right panel: a comparison grid with places as rows and the next 3 days as columns, each cell with icon, max/min and agreement dot.
```

**13.11 Modo oscuro**: repite **13.2, 13.7 y 13.9** añadiendo:
```
DARK MODE: background night navy #0F1620, cards #172231, text #E8ECF1, primary ice blue #A9D6E5, same layout.
```

---

### Prompt 14 — Imagen para compartir y banner del README

**Open Graph** (1200×630, aprox. 1.91:1):
```
Using the attached style reference, create a social share image 1.91:1. Left: Tempus logo and the tagline "Cinco pronósticos, una decisión." Right: a stylized phone showing the comparison screen, over a high mountain landscape illustration with alpenglow. Clean, lots of space.
```

**Banner README** (3:1): igual, pero en horizontal más estrecho y con el texto *"Five forecasts, one decision."*

---

## 3. Entrega: carpetas y nombres de archivo

```
design/
├── brand/
│   ├── style-sheet.png          (Prompt 1)
│   ├── app-icon-light.png       (Prompt 2)
│   └── app-icon-dark.png        (Prompt 2)
├── sprites/
│   ├── weather-1.png            (Prompt 3a)
│   ├── weather-2.png            (Prompt 3b)
│   ├── weather-parts.png        (Prompt 4)
│   ├── ui-icons.png             (Prompt 5)
│   ├── avalanche.png            (Prompt 6)
│   ├── warnings.png             (Prompt 7)
│   ├── map-markers.png          (Prompt 8)
│   └── sources.png              (Prompt 12)
├── mascot/
│   ├── nivi-turnaround.png      (Prompt 9, paso 1)
│   ├── nivi-expressions.png     (Prompt 9, paso 2)
│   └── nivi-avatar.png          (Prompt 9, paso 3)
├── illustrations/
│   ├── empty-welcome.png ... error-404.png, loading.png   (Prompt 10)
├── landscapes/
│   ├── landscape-high-mountain-day.png / -night.png ...   (Prompt 11)
├── mockups/
│   ├── mobile-home.png, mobile-forecast.png, mobile-compare.png,
│   │   mobile-hourly.png, mobile-mountain.png, mobile-map.png,
│   │   mobile-chat.png, mobile-settings.png,
│   │   desktop-main.png, desktop-zone.png,
│   │   *-dark.png                                         (Prompt 13)
└── social/
    ├── og-image.png             (Prompt 14)
    └── readme-banner.png        (Prompt 14)
```

**Prioridad** (si quieres ir por partes, con esto ya puedo montar casi todo):
1. Prompt 1 (hoja de estilo) → 2. Prompts 3a/3b (iconos del tiempo) → 3. Prompts 13.2, 13.3 y 13.9 (mockups clave) → 4. Prompt 9 (mascota) → el resto.

Cuando tengas **todos** los diseños en `design/`, avísame y empiezo con el código.
