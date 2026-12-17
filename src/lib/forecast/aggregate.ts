import type { DayPoint, HourPoint } from "@/lib/sources/types";
import { SEVERITY, type WeatherKind } from "@/lib/weather/kinds";
import { dayKey, localHour } from "@/lib/time";

const maxOf = (xs: (number | null | undefined)[]) => {
  const v = xs.filter((x): x is number => x != null && Number.isFinite(x));
  return v.length ? Math.max(...v) : null;
};
const minOf = (xs: (number | null | undefined)[]) => {
  const v = xs.filter((x): x is number => x != null && Number.isFinite(x));
  return v.length ? Math.min(...v) : null;
};

/** Dirección media de vectores (los grados no se pueden promediar directamente). */
export function meanDirection(dirs: (number | null | undefined)[]): number | null {
  let x = 0;
  let y = 0;
  let n = 0;
  for (const d of dirs) {
    if (d == null) continue;
    const r = (d * Math.PI) / 180;
    x += Math.cos(r);
    y += Math.sin(r);
    n++;
  }
  if (!n) return null;
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/**
 * Tiempo representativo del día: el más "grave" que dure al menos 2 horas
 * entre las 7 y las 21 h. Así una sola hora de chubasco no pinta todo el día de lluvia.
 */
export function representativeKind(points: HourPoint[], timeZone: string): WeatherKind {
  const daytime = points.filter((p) => {
    const h = localHour(p.t, timeZone);
    return h >= 7 && h <= 21;
  });
  const pool = daytime.length ? daytime : points;
  const hoursByKind = new Map<WeatherKind, number>();
  for (const p of pool) hoursByKind.set(p.kind, (hoursByKind.get(p.kind) ?? 0) + p.span);
  let best: WeatherKind = "unknown";
  for (const [kind, hours] of hoursByKind) {
    if (hours < 2 && hoursByKind.size > 1) continue;
    if (SEVERITY[kind] > SEVERITY[best]) best = kind;
  }
  if (best === "unknown" && pool.length) best = pool[0].kind;
  return best;
}

/** Agrupa puntos horarios en días locales del lugar. */
export function toDaily(points: HourPoint[], timeZone: string): DayPoint[] {
  const byDay = new Map<string, HourPoint[]>();
  for (const p of points) {
    const k = dayKey(p.t, timeZone);
    const list = byDay.get(k);
    if (list) list.push(p);
    else byDay.set(k, [p]);
  }
  const days: DayPoint[] = [];
  for (const [date, pts] of byDay) {
    // Un día con muy pocas horas (p. ej. el final del horizonte) da extremos engañosos.
    const covered = pts.reduce((s, p) => s + p.span, 0);
    if (covered < 12) continue;
    const precipVals = pts.map((p) => p.precip).filter((x): x is number => x != null);
    days.push({
      date,
      tMax: maxOf(pts.flatMap((p) => [p.temp, p.tMax])),
      tMin: minOf(pts.flatMap((p) => [p.temp, p.tMin])),
      precip: precipVals.length ? Math.round(precipVals.reduce((a, b) => a + b, 0) * 10) / 10 : null,
      pop: maxOf(pts.map((p) => p.pop)),
      windMax: maxOf(pts.map((p) => p.wind)),
      gustMax: maxOf(pts.map((p) => p.gust)),
      windDir: meanDirection(pts.map((p) => p.windDir)),
      kind: representativeKind(pts, timeZone),
    });
  }
  return days.sort((a, b) => a.date.localeCompare(b.date));
}
