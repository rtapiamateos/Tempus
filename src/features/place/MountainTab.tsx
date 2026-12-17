import { useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n";
import type { Place } from "@/lib/geo/places";
import { zoneById } from "@/lib/geo/places";
import type { ExtrasDay } from "@/lib/sources/types";
import type { ForecastView } from "@/lib/forecast/useForecast";
import { useQuickWeather } from "@/lib/forecast/quick";
import { AVALANCHE_PAGE, useAvalanche } from "@/lib/sources/avalanche";
import { useSettings } from "@/lib/store";
import { asset, compass, useUnits } from "@/lib/format";
import { formatTime } from "@/lib/time";
import { UiIcon, type UiIconName } from "@/components/icons";
import { dayLabel } from "./SummaryTab";

function Fact({ icon, label, value, hint }: { icon: UiIconName; label: string; value: string; hint?: string }) {
  return (
    <div className="mcard" title={hint}>
      <UiIcon name={icon} size={30} />
      <div>
        <p className="mcard__label">{label}</p>
        <p className="mcard__value">{value}</p>
      </div>
    </div>
  );
}

/** Perfil esquemático: pueblo abajo, cima arriba, cota de nieve e isoterma sobre la ladera. */
function MountainProfile({
  place,
  extras,
  villageT,
  summitT,
}: {
  place: Place;
  extras?: ExtrasDay;
  villageT: number | null;
  summitT: number | null;
}) {
  const { t, locale } = useI18n();
  const u = useUnits();
  const top = place.summit!.elevation;
  const base = place.elevation;
  const W = 320;
  const H = 150;
  const y = (alt: number) => H - 14 - ((alt - base) / (top - base)) * (H - 40);
  const xOn = (alt: number) => 40 + ((alt - base) / (top - base)) * (W - 110);
  const ridge = `M0 ${H} L0 ${H - 14} L40 ${H - 14} C120 ${H - 30}, 170 ${y(base + (top - base) * 0.55)}, ${xOn(top)} ${y(top)} L${W} ${y(top) + 40} L${W} ${H} Z`;
  const line = (alt: number | null | undefined, cls: string, label: string) =>
    alt != null && alt > base && alt < top + 600 ? (
      <g className={cls}>
        <line x1={0} x2={W} y1={y(Math.min(alt, top))} y2={y(Math.min(alt, top))} />
        <text x={6} y={y(Math.min(alt, top)) - 4}>
          {label} {u.meters(alt, locale)}
        </text>
      </g>
    ) : null;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="profile" role="img" aria-label={t.mountain.profile}>
      <path d={ridge} className="profile__mtn" />
      {line(extras?.snowLine, "profile__snow", t.mountain.snowLine)}
      {line(extras?.freezingLevelMin, "profile__iso", "0 °C")}
      <circle cx={40} cy={H - 14} r={4} className="profile__pt" />
      <text x={48} y={H - 20} className="profile__lbl">
        {t.mountain.village} {u.temp(villageT)}
      </text>
      <circle cx={xOn(top)} cy={y(top)} r={4} className="profile__pt" />
      <text x={xOn(top) - 6} y={y(top) - 8} textAnchor="end" className="profile__lbl">
        {place.summit!.name} {u.temp(summitT)}
      </text>
    </svg>
  );
}

export function MountainTab({
  place,
  view,
  extras,
  summitMode,
}: {
  place: Place;
  view: ForecastView;
  extras?: { elevation: number; days: ExtrasDay[] };
  summitMode: boolean;
}) {
  const { t, lang, locale } = useI18n();
  const u = useUnits();
  const [idx, setIdx] = useState(0);
  const day = view.days[idx];
  const ex = extras?.days.find((e) => e.date === day.date);
  const aemetKey = useSettings((s) => s.keys.aemet);
  const zone = place.zoneId ? zoneById(place.zoneId) : undefined;
  const area = zone?.avalancheArea ?? (place.elevation >= 1500 && place.lon > -2 && place.lat > 42.3 ? "pirineo-navarro-aragones" : undefined);
  const aval = useAvalanche(area, aemetKey);

  const profilePlaces = place.summit
    ? [place, { ...place, id: `${place.id}-summit`, elevation: place.summit.elevation }]
    : [];
  const quick = useQuickWeather(profilePlaces);

  return (
    <>
      <div className="daypick" role="group" aria-label={t.mountain.day}>
        {view.days.map((d, i) => (
          <button key={d.date} className="chip" aria-pressed={i === idx} onClick={() => setIdx(i)}>
            {dayLabel(d.date, i, t, locale)}
          </button>
        ))}
      </div>

      <div className="mgrid">
        <Fact icon="snow-line" label={t.mountain.snowLine} value={u.meters(ex?.snowLine, locale)} hint={t.mountain.snowLineHint} />
        <Fact
          icon="freezing-level"
          label={t.mountain.freezing}
          value={ex?.freezingLevelMin != null ? `${u.meters(ex.freezingLevelMin, locale)}` : "—"}
        />
        <Fact
          icon="gust"
          label={t.mountain.gust}
          value={`${u.wind(day.gustMax ?? day.windMax)} ${compass(day.windDir, lang)}`}
        />
        <Fact
          icon="visibility"
          label={t.mountain.visibility}
          value={ex?.visibilityMin != null ? `${Math.round(ex.visibilityMin / 1000)} km` : "—"}
        />
        <Fact icon="uv" label={t.mountain.uv} value={ex?.uvMax != null ? String(Math.round(ex.uvMax)) : "—"} />
        <Fact
          icon="sunrise"
          label={t.mountain.sun}
          value={
            ex?.sunrise && ex.sunset
              ? `${formatTime(ex.sunrise, place.timezone, locale)} / ${formatTime(ex.sunset, place.timezone, locale)}`
              : "—"
          }
        />
        <Fact
          icon="snow-depth"
          label={t.mountain.snowDepth}
          value={ex?.snowDepth != null ? `${Math.round(ex.snowDepth * 100)} cm` : "—"}
        />
        <Fact icon="elevation" label={summitMode ? t.place.summit : t.place.village} value={u.meters(extras?.elevation, locale)} />
      </div>

      <section className="card">
        <h2 className="card-title">{t.mountain.avalanche}</h2>
        {!area ? (
          <p className="muted">{t.mountain.avalancheNotArea}</p>
        ) : !aemetKey ? (
          <div className="aval">
            <UiIcon name="avalanche" size={40} />
            <div>
              <p className="muted">{t.mountain.avalancheNeedsKey}</p>
              <p style={{ marginTop: 6 }}>
                <Link to="/settings">{t.settings.title}</Link> ·{" "}
                <a href={AVALANCHE_PAGE} target="_blank" rel="noreferrer">
                  {t.mountain.avalancheOpen}
                </a>
              </p>
            </div>
          </div>
        ) : aval.isPending ? (
          <div className="skeleton" style={{ height: 56 }} />
        ) : (
          <div className="aval">
            {aval.data?.level ? (
              <img src={asset(`img/avalanche/${aval.data.level}.webp`)} alt={`${aval.data.level}`} />
            ) : (
              <UiIcon name="avalanche" size={40} />
            )}
            <div>
              <strong>{aval.data?.level ? t.mountain.avalancheLevels[aval.data.level] : t.mountain.avalanche}</strong>
              <p className="faint">
                <a href={AVALANCHE_PAGE} target="_blank" rel="noreferrer">
                  {t.mountain.avalancheOpen}
                </a>
              </p>
            </div>
          </div>
        )}
      </section>

      {place.summit && (
        <section className="card">
          <h2 className="card-title">{t.mountain.profile}</h2>
          <MountainProfile
            place={place}
            extras={ex}
            villageT={quick.data?.[place.id]?.temp ?? null}
            summitT={quick.data?.[`${place.id}-summit`]?.temp ?? null}
          />
        </section>
      )}
    </>
  );
}
