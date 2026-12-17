import { fetchJson } from "@/lib/sources/http";
import type { MapLayer } from "@/lib/store";

export interface GridPoint {
  lat: number;
  lon: number;
  value: number | null;
  dir?: number | null;
}

interface Current {
  current: {
    temperature_2m: number;
    precipitation: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    snowfall: number;
  };
}

/**
 * Capa meteorológica del mapa: muestreamos una rejilla sobre la vista actual
 * y pedimos los valores de la hora actual en UNA petición multipunto a Open-Meteo.
 */
export async function fetchGrid(
  layer: Exclude<MapLayer, "none">,
  bounds: { west: number; east: number; south: number; north: number },
  cols = 7,
  rows = 5,
  signal?: AbortSignal,
): Promise<GridPoint[]> {
  const pts: { lat: number; lon: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      pts.push({
        lat: bounds.south + ((r + 0.5) / rows) * (bounds.north - bounds.south),
        lon: bounds.west + ((c + 0.5) / cols) * (bounds.east - bounds.west),
      });
    }
  }
  const params = new URLSearchParams({
    latitude: pts.map((p) => p.lat.toFixed(3)).join(","),
    longitude: pts.map((p) => p.lon.toFixed(3)).join(","),
    current: "temperature_2m,precipitation,wind_speed_10m,wind_direction_10m,snowfall",
    timezone: "auto",
  });
  const data = await fetchJson<Current | Current[]>(`https://api.open-meteo.com/v1/forecast?${params}`, signal);
  const list = Array.isArray(data) ? data : [data];
  return pts.map((p, i) => {
    const c = list[i]?.current;
    if (!c) return { ...p, value: null };
    switch (layer) {
      case "temperature":
        return { ...p, value: c.temperature_2m };
      case "precipitation":
        return { ...p, value: c.precipitation };
      case "wind":
        return { ...p, value: c.wind_speed_10m, dir: c.wind_direction_10m };
      case "snow":
        return { ...p, value: c.snowfall };
    }
  });
}

/** Rampas de color de cada capa. */
export function colorFor(layer: Exclude<MapLayer, "none">, v: number): string {
  const ramp = (stops: [number, string][]) => {
    for (let i = stops.length - 1; i >= 0; i--) if (v >= stops[i][0]) return stops[i][1];
    return stops[0][1];
  };
  switch (layer) {
    case "temperature":
      return ramp([
        [-99, "#3b4cc0"],
        [-10, "#5977e3"],
        [-5, "#7b9ff9"],
        [0, "#9ebeff"],
        [5, "#c0d4f5"],
        [10, "#f2cbb7"],
        [15, "#f7a889"],
        [20, "#ee8468"],
        [25, "#d65244"],
        [30, "#b40426"],
      ]);
    case "precipitation":
      return ramp([
        [0, "#e6f2f8"],
        [0.1, "#a9d6e5"],
        [0.5, "#6cb4d6"],
        [2, "#3a7ca5"],
        [5, "#24527a"],
        [10, "#7b3294"],
      ]);
    case "wind":
      return ramp([
        [0, "#e8f5e9"],
        [10, "#b7e1c1"],
        [20, "#f2c14e"],
        [40, "#e07a5f"],
        [60, "#c2410c"],
        [90, "#7f1d1d"],
      ]);
    case "snow":
      return ramp([
        [0, "#eef6fb"],
        [0.1, "#cfe8f3"],
        [0.5, "#a9d6e5"],
        [1, "#7fb8d6"],
        [3, "#5a8fc0"],
      ]);
  }
}
