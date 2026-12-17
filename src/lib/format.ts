import { useMemo } from "react";
import { useSettings } from "@/lib/store";

/** Ruta a un archivo de public/ respetando la base del despliegue (GitHub Pages). */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;

export function useUnits() {
  const tempUnit = useSettings((s) => s.tempUnit);
  const windUnit = useSettings((s) => s.windUnit);
  return useMemo(() => makeUnits(tempUnit, windUnit), [tempUnit, windUnit]);
}

function makeUnits(tempUnit: "c" | "f", windUnit: "kmh" | "ms") {
  const temp = (c: number | null | undefined, withUnit = false) => {
    if (c == null) return "—";
    const v = tempUnit === "f" ? (c * 9) / 5 + 32 : c;
    return `${Math.round(v)}°${withUnit ? tempUnit.toUpperCase() : ""}`;
  };
  const wind = (kmh: number | null | undefined) => {
    if (kmh == null) return "—";
    return windUnit === "ms" ? `${Math.round(kmh / 3.6)} m/s` : `${Math.round(kmh)} km/h`;
  };
  const mm = (v: number | null | undefined) => (v == null ? "—" : `${v < 10 ? v.toFixed(1) : Math.round(v)} mm`);
  const pct = (v: number | null | undefined) => (v == null ? "—" : `${Math.round(v)}%`);
  const meters = (v: number | null | undefined, locale = "es-ES") =>
    v == null ? "—" : `${new Intl.NumberFormat(locale).format(Math.round(v))} m`;
  return { temp, wind, mm, pct, meters, tempUnit, windUnit };
}

const COMPASS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
const COMPASS_EN = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export function compass(deg: number | null | undefined, lang: "es" | "en" = "es"): string {
  if (deg == null) return "";
  return (lang === "es" ? COMPASS : COMPASS_EN)[Math.round(deg / 45) % 8];
}
