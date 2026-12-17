/**
 * Tipos de tiempo unificados. Cada proveedor usa sus propios códigos
 * (WMO, símbolos de Met.no, estado del cielo de AEMET, ids de OpenWeather);
 * aquí los traducimos todos a un único vocabulario que coincide con los iconos.
 */
export type WeatherKind =
  | "clear"
  | "mostly-sunny"
  | "partly-cloudy"
  | "overcast"
  | "fog"
  | "drizzle"
  | "rain-light"
  | "rain-heavy"
  | "showers"
  | "thunderstorm"
  | "thunderstorm-hail"
  | "sleet"
  | "snow-light"
  | "snow-heavy"
  | "snow-showers"
  | "blizzard"
  | "wind"
  | "unknown";

/** Gravedad: sirve para elegir el tiempo "representativo" de un día. */
export const SEVERITY: Record<WeatherKind, number> = {
  unknown: -1,
  clear: 0,
  "mostly-sunny": 1,
  "partly-cloudy": 2,
  overcast: 3,
  wind: 4,
  fog: 4,
  drizzle: 5,
  "rain-light": 6,
  showers: 7,
  "snow-light": 7,
  sleet: 8,
  "snow-showers": 8,
  "rain-heavy": 9,
  "snow-heavy": 10,
  thunderstorm: 11,
  blizzard: 12,
  "thunderstorm-hail": 12,
};

/** Grupo amplio: usado para medir si las fuentes "dicen lo mismo". */
export type WeatherGroup = "dry" | "cloudy" | "rain" | "snow" | "storm";

export function groupOf(kind: WeatherKind): WeatherGroup {
  switch (kind) {
    case "clear":
    case "mostly-sunny":
    case "partly-cloudy":
    case "wind":
      return "dry";
    case "overcast":
    case "fog":
    case "unknown":
      return "cloudy";
    case "drizzle":
    case "rain-light":
    case "rain-heavy":
    case "showers":
      return "rain";
    case "sleet":
    case "snow-light":
    case "snow-heavy":
    case "snow-showers":
    case "blizzard":
      return "snow";
    case "thunderstorm":
    case "thunderstorm-hail":
      return "storm";
  }
}

export function isPrecipKind(kind: WeatherKind): boolean {
  const g = groupOf(kind);
  return g === "rain" || g === "snow" || g === "storm";
}

/** Nombre del archivo de icono (public/img/weather/*.webp) según el tipo y si es de noche. */
export function iconFile(kind: WeatherKind, night = false): string {
  if (night) {
    switch (kind) {
      case "clear":
        return "clear-night";
      case "mostly-sunny":
      case "partly-cloudy":
        return "partly-cloudy-night";
      case "showers":
      case "drizzle":
      case "rain-light":
        return "showers-night";
      case "snow-showers":
      case "snow-light":
        return "snow-showers-night";
    }
  }
  switch (kind) {
    case "clear":
      return "clear-day";
    case "mostly-sunny":
      return "mostly-sunny-day";
    case "partly-cloudy":
      return "partly-cloudy-day";
    case "showers":
      return "showers-day";
    case "snow-showers":
      return "snow-showers-day";
    default:
      return kind;
  }
}

// --------------------------------------------------------------------------- WMO (Open-Meteo)

export function fromWmo(code: number | null | undefined): WeatherKind {
  if (code == null) return "unknown";
  if (code === 0) return "clear";
  if (code === 1) return "mostly-sunny";
  if (code === 2) return "partly-cloudy";
  if (code === 3) return "overcast";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 55) return "drizzle";
  if (code === 56 || code === 57 || code === 66 || code === 67) return "sleet";
  if (code === 61) return "rain-light";
  if (code === 63) return "rain-light";
  if (code === 65) return "rain-heavy";
  if (code === 71 || code === 77) return "snow-light";
  if (code === 73) return "snow-light";
  if (code === 75) return "snow-heavy";
  if (code >= 80 && code <= 82) return code === 82 ? "rain-heavy" : "showers";
  if (code === 85 || code === 86) return "snow-showers";
  if (code === 95) return "thunderstorm";
  if (code === 96 || code === 99) return "thunderstorm-hail";
  return "unknown";
}

// --------------------------------------------------------------------------- Met.no / Yr

export function fromMetno(symbol: string | null | undefined): WeatherKind {
  if (!symbol) return "unknown";
  const s = symbol.replace(/_(day|night|polartwilight)$/, "");
  if (s.includes("thunder")) return s.includes("sleet") || s.includes("snow") ? "thunderstorm-hail" : "thunderstorm";
  if (s === "clearsky") return "clear";
  if (s === "fair") return "mostly-sunny";
  if (s === "partlycloudy") return "partly-cloudy";
  if (s === "cloudy") return "overcast";
  if (s === "fog") return "fog";
  if (s.includes("sleet")) return "sleet";
  if (s.includes("snowshowers")) return "snow-showers";
  if (s === "heavysnow") return "snow-heavy";
  if (s.includes("snow")) return "snow-light";
  if (s.includes("rainshowers")) return s.startsWith("heavy") ? "rain-heavy" : "showers";
  if (s === "lightrain") return "rain-light";
  if (s === "rain") return "rain-light";
  if (s === "heavyrain") return "rain-heavy";
  return "unknown";
}

// --------------------------------------------------------------------------- AEMET (estado del cielo)

export function fromAemet(code: string | null | undefined): WeatherKind {
  if (!code) return "unknown";
  const n = parseInt(code, 10);
  if (Number.isNaN(n)) return "unknown";
  if (n === 11) return "clear";
  if (n === 12 || n === 17) return "mostly-sunny";
  if (n === 13) return "partly-cloudy";
  if (n >= 14 && n <= 16) return "overcast";
  if (n === 23) return "showers";
  if (n >= 24 && n <= 26) return "rain-light";
  if (n === 33) return "snow-showers";
  if (n >= 34 && n <= 36) return "snow-light";
  if (n >= 43 && n <= 46) return n === 43 ? "showers" : "drizzle";
  if (n >= 51 && n <= 54) return "thunderstorm";
  if (n >= 61 && n <= 64) return "thunderstorm";
  if (n >= 71 && n <= 74) return "snow-light";
  if (n >= 81 && n <= 83) return "fog";
  return "unknown";
}

// --------------------------------------------------------------------------- OpenWeather

export function fromOpenWeather(id: number | null | undefined): WeatherKind {
  if (id == null) return "unknown";
  if (id >= 200 && id < 300) return id === 202 || id === 212 || id === 232 ? "thunderstorm-hail" : "thunderstorm";
  if (id >= 300 && id < 400) return "drizzle";
  if (id === 511) return "sleet";
  if (id >= 520 && id < 600) return id === 522 ? "rain-heavy" : "showers";
  if (id >= 500 && id < 600) return id >= 502 ? "rain-heavy" : "rain-light";
  if (id >= 611 && id <= 616) return "sleet";
  if (id >= 620 && id < 700) return "snow-showers";
  if (id === 602) return "snow-heavy";
  if (id >= 600 && id < 700) return "snow-light";
  if (id === 771 || id === 781) return "wind";
  if (id >= 700 && id < 800) return "fog";
  if (id === 800) return "clear";
  if (id === 801) return "mostly-sunny";
  if (id === 802) return "partly-cloudy";
  if (id >= 803) return "overcast";
  return "unknown";
}
