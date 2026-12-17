import { norm, searchLocal, type LocalMatch } from "@/lib/geo/places";
import { addDays, weekday } from "@/lib/time";

/**
 * Intérprete de preguntas en español e inglés, sin IA externa:
 * reconoce el lugar, el día y el tema (lluvia, nieve, viento, temperatura).
 */
export type Topic = "general" | "rain" | "snow" | "wind" | "temp";

export type When =
  | { type: "day"; date: string }
  | { type: "range"; dates: string[]; label: "weekend" | "week" };

export interface ParsedQuestion {
  /** Texto del lugar tal como lo extraemos (para geocodificar si no es un lugar conocido). */
  placeText: string | null;
  local: LocalMatch | null;
  when: When;
  topic: Topic;
}

const WEEKDAYS: Record<string, number> = {
  domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6,
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6,
  dom: 0, lun: 1, mar: 2, mie: 3, jue: 4, vie: 5, sab: 6,
  sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6,
};

const TOPIC_PATTERNS: [Topic, RegExp][] = [
  ["snow", /\b(nev\w*|niev\w*|snow\w*|ventisca|blizzard|esqui\w*|ski\w*)\b/],
  ["rain", /\b(llov\w*|lluvi\w*|rain\w*|paraguas|umbrella|chubasco\w*|showers?|tormenta\w*|storm\w*|mojar\w*|wet)\b/],
  ["wind", /\b(viento\w*|sopl\w*|racha\w*|wind\w*|gust\w*|ventoso)\b/],
  ["temp", /\b(frio|calor|temperatura\w*|grados|cold|hot|warm|temperature\w*|helad\w*|frost)\b/],
];

const STOPWORDS = new Set(
  (
    "que tiempo hara hace hacer va a al el la los las lo del de en para por como y me dime sabes hay habra mucho poco con sin " +
    "tengo ir subir voy vamos vas quiero puedo se sera estara manana hoy pasado esta este estos proximo proxima proximos dias dia semana fin finde " +
    "prevision pronostico tal cual mas menos muy algo " +
    "what whats weather will it be is the in at on for how about forecast tomorrow today this next week weekend day days of to go going any " +
    "there does do can i we morning afternoon tarde noche night"
  ).split(" "),
);

function detectTopic(text: string): Topic {
  for (const [topic, re] of TOPIC_PATTERNS) if (re.test(text)) return topic;
  return "general";
}

function detectWhen(text: string, today: string): When {
  if (/\b(pasado manana|day after tomorrow)\b/.test(text)) return { type: "day", date: addDays(today, 2) };
  // "mañana" es "tomorrow" salvo en "por la mañana" / "esta mañana".
  if (/\btomorrow\b/.test(text) || (/\bmanana\b/.test(text) && !/\b(la|esta) manana\b/.test(text)))
    return { type: "day", date: addDays(today, 1) };
  if (/\b(hoy|today|tonight|esta noche|esta tarde)\b/.test(text)) return { type: "day", date: today };
  if (/\b(fin de semana|finde|weekend)\b/.test(text)) {
    const wd = weekday(today);
    const toSat = wd === 0 ? -1 : (6 - wd + 7) % 7;
    const sat = addDays(today, toSat);
    const dates = [sat, addDays(sat, 1)].filter((d) => d >= today);
    return { type: "range", dates, label: "weekend" };
  }
  if (/\b(semana|week|proximos dias|next days)\b/.test(text))
    return { type: "range", dates: Array.from({ length: 7 }, (_, i) => addDays(today, i)), label: "week" };
  for (const word of text.split(" ")) {
    if (word in WEEKDAYS) {
      const target = WEEKDAYS[word];
      const diff = (target - weekday(today) + 7) % 7;
      return { type: "day", date: addDays(today, diff) };
    }
  }
  return { type: "day", date: today };
}

/** Busca el lugar conocido con el n-grama más largo que aparezca en la frase. */
function detectLocal(words: string[]): LocalMatch | null {
  for (let n = Math.min(4, words.length); n >= 1; n--) {
    for (let i = 0; i + n <= words.length; i++) {
      const gram = words.slice(i, i + n).join(" ");
      if (n === 1 && (gram.length < 4 || STOPWORDS.has(gram))) continue;
      const best = searchLocal(gram).find((m) => m.score >= 80);
      if (best) return best;
    }
  }
  return null;
}

function extractPlaceText(text: string): string | null {
  // Lo que va detrás de "en/in/at/para/sobre" suele ser el lugar.
  const m = text.match(/\b(?:en|in|at|para|sobre|on|de)\s+(.+)$/);
  const candidate = m ? m[1] : text;
  const words = candidate
    .split(" ")
    .filter((w) => w && !STOPWORDS.has(w) && !(w in WEEKDAYS) && !TOPIC_PATTERNS.some(([, re]) => re.test(w)));
  const out = words.join(" ").trim();
  return out.length >= 2 ? out : null;
}

export function parseQuestion(raw: string, today: string): ParsedQuestion {
  const text = norm(raw);
  const words = text.split(" ").filter(Boolean);
  const local = detectLocal(words);
  return {
    local,
    placeText: local ? null : extractPlaceText(text),
    when: detectWhen(text, today),
    topic: detectTopic(text),
  };
}
