import { Link } from "react-router-dom";
import { useEffect } from "react";
import { useI18n } from "@/i18n";
import { ZONES } from "@/lib/geo/places";
import { useMapFocus, zonePath } from "@/lib/geo/routing";
import { useSettings } from "@/lib/store";
import { EmptyState } from "@/components/EmptyState";
import { SearchBox } from "@/features/search/SearchBox";
import { NearYouButton, PlaceCard } from "@/app/Sidebar";
import { Icon } from "@/components/icons";
import "./HomePage.css";

export function HomePage({ desktop }: { desktop: boolean }) {
  const { t, lang } = useI18n();
  const favorites = useSettings((s) => s.favorites);
  const focusPlace = useMapFocus((s) => s.focusPlace);
  useEffect(() => focusPlace(undefined), [focusPlace]);

  if (desktop) {
    return (
      <div className="home home--desktop">
        <EmptyState illustration="empty-welcome" title={t.home.welcomeTitle} text={t.home.welcomeText} />
        <div className="home__chips" aria-label={t.home.quickZones}>
          {ZONES.map((z) => (
            <Link key={z.id} to={zonePath(z)} className="chip">
              {lang === "es" ? z.name : z.nameEn}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="home stack">
      <h1 className="visually-hidden">Tempus</h1>
      <SearchBox />
      <div className="home__chips home__chips--scroll" aria-label={t.home.quickZones}>
        {ZONES.map((z) => (
          <Link key={z.id} to={zonePath(z)} className="chip">
            {lang === "es" ? z.name : z.nameEn}
          </Link>
        ))}
      </div>

      <section>
        <h2 className="home__h">
          {t.home.favorites} <Icon name="star" size={16} />
        </h2>
        {favorites.length ? (
          <div className="stack" style={{ gap: 10 }}>
            {favorites.map((p) => (
              <PlaceCard key={p.id} place={p} />
            ))}
          </div>
        ) : (
          <EmptyState illustration="no-favorites" size="sm" text={t.home.noFavorites} />
        )}
      </section>

      <NearYouButton />

      {!favorites.length && <EmptyState illustration="empty-welcome" size="sm" title={t.home.welcomeTitle} text={t.home.welcomeText} />}
    </div>
  );
}
