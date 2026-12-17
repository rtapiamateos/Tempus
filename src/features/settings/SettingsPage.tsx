import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/i18n";
import { useSettings } from "@/lib/store";
import { SOURCE_ORDER, SOURCES } from "@/lib/sources/registry";
import { asset } from "@/lib/format";
import { Icon } from "@/components/icons";
import { SourcePill } from "@/components/sources";
import "./SettingsPage.css";

const KEY_LINKS = {
  aemet: "https://opendata.aemet.es/centrodedescargas/altaUsuario",
  openweather: "https://home.openweathermap.org/users/sign_up",
};

export const REPO_URL = "https://github.com/rtapiamateos/Tempus";

function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="srow">
      <span>{label}</span>
      <div className="segmented" role="group" aria-label={label}>
        {options.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { t } = useI18n();
  const s = useSettings();
  const qc = useQueryClient();
  const [cleared, setCleared] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const clearCache = async () => {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("tempus:fc:") || k.startsWith("tempus:aemet"))
      .forEach((k) => localStorage.removeItem(k));
    qc.clear();
    if ("caches" in window) {
      for (const name of await caches.keys()) if (name === "forecasts" || name === "map-tiles") await caches.delete(name);
    }
    setCleared(true);
  };

  return (
    <div className="settings stack">
      <h1 className="settings__title">{t.settings.title}</h1>

      <section className="card stack">
        <Seg label={t.settings.language} value={s.lang} options={[["es", "Español"], ["en", "English"]]} onChange={(v) => s.set("lang", v)} />
        <Seg
          label={t.settings.theme}
          value={s.theme}
          options={[["light", t.settings.light], ["dark", t.settings.dark], ["system", t.settings.system]]}
          onChange={(v) => s.set("theme", v)}
        />
        <div className="srow">
          <span>{t.settings.units}</span>
          <div className="row" style={{ gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
            <div className="segmented" role="group" aria-label="°C / °F">
              {(["c", "f"] as const).map((u) => (
                <button key={u} type="button" aria-pressed={s.tempUnit === u} onClick={() => s.set("tempUnit", u)}>
                  °{u.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="segmented" role="group" aria-label="km/h / m/s">
              {(["kmh", "ms"] as const).map((u) => (
                <button key={u} type="button" aria-pressed={s.windUnit === u} onClick={() => s.set("windUnit", u)}>
                  {u === "kmh" ? "km/h" : "m/s"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="card stack">
        <div>
          <h2 className="card-title" style={{ marginBottom: 4 }}>
            {t.settings.sources}
          </h2>
          <p className="faint">{t.settings.sourcesHint}</p>
        </div>
        <ul className="slist">
          {SOURCE_ORDER.map((id) => {
            const meta = SOURCES[id];
            const missingKey = meta.needsKey && !s.keys[id as "aemet" | "openweather"];
            return (
              <li key={id} className="slist__item">
                {meta.badge ? <img src={asset(meta.badge)} alt="" className="slist__badge" /> : <span className="slist__badge" />}
                <div className="slist__text">
                  <SourcePill id={id} small />
                  <span className="faint">
                    {t.settings.kinds[meta.kindKey]}
                    {missingKey && ` · ${t.settings.needsKey}`}
                  </span>
                </div>
                <label className="switch">
                  <input type="checkbox" checked={s.enabled[id]} onChange={() => s.toggleSource(id)} />
                  <span aria-hidden="true" />
                  <span className="visually-hidden">{meta.name}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card stack">
        <div>
          <h2 className="card-title" style={{ marginBottom: 4 }}>
            {t.settings.keys}
          </h2>
          <p className="faint">{t.settings.keysHint}</p>
        </div>
        {(["aemet", "openweather"] as const).map((id) => (
          <div key={id} className="keyfield">
            <label htmlFor={`key-${id}`} className="row" style={{ justifyContent: "space-between" }}>
              <strong>{SOURCES[id].name}</strong>
              <a href={KEY_LINKS[id]} target="_blank" rel="noreferrer" className="faint row" style={{ gap: 4 }}>
                {t.settings.getKey} <Icon name="external" size={13} />
              </a>
            </label>
            <input
              id={`key-${id}`}
              type={showKey ? "text" : "password"}
              value={s.keys[id]}
              onChange={(e) => s.setKey(id, e.target.value)}
              placeholder={`API key ${SOURCES[id].name}…`}
              autoComplete="off"
              spellCheck={false}
            />
          </div>
        ))}
        <label className="row faint" style={{ gap: 6 }}>
          <input type="checkbox" checked={showKey} onChange={(e) => setShowKey(e.target.checked)} /> {t.settings.showKeys}
        </label>
      </section>

      <section className="card stack">
        <h2 className="card-title" style={{ marginBottom: 0 }}>
          {t.settings.offline}
        </h2>
        <p className="faint">{t.settings.lastUpdate}</p>
        <div className="row">
          <button className="btn" onClick={clearCache}>
            <Icon name="trash" size={16} /> {t.settings.clearCache}
          </button>
          {cleared && (
            <span className="faint row" role="status" style={{ gap: 4 }}>
              <Icon name="check" size={16} /> {t.settings.cleared}
            </span>
          )}
        </div>
      </section>

      <section className="card stack">
        <h2 className="card-title" style={{ marginBottom: 0 }}>
          {t.settings.about}
        </h2>
        <p className="muted">{t.settings.aboutText}</p>
        <p className="faint">
          Open-Meteo (CC BY 4.0) · MET Norway (CC BY 4.0) · AEMET · OpenWeather · ECMWF · Météo-France · DWD · NOAA · OpenStreetMap
        </p>
        <a href={REPO_URL} className="btn" target="_blank" rel="noreferrer">
          <Icon name="github" size={18} /> {t.settings.github}
        </a>
      </section>
    </div>
  );
}
