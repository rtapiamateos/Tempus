/**
 * Lugares y zonas curadas. Las coordenadas y altitudes son aproximadas (OSM / IGN).
 * Cualquier otro sitio se busca con el geocodificador de Open-Meteo.
 */
export type Landscape = "high-mountain" | "valley" | "ski" | "city" | "plains";

export interface Place {
  id: string;
  name: string;
  lat: number;
  lon: number;
  /** Altitud del punto (m). */
  elevation: number;
  /** Para cimas: altitud de la cumbre, se ofrece "pueblo / cima". */
  summit?: { name: string; elevation: number };
  kind: "town" | "summit" | "hut" | "ski" | "city";
  region?: string;
  timezone: string;
  landscape: Landscape;
  /** Nombres alternativos para el buscador y el chat. */
  aliases?: string[];
  zoneId?: string;
}

export interface Zone {
  id: string;
  name: string;
  nameEn: string;
  center: [lon: number, lat: number];
  zoom: number;
  placeIds: string[];
  landscape: Landscape;
  /** Área de nivología de AEMET para el boletín de aludes. */
  avalancheArea?: "pirineo-navarro-aragones" | "pirineo-catalan";
  aliases?: string[];
}

const TZ = "Europe/Madrid";

export const PLACES: Place[] = [
  // Valle de Benasque
  { id: "benasque", name: "Benasque", lat: 42.6047, lon: 0.5233, elevation: 1140, kind: "town", region: "Huesca", timezone: TZ, landscape: "valley", zoneId: "benasque", summit: { name: "Aneto", elevation: 3404 } },
  { id: "cerler", name: "Cerler", lat: 42.5913, lon: 0.5395, elevation: 1540, kind: "ski", region: "Huesca", timezone: TZ, landscape: "ski", zoneId: "benasque", summit: { name: "Gallinero", elevation: 2728 }, aliases: ["estacion de cerler", "aramon cerler"] },
  { id: "llanos-hospital", name: "Llanos del Hospital", lat: 42.6646, lon: 0.6127, elevation: 1750, kind: "hut", region: "Huesca", timezone: TZ, landscape: "high-mountain", zoneId: "benasque", aliases: ["hospital de benasque", "llanos"] },
  { id: "renclusa", name: "Refugio de la Renclusa", lat: 42.6697, lon: 0.6403, elevation: 2140, kind: "hut", region: "Huesca", timezone: TZ, landscape: "high-mountain", zoneId: "benasque", aliases: ["renclusa", "la renclusa"] },
  { id: "aneto", name: "Aneto", lat: 42.6311, lon: 0.6566, elevation: 3404, kind: "summit", region: "Huesca", timezone: TZ, landscape: "high-mountain", zoneId: "benasque", aliases: ["pico aneto"] },
  { id: "posets", name: "Posets", lat: 42.6547, lon: 0.4336, elevation: 3375, kind: "summit", region: "Huesca", timezone: TZ, landscape: "high-mountain", zoneId: "benasque", aliases: ["llardana", "pico posets"] },
  // Pirineo aragonés (resto)
  { id: "panticosa", name: "Panticosa", lat: 42.7239, lon: -0.2817, elevation: 1185, kind: "town", region: "Huesca", timezone: TZ, landscape: "valley", zoneId: "pirineo-aragones" },
  { id: "formigal", name: "Formigal", lat: 42.7748, lon: -0.3628, elevation: 1520, kind: "ski", region: "Huesca", timezone: TZ, landscape: "ski", zoneId: "pirineo-aragones", aliases: ["formigal panticosa"] },
  { id: "candanchu", name: "Candanchú", lat: 42.7883, lon: -0.5297, elevation: 1560, kind: "ski", region: "Huesca", timezone: TZ, landscape: "ski", zoneId: "pirineo-aragones", aliases: ["candanchu"] },
  { id: "astun", name: "Astún", lat: 42.8094, lon: -0.5066, elevation: 1680, kind: "ski", region: "Huesca", timezone: TZ, landscape: "ski", zoneId: "pirineo-aragones", aliases: ["astun"] },
  { id: "torla", name: "Torla-Ordesa", lat: 42.6268, lon: -0.1114, elevation: 1033, kind: "town", region: "Huesca", timezone: TZ, landscape: "valley", zoneId: "pirineo-aragones", aliases: ["torla", "ordesa"], summit: { name: "Monte Perdido", elevation: 3355 } },
  { id: "monte-perdido", name: "Monte Perdido", lat: 42.6751, lon: 0.0347, elevation: 3355, kind: "summit", region: "Huesca", timezone: TZ, landscape: "high-mountain", zoneId: "pirineo-aragones", aliases: ["perdido"] },
  { id: "jaca", name: "Jaca", lat: 42.5705, lon: -0.5499, elevation: 820, kind: "town", region: "Huesca", timezone: TZ, landscape: "valley", zoneId: "pirineo-aragones" },
  { id: "bielsa", name: "Bielsa", lat: 42.6333, lon: 0.2167, elevation: 1020, kind: "town", region: "Huesca", timezone: TZ, landscape: "valley", zoneId: "pirineo-aragones" },
  // Zaragoza
  { id: "zaragoza", name: "Zaragoza", lat: 41.6488, lon: -0.8891, elevation: 210, kind: "city", region: "Zaragoza", timezone: TZ, landscape: "city", zoneId: "zaragoza", aliases: ["zgz"] },
  { id: "zaragoza-actur", name: "Zaragoza · Actur", lat: 41.6697, lon: -0.8813, elevation: 205, kind: "city", region: "Zaragoza", timezone: TZ, landscape: "city", zoneId: "zaragoza", aliases: ["actur"] },
  { id: "zaragoza-valdespartera", name: "Zaragoza · Valdespartera", lat: 41.6195, lon: -0.9338, elevation: 260, kind: "city", region: "Zaragoza", timezone: TZ, landscape: "city", zoneId: "zaragoza", aliases: ["valdespartera"] },
  { id: "zaragoza-delicias", name: "Zaragoza · Delicias", lat: 41.6494, lon: -0.9119, elevation: 220, kind: "city", region: "Zaragoza", timezone: TZ, landscape: "city", zoneId: "zaragoza", aliases: ["delicias"] },
  { id: "zaragoza-plaza", name: "Plaza (aeropuerto)", lat: 41.6338, lon: -1.0034, elevation: 250, kind: "city", region: "Zaragoza", timezone: TZ, landscape: "plains", zoneId: "zaragoza", aliases: ["aeropuerto de zaragoza", "plaza"] },
];

export const ZONES: Zone[] = [
  {
    id: "benasque",
    name: "Valle de Benasque",
    nameEn: "Benasque Valley",
    center: [0.56, 42.63],
    zoom: 10.6,
    placeIds: ["benasque", "cerler", "llanos-hospital", "renclusa", "aneto", "posets"],
    landscape: "valley",
    avalancheArea: "pirineo-navarro-aragones",
    aliases: ["benasque valley", "valle benasque", "alta ribagorza"],
  },
  {
    id: "pirineo-aragones",
    name: "Pirineo aragonés",
    nameEn: "Aragonese Pyrenees",
    center: [0.0, 42.68],
    zoom: 8.6,
    placeIds: ["formigal", "candanchu", "astun", "panticosa", "torla", "monte-perdido", "bielsa", "jaca", "benasque", "aneto"],
    landscape: "high-mountain",
    avalancheArea: "pirineo-navarro-aragones",
    aliases: ["pirineo", "pirineos", "pyrenees", "pirineo aragones"],
  },
  {
    id: "zaragoza",
    name: "Zaragoza",
    nameEn: "Zaragoza",
    center: [-0.92, 41.645],
    zoom: 11,
    placeIds: ["zaragoza", "zaragoza-actur", "zaragoza-delicias", "zaragoza-valdespartera", "zaragoza-plaza"],
    landscape: "city",
    aliases: ["zaragoza ciudad", "barrios de zaragoza"],
  },
];

export const placeById = (id: string) => PLACES.find((p) => p.id === id);
export const zoneById = (id: string) => ZONES.find((z) => z.id === id);

/** Normaliza para comparar: minúsculas y sin acentos. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type LocalMatch = { type: "zone"; zone: Zone; score: number } | { type: "place"; place: Place; score: number };

/** Busca en los lugares y zonas curadas. */
export function searchLocal(query: string): LocalMatch[] {
  const q = norm(query);
  if (!q) return [];
  const score = (names: string[]) => {
    let best = 0;
    for (const n of names.map(norm)) {
      if (n === q) best = Math.max(best, 100);
      else if (n.startsWith(q)) best = Math.max(best, 80);
      else if (n.includes(q)) best = Math.max(best, 60);
      else if (q.includes(n) && n.length > 3) best = Math.max(best, 50);
    }
    return best;
  };
  const out: LocalMatch[] = [];
  for (const zone of ZONES) {
    const s = score([zone.name, zone.nameEn, ...(zone.aliases ?? [])]);
    if (s) out.push({ type: "zone", zone, score: s + 1 });
  }
  for (const place of PLACES) {
    const s = score([place.name, ...(place.aliases ?? [])]);
    if (s) out.push({ type: "place", place, score: s });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Elige el paisaje de cabecera para un lugar cualquiera según su altitud. */
export function landscapeForElevation(elevation: number, isCity = false): Landscape {
  if (elevation >= 1800) return "high-mountain";
  if (elevation >= 700) return "valley";
  return isCity ? "city" : "plains";
}
