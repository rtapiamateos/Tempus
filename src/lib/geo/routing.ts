import { useMemo } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { create } from "zustand";
import { placeById, type Place, type Zone } from "./places";

/** URL de un lugar. Los curados van por id; el resto lleva sus datos en la query. */
export function placePath(p: Place, extra?: Record<string, string>): string {
  const q = new URLSearchParams(extra);
  if (!placeById(p.id)) {
    q.set("lat", p.lat.toFixed(4));
    q.set("lon", p.lon.toFixed(4));
    q.set("name", p.name);
    q.set("elev", String(p.elevation));
    q.set("tz", p.timezone);
    q.set("ls", p.landscape);
    if (p.region) q.set("region", p.region);
    if (p.kind !== "town") q.set("kind", p.kind);
  }
  const qs = q.toString();
  return `/place/${encodeURIComponent(p.id)}${qs ? `?${qs}` : ""}`;
}

export const zonePath = (z: Zone) => `/zone/${z.id}`;

export function usePlaceFromRoute(): Place | undefined {
  const { id = "" } = useParams();
  const [sp] = useSearchParams();
  return useMemo(() => {
    const curated = placeById(id);
    if (curated) return curated;
    const lat = parseFloat(sp.get("lat") ?? "");
    const lon = parseFloat(sp.get("lon") ?? "");
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return undefined;
    return {
      id,
      name: sp.get("name") ?? `${lat.toFixed(3)}, ${lon.toFixed(3)}`,
      lat,
      lon,
      elevation: parseInt(sp.get("elev") ?? "0", 10) || 0,
      timezone: sp.get("tz") ?? "Europe/Madrid",
      landscape: (sp.get("ls") as Place["landscape"]) ?? "plains",
      region: sp.get("region") ?? undefined,
      kind: (sp.get("kind") as Place["kind"]) ?? "town",
    };
  }, [id, sp]);
}

/** Estado compartido entre el panel y el mapa (no se guarda). */
interface MapFocus {
  place?: Place;
  zone?: Zone;
  /** Cambia en cada petición de centrar, para que el mapa reaccione aunque sea el mismo sitio. */
  nonce: number;
  focusPlace: (p: Place | undefined) => void;
  focusZone: (z: Zone | undefined) => void;
}

export const useMapFocus = create<MapFocus>((set) => ({
  nonce: 0,
  focusPlace: (place) => set((s) => ({ place, zone: place ? s.zone : undefined, nonce: s.nonce + 1 })),
  focusZone: (zone) => set((s) => ({ zone, place: undefined, nonce: s.nonce + 1 })),
}));
