import type { ConsensusDay } from "./consensus";
import { groupOf } from "@/lib/weather/kinds";

export type WarnLevel = "yellow" | "orange" | "red";
export type WarnKind = "gust" | "storm" | "snow" | "rain" | "cold";

export interface DerivedWarning {
  date: string;
  level: WarnLevel;
  kind: WarnKind;
  value: number;
}

/**
 * Avisos orientativos a partir del consenso. Umbrales inspirados en el plan Meteoalerta
 * de AEMET para zonas de montaña, simplificados. No sustituyen a los avisos oficiales.
 */
export function deriveWarnings(days: ConsensusDay[], mountain: boolean): DerivedWarning[] {
  const out: DerivedWarning[] = [];
  for (const d of days) {
    const g = d.gustMax ?? d.windMax;
    if (g != null) {
      const [y, o, r] = mountain ? [70, 90, 120] : [60, 80, 110];
      if (g >= r) out.push({ date: d.date, level: "red", kind: "gust", value: g });
      else if (g >= o) out.push({ date: d.date, level: "orange", kind: "gust", value: g });
      else if (g >= y) out.push({ date: d.date, level: "yellow", kind: "gust", value: g });
    }
    if (groupOf(d.kind) === "storm") out.push({ date: d.date, level: "yellow", kind: "storm", value: 0 });
    if (d.precip != null) {
      if (groupOf(d.kind) === "snow") {
        // mm de agua ≈ cm de nieve
        if (d.precip >= 40) out.push({ date: d.date, level: "orange", kind: "snow", value: d.precip });
        else if (d.precip >= 20) out.push({ date: d.date, level: "yellow", kind: "snow", value: d.precip });
      } else if (d.precip >= 60) out.push({ date: d.date, level: "orange", kind: "rain", value: d.precip });
      else if (d.precip >= 30) out.push({ date: d.date, level: "yellow", kind: "rain", value: d.precip });
    }
    if (d.tMin != null) {
      const lim = mountain ? -15 : -6;
      if (d.tMin <= lim - 5) out.push({ date: d.date, level: "orange", kind: "cold", value: d.tMin });
      else if (d.tMin <= lim) out.push({ date: d.date, level: "yellow", kind: "cold", value: d.tMin });
    }
  }
  const rank = { red: 3, orange: 2, yellow: 1 };
  return out.sort((a, b) => a.date.localeCompare(b.date) || rank[b.level] - rank[a.level]);
}
