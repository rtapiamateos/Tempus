import { fetchJson } from "@/lib/sources/http";
import { landscapeForElevation, type Place } from "./places";

interface GeoResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  feature_code?: string;
  country_code?: string;
  timezone?: string;
  population?: number;
  admin1?: string;
  admin2?: string;
}

const PEAK_CODES = new Set(["MT", "PK", "MTS", "PKS", "HLL"]);

export function toPlace(r: GeoResult): Place {
  const elevation = Math.round(r.elevation ?? 0);
  const isCity = (r.population ?? 0) > 50000 || r.feature_code === "PPLA" || r.feature_code === "PPLC";
  return {
    id: `geo-${r.id}`,
    name: r.name,
    lat: r.latitude,
    lon: r.longitude,
    elevation,
    kind: PEAK_CODES.has(r.feature_code ?? "") ? "summit" : isCity ? "city" : "town",
    region: [r.admin2, r.admin1].filter(Boolean)[0],
    timezone: r.timezone ?? "Europe/Madrid",
    landscape: landscapeForElevation(elevation, isCity),
  };
}

/** Geocodificador de Open-Meteo (GeoNames). Sin clave, con CORS. */
export async function geocode(query: string, language: string, signal?: AbortSignal): Promise<Place[]> {
  const params = new URLSearchParams({ name: query, count: "8", language, format: "json" });
  const data = await fetchJson<{ results?: GeoResult[] }>(`https://geocoding-api.open-meteo.com/v1/search?${params}`, signal);
  const results = data.results ?? [];
  // España primero: la app está pensada para aquí, pero no se limita.
  return results
    .sort((a, b) => Number(b.country_code === "ES") - Number(a.country_code === "ES"))
    .map(toPlace);
}

/** Lugar a partir de coordenadas (p. ej. "cerca de ti" o un clic en el mapa). */
export async function placeFromCoords(lat: number, lon: number, name: string): Promise<Place> {
  const data = await fetchJson<{ elevation: number[] }>(
    `https://api.open-meteo.com/v1/elevation?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}`,
  );
  const elevation = Math.round(data.elevation?.[0] ?? 0);
  return {
    id: `pt-${lat.toFixed(3)},${lon.toFixed(3)}`,
    name,
    lat,
    lon,
    elevation,
    kind: "town",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Madrid",
    landscape: landscapeForElevation(elevation),
  };
}
