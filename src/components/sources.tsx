import type { SourceId } from "@/lib/sources/types";
import { CONSENSUS_COLOR, SOURCES } from "@/lib/sources/registry";
import type { AgreementLevel, DayAgreement } from "@/lib/forecast/consensus";
import { useI18n } from "@/i18n";
import "./sources.css";

export function SourcePill({ id, small }: { id: SourceId | "consensus"; small?: boolean }) {
  const { t } = useI18n();
  const name = id === "consensus" ? t.place.consensus : SOURCES[id].name;
  const color = id === "consensus" ? CONSENSUS_COLOR : SOURCES[id].color;
  return (
    <span className={`pill ${small ? "pill--sm" : ""} ${id === "consensus" ? "pill--consensus" : ""}`} style={{ "--pill": color } as React.CSSProperties}>
      {name}
    </span>
  );
}

export function AgreementDot({ level }: { level: AgreementLevel }) {
  const { t } = useI18n();
  return <span className={`adot adot--${level}`} title={t.agreement[level]} aria-label={t.agreement[level]} role="img" />;
}

/** Barra de acuerdo: una marca por fuente; rellena hasta las que coinciden. */
export function AgreementMeter({ agreement, compact }: { agreement: DayAgreement; compact?: boolean }) {
  const { t, f } = useI18n();
  const { level, agreeing, total } = agreement;
  const ratio = total ? agreeing / total : 0;
  return (
    <div className={`ameter ameter--${level} ${compact ? "ameter--compact" : ""}`}>
      <div
        className="ameter__bar"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={agreeing}
        aria-label={t.agreement[level]}
      >
        <div className="ameter__fill" style={{ transform: `scaleX(${ratio})` }} />
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className="ameter__tick" style={{ left: `${((i + 0.5) / total) * 100}%` }} />
        ))}
      </div>
      {!compact && (
        <p className="ameter__label" title={t.agreement.help}>
          <AgreementDot level={level} /> <strong>{t.agreement[level]}</strong>
          {total > 1 && <span className="muted"> · {f(t.agreement.count, { a: agreeing, t: total })}</span>}
        </p>
      )}
    </div>
  );
}
