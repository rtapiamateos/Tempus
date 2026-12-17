import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import { useI18n } from "@/i18n";
import { placeById, zoneById, type Place } from "@/lib/geo/places";
import { placePath, useMapFocus } from "@/lib/geo/routing";
import { activeSources, useSettings } from "@/lib/store";
import { fetchAllSources } from "@/lib/forecast/fetchAll";
import { buildDailyConsensus } from "@/lib/forecast/consensus";
import type { SourceResult } from "@/lib/sources/types";
import { addDays, dayKey, formatDay } from "@/lib/time";
import { useUnits } from "@/lib/format";
import { EmptyState } from "@/components/EmptyState";
import { WeatherIcon } from "@/components/icons";
import { AgreementDot } from "@/components/sources";
import { landscapeSrc } from "@/features/place/PlaceHero";
import "./ZonePage.css";

const DAYS = 3;

export function ZonePage() {
  const { id = "" } = useParams();
  const zone = zoneById(id);
  const { t, lang, locale } = useI18n();
  const u = useUnits();
  const enabled = useSettings((s) => s.enabled);
  const keys = useSettings((s) => s.keys);
  const focusZone = useMapFocus((s) => s.focusZone);
  const sources = activeSources({ enabled, keys });

  useEffect(() => {
    if (zone) focusZone(zone);
  }, [zone, focusZone]);

  const places = (zone?.placeIds.map(placeById).filter(Boolean) ?? []) as Place[];

  // Misma clave de caché que useForecast: al abrir un lugar desde aquí ya está cargado.
  const queries = useQueries({
    queries: places.map((p) => ({
      queryKey: ["forecast", p.lat, p.lon, p.elevation, sources.join(","), keys.aemet, keys.openweather],
      staleTime: 15 * 60_000,
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        const results = await fetchAllSources({ lat: p.lat, lon: p.lon, elevation: p.elevation, timezone: p.timezone }, sources, keys, signal);
        if (!results.some((r) => r.ok)) throw new Error("no-data");
        return { results, at: Date.now(), fromCache: false };
      },
    })),
  });

  if (!zone) return <EmptyState illustration="not-found" title={t.errors.notFoundTitle} text={t.errors.notFoundText} />;

  const today = dayKey(Date.now(), "Europe/Madrid");
  const dates = Array.from({ length: DAYS }, (_, i) => addDays(today, i));

  return (
    <article className="zone">
      <header className="zone__hero" style={{ backgroundImage: `url("${landscapeSrc(zone.landscape, true)}")` }}>
        <p className="eyebrow">{t.zone.title}</p>
        <h1>{lang === "es" ? zone.name : zone.nameEn}</h1>
        <p>{t.zone.subtitle}</p>
      </header>

      <section className="card">
        <table className="ztable">
          <caption className="visually-hidden">{t.zone.title}</caption>
          <thead>
            <tr>
              <th scope="col">{t.zone.place}</th>
              {dates.map((d, i) => (
                <th key={d} scope="col">
                  {i === 0 ? t.place.today : formatDay(d, locale)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {places.map((p, i) => {
              const q = queries[i];
              const results = (q.data?.results ?? []) as SourceResult[];
              const forecasts = results.flatMap((r) => (r.ok ? [r.data] : []));
              const days = q.data ? buildDailyConsensus(forecasts, dates) : [];
              return (
                <tr key={p.id}>
                  <th scope="row">
                    <Link to={placePath(p)} className="ztable__place">
                      <strong>{p.name}</strong>
                      <span className="faint num">{u.meters(p.elevation, locale)}</span>
                    </Link>
                  </th>
                  {dates.map((d) => {
                    const day = days.find((x) => x.date === d);
                    if (q.isPending) return <td key={d}><span className="skeleton ztable__sk" /></td>;
                    if (!day || day.agreement.total === 0) return <td key={d} className="faint">—</td>;
                    return (
                      <td key={d}>
                        <Link to={placePath(p, { tab: "compare", day: d })} className="ztable__cell" title={`${t.weather[day.kind]} · ${t.agreement[day.agreement.level]}`}>
                          <WeatherIcon kind={day.kind} size={30} />
                          <span className="num">
                            {u.temp(day.tMax)}/{u.temp(day.tMin)}
                          </span>
                          <AgreementDot level={day.agreement.level} />
                        </Link>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      <p className="faint row" style={{ gap: 14, flexWrap: "wrap" }}>
        <span className="row" style={{ gap: 6 }}><AgreementDot level="high" /> {t.agreement.high}</span>
        <span className="row" style={{ gap: 6 }}><AgreementDot level="medium" /> {t.agreement.medium}</span>
        <span className="row" style={{ gap: 6 }}><AgreementDot level="low" /> {t.agreement.low}</span>
      </p>
    </article>
  );
}
