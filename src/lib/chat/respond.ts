import type { QueryClient } from "@tanstack/react-query";
import { parseQuestion } from "./parse";
import { geocode } from "@/lib/geo/geocode";
import { placeById, type Place } from "@/lib/geo/places";
import { activeSources, useSettings } from "@/lib/store";
import { fetchAllSources } from "@/lib/forecast/fetchAll";
import { buildDailyConsensus, type ConsensusDay } from "@/lib/forecast/consensus";
import { fetchMountainExtras } from "@/lib/sources/openMeteo";
import { addDays, dayKey, formatDate } from "@/lib/time";
import { fmt, getDict, LOCALES } from "@/i18n";
import { groupOf, SEVERITY } from "@/lib/weather/kinds";
import type { SourceResult } from "@/lib/sources/types";
import type { NiviMood, ReplyCard } from "@/features/chat/chatStore";

export interface ChatAnswer {
  text: string;
  mood: NiviMood;
  card?: ReplyCard;
  /** Lugar y día al que llevar al usuario. */
  goTo?: { place: Place; date: string };
}

const fmtTemp = (v: number | null, unit: "c" | "f") =>
  v == null ? "—" : `${Math.round(unit === "f" ? (v * 9) / 5 + 32 : v)}`;
const fmtWind = (v: number | null, unit: "kmh" | "ms") =>
  v == null ? "—" : unit === "ms" ? `${Math.round(v / 3.6)} m/s` : `${Math.round(v)} km/h`;

function moodFor(day: ConsensusDay): NiviMood {
  const g = groupOf(day.kind);
  if ((day.gustMax ?? 0) >= 60) return "windy";
  if (g === "snow" || (day.tMax ?? 10) <= 0) return "cold";
  if (g === "rain" || g === "storm") return "rain";
  if (g === "dry") return "sunny";
  return "pointing";
}

/** Responde una pregunta en lenguaje natural usando las mismas fuentes que la app. */
export async function answerQuestion(question: string, qc: QueryClient): Promise<ChatAnswer> {
  const s = useSettings.getState();
  const t = getDict(s.lang);
  const locale = LOCALES[s.lang];
  const today = dayKey(Date.now(), "Europe/Madrid");
  const parsed = parseQuestion(question, today);

  // 1. Lugar
  let place: Place | undefined;
  if (parsed.local?.type === "place") place = parsed.local.place;
  else if (parsed.local?.type === "zone") place = placeById(parsed.local.zone.placeIds[0]);
  else if (parsed.placeText) {
    const found = await qc.fetchQuery({
      queryKey: ["geocode", parsed.placeText, s.lang],
      staleTime: Infinity,
      queryFn: ({ signal }) => geocode(parsed.placeText!, s.lang, signal),
    });
    place = found[0];
    if (!place) return { text: fmt(t.chat.notFound, { q: parsed.placeText }), mood: "confused" };
  }
  if (!place) return { text: t.chat.notUnderstood, mood: "confused" };

  // 2. Días pedidos
  const last = addDays(today, 6);
  const dates = parsed.when.type === "day" ? [parsed.when.date] : parsed.when.dates;
  if (dates.every((d) => d > last)) return { text: t.chat.outOfRange, mood: "confused" };

  // 3. Pronóstico (misma caché que la vista del lugar)
  const sources = activeSources(s);
  const p = place;
  const data = await qc.fetchQuery({
    queryKey: ["forecast", p.lat, p.lon, p.elevation, sources.join(","), s.keys.aemet, s.keys.openweather],
    staleTime: 15 * 60_000,
    queryFn: async ({ signal }) => {
      const results = await fetchAllSources({ lat: p.lat, lon: p.lon, elevation: p.elevation, timezone: p.timezone }, sources, s.keys, signal);
      if (!results.some((r) => r.ok)) throw new Error("no-data");
      return { results, at: Date.now(), fromCache: false };
    },
  });
  const forecasts = (data.results as SourceResult[]).flatMap((r) => (r.ok ? [r.data] : []));
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const days = buildDailyConsensus(forecasts, week).filter((d) => dates.includes(d.date) && d.agreement.total > 0);
  if (!days.length) return { text: t.chat.outOfRange, mood: "confused" };

  // Para un rango, contamos el día "más relevante" según el tema; y proponemos el mejor día.
  const pick = (() => {
    if (days.length === 1) return days[0];
    if (parsed.topic === "snow") return days.reduce((a, b) => (groupOf(b.kind) === "snow" && (b.precip ?? 0) > (a.precip ?? 0) ? b : a));
    if (parsed.topic === "wind") return days.reduce((a, b) => ((b.gustMax ?? 0) > (a.gustMax ?? 0) ? b : a));
    if (parsed.topic === "rain") return days.reduce((a, b) => ((b.precip ?? 0) > (a.precip ?? 0) ? b : a));
    return days[0];
  })();
  const best = days.length > 1 ? days.reduce((a, b) => (SEVERITY[b.kind] < SEVERITY[a.kind] ? b : a)) : null;

  const dayName = (d: string) => (d === today ? t.place.today : d === addDays(today, 1) ? t.place.tomorrow : formatDate(d, locale));
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const r = t.chat.reply;
  const lines: string[] = [];
  lines.push(
    parsed.when.type === "range" && parsed.when.label === "week"
      ? fmt(r.weekIntro, { place: place.name })
      : fmt(r.intro, { day: cap(dayName(pick.date)), place: place.name }),
  );
  lines.push(`${t.weather[pick.kind]}, ${fmt(r.temps, { max: fmtTemp(pick.tMax, s.tempUnit), min: fmtTemp(pick.tMin, s.tempUnit) })}.`);

  const wet = (pick.precip ?? 0) >= 0.5;
  const snowy = groupOf(pick.kind) === "snow";
  if (parsed.topic === "snow" || snowy) {
    const snowVotes = pick.cells.filter((c) => groupOf(c.day.kind) === "snow").length;
    if (snowy && snowVotes * 2 > pick.cells.length) {
      let line = "—";
      try {
        const ex = await qc.fetchQuery({
          queryKey: ["extras", p.lat, p.lon, p.elevation],
          staleTime: 15 * 60_000,
          queryFn: ({ signal }) => fetchMountainExtras({ lat: p.lat, lon: p.lon, elevation: p.elevation, timezone: p.timezone }, signal),
        });
        const snowLine = ex.days.find((d) => d.date === pick.date)?.snowLine;
        if (snowLine != null) line = new Intl.NumberFormat(locale).format(snowLine);
      } catch {
        /* sin cota: seguimos */
      }
      lines.push(fmt(r.snowYes, { line }));
    } else if (snowVotes > 0) lines.push(r.snowMaybe);
    else lines.push(r.snowNo);
  } else if (parsed.topic === "rain" || parsed.topic === "general") {
    lines.push(wet ? fmt(r.rainYes, { mm: (pick.precip ?? 0).toFixed(1), pop: Math.round(pick.pop ?? 0) }) : r.rainNo);
  }
  if (parsed.topic === "wind" || (pick.gustMax ?? 0) >= 50) {
    lines.push(
      (pick.gustMax ?? 0) >= 40
        ? fmt(r.wind, { wind: fmtWind(pick.windMax, s.windUnit), gust: fmtWind(pick.gustMax, s.windUnit) })
        : fmt(r.windCalm, { wind: fmtWind(pick.windMax, s.windUnit) }),
    );
  }
  lines.push(pick.agreement.level === "high" ? r.agreeHigh : pick.agreement.level === "medium" ? r.agreeMedium : r.agreeLow);
  if (best && best.date !== pick.date) lines.push(fmt(r.bestDay, { day: dayName(best.date) }));

  return {
    text: lines.join(" "),
    mood: moodFor(pick),
    card: {
      place,
      date: pick.date,
      dateLabel: cap(dayName(pick.date)),
      kind: pick.kind,
      tMax: pick.tMax,
      tMin: pick.tMin,
      agreement: pick.agreement,
    },
    goTo: { place, date: pick.date },
  };
}
