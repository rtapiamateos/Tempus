import { useI18n } from "@/i18n";
import type { ForecastView } from "@/lib/forecast/useForecast";
import { NO_ELEVATION } from "@/lib/forecast/useForecast";
import type { SourceId, SourceResult } from "@/lib/sources/types";
import { SOURCE_ORDER, SOURCES } from "@/lib/sources/registry";
import { activeSources, useSettings } from "@/lib/store";
import { useUnits } from "@/lib/format";
import { AgreementMeter, SourcePill } from "@/components/sources";
import { WeatherIcon, WindArrow } from "@/components/icons";
import { dayLabel } from "./SummaryTab";
import { Link } from "react-router-dom";

export function CompareTab({
  view,
  day,
  onDay,
  summitMode,
}: {
  view: ForecastView;
  day: string;
  onDay: (d: string) => void;
  summitMode: boolean;
}) {
  const { t, locale } = useI18n();
  const u = useUnits();
  const enabled = useSettings((s) => s.enabled);
  const keys = useSettings((s) => s.keys);
  const cons = view.days.find((d) => d.date === day)!;
  const active = new Set(activeSources({ enabled, keys }));
  const byId = new Map<SourceId, SourceResult>(view.results.map((r) => [r.source, r]));

  // Fuentes activadas pero sin clave: se muestran con un aviso para que se sepa que existen.
  const rows = SOURCE_ORDER.filter((id) => enabled[id] && !(summitMode && NO_ELEVATION.includes(id)));

  const out = (s: SourceId, field: "tMax" | "tMin" | "precip" | "kind" | "wind") =>
    cons.cells.find((c) => c.source === s)?.outliers.has(field) ? "ctable__cell--out" : "";

  return (
    <>
      <div className="daypick" role="group" aria-label={t.place.next7}>
        {view.days.map((d, i) => (
          <button key={d.date} className="chip" aria-pressed={d.date === day} onClick={() => onDay(d.date)}>
            {dayLabel(d.date, i, t, locale)}
          </button>
        ))}
      </div>

      <section className="card">
        <div style={{ overflowX: "auto" }}>
          <table className="ctable">
            <caption className="visually-hidden">{t.place.tabs.compare}</caption>
            <thead>
              <tr>
                <th scope="col">{t.compare.source}</th>
                <th scope="col">
                  <span className="visually-hidden">{t.weather.unknown}</span>
                </th>
                <th scope="col" className="r">
                  {t.compare.maxMin}
                </th>
                <th scope="col" className="r">
                  {t.compare.precip}
                </th>
                <th scope="col" className="r">
                  {t.compare.wind}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((id) => {
                const res = byId.get(id);
                const cell = cons.cells.find((c) => c.source === id);
                let msg: string | null = null;
                if (!active.has(id)) msg = t.compare.noKey;
                else if (res && !res.ok) msg = res.reason === "out-of-range" ? t.compare.outOfRange : t.compare.failed;
                else if (!cell) msg = t.compare.outOfRange;
                return (
                  <tr key={id}>
                    <th scope="row" style={{ fontWeight: 400 }}>
                      <a href={SOURCES[id].url} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
                        <SourcePill id={id} />
                      </a>
                    </th>
                    {msg || !cell ? (
                      <td colSpan={4} className="ctable__msg">
                        {msg === t.compare.noKey ? <Link to="/settings">{msg}</Link> : msg}
                      </td>
                    ) : (
                      <>
                        <td className={out(id, "kind")}>
                          <WeatherIcon kind={cell.day.kind} size={30} />
                        </td>
                        <td className="r num">
                          <span className={out(id, "tMax")}>{u.temp(cell.day.tMax)}</span>/
                          <span className={out(id, "tMin")}>{u.temp(cell.day.tMin)}</span>
                        </td>
                        <td className={`r num ${out(id, "precip")}`}>
                          {cell.day.precip != null ? cell.day.precip.toFixed(1) : u.pct(cell.day.pop)}
                        </td>
                        <td className={`r num ${out(id, "wind")}`}>
                          <span className="ctable__wind">
                            {u.wind(cell.day.windMax)} <WindArrow deg={cell.day.windDir} size={12} />
                          </span>
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
              <tr className="is-consensus">
                <th scope="row">
                  <SourcePill id="consensus" />
                </th>
                <td>
                  <WeatherIcon kind={cons.kind} size={30} />
                </td>
                <td className="r num">
                  {u.temp(cons.tMax)}/{u.temp(cons.tMin)}
                </td>
                <td className="r num">{cons.precip != null ? cons.precip.toFixed(1) : "—"}</td>
                <td className="r num">
                  <span className="ctable__wind">
                    {u.wind(cons.windMax)} <WindArrow deg={cons.windDir} size={12} />
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <AgreementMeter agreement={cons.agreement} />
        <p className="faint" style={{ marginTop: 8 }}>
          {t.agreement.help}
        </p>
        <p className="legend-note" style={{ marginTop: 8 }}>
          <i aria-hidden="true" /> {t.compare.outlier}
        </p>
      </section>
    </>
  );
}
