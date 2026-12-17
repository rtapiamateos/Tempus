import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/i18n";
import { searchLocal, type Place, type Zone } from "@/lib/geo/places";
import { geocode } from "@/lib/geo/geocode";
import { placePath, zonePath } from "@/lib/geo/routing";
import { useSettings } from "@/lib/store";
import { Icon } from "@/components/icons";
import "./SearchBox.css";

type Option = { key: string; kind: "zone"; zone: Zone } | { key: string; kind: "place"; place: Place };

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

export function SearchBox({ autoFocus, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const { t, f, lang } = useI18n();
  const navigate = useNavigate();
  const pushRecent = useSettings((s) => s.pushRecent);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const query = useDebounced(text.trim(), 300);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const local = useMemo(() => searchLocal(text).slice(0, 5), [text]);
  const remote = useQuery({
    queryKey: ["geocode", query, lang],
    enabled: query.length >= 2,
    staleTime: Infinity,
    queryFn: ({ signal }) => geocode(query, lang, signal),
  });

  const options: Option[] = useMemo(() => {
    const out: Option[] = local.map((m) =>
      m.type === "zone" ? { key: `z-${m.zone.id}`, kind: "zone", zone: m.zone } : { key: `p-${m.place.id}`, kind: "place", place: m.place },
    );
    const near = (a: Place, b: Place) => Math.abs(a.lat - b.lat) < 0.02 && Math.abs(a.lon - b.lon) < 0.02;
    for (const p of remote.data ?? []) {
      if (out.some((o) => o.kind === "place" && near(o.place, p))) continue;
      out.push({ key: p.id, kind: "place", place: p });
    }
    return out.slice(0, 8);
  }, [local, remote.data]);

  const choose = (o: Option) => {
    setText("");
    setOpen(false);
    if (o.kind === "zone") navigate(zonePath(o.zone));
    else {
      pushRecent(o.place);
      navigate(placePath(o.place));
    }
    onDone?.();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!open || !options.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + options.length) % options.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(options[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const showList = open && text.trim().length > 0;

  return (
    <div className="search" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <label className="search__field">
        <Icon name="search" size={18} />
        <span className="visually-hidden">{t.search.placeholder}</span>
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && options[active] ? `${listId}-${active}` : undefined}
          placeholder={t.search.placeholder}
          value={text}
          autoFocus={autoFocus}
          autoComplete="off"
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
        />
        {remote.isFetching && <span className="spinner" aria-label={t.search.searching} />}
      </label>
      {showList && (
        <ul className="search__list" id={listId} role="listbox">
          {options.map((o, i) => (
            <li
              key={o.key}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className="search__opt"
              tabIndex={-1}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(o)}
            >
              <span className="search__ico">
                <Icon name={o.kind === "zone" ? "hash" : "pin"} size={16} />
              </span>
              {o.kind === "zone" ? (
                <span>
                  <strong>{lang === "es" ? o.zone.name : o.zone.nameEn}</strong>
                  <span className="faint"> · {t.search.zones}</span>
                </span>
              ) : (
                <span>
                  <strong>{o.place.name}</strong>
                  <span className="faint">
                    {" "}
                    · {[o.place.region, o.place.elevation ? `${o.place.elevation} m` : null].filter(Boolean).join(" · ")}
                  </span>
                </span>
              )}
            </li>
          ))}
          {!options.length && !remote.isFetching && query.length >= 2 && (
            <li className="search__empty">{f(t.search.noResults, { q: text })}</li>
          )}
          {!options.length && remote.isFetching && <li className="search__empty">{t.search.searching}</li>}
        </ul>
      )}
    </div>
  );
}
