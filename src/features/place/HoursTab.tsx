import { useMemo, useState } from "react";
import { useI18n } from "@/i18n";
import type { Place } from "@/lib/geo/places";
import type { ForecastView } from "@/lib/forecast/useForecast";
import { buildHourlyConsensus } from "@/lib/forecast/consensus";
import type { SourceId } from "@/lib/sources/types";
import { CONSENSUS_COLOR, SOURCES } from "@/lib/sources/registry";
import { localHour } from "@/lib/time";
import { useUnits } from "@/lib/format";
import { WeatherIcon } from "@/components/icons";
import "./HoursTab.css";

const W = 640;
const H = 220;
const PAD = { l: 34, r: 10, t: 12, b: 26 };
const HOURS = 48;

export function HoursTab({ place, view }: { place: Place; view: ForecastView }) {
  const { t } = useI18n();
  const u = useUnits();
  const [hidden, setHidden] = useState<Set<SourceId>>(new Set());
  const [hover, setHover] = useState<number | null>(null);
  const series = useMemo(() => buildHourlyConsensus(view.forecasts, Date.now(), HOURS), [view.forecasts]);
  const visible = view.forecasts.filter((f) => !hidden.has(f.source));

  const temps = series.flatMap((s) => [s.min, s.max]).filter((v): v is number => v != null);
  const lo = Math.floor(Math.min(...temps) - 1);
  const hi = Math.ceil(Math.max(...temps) + 1);
  const x = (i: number) => PAD.l + (i / (HOURS - 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo || 1)) * (H - PAD.t - PAD.b);

  const line = (vals: (number | null | undefined)[]) => {
    let d = "";
    let pen = false;
    vals.forEach((v, i) => {
      if (v == null) {
        pen = false;
        return;
      }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };

  const band = (() => {
    const pts = series.map((s, i) => (s.min != null && s.max != null ? { i, min: s.min, max: s.max } : null)).filter(Boolean) as {
      i: number;
      min: number;
      max: number;
    }[];
    if (!pts.length) return "";
    return (
      pts.map((p, k) => `${k ? "L" : "M"}${x(p.i)} ${y(p.max)}`).join("") +
      [...pts].reverse().map((p) => `L${x(p.i)} ${y(p.min)}`).join("") +
      "Z"
    );
  })();

  const yTicks = Array.from({ length: 5 }, (_, i) => Math.round(lo + ((hi - lo) * i) / 4));
  const maxP = Math.max(1, ...series.map((s) => s.precip ?? 0));
  const PH = 90;
  const hourLabel = (ts: number) => `${String(localHour(ts, place.timezone)).padStart(2, "0")}h`;

  const toggle = (id: SourceId) =>
    setHidden((h) => {
      const n = new Set(h);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const hv = hover != null ? series[hover] : null;

  return (
    <>
      <div className="legend" role="group" aria-label={t.hours.legendHint}>
        {view.forecasts.map((f) => (
          <button
            key={f.source}
            className="legend__item"
            aria-pressed={!hidden.has(f.source)}
            onClick={() => toggle(f.source)}
            style={{ "--c": SOURCES[f.source].color } as React.CSSProperties}
          >
            <i /> {SOURCES[f.source].name}
          </button>
        ))}
        <span className="legend__item legend__item--static" style={{ "--c": CONSENSUS_COLOR } as React.CSSProperties}>
          <i className="thick" /> {t.place.consensus}
        </span>
      </div>

      <section className="card">
        <h2 className="card-title">{t.hours.temperature}</h2>
        <div className="hicons" aria-hidden="true">
          {series.map((s, i) =>
            i % 6 === 0 ? (
              <span key={s.t} style={{ left: `${(x(i) / W) * 100}%` }}>
                <span className="faint num">{hourLabel(s.t)}</span>
                <WeatherIcon kind={s.kind} size={24} label="" />
              </span>
            ) : null,
          )}
        </div>
        <svg
          className="chart"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`${t.hours.temperature}: ${u.temp(Math.min(...temps))} – ${u.temp(Math.max(...temps))}`}
          onPointerMove={(e) => {
            const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
            const px = ((e.clientX - r.left) / r.width) * W;
            const i = Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (HOURS - 1));
            setHover(i >= 0 && i < HOURS ? i : null);
          }}
          onPointerLeave={() => setHover(null)}
        >
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="chart__grid" />
              <text x={PAD.l - 6} y={y(v) + 4} className="chart__tick" textAnchor="end">
                {u.temp(v)}
              </text>
            </g>
          ))}
          {lo < 0 && hi > 0 && <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} className="chart__zero" />}
          {series.map((s, i) =>
            i % 6 === 0 ? (
              <text key={s.t} x={x(i)} y={H - 6} className="chart__tick" textAnchor="middle">
                {hourLabel(s.t)}
              </text>
            ) : null,
          )}
          <path d={band} className="chart__band" />
          {visible.map((f) => (
            <path
              key={f.source}
              d={line(series.map((s) => s.bySource[f.source]))}
              stroke={SOURCES[f.source].color}
              className="chart__line"
            />
          ))}
          <path d={line(series.map((s) => s.median))} className="chart__median" />
          {hv && hover != null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} className="chart__cursor" />
              {hv.median != null && <circle cx={x(hover)} cy={y(hv.median)} r={4.5} className="chart__dot" />}
            </g>
          )}
        </svg>
        <p className="chart__readout num" aria-live="polite">
          {hv ? (
            <>
              <strong>{hourLabel(hv.t)}</strong> · {t.place.consensus} {u.temp(hv.median)} · {t.hours.band} {u.temp(hv.min)}–{u.temp(hv.max)}
            </>
          ) : (
            <span className="faint">{t.hours.band}</span>
          )}
        </p>
      </section>

      <section className="card">
        <h2 className="card-title">{t.hours.precipitation}</h2>
        <svg className="chart" viewBox={`0 0 ${W} ${PH + 22}`} role="img" aria-label={t.hours.precipitation}>
          <line x1={PAD.l} x2={W - PAD.r} y1={PH} y2={PH} className="chart__grid" />
          <text x={PAD.l - 6} y={14} className="chart__tick" textAnchor="end">
            {maxP.toFixed(1)}
          </text>
          <text x={PAD.l - 6} y={PH} className="chart__tick" textAnchor="end">
            0
          </text>
          {series.map((s, i) => {
            const v = s.precip ?? 0;
            const h = (v / maxP) * (PH - 8);
            return v > 0.04 ? (
              <rect key={s.t} x={x(i) - 4} y={PH - h} width={8} height={h} rx={2} className="chart__bar">
                <title>{`${hourLabel(s.t)} · ${v.toFixed(1)} mm`}</title>
              </rect>
            ) : null;
          })}
          {series.map((s, i) =>
            i % 6 === 0 ? (
              <text key={s.t} x={x(i)} y={PH + 18} className="chart__tick" textAnchor="middle">
                {hourLabel(s.t)}
              </text>
            ) : null,
          )}
        </svg>
      </section>
      <p className="faint">{t.hours.legendHint}</p>
    </>
  );
}
