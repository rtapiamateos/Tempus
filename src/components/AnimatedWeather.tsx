import { groupOf, type WeatherKind } from "@/lib/weather/kinds";
import { asset } from "@/lib/format";
import { useI18n } from "@/i18n";
import "./AnimatedWeather.css";

type Part =
  | "sun-core" | "sun-rays" | "moon" | "star" | "cloud-white" | "cloud-grey"
  | "cloud-dark" | "drop" | "snowflake" | "bolt" | "hail" | "mist";

const P = ({ part, className }: { part: Part; className: string }) => (
  <img className={`aw__part ${className}`} src={asset(`img/weather-parts/${part}.webp`)} alt="" draggable={false} />
);

/**
 * Icono animado compuesto con las piezas sueltas (design/sprites/weather-parts.jpeg):
 * el sol gira, las nubes flotan, las gotas y copos caen y el rayo parpadea.
 */
export function AnimatedWeather({ kind, night = false, size = 96 }: { kind: WeatherKind; night?: boolean; size?: number }) {
  const { t } = useI18n();
  const g = groupOf(kind);
  const sky = kind === "clear" || kind === "mostly-sunny" || kind === "partly-cloudy" || kind === "showers" || kind === "snow-showers";
  const cloudPart: Part =
    g === "storm" || kind === "rain-heavy" || kind === "blizzard" ? "cloud-dark" : g === "dry" ? "cloud-white" : "cloud-grey";
  const hasCloud = kind !== "clear" && kind !== "wind";
  const falling: Part | null =
    g === "snow" ? "snowflake" : g === "rain" ? "drop" : kind === "thunderstorm-hail" ? "hail" : g === "storm" ? "drop" : null;
  const count = kind === "rain-heavy" || kind === "snow-heavy" || kind === "blizzard" ? 5 : 3;

  return (
    <div className={`aw aw--${kind}`} style={{ width: size, height: size }} role="img" aria-label={t.weather[kind]}>
      {sky && !night && (
        <div className={`aw__sun ${hasCloud ? "aw__sun--behind" : ""}`}>
          <P part="sun-rays" className="aw__rays" />
          <P part="sun-core" className="aw__core" />
        </div>
      )}
      {sky && night && (
        <div className={`aw__moon ${hasCloud ? "aw__sun--behind" : ""}`}>
          <P part="moon" className="aw__moonimg" />
          <P part="star" className="aw__star aw__star--1" />
          <P part="star" className="aw__star aw__star--2" />
        </div>
      )}
      {(kind === "overcast" || kind === "fog") && <P part="cloud-grey" className="aw__cloud aw__cloud--back" />}
      {hasCloud && <P part={cloudPart} className="aw__cloud" />}
      {falling &&
        Array.from({ length: count }, (_, i) => (
          <P key={i} part={falling} className={`aw__fall aw__fall--${falling} aw__fall--${i}`} />
        ))}
      {g === "storm" && <P part="bolt" className="aw__bolt" />}
      {kind === "fog" && (
        <>
          <P part="mist" className="aw__mist aw__mist--1" />
          <P part="mist" className="aw__mist aw__mist--2" />
        </>
      )}
      {(kind === "wind" || kind === "blizzard") && (
        <>
          <P part="mist" className="aw__mist aw__mist--1 aw__mist--fast" />
          <P part="mist" className="aw__mist aw__mist--2 aw__mist--fast" />
        </>
      )}
    </div>
  );
}
