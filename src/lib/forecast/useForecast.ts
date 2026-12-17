import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { Place } from "@/lib/geo/places";
import type { ExtrasDay, SourceForecast, SourceId, SourceResult } from "@/lib/sources/types";
import { activeSources, useSettings } from "@/lib/store";
import { fetchAllSources } from "./fetchAll";
import { fetchMountainExtras } from "@/lib/sources/openMeteo";
import { buildDailyConsensus, type ConsensusDay } from "./consensus";
import { addDays, dayKey } from "@/lib/time";
import { SOURCE_ORDER } from "@/lib/sources/registry";

/** Fuentes que no permiten pedir el pronóstico a otra altitud (dan el del municipio / punto). */
export const NO_ELEVATION: SourceId[] = ["aemet", "openweather"];

const STALE = 15 * 60_000;

interface Stored<T> {
  at: number;
  data: T;
}

function readStored<T>(key: string): Stored<T> | undefined {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Stored<T>) : undefined;
  } catch {
    return undefined;
  }
}

function writeStored<T>(key: string, data: T) {
  try {
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // Si el almacenamiento está lleno, borramos pronósticos viejos y seguimos.
    Object.keys(localStorage)
      .filter((k) => k.startsWith("tempus:fc:"))
      .forEach((k) => localStorage.removeItem(k));
  }
}

export interface ForecastView {
  results: SourceResult[];
  forecasts: SourceForecast[];
  days: ConsensusDay[];
  /** Momento de los datos mostrados (si vienen de la caché sin conexión, es antiguo). */
  fetchedAt: number;
  fromCache: boolean;
}

export function useForecast(place: Place | undefined, elevation?: number) {
  const enabled = useSettings((s) => s.enabled);
  const keys = useSettings((s) => s.keys);
  const summitMode = elevation != null && place != null && elevation !== place.elevation;
  const sources = activeSources({ enabled, keys }).filter((s) => !(summitMode && NO_ELEVATION.includes(s)));
  const storeKey = place ? `tempus:fc:${place.id}:${elevation ?? place.elevation}:${sources.join(",")}` : "";

  const query = useQuery({
    queryKey: ["forecast", place?.lat, place?.lon, elevation ?? place?.elevation, sources.join(","), keys.aemet, keys.openweather],
    enabled: !!place,
    staleTime: STALE,
    queryFn: async ({ signal }) => {
      const results = await fetchAllSources(
        { lat: place!.lat, lon: place!.lon, elevation: elevation ?? place!.elevation, timezone: place!.timezone },
        sources,
        keys,
        signal,
      );
      if (results.some((r) => r.ok)) {
        writeStored(storeKey, results);
        return { results, at: Date.now(), fromCache: false };
      }
      // Sin ninguna fuente: probablemente sin conexión. Usamos lo último guardado.
      const stored = readStored<SourceResult[]>(storeKey);
      if (stored) return { results: stored.data, at: stored.at, fromCache: true };
      throw new Error(results[0]?.ok === false ? results[0].error : "no-data");
    },
  });

  const view = useMemo<ForecastView | undefined>(() => {
    if (!query.data || !place) return undefined;
    const results = [...query.data.results].sort((a, b) => SOURCE_ORDER.indexOf(a.source) - SOURCE_ORDER.indexOf(b.source));
    const forecasts = results.filter((r): r is Extract<SourceResult, { ok: true }> => r.ok).map((r) => r.data);
    const today = dayKey(Date.now(), place.timezone);
    const dates = Array.from({ length: 7 }, (_, i) => addDays(today, i));
    return {
      results,
      forecasts,
      days: buildDailyConsensus(forecasts, dates),
      fetchedAt: query.data.at,
      fromCache: query.data.fromCache,
    };
  }, [query.data, place]);

  return { ...query, view, sources, summitMode };
}

export function useMountainExtras(place: Place | undefined, elevation?: number) {
  return useQuery({
    queryKey: ["extras", place?.lat, place?.lon, elevation ?? place?.elevation],
    enabled: !!place,
    staleTime: STALE,
    queryFn: ({ signal }): Promise<{ elevation: number; days: ExtrasDay[] }> =>
      fetchMountainExtras(
        { lat: place!.lat, lon: place!.lon, elevation: elevation ?? place!.elevation, timezone: place!.timezone },
        signal,
      ),
  });
}
