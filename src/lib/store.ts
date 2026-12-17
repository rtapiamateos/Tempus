import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SourceId } from "@/lib/sources/types";
import type { Place } from "@/lib/geo/places";

export type Lang = "es" | "en";
export type Theme = "light" | "dark" | "system";
export type TempUnit = "c" | "f";
export type WindUnit = "kmh" | "ms";
export type Basemap = "topo" | "classic";
export type MapLayer = "none" | "temperature" | "precipitation" | "wind" | "snow";

interface Settings {
  lang: Lang;
  theme: Theme;
  tempUnit: TempUnit;
  windUnit: WindUnit;
  enabled: Record<SourceId, boolean>;
  /** Claves de API opcionales. Se guardan sólo en este navegador. */
  keys: { aemet: string; openweather: string };
  favorites: Place[];
  recent: Place[];
  basemap: Basemap;
  layer: MapLayer;
  set: <K extends keyof Omit<Settings, "set" | "toggleFavorite" | "pushRecent" | "toggleSource" | "setKey">>(
    key: K,
    value: Settings[K],
  ) => void;
  toggleSource: (id: SourceId) => void;
  setKey: (id: "aemet" | "openweather", value: string) => void;
  toggleFavorite: (place: Place) => void;
  pushRecent: (place: Place) => void;
}

const browserLang: Lang = typeof navigator !== "undefined" && navigator.language?.startsWith("es") ? "es" : "en";

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      lang: browserLang,
      theme: "system",
      tempUnit: "c",
      windUnit: "kmh",
      enabled: { aemet: true, yr: true, openweather: true, ecmwf: true, arome: true, icon: true, gfs: true },
      keys: { aemet: "", openweather: "" },
      favorites: [],
      recent: [],
      basemap: "topo",
      layer: "none",
      set: (key, value) => set({ [key]: value } as Partial<Settings>),
      toggleSource: (id) => set((s) => ({ enabled: { ...s.enabled, [id]: !s.enabled[id] } })),
      setKey: (id, value) => set((s) => ({ keys: { ...s.keys, [id]: value.trim() } })),
      toggleFavorite: (place) =>
        set((s) => ({
          favorites: s.favorites.some((f) => f.id === place.id)
            ? s.favorites.filter((f) => f.id !== place.id)
            : [...s.favorites, place],
        })),
      pushRecent: (place) => set((s) => ({ recent: [place, ...s.recent.filter((r) => r.id !== place.id)].slice(0, 6) })),
    }),
    { name: "tempus:settings", version: 1 },
  ),
);

/** Fuentes activas que se pueden consultar (las que necesitan clave, sólo si la hay). */
export function activeSources(s: Pick<Settings, "enabled" | "keys">): SourceId[] {
  return (Object.keys(s.enabled) as SourceId[]).filter((id) => {
    if (!s.enabled[id]) return false;
    if (id === "aemet") return !!s.keys.aemet;
    if (id === "openweather") return !!s.keys.openweather;
    return true;
  });
}
