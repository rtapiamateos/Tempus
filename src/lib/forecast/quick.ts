import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/lib/sources/http";
import { fromWmo, type WeatherKind } from "@/lib/weather/kinds";
import type { Place } from "@/lib/geo/places";

export interface QuickWeather {
  temp: number | null;
  tMax: number | null;
  tMin: number | null;
  kind: WeatherKind;
  isDay: boolean;
}

interface OneLocation {
  current: { temperature_2m: number; weather_code: number; is_day: number };
  daily: { temperature_2m_max: number[]; temperature_2m_min: number[]; weather_code: number[] };
}

/**
 * Resumen rápido (modelo de referencia de Open-Meteo) para muchos lugares en UNA petición:
 * se usa en favoritos y marcadores del mapa, donde pedir las 7 fuentes sería excesivo.
 */
export async function fetchQuick(places: Place[], signal?: AbortSignal): Promise<Record<string, QuickWeather>> {
  if (!places.length) return {};
  const params = new URLSearchParams({
    latitude: places.map((p) => p.lat.toFixed(4)).join(","),
    longitude: places.map((p) => p.lon.toFixed(4)).join(","),
    elevation: places.map((p) => String(p.elevation)).join(","),
    current: "temperature_2m,weather_code,is_day",
    daily: "temperature_2m_max,temperature_2m_min,weather_code",
    forecast_days: "1",
    timezone: "auto",
  });
  const data = await fetchJson<OneLocation | OneLocation[]>(`https://api.open-meteo.com/v1/forecast?${params}`, signal);
  const list = Array.isArray(data) ? data : [data];
  const out: Record<string, QuickWeather> = {};
  places.forEach((p, i) => {
    const d = list[i];
    if (!d) return;
    out[p.id] = {
      temp: d.current.temperature_2m,
      tMax: d.daily.temperature_2m_max[0],
      tMin: d.daily.temperature_2m_min[0],
      kind: fromWmo(d.daily.weather_code[0]),
      isDay: d.current.is_day === 1,
    };
  });
  return out;
}

export function useQuickWeather(places: Place[]) {
  const ids = places.map((p) => p.id).join("|");
  return useQuery({
    queryKey: ["quick", ids],
    enabled: places.length > 0,
    staleTime: 20 * 60_000,
    queryFn: ({ signal }) => fetchQuick(places, signal),
  });
}
