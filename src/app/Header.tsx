import { Link } from "react-router-dom";
import { useI18n } from "@/i18n";
import { useSettings, type Theme } from "@/lib/store";
import { asset } from "@/lib/format";
import { Icon } from "@/components/icons";
import "./Header.css";

export function Logo({ size = 30 }: { size?: number }) {
  const url = `url("${asset("img/brand/isotype.png")}")`;
  return (
    <span className="logo">
      <span className="logo__iso" aria-hidden="true" style={{ width: size * 1.3, height: size, WebkitMaskImage: url, maskImage: url }} />
      <span className="logo__word">Tempus</span>
    </span>
  );
}

export function Header() {
  const { t, lang } = useI18n();
  const set = useSettings((s) => s.set);
  const theme = useSettings((s) => s.theme);
  const nextTheme: Theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";

  return (
    <header className="header contours">
      <Link to="/" className="header__brand" aria-label="Tempus, inicio">
        <Logo />
      </Link>
      <p className="header__tagline">{t.app.tagline}</p>
      <div className="header__actions">
        <div className="segmented header__lang" role="group" aria-label={t.settings.language}>
          {(["es", "en"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => set("lang", l)}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="segmented header__theme" role="group" aria-label={t.settings.theme}>
          <button type="button" aria-pressed={theme === "light"} onClick={() => set("theme", "light")}>
            <Icon name="sun" size={16} /> <span className="header__theme-label">{t.settings.light}</span>
          </button>
          <button type="button" aria-pressed={theme === "dark"} onClick={() => set("theme", "dark")}>
            <Icon name="moon" size={15} /> <span className="header__theme-label">{t.settings.dark}</span>
          </button>
        </div>
        <button
          type="button"
          className="icon-btn header__theme-mobile"
          onClick={() => set("theme", nextTheme)}
          aria-label={nextTheme === "dark" ? t.settings.dark : t.settings.light}
        >
          <Icon name={nextTheme === "dark" ? "moon" : "sun"} />
        </button>
        <Link to="/settings" className="header__avatar" aria-label={t.settings.title} title={t.settings.title}>
          <img src={asset("img/nivi/avatar.webp")} alt="" width={40} height={40} />
          <span className="header__gear">
            <Icon name="settings" size={14} />
          </span>
        </Link>
      </div>
    </header>
  );
}
