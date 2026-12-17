import { describe, expect, it } from "vitest";
import { parseQuestion } from "./parse";

// Jueves 17 de diciembre de 2026.
const TODAY = "2026-12-17";

describe("parseQuestion", () => {
  it("entiende lugar conocido y día de la semana", () => {
    const q = parseQuestion("¿Qué tiempo hará en Cerler el sábado?", TODAY);
    expect(q.local?.type === "place" && q.local.place.id).toBe("cerler");
    expect(q.when).toEqual({ type: "day", date: "2026-12-19" });
    expect(q.topic).toBe("general");
  });

  it("mañana como día y nieve como tema", () => {
    const q = parseQuestion("¿Nieva mañana en Benasque?", TODAY);
    expect(q.local?.type === "place" && q.local.place.id).toBe("benasque");
    expect(q.when).toEqual({ type: "day", date: "2026-12-18" });
    expect(q.topic).toBe("snow");
  });

  it("'por la mañana' no es mañana", () => {
    const q = parseQuestion("lluvia en Jaca por la mañana", TODAY);
    expect(q.when).toEqual({ type: "day", date: TODAY });
    expect(q.topic).toBe("rain");
  });

  it("ciudad como zona y semana", () => {
    const q = parseQuestion("Zaragoza esta semana", TODAY);
    expect(q.local?.type === "zone" && q.local.zone.id).toBe("zaragoza");
    expect(q.when.type).toBe("range");
  });

  it("inglés y fin de semana", () => {
    const q = parseQuestion("Wind on Aneto this weekend", TODAY);
    expect(q.local?.type === "place" && q.local.place.id).toBe("aneto");
    expect(q.when).toEqual({ type: "range", dates: ["2026-12-19", "2026-12-20"], label: "weekend" });
    expect(q.topic).toBe("wind");
  });

  it("lugar desconocido queda como texto para geocodificar", () => {
    const q = parseQuestion("¿Qué tiempo hace en Teruel?", TODAY);
    expect(q.local).toBeNull();
    expect(q.placeText).toBe("teruel");
  });

  it("valle como zona", () => {
    const q = parseQuestion("tiempo en el valle de benasque pasado mañana", TODAY);
    expect(q.local?.type).toBe("zone");
    expect(q.when).toEqual({ type: "day", date: "2026-12-19" });
  });
});
