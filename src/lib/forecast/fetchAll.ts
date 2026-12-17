import type { ForecastQuery, SourceForecast, SourceId, SourceResult } from "@/lib/sources/types";
import { fetchOpenMeteoModels, OPEN_METEO_MODELS } from "@/lib/sources/openMeteo";
import { fetchYr } from "@/lib/sources/metno";
import { fetchAemet } from "@/lib/sources/aemet";
import { fetchOpenWeather } from "@/lib/sources/openweather";
import { HttpError } from "@/lib/sources/http";

export interface Keys {
  aemet: string;
  openweather: string;
}

function toFailure(source: SourceId, err: unknown): SourceResult {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg === "out-of-range") return { source, ok: false, error: msg, reason: "out-of-range" };
  if (err instanceof HttpError && (err.status === 401 || err.status === 403)) return { source, ok: false, error: msg, reason: "no-key" };
  if (err instanceof TypeError || (err instanceof DOMException && err.name === "AbortError"))
    return { source, ok: false, error: msg, reason: "network" };
  return { source, ok: false, error: msg, reason: "unknown" };
}

/**
 * Pide todas las fuentes en paralelo. Una fuente que falla no tumba a las demás:
 * cada resultado llega por separado con ok / error.
 */
export async function fetchAllSources(
  q: ForecastQuery,
  sources: SourceId[],
  keys: Keys,
  signal?: AbortSignal,
): Promise<SourceResult[]> {
  const omSources = sources.filter((s) => OPEN_METEO_MODELS[s]);
  const tasks: Promise<SourceResult[]>[] = [];

  if (omSources.length) {
    tasks.push(
      fetchOpenMeteoModels(q, omSources, signal).then(
        (map) =>
          omSources.map((s): SourceResult => {
            const data = map.get(s);
            return data ? { source: s, ok: true, data } : { source: s, ok: false, error: "sin datos", reason: "out-of-range" };
          }),
        (err) => omSources.map((s) => toFailure(s, err)),
      ),
    );
  }

  const single = (source: SourceId, fn: () => Promise<SourceForecast>) =>
    tasks.push(fn().then((data): SourceResult[] => [{ source, ok: true, data }], (err) => [toFailure(source, err)]));

  if (sources.includes("yr")) single("yr", () => fetchYr(q, signal));
  if (sources.includes("aemet") && keys.aemet) single("aemet", () => fetchAemet(q, keys.aemet, signal));
  if (sources.includes("openweather") && keys.openweather) single("openweather", () => fetchOpenWeather(q, keys.openweather, signal));

  return (await Promise.all(tasks)).flat();
}
