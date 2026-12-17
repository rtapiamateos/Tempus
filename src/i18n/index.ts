import { useCallback } from "react";
import { useSettings, type Lang } from "@/lib/store";
import { es, type Dict } from "./es";
import { en } from "./en";

const DICTS: Record<Lang, Dict> = { es, en };

export const LOCALES: Record<Lang, string> = { es: "es-ES", en: "en-GB" };

/** Sustituye {variables} en un texto. */
export function fmt(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}

export function getDict(lang: Lang): Dict {
  return DICTS[lang];
}

export function useI18n() {
  const lang = useSettings((s) => s.lang);
  const t = DICTS[lang];
  const f = useCallback((text: string, vars?: Record<string, string | number>) => fmt(text, vars), []);
  return { t, f, lang, locale: LOCALES[lang] };
}
