import type { SourceId } from "./types";

export interface SourceMeta {
  id: SourceId;
  name: string;
  /** Color de la serie en gráficas y tablas (paleta apta para daltonismo). */
  color: string;
  /** Si necesita clave de API que pone el usuario. */
  needsKey: boolean;
  /** Imagen de la insignia diseñada (si existe). */
  badge?: string;
  /** Página de la fuente, para atribución. */
  url: string;
  /** Resolución / tipo, para explicar en la interfaz. */
  kindKey: "official" | "service" | "global" | "regional";
}

export const SOURCES: Record<SourceId, SourceMeta> = {
  aemet: {
    id: "aemet",
    name: "AEMET",
    color: "#0072B2",
    needsKey: true,
    badge: "img/sources/aemet.webp",
    url: "https://www.aemet.es",
    kindKey: "official",
  },
  yr: {
    id: "yr",
    name: "Yr / Met.no",
    color: "#009E73",
    needsKey: false,
    badge: "img/sources/yr.webp",
    url: "https://www.yr.no",
    kindKey: "service",
  },
  openweather: {
    id: "openweather",
    name: "OpenWeather",
    color: "#E69F00",
    needsKey: true,
    badge: "img/sources/openweather.webp",
    url: "https://openweathermap.org",
    kindKey: "service",
  },
  ecmwf: {
    id: "ecmwf",
    name: "ECMWF",
    color: "#CC79A7",
    needsKey: false,
    badge: "img/sources/ecmwf.webp",
    url: "https://www.ecmwf.int",
    kindKey: "global",
  },
  arome: {
    id: "arome",
    name: "AROME",
    color: "#D55E00",
    needsKey: false,
    badge: "img/sources/arome.webp",
    url: "https://meteofrance.com",
    kindKey: "regional",
  },
  icon: {
    id: "icon",
    name: "ICON (DWD)",
    color: "#56B4E9",
    needsKey: false,
    url: "https://www.dwd.de",
    kindKey: "global",
  },
  gfs: {
    id: "gfs",
    name: "GFS (NOAA)",
    color: "#8C6BB1",
    needsKey: false,
    url: "https://www.ncei.noaa.gov/products/weather-climate-models/global-forecast",
    kindKey: "global",
  },
};

/** Orden de presentación. */
export const SOURCE_ORDER: SourceId[] = ["aemet", "yr", "openweather", "ecmwf", "arome", "icon", "gfs"];

export const CONSENSUS_COLOR = "#1F2A37";
