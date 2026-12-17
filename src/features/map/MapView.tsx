import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useNavigate } from "react-router-dom";
import * as maplibregl from "maplibre-gl";
import type { StyleSpecification } from "maplibre-gl";
// El worker de MapLibre se empaqueta aparte; le decimos dónde está (en dev y en build).
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import { useI18n } from "@/i18n";
import { PLACES, type Place } from "@/lib/geo/places";
import { placePath, useMapFocus } from "@/lib/geo/routing";
import { placeFromCoords } from "@/lib/geo/geocode";
import { useSettings, type Basemap, type MapLayer } from "@/lib/store";
import { useQuickWeather, type QuickWeather } from "@/lib/forecast/quick";
import { asset, useUnits } from "@/lib/format";
import { iconFile } from "@/lib/weather/kinds";
import { Icon } from "@/components/icons";
import { colorFor, fetchGrid, type GridPoint } from "./layers";
import "./MapView.css";

maplibregl.setWorkerUrl(workerUrl);

const INITIAL: { center: [number, number]; zoom: number } = { center: [0.3, 42.45], zoom: 7.2 };

function styleFor(basemap: Basemap, dark: boolean): StyleSpecification {
  const tiles =
    basemap === "topo"
      ? ["a", "b", "c"].map((s) => `https://${s}.tile.opentopomap.org/{z}/{x}/{y}.png`)
      : ["a", "b", "c", "d"].map((s) => `https://${s}.basemaps.cartocdn.com/rastertiles/${dark ? "dark_all" : "voyager"}/{z}/{x}/{y}@2x.png`);
  const attribution =
    basemap === "topo"
      ? '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)'
      : '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · © <a href="https://carto.com/attributions">CARTO</a>';
  return {
    version: 8,
    sources: {
      base: { type: "raster", tiles, tileSize: 256, maxzoom: basemap === "topo" ? 17 : 19, attribution },
    },
    layers: [
      {
        id: "base",
        type: "raster",
        source: "base",
        // En modo oscuro atenuamos el topográfico (no existe versión nocturna).
        paint:
          basemap === "topo" && dark
            ? { "raster-brightness-max": 0.55, "raster-saturation": -0.35, "raster-contrast": 0.1 }
            : {},
      },
    ],
  };
}

/** Marcador con mini tarjeta (icono + temperatura), como en los mockups. */
function MarkerCard({ place, q, selected, temp }: { place: Place; q?: QuickWeather; selected: boolean; temp: (v: number | null) => string }) {
  if (place.kind === "summit" && !selected) {
    return (
      <span className="mk mk--summit">
        <img src={asset("img/markers/summit.webp")} alt="" />
        <span className="mk__label">
          {place.name}
          {q && <span className="num"> {temp(q.temp)}</span>}
        </span>
      </span>
    );
  }
  return (
    <span className={`mk mk--card ${selected ? "is-selected" : ""}`}>
      <span className="mk__name">{place.name}</span>
      {q ? (
        <span className="mk__wx">
          <img src={asset(`img/weather/${iconFile(q.kind, !q.isDay)}.webp`)} alt="" />
          <span className="num">{temp(q.temp)}</span>
        </span>
      ) : (
        <span className="mk__wx">…</span>
      )}
    </span>
  );
}

export default function MapView() {
  const { t, lang } = useI18n();
  const u = useUnits();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, { marker: maplibregl.Marker; root: Root }>>(new Map());
  const gridRef = useRef<maplibregl.Marker[]>([]);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const basemap = useSettings((s) => s.basemap);
  const layer = useSettings((s) => s.layer);
  const set = useSettings((s) => s.set);
  const { place: focusPlace, zone: focusZone, nonce } = useMapFocus();
  const [panelOpen, setPanelOpen] = useState(false);
  const [dark, setDark] = useState(document.documentElement.dataset.theme === "dark");
  const [gridLoading, setGridLoading] = useState(false);

  // Seguimos el tema (lo cambia App en <html data-theme>).
  useEffect(() => {
    const obs = new MutationObserver(() => setDark(document.documentElement.dataset.theme === "dark"));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  // Lugares a pintar: los de la zona enfocada (o todos) + el lugar seleccionado si no es curado.
  const shown = useMemo(() => {
    const base = focusZone ? PLACES.filter((p) => focusZone.placeIds.includes(p.id)) : PLACES;
    return focusPlace && !base.some((p) => p.id === focusPlace.id) ? [...base, focusPlace] : base;
  }, [focusZone, focusPlace]);
  const quick = useQuickWeather(shown);

  // Crear el mapa una vez.
  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleFor(basemap, dark),
      center: INITIAL.center,
      zoom: INITIAL.zoom,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");

    map.on("click", (e) => {
      const { lng, lat } = e.lngLat;
      popupRef.current?.remove();
      const el = document.createElement("div");
      el.className = "mpop";
      const title = document.createElement("p");
      title.textContent = `${lat.toFixed(3)}, ${lng.toFixed(3)}`;
      const btn = document.createElement("button");
      btn.className = "btn btn--primary";
      btn.textContent = t.map.open;
      btn.onclick = async () => {
        btn.disabled = true;
        const p = await placeFromCoords(lat, lng, t.map.pointHere);
        popupRef.current?.remove();
        navigate(placePath(p));
      };
      el.append(title, btn);
      popupRef.current = new maplibregl.Popup({ closeButton: true, offset: 8 }).setLngLat(e.lngLat).setDOMContent(el).addTo(map);
    });

    mapRef.current = map;
    const markers = markersRef.current;
    return () => {
      markers.forEach(({ root }) => setTimeout(() => root.unmount()));
      markers.clear();
      map.remove();
      mapRef.current = null;
    };
    // Sólo al montar; estilo y capas se actualizan en sus propios efectos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cambiar base o tema.
  useEffect(() => {
    mapRef.current?.setStyle(styleFor(basemap, dark));
  }, [basemap, dark]);

  // Marcadores de lugares.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const existing = markersRef.current;
    const ids = new Set(shown.map((p) => p.id));
    for (const [id, m] of existing) {
      if (!ids.has(id)) {
        m.marker.remove();
        setTimeout(() => m.root.unmount());
        existing.delete(id);
      }
    }
    for (const p of shown) {
      let entry = existing.get(p.id);
      if (!entry) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "mk-host";
        el.setAttribute("aria-label", p.name);
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          navigate(placePath(p));
        });
        const root = createRoot(el);
        const marker = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([p.lon, p.lat]).addTo(map);
        entry = { marker, root };
        existing.set(p.id, entry);
      }
      entry.root.render(<MarkerCard place={p} q={quick.data?.[p.id]} selected={focusPlace?.id === p.id} temp={(v) => u.temp(v)} />);
      entry.marker.getElement().style.zIndex = focusPlace?.id === p.id ? "5" : "1";
    }
  }, [shown, quick.data, focusPlace, navigate, u]);

  // Centrar en el lugar o la zona enfocados.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !nonce) return;
    if (focusPlace) map.flyTo({ center: [focusPlace.lon, focusPlace.lat], zoom: Math.max(map.getZoom(), 11.5), speed: 1.4 });
    else if (focusZone) map.flyTo({ center: focusZone.center, zoom: focusZone.zoom, speed: 1.4 });
  }, [nonce, focusPlace, focusZone]);

  // Capa meteorológica (rejilla de valores de la hora actual).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const clear = () => {
      gridRef.current.forEach((m) => m.remove());
      gridRef.current = [];
    };
    if (layer === "none") {
      clear();
      return;
    }
    let ctrl: AbortController | null = null;
    let timer: ReturnType<typeof setTimeout>;
    const load = () => {
      ctrl?.abort();
      ctrl = new AbortController();
      const b = map.getBounds();
      setGridLoading(true);
      fetchGrid(layer, { west: b.getWest(), east: b.getEast(), south: b.getSouth(), north: b.getNorth() }, 7, 5, ctrl.signal)
        .then((pts: GridPoint[]) => {
          clear();
          for (const p of pts) {
            if (p.value == null) continue;
            const el = document.createElement("div");
            el.className = "gridpt";
            el.style.setProperty("--c", colorFor(layer, p.value));
            const label =
              layer === "temperature" ? u.temp(p.value) : layer === "wind" ? u.wind(p.value) : layer === "snow" ? `${p.value.toFixed(1)} cm` : `${p.value.toFixed(1)} mm`;
            if (layer === "wind" && p.dir != null) {
              const ns = "http://www.w3.org/2000/svg";
              const svg = document.createElementNS(ns, "svg");
              svg.setAttribute("width", "14");
              svg.setAttribute("height", "14");
              svg.setAttribute("viewBox", "0 0 24 24");
              svg.style.transform = `rotate(${p.dir + 180}deg)`;
              const path = document.createElementNS(ns, "path");
              path.setAttribute("d", "M12 3 L18 19 L12 15 L6 19 Z");
              path.setAttribute("fill", "currentColor");
              svg.append(path);
              el.append(svg);
            }
            const span = document.createElement("span");
            span.textContent = label;
            el.append(span);
            gridRef.current.push(new maplibregl.Marker({ element: el }).setLngLat([p.lon, p.lat]).addTo(map));
          }
        })
        .catch(() => undefined)
        .finally(() => setGridLoading(false));
    };
    const onMove = () => {
      clearTimeout(timer);
      timer = setTimeout(load, 500);
    };
    if (map.loaded()) load();
    else map.once("load", load);
    map.on("moveend", onMove);
    return () => {
      clearTimeout(timer);
      ctrl?.abort();
      map.off("moveend", onMove);
      clear();
    };
  }, [layer, u]);

  const layers: MapLayer[] = ["none", "temperature", "precipitation", "wind", "snow"];

  return (
    <div className="mapview">
      <div ref={containerRef} className="mapview__map" role="region" aria-label={t.nav.map} />
      <div className="mapview__tools">
        <button type="button" className="btn mapview__layersbtn" onClick={() => setPanelOpen((o) => !o)} aria-expanded={panelOpen}>
          <Icon name="layers" size={18} /> {t.map.layers}
          {gridLoading && <span className="spinner" />}
        </button>
        {panelOpen && (
          <div className="mapview__panel card">
            <fieldset>
              <legend className="eyebrow">{t.map.base}</legend>
              <div className="segmented">
                {(["topo", "classic"] as const).map((b) => (
                  <button key={b} type="button" aria-pressed={basemap === b} onClick={() => set("basemap", b)}>
                    {t.map[b]}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="eyebrow">{t.map.layers}</legend>
              <div className="mapview__chips">
                {layers.map((l) => (
                  <button key={l} type="button" className="chip" aria-pressed={layer === l} onClick={() => set("layer", l)}>
                    {t.map[l]}
                  </button>
                ))}
              </div>
              {layer !== "none" && <p className="faint">{t.map.layerHint}</p>}
            </fieldset>
          </div>
        )}
      </div>
      {focusPlace && (
        <div className="mapview__sheet card">
          <div>
            <strong>{focusPlace.name}</strong>
            <span className="faint num"> · {u.meters(focusPlace.elevation, lang === "es" ? "es-ES" : "en-GB")}</span>
            {quick.data?.[focusPlace.id] && (
              <p className="num">
                {u.temp(quick.data[focusPlace.id].tMax)} / {u.temp(quick.data[focusPlace.id].tMin)} · {t.weather[quick.data[focusPlace.id].kind]}
              </p>
            )}
          </div>
          <button className="btn btn--primary" onClick={() => navigate(placePath(focusPlace))}>
            {t.map.open}
          </button>
        </div>
      )}
      {!focusPlace && <p className="mapview__hint">{t.map.tapToSee}</p>}
    </div>
  );
}
