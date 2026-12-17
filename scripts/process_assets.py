"""Convierte los diseños originales de design/ en assets listos para la web (public/img/).

- Quita el fondo magenta (#FF00FF) con bordes suaves y sin halo morado.
- Separa las hojas de sprites en archivos sueltos.
- Exporta WebP optimizados a tamaños razonables.

Uso:  python scripts/process_assets.py
Requiere Pillow y numpy.
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "design"
OUT = ROOT / "public" / "img"

MAGENTA = np.array([255.0, 0.0, 255.0])


# --------------------------------------------------------------------------- utilidades

def key_magenta(img: Image.Image) -> Image.Image:
    """Devuelve RGBA con el magenta convertido en transparencia (con despill)."""
    rgb = np.asarray(img.convert("RGB")).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # "Magenticidad": cuánto domina R y B sobre G.
    m = np.minimum(r, b) - g
    # m ~ 255 en fondo puro, ~0 en grises/colores normales.
    lo, hi = 60.0, 200.0
    alpha = 1.0 - np.clip((m - lo) / (hi - lo), 0.0, 1.0)
    # Colores legítimamente rosados (p. ej. la insignia ECMWF #CC79A7) tienen m bajo -> se conservan.
    a = alpha[..., None]
    safe = np.maximum(a, 1e-3)
    unmixed = (rgb - (1.0 - a) * MAGENTA) / safe
    unmixed = np.clip(unmixed, 0, 255)
    out = np.dstack([unmixed, alpha * 255.0]).astype(np.uint8)
    out[alpha < 0.02] = 0
    return Image.fromarray(out, "RGBA")


def bands(profile: np.ndarray, min_gap: int) -> list[tuple[int, int]]:
    """Segmentos con contenido separados por huecos de al menos min_gap píxeles."""
    segs: list[tuple[int, int]] = []
    start = end = None
    for i, filled in enumerate(profile > 0):
        if not filled:
            continue
        if start is None:
            start = end = i
        elif i - end > min_gap:
            segs.append((start, end))
            start = end = i
        else:
            end = i
    if start is not None:
        segs.append((start, end))
    return segs


def slice_sheet(rgba: Image.Image, rows: int, cols: int, min_gap_ratio=0.02) -> list[Image.Image]:
    """Separa por proyecciones: primero filas, luego columnas dentro de cada fila."""
    a = np.asarray(rgba)[..., 3] > 40
    h, w = a.shape
    row_bands = bands(a.sum(axis=1), max(4, int(h * min_gap_ratio)))
    if len(row_bands) != rows:
        raise ValueError(f"esperaba {rows} filas y encontré {len(row_bands)}: {row_bands}")
    pieces = []
    for (y0, y1) in row_bands:
        strip = a[y0:y1 + 1]
        col_bands = bands(strip.sum(axis=0), max(4, int(w * min_gap_ratio)))
        if len(col_bands) != cols:
            raise ValueError(f"fila {y0}-{y1}: esperaba {cols} columnas y encontré {len(col_bands)}")
        for (x0, x1) in col_bands:
            sub = a[y0:y1 + 1, x0:x1 + 1]
            ys = np.where(sub.any(axis=1))[0]
            pieces.append(rgba.crop((x0, y0 + ys[0], x1 + 1, y0 + ys[-1] + 1)))
    return pieces


def trim(rgba: Image.Image) -> Image.Image:
    bbox = rgba.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
    return rgba.crop(bbox) if bbox else rgba


def pad_square(rgba: Image.Image, pad_ratio=0.06) -> Image.Image:
    w, h = rgba.size
    side = int(max(w, h) * (1 + pad_ratio * 2))
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(rgba, ((side - w) // 2, (side - h) // 2), rgba)
    return canvas


def save(img: Image.Image, rel: str, max_side: int, quality=88) -> None:
    path = OUT / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    img = img.copy()
    img.thumbnail((max_side, max_side), Image.LANCZOS)
    if path.suffix == ".webp":
        img.save(path, "WEBP", quality=quality, method=6)
    elif path.suffix == ".png":
        img.save(path, "PNG", optimize=True)
    else:
        img.convert("RGB").save(path, "JPEG", quality=quality, optimize=True, progressive=True)


def open_src(rel: str) -> Image.Image:
    return Image.open(SRC / rel)


# --------------------------------------------------------------------------- hojas de sprites

SHEETS: dict[str, tuple[str, int, int, list[str], int, bool]] = {
    # archivo: (carpeta salida, filas, columnas, nombres, tamaño, cuadrado)
    "sprites/weather-1.jpeg": ("weather", 3, 4, [
        "clear-day", "mostly-sunny-day", "partly-cloudy-day", "overcast",
        "fog", "drizzle", "rain-light", "rain-heavy",
        "showers-day", "thunderstorm", "thunderstorm-hail", "sleet",
    ], 256, True),
    "sprites/weather-2.jpeg": ("weather", 3, 4, [
        "snow-light", "snow-heavy", "snow-showers-day", "blizzard",
        "wind", "frost", "clear-night", "partly-cloudy-night",
        "showers-night", "snow-showers-night", "hot", "unknown",
    ], 256, True),
    "sprites/weather-parts.jpeg": ("weather-parts", 3, 4, [
        "sun-core", "sun-rays", "moon", "star",
        "cloud-white", "cloud-grey", "cloud-dark", "drop",
        "snowflake", "bolt", "hail", "mist",
    ], 256, False),
    "sprites/ui-icons.jpeg": ("ui", 4, 5, [
        "temperature", "feels-like", "wind", "gust", "direction",
        "precipitation", "precip-prob", "snow-depth", "snow-line", "freezing-level",
        "humidity", "pressure", "visibility", "uv", "cloud-cover",
        "sunrise", "sunset", "elevation", "avalanche", "alert",
    ], 128, True),
    "sprites/map-markers.jpeg": ("markers", 2, 4, [
        "pin", "pin-selected", "summit", "zone",
        "cluster", "my-location", "favorite", "minicard",
    ], 160, False),
    "sprites/avalanche.jpeg": ("avalanche", 1, 5, ["1", "2", "3", "4", "5"], 160, True),
    "sprites/warnings.jpeg": ("warnings", 1, 4, ["green", "yellow", "orange", "red"], 128, True),
    "sprites/sources.jpeg": ("sources", 1, 6, [
        "aemet", "yr", "openweather", "ecmwf", "arome", "consensus",
    ], 200, False),
    "mascot/nivi-expressions.jpeg": ("nivi", 2, 4, [
        "hello", "sunny", "rain", "cold", "thinking", "confused", "pointing", "windy",
    ], 384, True),
}

TURNAROUND = ("mascot/nivi-turnaround.png", ["front", "three-quarter", "side", "back"])

ILLUSTRATIONS = [
    "empty-welcome", "empty-search", "error-network", "offline",
    "not-found", "no-favorites", "error-404", "loading",
]


def process_sheets() -> None:
    for rel, (folder, rows, cols, names, size, square) in SHEETS.items():
        rgba = key_magenta(open_src(rel))
        # Algunas hojas tienen poco hueco entre elementos: probamos umbrales cada vez menores.
        for ratio in (0.02, 0.01, 0.005):
            try:
                pieces = slice_sheet(rgba, rows, cols, ratio)
                break
            except ValueError:
                if ratio == 0.005:
                    raise
        for name, piece in zip(names, pieces):
            piece = pad_square(piece) if square else piece
            save(piece, f"{folder}/{name}.webp", size)
        print(f"ok  {rel} -> {len(pieces)} piezas")

    rel, names = TURNAROUND
    rgba = key_magenta(open_src(rel))
    for name, piece in zip(names, slice_sheet(rgba, 1, 4)):
        save(pad_square(piece), f"nivi/turn-{name}.webp", 512)
    print(f"ok  {rel}")


def process_illustrations() -> None:
    for name in ILLUSTRATIONS:
        rgba = trim(key_magenta(open_src(f"illustrations/{name}.jpeg")))
        save(pad_square(rgba, 0.04), f"illustrations/{name}.webp", 640)
    print(f"ok  {len(ILLUSTRATIONS)} ilustraciones")


def process_avatar() -> None:
    """El avatar viene sobre un fondo texturizado: recortamos el círculo azul."""
    img = open_src("mascot/nivi-avatar.png").convert("RGB")
    arr = np.asarray(img).astype(np.int16)
    # Píxeles azules del círculo (#3A7CA5 aprox.).
    blue = (arr[..., 2] > arr[..., 0] + 40) & (arr[..., 2] > 110)
    ys, xs = np.where(blue)
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    r = max(xs.max() - xs.min(), ys.max() - ys.min()) / 2 + 6  # incluye el borde oscuro
    box = (int(cx - r), int(cy - r), int(cx + r), int(cy + r))
    crop = img.crop(box).convert("RGBA")
    side = crop.size[0]
    scale = 4
    mask = Image.new("L", (side * scale, side * scale), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, side * scale - 1, side * scale - 1), fill=255)
    crop.putalpha(mask.resize((side, side), Image.LANCZOS))
    save(crop, "nivi/avatar.webp", 256)
    save(crop, "nivi/avatar.png", 192)
    print("ok  avatar")


def process_brand() -> None:
    img = open_src("brand/app-icon-light.jpeg").convert("RGB")
    arr = np.asarray(img).astype(np.int16)
    blue = (arr[..., 2] > arr[..., 0] + 40) & (arr[..., 2] > 110)
    ys, xs = np.where(blue)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    square = img.crop(box)
    base_blue = tuple(int(v) for v in np.median(np.asarray(square)[: 40, square.size[0] // 2 - 20: square.size[0] // 2 + 20].reshape(-1, 3), axis=0))

    # Isotipo blanco aislado (máscara por luminancia) para reutilizarlo.
    sq = np.asarray(square).astype(np.float32)
    lum = sq.mean(axis=2)
    iso_alpha = np.clip((lum - 140) / (230 - 140), 0, 1)
    side = square.size[0]
    # Sólo el interior del cuadrado redondeado: fuera, el fondo blanco de la imagen no es parte del logo.
    inner = Image.new("L", (side, side), 0)
    inset = int(side * 0.06)
    ImageDraw.Draw(inner).rounded_rectangle((inset, inset, side - inset, side - inset), radius=int(side * 0.18), fill=255)
    iso_alpha = iso_alpha * (np.asarray(inner) / 255.0)

    def compose(bg: tuple[int, int, int], fg: tuple[int, int, int], radius_ratio: float, scale_iso=1.0) -> Image.Image:
        canvas = Image.new("RGBA", (side, side), bg + (255,))
        fg_layer = Image.new("RGBA", (side, side), fg + (255,))
        a = Image.fromarray((iso_alpha * 255).astype(np.uint8), "L")
        if scale_iso != 1.0:
            s = int(side * scale_iso)
            a_small = a.resize((s, s), Image.LANCZOS)
            a = Image.new("L", (side, side), 0)
            a.paste(a_small, ((side - s) // 2, (side - s) // 2))
        canvas.paste(fg_layer, (0, 0), a)
        if radius_ratio > 0:
            m = Image.new("L", (side * 2, side * 2), 0)
            ImageDraw.Draw(m).rounded_rectangle((0, 0, side * 2 - 1, side * 2 - 1), radius=int(side * 2 * radius_ratio), fill=255)
            canvas.putalpha(m.resize((side, side), Image.LANCZOS))
        return canvas

    snow, navy, ice = (246, 244, 239), (15, 22, 32), (169, 214, 229)
    light = compose(base_blue, snow, 0.22)
    dark = compose(navy, ice, 0.22)
    maskable = compose(base_blue, snow, 0, scale_iso=0.78)
    for name, im, size in [
        ("icons/icon-512.png", light, 512), ("icons/icon-192.png", light, 192),
        ("icons/icon-dark-512.png", dark, 512), ("icons/maskable-512.png", maskable, 512),
        ("icons/apple-touch-icon.png", compose(base_blue, snow, 0), 180),
        ("icons/favicon-32.png", light, 32), ("icons/favicon-16.png", light, 16),
    ]:
        save(im, name, size)

    # Isotipo suelto (en tinta) para cabecera: lo pintamos en CSS con mask-image.
    iso = Image.new("RGBA", (side, side), (31, 42, 55, 255))
    iso.putalpha(Image.fromarray((iso_alpha * 255).astype(np.uint8), "L"))
    save(trim(iso), "brand/isotype.png", 256)
    print(f"ok  iconos (azul base {base_blue})")


def process_backgrounds() -> None:
    for p in sorted((SRC / "landscapes").glob("*.*")):
        img = Image.open(p).convert("RGB")
        stem = p.stem.replace("landscape-", "").replace("-day", "")
        save(img, f"landscapes/{stem}.webp", 2400, quality=80)
        save(img, f"landscapes/{stem}-sm.webp", 1000, quality=78)
    og = open_src("social/og-image.jpeg").convert("RGB").resize((1200, 630), Image.LANCZOS)
    og.save(ROOT / "public" / "og-image.jpg", quality=86, optimize=True, progressive=True)
    print("ok  paisajes y og-image")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    process_sheets()
    process_illustrations()
    process_avatar()
    process_brand()
    process_backgrounds()
