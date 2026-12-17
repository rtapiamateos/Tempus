import type { CSSProperties } from "react";
import { iconFile, type WeatherKind } from "@/lib/weather/kinds";
import { asset } from "@/lib/format";
import { useI18n } from "@/i18n";
import "./icons.css";

interface WeatherIconProps {
  kind: WeatherKind;
  night?: boolean;
  size?: number;
  /** Texto alternativo; por defecto el nombre del tiempo. Vacío = decorativo. */
  label?: string;
}

/** Icono de tiempo (sprites diseñados en design/sprites/weather-*.jpeg). */
export function WeatherIcon({ kind, night = false, size = 32, label }: WeatherIconProps) {
  const { t } = useI18n();
  const alt = label ?? t.weather[kind];
  return (
    <img
      className="wicon"
      src={asset(`img/weather/${iconFile(kind, night)}.webp`)}
      width={size}
      height={size}
      alt={alt}
      title={alt || undefined}
      loading="lazy"
      decoding="async"
    />
  );
}

export type UiIconName =
  | "temperature" | "feels-like" | "wind" | "gust" | "direction"
  | "precipitation" | "precip-prob" | "snow-depth" | "snow-line" | "freezing-level"
  | "humidity" | "pressure" | "visibility" | "uv" | "cloud-cover"
  | "sunrise" | "sunset" | "elevation" | "avalanche" | "alert";

/**
 * Pictogramas de interfaz. Se pintan con mask-image para que tomen el color del texto
 * (así funcionan igual en modo claro y oscuro).
 */
export function UiIcon({ name, size = 20, style }: { name: UiIconName; size?: number; style?: CSSProperties }) {
  const url = `url("${asset(`img/ui/${name}.webp`)}")`;
  return (
    <span
      className="uiicon"
      aria-hidden="true"
      style={{ width: size, height: size, WebkitMaskImage: url, maskImage: url, ...style }}
    />
  );
}

/** Flecha que apunta hacia donde va el viento (el viento "viene de" windDir). */
export function WindArrow({ deg, size = 14 }: { deg: number | null | undefined; size?: number }) {
  if (deg == null) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ transform: `rotate(${deg + 180}deg)` }}>
      <path d="M12 3 L18 19 L12 15 L6 19 Z" fill="currentColor" />
    </svg>
  );
}

/** Iconos lineales pequeños dibujados en SVG (navegación y acciones). */
const PATHS: Record<string, string> = {
  search: "M11 4a7 7 0 1 0 4.4 12.4l4.3 4.3 1.4-1.4-4.3-4.3A7 7 0 0 0 11 4Zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z",
  pin: "M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z",
  star: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8L12 3.5Z",
  back: "M15 5l-7 7 7 7",
  close: "M6 6l12 12M18 6L6 18",
  send: "M3 11.5 21 3l-8.5 18-2.2-7.3L3 11.5Z",
  layers: "M12 3 2 8l10 5 10-5-10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5",
  locate: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v4m0 12v4M2 12h4m12 0h4",
  home: "M4 11 12 4l8 7v9h-5v-6H9v6H4z",
  map: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14",
  settings:
    "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm8.5 3a8.6 8.6 0 0 0-.1-1.3l2-1.6-2-3.4-2.4.9a8.4 8.4 0 0 0-2.2-1.3L15.4 2h-4l-.4 2.6a8.4 8.4 0 0 0-2.2 1.3l-2.4-.9-2 3.4 2 1.6a8.6 8.6 0 0 0 0 2.6l-2 1.6 2 3.4 2.4-.9a8.4 8.4 0 0 0 2.2 1.3l.4 2.6h4l.4-2.6a8.4 8.4 0 0 0 2.2-1.3l2.4.9 2-3.4-2-1.6c.1-.4.1-.9.1-1.3Z",
  chat: "M4 5h16v11H9l-5 4V5Z",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-5v2m0 16v2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M2 12h2m16 0h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  moon: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z",
  hash: "M5 9h14M5 15h14M10 3 8 21M16 3l-2 18",
  info: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 8v6m0-9v.01",
  external: "M14 4h6v6m0-6L10 14M18 14v6H4V6h6",
  minus: "M5 12h14",
  plus: "M12 5v14M5 12h14",
  check: "M5 12.5 10 17 19 7",
  trash: "M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13",
  chevron: "M9 6l6 6-6 6",
  github:
    "M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5a3.9 3.9 0 0 1 1-2.7 3.6 3.6 0 0 1 .1-2.7s.8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .4 1 .2 2 .1 2.7a3.9 3.9 0 0 1 1 2.7c0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2Z",
};

const FILLED = new Set(["search", "pin", "star", "settings", "github", "moon"]);

export function Icon({
  name,
  size = 20,
  filled,
  title,
}: {
  name: keyof typeof PATHS | string;
  size?: number;
  filled?: boolean;
  title?: string;
}) {
  const d = PATHS[name];
  const isFilled = filled ?? FILLED.has(name);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      fill={isFilled ? "currentColor" : "none"}
      stroke={isFilled ? "none" : "currentColor"}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      fillRule="evenodd"
    >
      {title && <title>{title}</title>}
      <path d={d} />
    </svg>
  );
}
