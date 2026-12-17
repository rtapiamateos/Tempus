import { useI18n } from "@/i18n";
import type { Landscape, Place } from "@/lib/geo/places";
import { useSettings } from "@/lib/store";
import { asset, useUnits } from "@/lib/format";
import { Icon } from "@/components/icons";
import "./PlaceHero.css";

/** Paisajes disponibles; los que aún no existen usan el más parecido. */
const LANDSCAPE_FILE: Record<Landscape, string> = {
  "high-mountain": "high-mountain",
  valley: "valley",
  ski: "high-mountain",
  city: "plains",
  plains: "plains",
};

export function landscapeSrc(l: Landscape, small = false) {
  return asset(`img/landscapes/${LANDSCAPE_FILE[l]}${small ? "-sm" : ""}.webp`);
}

export function PlaceHero({
  place,
  summitMode,
  onAltChange,
  onBack,
}: {
  place: Place;
  summitMode: boolean;
  onAltChange: (summit: boolean) => void;
  onBack: () => void;
}) {
  const { t, locale } = useI18n();
  const u = useUnits();
  const isFav = useSettings((s) => s.favorites.some((f) => f.id === place.id));
  const toggleFavorite = useSettings((s) => s.toggleFavorite);
  const landscape = summitMode ? "high-mountain" : place.landscape;

  return (
    <header className="hero">
      <picture className="hero__bg">
        <source media="(max-width: 700px)" srcSet={landscapeSrc(landscape, true)} />
        <img src={landscapeSrc(landscape)} alt="" />
      </picture>
      <div className="hero__top">
        <button type="button" className="hero__btn" onClick={onBack} aria-label={t.nav.back}>
          <Icon name="back" size={20} />
        </button>
        <button
          type="button"
          className={`hero__btn ${isFav ? "is-fav" : ""}`}
          onClick={() => toggleFavorite(place)}
          aria-pressed={isFav}
          aria-label={isFav ? t.place.unfavorite : t.place.favorite}
          title={isFav ? t.place.unfavorite : t.place.favorite}
        >
          <Icon name="star" size={20} filled={isFav} />
        </button>
      </div>
      <div className="hero__title">
        <h1>
          {summitMode && place.summit ? place.summit.name : place.name}
          <span className="hero__elev num">
            {u.meters(summitMode && place.summit ? place.summit.elevation : place.elevation, locale)}
          </span>
        </h1>
        {place.region && <p className="hero__region">{place.region}</p>}
      </div>
      {place.summit && (
        <div className="segmented hero__alt" role="group" aria-label={`${t.place.village} / ${t.place.summit}`}>
          <button type="button" aria-pressed={!summitMode} onClick={() => onAltChange(false)}>
            {t.place.village} <span className="num">{u.meters(place.elevation, locale)}</span>
          </button>
          <button type="button" aria-pressed={summitMode} onClick={() => onAltChange(true)}>
            {t.place.summit} <span className="num">{u.meters(place.summit.elevation, locale)}</span>
          </button>
        </div>
      )}
    </header>
  );
}
