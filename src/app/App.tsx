import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useSettings } from "@/lib/store";
import { useI18n } from "@/i18n";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { BottomNav } from "./BottomNav";
import { HomePage } from "@/features/home/HomePage";
import { PlacePage } from "@/features/place/PlacePage";
import { ZonePage } from "@/features/zone/ZonePage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { NotFoundPage } from "@/features/home/NotFoundPage";
import { ChatDock } from "@/features/chat/ChatDock";
import "./App.css";

// MapLibre pesa ~800 KB: lo cargamos aparte para que la primera pantalla salga rápido.
const MapView = lazy(() => import("@/features/map/MapView"));

function useThemeAndLang() {
  const theme = useSettings((s) => s.theme);
  const lang = useSettings((s) => s.lang);
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");
  useEffect(() => {
    const resolved = theme === "system" ? (prefersDark ? "dark" : "light") : theme;
    document.documentElement.dataset.theme = resolved;
  }, [theme, prefersDark]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
}

export function App() {
  useThemeAndLang();
  const { t } = useI18n();
  const desktop = useMediaQuery("(min-width: 1024px)");

  const map = (
    <Suspense fallback={<div className="map-loading skeleton" />}>
      <MapView />
    </Suspense>
  );

  return (
    <div className={`app ${desktop ? "app--desktop" : "app--mobile"}`}>
      <a className="skip-link" href="#main">
        {t.app.skip}
      </a>
      <Header />
      <div className="app__body">
        {desktop && (
          <aside className="app__sidebar" aria-label={t.search.zones}>
            <Sidebar />
          </aside>
        )}
        {desktop && <section className="app__map">{map}</section>}
        <main className="app__panel" id="main" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<HomePage desktop={desktop} />} />
            <Route path="/place/:id" element={<PlacePage />} />
            <Route path="/zone/:id" element={<ZonePage />} />
            <Route path="/map" element={desktop ? <Navigate to="/" replace /> : <div className="app__fullmap">{map}</div>} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
      {!desktop && <BottomNav />}
      <ChatDock desktop={desktop} />
    </div>
  );
}
