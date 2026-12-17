import type { DayPoint, SourceForecast, SourceId } from "@/lib/sources/types";
import { meanDirection } from "./aggregate";
import { groupOf, isPrecipKind, SEVERITY, type WeatherGroup, type WeatherKind } from "@/lib/weather/kinds";

export type AgreementLevel = "high" | "medium" | "low" | "unknown";

export interface DayAgreement {
  level: AgreementLevel;
  /** Fuentes que coinciden con el consenso. */
  agreeing: number;
  total: number;
  /** Diferencia máxima entre fuentes en la máxima (°C). */
  tMaxSpread: number | null;
}

export interface SourceDayCell {
  source: SourceId;
  day: DayPoint;
  /** Campos en los que esta fuente se aparta claramente del resto. */
  outliers: Set<"tMax" | "tMin" | "precip" | "kind" | "wind">;
}

export interface ConsensusDay extends DayPoint {
  agreement: DayAgreement;
  cells: SourceDayCell[];
}

export interface HourConsensus {
  t: number;
  median: number | null;
  min: number | null;
  max: number | null;
  precip: number | null;
  kind: WeatherKind;
  bySource: Partial<Record<SourceId, number | null>>;
}

// Tolerancias para considerar que una fuente "dice lo mismo".
const TEMP_TOL = 2.5;
const OUTLIER_TEMP = 3;
const WET_MM = 0.5;

export function median(xs: (number | null | undefined)[]): number | null {
  const v = xs.filter((x): x is number => x != null && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = v.length >> 1;
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

const isWet = (d: DayPoint) => (d.precip != null ? d.precip >= WET_MM : isPrecipKind(d.kind));

/** Tiempo de consenso: gana el grupo mayoritario y, dentro de él, el tipo más repetido (o el más grave si empatan). */
export function consensusKind(kinds: WeatherKind[]): WeatherKind {
  const known = kinds.filter((k) => k !== "unknown");
  if (!known.length) return "unknown";
  const groups = new Map<WeatherGroup, number>();
  for (const k of known) groups.set(groupOf(k), (groups.get(groupOf(k)) ?? 0) + 1);
  const topGroup = [...groups.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const counts = new Map<WeatherKind, number>();
  for (const k of known) if (groupOf(k) === topGroup) counts.set(k, (counts.get(k) ?? 0) + 1);
  const top = Math.max(...counts.values());
  const tied = [...counts.entries()].filter(([, c]) => c === top).map(([k]) => k);
  if (tied.length === 1) return tied[0];
  // Empate: nos quedamos con el término medio, ni el más optimista ni el más pesimista.
  const bySeverity: WeatherKind[] = [];
  for (const k of known) if (groupOf(k) === topGroup) bySeverity.push(k);
  bySeverity.sort((a, b) => SEVERITY[a] - SEVERITY[b]);
  return bySeverity[(bySeverity.length - 1) >> 1];
}

export function levelFor(agreeing: number, total: number): AgreementLevel {
  if (total < 2) return "unknown";
  const r = agreeing / total;
  if (r >= 0.8) return "high";
  if (r >= 0.6) return "medium";
  return "low";
}

export function buildDailyConsensus(forecasts: SourceForecast[], dates: string[]): ConsensusDay[] {
  return dates.map((date) => {
    const cells = forecasts
      .map((f) => ({ source: f.source, day: f.daily.find((d) => d.date === date) }))
      .filter((c): c is { source: SourceId; day: DayPoint } => !!c.day);
    const days = cells.map((c) => c.day);

    const tMax = median(days.map((d) => d.tMax));
    const tMin = median(days.map((d) => d.tMin));
    const precip = median(days.map((d) => d.precip));
    const kind = consensusKind(days.map((d) => d.kind));
    const wetVotes = days.filter(isWet).length;
    const wetMajority = wetVotes * 2 > days.length;
    const windMax = median(days.map((d) => d.windMax));

    let agreeing = 0;
    const outCells: SourceDayCell[] = cells.map(({ source, day }) => {
      const outliers: SourceDayCell["outliers"] = new Set();
      if (tMax != null && day.tMax != null && Math.abs(day.tMax - tMax) > OUTLIER_TEMP) outliers.add("tMax");
      if (tMin != null && day.tMin != null && Math.abs(day.tMin - tMin) > OUTLIER_TEMP) outliers.add("tMin");
      if (days.length > 2 && isWet(day) !== wetMajority) outliers.add("precip");
      if (days.length > 2 && groupOf(day.kind) !== groupOf(kind) && day.kind !== "unknown") outliers.add("kind");
      if (windMax != null && day.windMax != null && Math.abs(day.windMax - windMax) > Math.max(15, windMax * 0.5)) outliers.add("wind");

      const tempOk =
        (tMax == null || day.tMax == null || Math.abs(day.tMax - tMax) <= TEMP_TOL) &&
        (tMin == null || day.tMin == null || Math.abs(day.tMin - tMin) <= TEMP_TOL);
      if (tempOk && isWet(day) === wetMajority) agreeing++;
      return { source, day, outliers };
    });

    const maxes = days.map((d) => d.tMax).filter((x): x is number => x != null);
    return {
      date,
      tMax,
      tMin,
      precip: precip != null ? Math.round(precip * 10) / 10 : null,
      pop: median(days.map((d) => d.pop)),
      windMax,
      gustMax: median(days.map((d) => d.gustMax)),
      windDir: meanDirection(days.map((d) => d.windDir)),
      kind,
      agreement: {
        level: levelFor(agreeing, days.length),
        agreeing,
        total: days.length,
        tMaxSpread: maxes.length > 1 ? Math.round((Math.max(...maxes) - Math.min(...maxes)) * 10) / 10 : null,
      },
      cells: outCells,
    };
  });
}

/** Serie horaria de temperatura: mediana y banda (mín–máx) entre fuentes. */
export function buildHourlyConsensus(forecasts: SourceForecast[], from: number, hours: number): HourConsensus[] {
  const H = 3600_000;
  const start = Math.floor(from / H) * H;
  const out: HourConsensus[] = [];
  for (let i = 0; i < hours; i++) {
    const t = start + i * H;
    const bySource: HourConsensus["bySource"] = {};
    const temps: number[] = [];
    const precs: number[] = [];
    const kinds: WeatherKind[] = [];
    for (const f of forecasts) {
      const p = f.hourly.find((h) => t >= h.t && t < h.t + h.span * H);
      if (!p) continue;
      bySource[f.source] = p.temp;
      if (p.temp != null) temps.push(p.temp);
      if (p.precip != null) precs.push(p.precip / p.span);
      kinds.push(p.kind);
    }
    out.push({
      t,
      median: median(temps),
      min: temps.length ? Math.min(...temps) : null,
      max: temps.length ? Math.max(...temps) : null,
      precip: median(precs),
      kind: consensusKind(kinds),
      bySource,
    });
  }
  return out;
}
