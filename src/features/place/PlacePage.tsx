import { useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useI18n } from "@/i18n";
import { useMapFocus, usePlaceFromRoute } from "@/lib/geo/routing";
import { zoneById } from "@/lib/geo/places";
import { useForecast, useMountainExtras } from "@/lib/forecast/useForecast";
import { useSettings } from "@/lib/store";
import { formatTime } from "@/lib/time";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/icons";
import { PlaceHero } from "./PlaceHero";
import { SummaryTab } from "./SummaryTab";
import { CompareTab } from "./CompareTab";
import { HoursTab } from "./HoursTab";
import { MountainTab } from "./MountainTab";
import "./PlacePage.css";

const TABS = ["summary", "compare", "hours", "mountain"] as const;
type Tab = (typeof TABS)[number];

export function PlacePage() {
  const place = usePlaceFromRoute();
  const { t, f, locale } = useI18n();
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const focusPlace = useMapFocus((s) => s.focusPlace);
  const pushRecent = useSettings((s) => s.pushRecent);

  const tab = (TABS.includes(sp.get("tab") as Tab) ? sp.get("tab") : "summary") as Tab;
  const summitMode = sp.get("alt") === "summit" && !!place?.summit;
  const elevation = summitMode ? place!.summit!.elevation : place?.elevation;
  const dayParam = sp.get("day");

  const fc = useForecast(place, elevation);
  const extras = useMountainExtras(place, elevation);

  useEffect(() => {
    if (place) {
      focusPlace(place);
      pushRecent(place);
    }
    // Sólo cuando cambia el lugar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place?.id]);

  if (!place) return <EmptyState illustration="not-found" title={t.errors.notFoundTitle} text={t.errors.notFoundText} />;

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(patch)) v == null ? next.delete(k) : next.set(k, v);
    setSp(next, { replace: true });
  };

  const view = fc.view;
  const selectedDay = view?.days.find((d) => d.date === dayParam)?.date ?? view?.days[0]?.date;
  const zone = place.zoneId ? zoneById(place.zoneId) : undefined;

  return (
    <article className="place">
      <PlaceHero
        place={place}
        summitMode={summitMode}
        onAltChange={(summit) => update({ alt: summit ? "summit" : null })}
        onBack={() => navigate(-1)}
      />

      <div className="place__tabs" role="tablist" aria-label={place.name}>
        {TABS.map((id) => (
          <button
            key={id}
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            className="place__tab"
            onClick={() => update({ tab: id === "summary" ? null : id })}
          >
            {t.place.tabs[id]}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="place__body">
        {fc.isPending && (
          <div className="place__loading" role="status">
            <EmptyState illustration="loading" size="sm" text={t.place.loading} />
          </div>
        )}
        {fc.isError && !view && (
          <EmptyState
            illustration={navigator.onLine ? "error-network" : "offline"}
            title={navigator.onLine ? t.errors.networkTitle : t.errors.offlineTitle}
            text={t.place.error}
            action={
              <button className="btn btn--primary" onClick={() => fc.refetch()}>
                {t.place.retry}
              </button>
            }
          />
        )}
        {view && selectedDay && (
          <>
            {tab === "summary" && (
              <SummaryTab
                place={place}
                view={view}
                extras={extras.data?.days}
                mountain={summitMode || place.elevation >= 900}
                onPickDay={(date) => update({ tab: "compare", day: date })}
              />
            )}
            {tab === "compare" && <CompareTab view={view} day={selectedDay} onDay={(d) => update({ day: d })} summitMode={summitMode} />}
            {tab === "hours" && <HoursTab place={place} view={view} />}
            {tab === "mountain" && (
              <MountainTab place={place} view={view} extras={extras.data} summitMode={summitMode} />
            )}

            <footer className="place__foot faint">
              {view.fromCache ? (
                <span className="place__offline">{f(t.place.offlineData, { time: formatTime(view.fetchedAt, place.timezone, locale) })}</span>
              ) : (
                <span>{f(t.place.updated, { time: formatTime(view.fetchedAt, place.timezone, locale) })}</span>
              )}
              <span>
                {" · "}
                {f(t.place.sourcesOk, { n: view.forecasts.length, total: view.results.length })}
              </span>
              {summitMode && <p style={{ marginTop: 6 }}>{t.place.summitNote}</p>}
              {zone && (
                <p style={{ marginTop: 8 }}>
                  <Link to={`/zone/${zone.id}`} className="row" style={{ display: "inline-flex", gap: 4 }}>
                    <Icon name="hash" size={14} /> {t.place.viewZone}: {zone.name}
                  </Link>
                </p>
              )}
            </footer>
          </>
        )}
      </div>
    </article>
  );
}
