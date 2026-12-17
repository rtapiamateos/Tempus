import type { ExtrasDay, ForecastQuery, HourPoint, SourceForecast, SourceId } from "./types";
import { fromWmo } from "@/lib/weather/kinds";
import { toDaily } from "@/lib/forecast/aggregate";
import { dayKey } from "@/lib/time";
import { fetchJson } from "./http";

const BASE = "https://api.open-meteo.com/v1/forecast";

/** Modelos que pedimos a Open-Meteo y la fuente de Tempus a la que corresponden. */
export const OPEN_METEO_MODELS: Partial<Record<SourceId, string>> = {
  ecmwf: "ecmwf_ifs025",
  arome: "meteofrance_seamless",
  icon: "icon_seamless",
  gfs: "gfs_seamless",
};

const HOURLY = [
  "temperature_2m",
  "apparent_temperature",
  "precipitation",
  "precipitation_probability",
  "snowfall",
  "weather_code",
  "wind_speed_10m",
  "wind_gusts_10m",
  "wind_direction_10m",
  "cloud_cover",
  "relative_humidity_2m",
] as const;

type Series = (number | null)[];

interface MultiModelResponse {
  hourly: Record<string, Series> & { time: number[] };
}

/**
 * Una sola petición devuelve todos los modelos: cada variable llega con el
 * sufijo del modelo (temperature_2m_ecmwf_ifs025, ...).
 */
export async function fetchOpenMeteoModels(
  q: ForecastQuery,
  sources: SourceId[],
  signal?: AbortSignal,
): Promise<Map<SourceId, SourceForecast>> {
  const wanted = sources.filter((s) => OPEN_METEO_MODELS[s]);
  const out = new Map<SourceId, SourceForecast>();
  if (!wanted.length) return out;

  const params = new URLSearchParams({
    latitude: q.lat.toFixed(4),
    longitude: q.lon.toFixed(4),
    hourly: HOURLY.join(","),
    models: wanted.map((s) => OPEN_METEO_MODELS[s]!).join(","),
    timezone: q.timezone,
    timeformat: "unixtime",
    forecast_days: "7",
    wind_speed_unit: "kmh",
  });
  if (q.elevation != null) params.set("elevation", String(Math.round(q.elevation)));

  const data = await fetchJson<MultiModelResponse>(`${BASE}?${params}`, signal);
  const times = data.hourly.time;

  for (const source of wanted) {
    const model = OPEN_METEO_MODELS[source]!;
    // Con un único modelo Open-Meteo no añade sufijo.
    const get = (v: string): Series => data.hourly[`${v}_${model}`] ?? (wanted.length === 1 ? data.hourly[v] : undefined) ?? [];
    const temp = get("temperature_2m");
    const hourly: HourPoint[] = [];
    for (let i = 0; i < times.length; i++) {
      if (temp[i] == null) continue; // fuera del horizonte del modelo
      hourly.push({
        t: times[i] * 1000,
        span: 1,
        temp: temp[i],
        feelsLike: get("apparent_temperature")[i],
        precip: get("precipitation")[i],
        pop: get("precipitation_probability")[i],
        snowfall: get("snowfall")[i],
        wind: get("wind_speed_10m")[i],
        gust: get("wind_gusts_10m")[i],
        windDir: get("wind_direction_10m")[i],
        cloud: get("cloud_cover")[i],
        humidity: get("relative_humidity_2m")[i],
        kind: fromWmo(get("weather_code")[i]),
      });
    }
    if (hourly.length) out.set(source, { source, hourly, daily: toDaily(hourly, q.timezone) });
  }
  return out;
}

interface ExtrasResponse {
  elevation: number;
  hourly: { time: number[]; freezing_level_height: Series; visibility: Series; snow_depth: Series };
  daily: { time: number[]; sunrise: number[]; sunset: number[]; uv_index_max: Series };
}

/**
 * Datos de montaña con el modelo "best match" de Open-Meteo:
 * isoterma 0 °C, visibilidad, espesor de nieve, UV y orto/ocaso.
 */
export async function fetchMountainExtras(q: ForecastQuery, signal?: AbortSignal): Promise<{ elevation: number; days: ExtrasDay[] }> {
  const params = new URLSearchParams({
    latitude: q.lat.toFixed(4),
    longitude: q.lon.toFixed(4),
    hourly: "freezing_level_height,visibility,snow_depth",
    daily: "sunrise,sunset,uv_index_max",
    models: "gfs_seamless",
    timezone: q.timezone,
    timeformat: "unixtime",
    forecast_days: "7",
  });
  if (q.elevation != null) params.set("elevation", String(Math.round(q.elevation)));
  const data = await fetchJson<ExtrasResponse>(`${BASE}?${params}`, signal);

  const days: ExtrasDay[] = data.daily.time.map((_, i) => {
    const from = data.daily.time[i];
    const to = from + 24 * 3600;
    const idx = data.hourly.time.map((t, j) => (t >= from && t < to ? j : -1)).filter((j) => j >= 0);
    const pick = (s: Series) => idx.map((j) => s[j]).filter((v): v is number => v != null);
    const fl = pick(data.hourly.freezing_level_height);
    const vis = pick(data.hourly.visibility);
    const sd = pick(data.hourly.snow_depth);
    const flMin = fl.length ? Math.min(...fl) : null;
    return {
      date: dayKey(from * 1000, q.timezone),
      sunrise: data.daily.sunrise[i] ? data.daily.sunrise[i] * 1000 : null,
      sunset: data.daily.sunset[i] ? data.daily.sunset[i] * 1000 : null,
      uvMax: data.daily.uv_index_max[i],
      freezingLevelMin: flMin,
      freezingLevelMax: fl.length ? Math.max(...fl) : null,
      // Regla habitual en montaña: la cota de nieve queda unos 300 m por debajo de la isoterma 0 °C.
      snowLine: flMin != null ? Math.max(0, Math.round((flMin - 300) / 50) * 50) : null,
      visibilityMin: vis.length ? Math.min(...vis) : null,
      snowDepth: sd.length ? Math.max(...sd) : null,
    };
  });
  return { elevation: data.elevation, days };
}
