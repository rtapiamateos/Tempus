import { describe, expect, it } from "vitest";
import { buildDailyConsensus, consensusKind, levelFor, median } from "./consensus";
import type { DayPoint, SourceForecast, SourceId } from "@/lib/sources/types";

const day = (over: Partial<DayPoint>): DayPoint => ({
  date: "2026-12-19",
  tMax: 10,
  tMin: 2,
  precip: 0,
  pop: 10,
  windMax: 15,
  gustMax: 30,
  windDir: 180,
  kind: "clear",
  ...over,
});
const fc = (source: SourceId, d: Partial<DayPoint>): SourceForecast => ({ source, hourly: [], daily: [day(d)] });

describe("consenso", () => {
  it("mediana", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([null, undefined])).toBeNull();
  });

  it("el grupo mayoritario manda sobre la gravedad", () => {
    expect(consensusKind(["clear", "mostly-sunny", "partly-cloudy", "thunderstorm"])).toBe("mostly-sunny");
    expect(consensusKind(["snow-light", "snow-heavy", "snow-heavy", "clear"])).toBe("snow-heavy");
  });

  it("niveles de acuerdo", () => {
    expect(levelFor(5, 5)).toBe("high");
    expect(levelFor(3, 5)).toBe("medium");
    expect(levelFor(2, 5)).toBe("low");
    expect(levelFor(1, 1)).toBe("unknown");
  });

  it("detecta la fuente que se aparta", () => {
    const [d] = buildDailyConsensus(
      [
        fc("yr", { tMax: 10 }),
        fc("ecmwf", { tMax: 11 }),
        fc("arome", { tMax: 10 }),
        fc("icon", { tMax: 9 }),
        fc("gfs", { tMax: 17, precip: 6, kind: "rain-heavy" }),
      ],
      ["2026-12-19"],
    );
    expect(d.tMax).toBe(10);
    expect(d.kind).toBe("clear");
    expect(d.agreement.agreeing).toBe(4);
    expect(d.agreement.level).toBe("high");
    const gfs = d.cells.find((c) => c.source === "gfs")!;
    expect([...gfs.outliers].sort()).toEqual(["kind", "precip", "tMax"]);
  });
});
