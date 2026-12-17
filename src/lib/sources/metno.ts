import type { ForecastQuery, HourPoint, SourceForecast } from "./types";
import { fromMetno } from "@/lib/weather/kinds";
import { toDaily } from "@/lib/forecast/aggregate";
import { fetchJson } from "./http";

interface Period {
  summary?: { symbol_code?: string };
  details?: {
    precipitation_amount?: number;
    probability_of_precipitation?: number;
    air_temperature_max?: number;
    air_temperature_min?: number;
  };
}
interface MetnoResponse {
  properties: {
    meta: { updated_at: string };
    timeseries: {
      time: string;
      data: {
        instant: {
          details: {
            air_temperature?: number;
            wind_speed?: number;
            wind_speed_of_gust?: number;
            wind_from_direction?: number;
            cloud_area_fraction?: number;
            relative_humidity?: number;
          };
        };
        next_1_hours?: Period;
        next_6_hours?: Period;
      };
    }[];
  };
}

const ms2kmh = (v: number | undefined) => (v == null ? null : Math.round(v * 3.6 * 10) / 10);

/**
 * Yr / MET Norway. No necesita clave. Desde el navegador no se puede fijar
 * el User-Agent, así que MET identifica la app por el Origin (permitido en sus condiciones).
 * Horario las primeras ~60 h y después en periodos de 6 h.
 */
export async function fetchYr(q: ForecastQuery, signal?: AbortSignal): Promise<SourceForecast> {
  const params = new URLSearchParams({ lat: q.lat.toFixed(4), lon: q.lon.toFixed(4) });
  if (q.elevation != null) params.set("altitude", String(Math.round(q.elevation)));
  const data = await fetchJson<MetnoResponse>(
    `https://api.met.no/weatherapi/locationforecast/2.0/complete?${params}`,
    signal,
  );

  const hourly: HourPoint[] = [];
  for (const step of data.properties.timeseries) {
    const period = step.data.next_1_hours ?? step.data.next_6_hours;
    if (!period) continue;
    const span = step.data.next_1_hours ? 1 : 6;
    const d = step.data.instant.details;
    hourly.push({
      t: Date.parse(step.time),
      span,
      temp: d.air_temperature ?? null,
      tMax: span > 1 ? (period.details?.air_temperature_max ?? null) : null,
      tMin: span > 1 ? (period.details?.air_temperature_min ?? null) : null,
      precip: period.details?.precipitation_amount ?? null,
      pop: period.details?.probability_of_precipitation ?? null,
      wind: ms2kmh(d.wind_speed),
      gust: ms2kmh(d.wind_speed_of_gust),
      windDir: d.wind_from_direction ?? null,
      cloud: d.cloud_area_fraction ?? null,
      humidity: d.relative_humidity ?? null,
      kind: fromMetno(period.summary?.symbol_code),
    });
  }
  return {
    source: "yr",
    hourly,
    daily: toDaily(hourly, q.timezone),
    updatedAt: Date.parse(data.properties.meta.updated_at),
  };
}
