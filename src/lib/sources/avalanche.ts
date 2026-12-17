import { useQuery } from "@tanstack/react-query";
import { fetchRaw, HttpError } from "./http";

/**
 * Boletín de peligro de aludes de AEMET (sólo en temporada, aprox. diciembre–mayo).
 * Es un texto libre: intentamos extraer el nivel de la escala europea (1–5).
 */
export const AVALANCHE_AREAS = {
  "pirineo-catalan": "0",
  "pirineo-navarro-aragones": "1",
} as const;

export const AVALANCHE_PAGE = "https://www.aemet.es/es/eltiempo/prediccion/montana/boletin_peligro_aludes";

const LEVEL_WORDS: [RegExp, number][] = [
  [/muy\s+fuerte/i, 5],
  [/\bfuerte\b/i, 4],
  [/\bnotable\b/i, 3],
  [/\blimitado\b/i, 2],
  [/\bd[ée]bil\b/i, 1],
];

export function parseAvalancheLevel(text: string): number | null {
  // Formatos habituales: "PELIGRO ... 3 (NOTABLE)", "nivel 3", "NOTABLE (3)".
  const num = text.match(/\b([1-5])\s*\((?:muy\s+)?(?:d[ée]bil|limitado|notable|fuerte)\)/i) ?? text.match(/\bnivel\s+([1-5])\b/i);
  if (num) return parseInt(num[1], 10);
  const idx = text.search(/peligro/i);
  const scope = idx >= 0 ? text.slice(idx, idx + 400) : text;
  for (const [re, lvl] of LEVEL_WORDS) if (re.test(scope)) return lvl;
  return null;
}

export async function fetchAvalanche(area: keyof typeof AVALANCHE_AREAS, key: string, signal?: AbortSignal) {
  const res = await fetchRaw(
    `https://opendata.aemet.es/opendata/api/prediccion/especifica/nivologica/${AVALANCHE_AREAS[area]}?api_key=${encodeURIComponent(key)}`,
    signal,
  );
  const meta = (await res.json()) as { estado?: number; datos?: string; descripcion?: string };
  if (meta.estado && meta.estado !== 200) throw new HttpError(meta.estado, meta.descripcion ?? "AEMET");
  if (!meta.datos) throw new Error("sin datos");
  const raw = await fetchRaw(meta.datos, signal);
  const text = new TextDecoder("iso-8859-15").decode(await raw.arrayBuffer());
  return { text, level: parseAvalancheLevel(text) };
}

export function useAvalanche(area: keyof typeof AVALANCHE_AREAS | undefined, key: string) {
  return useQuery({
    queryKey: ["avalanche", area, key],
    enabled: !!area && !!key,
    staleTime: 3 * 3600_000,
    retry: false,
    queryFn: ({ signal }) => fetchAvalanche(area!, key, signal),
  });
}
