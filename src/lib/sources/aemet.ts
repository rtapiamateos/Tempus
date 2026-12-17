import type { DayPoint, ForecastQuery, HourPoint, SourceForecast } from "./types";
import { fromAemet } from "@/lib/weather/kinds";
import { toDaily } from "@/lib/forecast/aggregate";
import { zonedToEpoch } from "@/lib/time";
import { fetchRaw, HttpError } from "./http";

/**
 * AEMET OpenData. Necesita una clave gratuita (https://opendata.aemet.es/centrodedescargas/altaUsuario).
 * Cada petición devuelve primero un JSON con la URL "datos"; los datos van en ISO-8859-15.
 * Sólo da pronóstico por municipio, así que buscamos el municipio más cercano al punto.
 */
const API = "https://opendata.aemet.es/opendata/api";

async function aemetGet<T>(path: string, key: string, signal?: AbortSignal): Promise<T> {
  const res = await fetchRaw(`${API}${path}${path.includes("?") ? "&" : "?"}api_key=${encodeURIComponent(key)}`, signal);
  const meta = (await res.json()) as { estado?: number; datos?: string; descripcion?: string } | T;
  if (Array.isArray(meta)) return meta as T;
  const m = meta as { estado?: number; datos?: string; descripcion?: string };
  if (m.estado && m.estado !== 200) throw new HttpError(m.estado, m.descripcion ?? "AEMET error");
  if (!m.datos) throw new Error("AEMET: respuesta sin datos");
  const raw = await fetchRaw(m.datos, signal);
  const text = new TextDecoder("iso-8859-15").decode(await raw.arrayBuffer());
  return JSON.parse(text) as T;
}

// --------------------------------------------------------------------------- municipios

type Municipio = [id: string, lat: number, lon: number, nombre: string];
const MUNI_CACHE_KEY = "tempus:aemet-municipios:v1";

async function loadMunicipios(key: string, signal?: AbortSignal): Promise<Municipio[]> {
  const cached = localStorage.getItem(MUNI_CACHE_KEY);
  if (cached) return JSON.parse(cached) as Municipio[];
  const list = await aemetGet<{ id: string; nombre: string; latitud_dec: string; longitud_dec: string }[]>(
    "/maestro/municipios",
    key,
    signal,
  );
  const compact: Municipio[] = list.map((m) => [
    m.id.replace(/^id/, ""),
    parseFloat(m.latitud_dec),
    parseFloat(m.longitud_dec),
    m.nombre,
  ]);
  try {
    localStorage.setItem(MUNI_CACHE_KEY, JSON.stringify(compact));
  } catch {
    /* almacenamiento lleno: seguimos sin caché */
  }
  return compact;
}

export function nearestMunicipio(list: Municipio[], lat: number, lon: number): Municipio | null {
  let best: Municipio | null = null;
  let bestD = Infinity;
  const k = Math.cos((lat * Math.PI) / 180);
  for (const m of list) {
    const d = (m[1] - lat) ** 2 + ((m[2] - lon) * k) ** 2;
    if (d < bestD) {
      bestD = d;
      best = m;
    }
  }
  // ~0.25° ≈ 25 km: más lejos ya no tiene sentido (fuera de España).
  return bestD < 0.25 ** 2 ? best : null;
}

// --------------------------------------------------------------------------- parseo

const DIRS: Record<string, number> = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SO: 225, O: 270, NO: 315 };
const num = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  if (v === "Ip") return 0.05; // precipitación inapreciable
  const n = parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
};

interface ValPeriodo {
  value: string;
  periodo?: string;
  descripcion?: string;
}
interface HorariaDia {
  fecha: string;
  estadoCielo: ValPeriodo[];
  precipitacion: ValPeriodo[];
  probPrecipitacion: ValPeriodo[];
  nieve?: ValPeriodo[];
  temperatura: ValPeriodo[];
  sensTermica?: ValPeriodo[];
  humedadRelativa?: ValPeriodo[];
  vientoAndRachaMax?: ({ direccion: string[]; velocidad: string[]; periodo: string } | ValPeriodo)[];
}
interface DiariaDia {
  fecha: string;
  probPrecipitacion: ValPeriodo[];
  estadoCielo: ValPeriodo[];
  viento: { direccion: string; velocidad: number; periodo?: string }[];
  rachaMax: ValPeriodo[];
  temperatura: { maxima: number; minima: number };
}

const byPeriod = (list: ValPeriodo[] | undefined) => new Map((list ?? []).map((v) => [v.periodo ?? "", v.value]));

/** Probabilidad de precipitación: AEMET la da por tramos de 6 h ("0814"). */
function popForHour(list: ValPeriodo[], hour: number): number | null {
  for (const p of list) {
    if (!p.periodo || p.periodo.length !== 4) continue;
    const from = parseInt(p.periodo.slice(0, 2), 10);
    let to = parseInt(p.periodo.slice(2), 10);
    if (to <= from) to += 24;
    if (hour >= from && hour < to) return num(p.value);
  }
  return null;
}

export function parseHoraria(dias: HorariaDia[], timeZone: string): HourPoint[] {
  const points: HourPoint[] = [];
  for (const dia of dias) {
    const date = dia.fecha.slice(0, 10);
    const temp = byPeriod(dia.temperatura);
    const sky = byPeriod(dia.estadoCielo);
    const prec = byPeriod(dia.precipitacion);
    const snow = byPeriod(dia.nieve);
    const feels = byPeriod(dia.sensTermica);
    const hum = byPeriod(dia.humedadRelativa);
    const wind = new Map<string, { dir: number | null; speed: number | null }>();
    const gust = new Map<string, number | null>();
    for (const w of dia.vientoAndRachaMax ?? []) {
      if ("direccion" in w) wind.set(w.periodo, { dir: DIRS[w.direccion[0]] ?? null, speed: num(w.velocidad[0]) });
      else gust.set(w.periodo ?? "", num(w.value));
    }
    for (const [periodo, value] of temp) {
      const hour = parseInt(periodo, 10);
      if (Number.isNaN(hour)) continue;
      const rain = num(prec.get(periodo)) ?? 0;
      const snowMm = num(snow.get(periodo)) ?? 0;
      points.push({
        t: zonedToEpoch(date, hour, timeZone),
        span: 1,
        temp: num(value),
        feelsLike: num(feels.get(periodo)),
        precip: rain + snowMm,
        pop: popForHour(dia.probPrecipitacion, hour),
        snowfall: snowMm ? snowMm / 10 : 0,
        wind: wind.get(periodo)?.speed ?? null,
        gust: gust.get(periodo) ?? null,
        windDir: wind.get(periodo)?.dir ?? null,
        humidity: num(hum.get(periodo)),
        kind: fromAemet(sky.get(periodo)),
      });
    }
  }
  return points.sort((a, b) => a.t - b.t);
}

export function parseDiaria(dias: DiariaDia[]): DayPoint[] {
  return dias.map((dia) => {
    // Preferimos el tramo de día completo ("00-24"); si no, el de mañana/tarde con más probabilidad.
    const pops = dia.probPrecipitacion.map((p) => num(p.value)).filter((v): v is number => v != null);
    const full = dia.estadoCielo.find((e) => !e.periodo || e.periodo === "00-24") ?? dia.estadoCielo.find((e) => e.value);
    const w = dia.viento.find((v) => !v.periodo || v.periodo === "00-24") ?? dia.viento[0];
    const gusts = dia.rachaMax.map((r) => num(r.value)).filter((v): v is number => v != null);
    return {
      date: dia.fecha.slice(0, 10),
      tMax: num(dia.temperatura.maxima),
      tMin: num(dia.temperatura.minima),
      precip: null, // la predicción diaria de AEMET no da cantidad
      pop: pops.length ? Math.max(...pops) : null,
      windMax: w ? num(w.velocidad) : null,
      gustMax: gusts.length ? Math.max(...gusts) : null,
      windDir: w ? (DIRS[w.direccion] ?? null) : null,
      kind: fromAemet(full?.value),
    };
  });
}

export async function fetchAemet(q: ForecastQuery, key: string, signal?: AbortSignal): Promise<SourceForecast> {
  const munis = await loadMunicipios(key, signal);
  const muni = nearestMunicipio(munis, q.lat, q.lon);
  if (!muni) throw new Error("out-of-range");
  const [horaria, diaria] = await Promise.all([
    aemetGet<{ prediccion: { dia: HorariaDia[] } }[]>(`/prediccion/especifica/municipio/horaria/${muni[0]}`, key, signal),
    aemetGet<{ prediccion: { dia: DiariaDia[] } }[]>(`/prediccion/especifica/municipio/diaria/${muni[0]}`, key, signal),
  ]);
  const hourly = parseHoraria(horaria[0].prediccion.dia, q.timezone);
  const fromHours = toDaily(hourly, q.timezone);
  const covered = new Set(fromHours.map((d) => d.date));
  const daily = [...fromHours, ...parseDiaria(diaria[0].prediccion.dia).filter((d) => !covered.has(d.date))].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  return { source: "aemet", hourly, daily };
}
