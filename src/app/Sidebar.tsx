import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useI18n } from "@/i18n";
import { ZONES, type Place } from "@/lib/geo/places";
import { placePath, zonePath } from "@/lib/geo/routing";
import { placeFromCoords } from "@/lib/geo/geocode";
import { useSettings } from "@/lib/store";
import { useQuickWeather } from "@/lib/forecast/quick";
import { useUnits } from "@/lib/format";
import { SearchBox } from "@/features/search/SearchBox";
import { Icon, WeatherIcon } from "@/components/icons";
import "./Sidebar.css";

export function PlaceCard({ place, compact }: { place: Place; compact?: boolean }) {
  const { data } = useQuickWeather([place]);
  const q = data?.[place.id];
  const u = useUnits();
  return (
    <Link to={placePath(place)} className={`pcard ${compact ? "pcard--compact" : ""}`}>
      <span className="pcard__name">
        <strong>{place.name}</strong>
        <span className="faint num">{place.elevation ? `${place.elevation.toLocaleString("es-ES")} m` : place.region}</span>
      </span>
      {q ? (
        <span className="pcard__wx">
          <WeatherIcon kind={q.kind} size={30} />
          <span className="num pcard__temps">
            {u.temp(q.tMax)} / {u.temp(q.tMin)}
          </span>
        </span>
      ) : (
        <span className="skeleton pcard__sk" />
      )}
    </Link>
  );
}

export function NearYouButton() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [state, setState] = useState<"idle" | "locating" | "denied">("idle");
  const locate = () => {
    if (!navigator.geolocation) return setState("denied");
    setState("locating");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const place = await placeFromCoords(pos.coords.latitude, pos.coords.longitude, t.search.myLocation);
          setState("idle");
          navigate(placePath(place));
        } catch {
          setState("denied");
        }
      },
      () => setState("denied"),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60_000 },
    );
  };
  return (
    <div>
      <button type="button" className="btn btn--block" onClick={locate} disabled={state === "locating"}>
        {state === "locating" ? <span className="spinner" /> : <Icon name="locate" size={18} />}
        {state === "locating" ? t.search.locating : t.search.nearYou}
      </button>
      {state === "denied" && (
        <p className="faint" role="status" style={{ marginTop: 6 }}>
          {t.search.locationDenied}
        </p>
      )}
    </div>
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { t, lang } = useI18n();
  const favorites = useSettings((s) => s.favorites);
  const recent = useSettings((s) => s.recent);
  const recentOnly = recent.filter((r) => !favorites.some((f) => f.id === r.id)).slice(0, 3);

  return (
    <div className="sidebar" onClick={(e) => (e.target as HTMLElement).closest("a") && onNavigate?.()}>
      <SearchBox />

      <section>
        <h2 className="sidebar__h">
          <Icon name="hash" size={18} /> {t.search.zones}
        </h2>
        <div className="sidebar__list">
          {ZONES.map((z) => (
            <Link key={z.id} to={zonePath(z)} className="zlink">
              <Icon name="pin" size={18} /> {lang === "es" ? z.name : z.nameEn}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="sidebar__h">
          <Icon name="star" size={18} filled={false} /> {t.home.favorites}
        </h2>
        {favorites.length ? (
          <div className="sidebar__list">
            {favorites.map((p) => (
              <PlaceCard key={p.id} place={p} />
            ))}
          </div>
        ) : (
          <p className="faint">{t.home.noFavorites}</p>
        )}
      </section>

      {recentOnly.length > 0 && (
        <section>
          <h2 className="sidebar__h">{t.home.recent}</h2>
          <div className="sidebar__list">
            {recentOnly.map((p) => (
              <PlaceCard key={p.id} place={p} compact />
            ))}
          </div>
        </section>
      )}

      <NearYouButton />
    </div>
  );
}
