import type { ForecastQuery, HourPoint, SourceForecast } from "./types";
import { fromOpenWeather } from "@/lib/weather/kinds";
import { toDaily } from "@/lib/forecast/aggregate";
import { fetchJson } from "./http";

interface OwmResponse {
  list: {
    dt: number;
    main: { temp: number; feels_like: number; humidity: number };
    weather: { id: number }[];
    clouds: { all: number };
    wind: { speed: number; deg: number; gust?: number };
    pop?: number;
    rain?: { "3h"?: number };
    snow?: { "3h"?: number };
  }[];
}

/**
 * OpenWeather, plan gratuito: pronóstico de 5 días en pasos de 3 h.
 * La clave la mete cada usuario en Ajustes y se queda en su navegador.
 */
export async function fetchOpenWeather(q: ForecastQuery, key: string, signal?: AbortSignal): Promise<SourceForecast> {
  const params = new URLSearchParams({
    lat: q.lat.toFixed(4),
    lon: q.lon.toFixed(4),
    units: "metric",
    appid: key,
  });
  const data = await fetchJson<OwmResponse>(`https://api.openweathermap.org/data/2.5/forecast?${params}`, signal);
  const hourly: HourPoint[] = data.list.map((it) => {
    const rain = it.rain?.["3h"] ?? 0;
    const snow = it.snow?.["3h"] ?? 0;
    return {
      t: it.dt * 1000,
      span: 3,
      temp: it.main.temp,
      feelsLike: it.main.feels_like,
      precip: rain + snow,
      pop: it.pop != null ? Math.round(it.pop * 100) : null,
      snowfall: snow / 10,
      wind: Math.round(it.wind.speed * 3.6 * 10) / 10,
      gust: it.wind.gust != null ? Math.round(it.wind.gust * 3.6 * 10) / 10 : null,
      windDir: it.wind.deg,
      cloud: it.clouds.all,
      humidity: it.main.humidity,
      kind: fromOpenWeather(it.weather[0]?.id),
    };
  });
  return { source: "openweather", hourly, daily: toDaily(hourly, q.timezone) };
}
