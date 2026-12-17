import { useI18n } from "@/i18n";
import type { Place } from "@/lib/geo/places";
import type { ExtrasDay } from "@/lib/sources/types";
import type { ForecastView } from "@/lib/forecast/useForecast";
import type { ConsensusDay } from "@/lib/forecast/consensus";
import { deriveWarnings, type DerivedWarning } from "@/lib/forecast/warnings";
import { asset, compass, useUnits } from "@/lib/format";
import { formatDay, formatTime } from "@/lib/time";
import { AnimatedWeather } from "@/components/AnimatedWeather";
import { AgreementDot, AgreementMeter } from "@/components/sources";
import { UiIcon, WeatherIcon, WindArrow } from "@/components/icons";

export function dayLabel(date: string, index: number, t: ReturnType<typeof useI18n>["t"], locale: string) {
  if (index === 0) return t.place.today;
  if (index === 1) return t.place.tomorrow;
  return formatDay(date, locale);
}

function isNightNow(extras?: ExtrasDay) {
  if (!extras?.sunrise || !extras.sunset) return false;
  const now = Date.now();
  return now < extras.sunrise || now > extras.sunset;
}

export function ConsensusCard({
  day,
  extras,
  index,
  timeZone,
}: {
  day: ConsensusDay;
  extras?: ExtrasDay;
  index: number;
  timeZone: string;
}) {
  const { t, lang, locale } = useI18n();
  const u = useUnits();
  const night = index === 0 && isNightNow(extras);
  return (
    <section className="card cons" aria-label={t.place.consensus}>
      <p className="eyebrow row" style={{ gap: 6 }}>
        <AgreementDot level={day.agreement.level} /> {t.place.consensus} · {dayLabel(day.date, index, t, locale)}
      </p>
      <div className="cons__main">
        <AnimatedWeather kind={day.kind} night={night} size={84} />
        <div>
          <p className="cons__temps num">
            {u.temp(day.tMax)} <small>/ {u.temp(day.tMin)}</small>
          </p>
          <p className="cons__desc">{t.weather[day.kind]}</p>
        </div>
      </div>
      <div className="cons__facts">
        <span>
          <UiIcon name="precipitation" size={16} /> <span className="num">{u.mm(day.precip)}</span>
        </span>
        <span>
          <UiIcon name="precip-prob" size={16} /> <span className="num">{u.pct(day.pop)}</span>
        </span>
        <span>
          <UiIcon name="wind" size={16} /> <span className="num">{u.wind(day.windMax)}</span>
          <WindArrow deg={day.windDir} /> {compass(day.windDir, lang)}
        </span>
        {extras?.sunrise && extras.sunset && (
          <span>
            <UiIcon name="sunrise" size={16} />
            <span className="num">
              {formatTime(extras.sunrise, timeZone, locale)} – {formatTime(extras.sunset, timeZone, locale)}
            </span>
          </span>
        )}
      </div>
      <AgreementMeter agreement={day.agreement} />
    </section>
  );
}

export function DayStrip({ days, onPick }: { days: ConsensusDay[]; onPick: (date: string) => void }) {
  const { t, locale } = useI18n();
  const u = useUnits();
  return (
    <section className="card" aria-label={t.place.next7}>
      <h2 className="card-title">{t.place.next7}</h2>
      <div className="days">
        {days.map((d, i) => (
          <button key={d.date} className="day" onClick={() => onPick(d.date)} title={`${t.weather[d.kind]} · ${t.agreement[d.agreement.level]}`}>
            <span className="day__name">{i === 0 ? t.place.today : formatDay(d.date, locale)}</span>
            <WeatherIcon kind={d.kind} size={34} />
            <span className="day__t num">
              {u.temp(d.tMax)}/{u.temp(d.tMin)}
            </span>
            <span className="day__pop num">
              <UiIcon name="precipitation" size={11} /> {u.pct(d.pop)}
            </span>
            <AgreementDot level={d.agreement.level} />
          </button>
        ))}
      </div>
    </section>
  );
}

export function WarningsBanner({ warnings }: { warnings: DerivedWarning[] }) {
  const { t, f, locale } = useI18n();
  const u = useUnits();
  if (!warnings.length) return null;
  const top = warnings.reduce((a, b) => ({ red: 3, orange: 2, yellow: 1 })[b.level] > ({ red: 3, orange: 2, yellow: 1 })[a.level] ? b : a);
  const text = (w: DerivedWarning) => {
    switch (w.kind) {
      case "gust":
        return f(t.warnings.gust, { v: u.wind(w.value) });
      case "storm":
        return t.warnings.storm;
      case "snow":
        return f(t.warnings.snow, { v: `~${Math.round(w.value)} cm` });
      case "rain":
        return f(t.warnings.rain, { v: u.mm(w.value) });
      case "cold":
        return f(t.warnings.cold, { v: u.temp(w.value) });
    }
  };
  return (
    <section className={`warn warn--${top.level}`} role="note">
      <img src={asset(`img/warnings/${top.level}.webp`)} alt={t.warnings[top.level]} />
      <div>
        <strong>{t.warnings[top.level]}</strong>
        <ul>
          {warnings.slice(0, 4).map((w, i) => (
            <li key={i}>
              <span style={{ textTransform: "capitalize" }}>{formatDay(w.date, locale, "long")}</span>: {text(w)}
            </li>
          ))}
        </ul>
        <p className="faint" style={{ color: "#4b5563", marginTop: 4 }}>
          {t.warnings.derivedNote}
        </p>
      </div>
    </section>
  );
}

export function SummaryTab({
  place,
  view,
  extras,
  mountain,
  onPickDay,
}: {
  place: Place;
  view: ForecastView;
  extras?: ExtrasDay[];
  mountain: boolean;
  onPickDay: (date: string) => void;
}) {
  const warnings = deriveWarnings(view.days, mountain);
  const today = view.days[0];
  return (
    <>
      <ConsensusCard day={today} extras={extras?.find((e) => e.date === today.date)} index={0} timeZone={place.timezone} />
      <WarningsBanner warnings={warnings} />
      <DayStrip days={view.days} onPick={onPickDay} />
    </>
  );
}
