import type { WeatherKind } from "@/lib/weather/kinds";

export type SourceId = "aemet" | "yr" | "openweather" | "ecmwf" | "arome" | "icon" | "gfs";

/** Punto de pronóstico normalizado. Unidades internas: °C, mm, km/h, %, m. */
export interface HourPoint {
  /** Inicio del periodo (epoch ms). */
  t: number;
  /** Duración del periodo en horas (1 en modelos horarios, 3 en OpenWeather, 6 en Yr a largo plazo). */
  span: number;
  temp: number | null;
  /** Máxima y mínima dentro del periodo, si la fuente las da (Yr en periodos de 6 h). */
  tMax?: number | null;
  tMin?: number | null;
  feelsLike?: number | null;
  /** Precipitación total durante el periodo. */
  precip: number | null;
  /** Probabilidad de precipitación. */
  pop?: number | null;
  snowfall?: number | null;
  wind: number | null;
  gust?: number | null;
  windDir?: number | null;
  cloud?: number | null;
  humidity?: number | null;
  kind: WeatherKind;
}

export interface DayPoint {
  /** Fecha local del lugar, "YYYY-MM-DD". */
  date: string;
  tMax: number | null;
  tMin: number | null;
  precip: number | null;
  pop: number | null;
  windMax: number | null;
  gustMax: number | null;
  windDir: number | null;
  kind: WeatherKind;
}

export interface SourceForecast {
  source: SourceId;
  hourly: HourPoint[];
  daily: DayPoint[];
  /** Hasta qué momento llega el pronóstico de esta fuente. */
  updatedAt?: number;
}

/** Datos de montaña y astronómicos (una sola fuente de referencia). */
export interface ExtrasDay {
  date: string;
  sunrise: number | null;
  sunset: number | null;
  uvMax: number | null;
  freezingLevelMin: number | null;
  freezingLevelMax: number | null;
  snowLine: number | null;
  visibilityMin: number | null;
  snowDepth: number | null;
}

export interface ForecastQuery {
  lat: number;
  lon: number;
  /** Altitud a la que se quiere el pronóstico (cima vs pueblo). */
  elevation?: number;
  timezone: string;
}

export type SourceResult =
  | { source: SourceId; ok: true; data: SourceForecast }
  | { source: SourceId; ok: false; error: string; reason?: "no-key" | "network" | "out-of-range" | "unknown" };
