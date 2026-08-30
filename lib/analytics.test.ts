/**
 * @vitest-environment node
 */
import { describe, it, expect } from "vitest";
import {
  generateDateKeys,
  fillMissingDays,
  parseDaysParam,
  getStartDate,
  toDateKey,
  aggregateTopN,
} from "./analytics";

describe("lib/analytics pure helpers", () => {
  const fixedNow = new Date("2026-03-15T12:34:56.000Z");

  describe("toDateKey", () => {
    it("formats UTC date to YYYY-MM-DD", () => {
      expect(toDateKey(new Date("2026-01-05T00:00:00.000Z"))).toBe("2026-01-05");
      expect(toDateKey(new Date("2026-12-31T23:59:59.999Z"))).toBe("2026-12-31");
    });

    it("uses UTC not local timezone", () => {
      // 2026-03-15 02:00 JST = 2026-03-14 17:00 UTC -> should be 03-14 in UTC
      const d = new Date("2026-03-14T17:00:00.000Z");
      expect(toDateKey(d)).toBe("2026-03-14");
    });
  });

  describe("generateDateKeys", () => {
    it("returns 7 keys for 7d window including today, ordered ascending", () => {
      const keys = generateDateKeys(7, fixedNow);
      expect(keys).toHaveLength(7);
      expect(keys[0]).toBe("2026-03-09");
      expect(keys[6]).toBe("2026-03-15");
      // ascending
      for (let i = 1; i < keys.length; i++) {
        expect(keys[i] > keys[i - 1]).toBe(true);
      }
    });

    it("returns 30 keys for 30d window", () => {
      const keys = generateDateKeys(30, fixedNow);
      expect(keys).toHaveLength(30);
      expect(keys[0]).toBe("2026-02-14");
      expect(keys[29]).toBe("2026-03-15");
    });

    it("handles month boundary correctly", () => {
      const now = new Date("2026-03-01T10:00:00.000Z");
      const keys = generateDateKeys(7, now);
      expect(keys[0]).toBe("2026-02-23");
      expect(keys[6]).toBe("2026-03-01");
    });

    it("handles year boundary", () => {
      const now = new Date("2026-01-02T00:00:00.000Z");
      const keys = generateDateKeys(7, now);
      expect(keys[0]).toBe("2025-12-27");
      expect(keys[6]).toBe("2026-01-02");
    });
  });

  describe("getStartDate", () => {
    it("returns UTC midnight of start day for window", () => {
      const start = getStartDate(7, fixedNow);
      expect(start.toISOString()).toBe("2026-03-09T00:00:00.000Z");
    });

    it("returns correct start for 30d", () => {
      const start = getStartDate(30, fixedNow);
      expect(start.toISOString()).toBe("2026-02-14T00:00:00.000Z");
    });
  });

  describe("parseDaysParam", () => {
    it("returns 7 for undefined", () => {
      expect(parseDaysParam(undefined)).toBe(7);
    });
    it("returns 7 for invalid string", () => {
      expect(parseDaysParam("foo")).toBe(7);
      expect(parseDaysParam("14")).toBe(7);
      expect(parseDaysParam("")).toBe(7);
    });
    it("returns 30 only for '30'", () => {
      expect(parseDaysParam("30")).toBe(30);
    });
    it("returns 7 for '7'", () => {
      expect(parseDaysParam("7")).toBe(7);
    });
  });

  describe("fillMissingDays", () => {
    it("fills missing days with 0, ordered ascending, for 7d window", () => {
      const rows = [
        { day: "2026-03-10", clicks: 2 },
        { day: "2026-03-12", clicks: 5 },
        { day: "2026-03-15", clicks: 1 },
      ];
      const filled = fillMissingDays(rows, 7, fixedNow);
      expect(filled).toHaveLength(7);
      expect(filled.map((r) => r.date)).toEqual([
        "2026-03-09",
        "2026-03-10",
        "2026-03-11",
        "2026-03-12",
        "2026-03-13",
        "2026-03-14",
        "2026-03-15",
      ]);
      expect(filled.map((r) => r.clicks)).toEqual([0, 2, 0, 5, 0, 0, 1]);
    });

    it("fills all zeros when no DB rows", () => {
      const filled = fillMissingDays([], 7, fixedNow);
      expect(filled).toHaveLength(7);
      expect(filled.every((r) => r.clicks === 0)).toBe(true);
      expect(filled[0].date).toBe("2026-03-09");
      expect(filled[6].date).toBe("2026-03-15");
    });

    it("handles DB rows with Date objects", () => {
      const rows = [
        { day: new Date("2026-03-10T00:00:00.000Z"), clicks: 3 },
        { day: new Date("2026-03-15T00:00:00.000Z"), clicks: 4 },
      ];
      const filled = fillMissingDays(rows, 7, fixedNow);
      expect(filled.find((r) => r.date === "2026-03-10")?.clicks).toBe(3);
      expect(filled.find((r) => r.date === "2026-03-15")?.clicks).toBe(4);
      expect(filled.find((r) => r.date === "2026-03-11")?.clicks).toBe(0);
    });

    it("handles clicks as string (drizzle may return string)", () => {
      const rows = [{ day: "2026-03-10", clicks: "5" as unknown as number }];
      const filled = fillMissingDays(rows, 7, fixedNow);
      expect(filled.find((r) => r.date === "2026-03-10")?.clicks).toBe(5);
      expect(typeof filled[1].clicks).toBe("number");
    });

    it("handles date string with timestamp (ISO) extracting YYYY-MM-DD", () => {
      const rows = [{ day: "2026-03-10T00:00:00.000Z", clicks: 2 }];
      const filled = fillMissingDays(rows, 7, fixedNow);
      expect(filled.find((r) => r.date === "2026-03-10")?.clicks).toBe(2);
    });

    it("ignores rows outside window", () => {
      const rows = [
        { day: "2026-03-01", clicks: 99 },
        { day: "2026-03-10", clicks: 2 },
      ];
      const filled = fillMissingDays(rows, 7, fixedNow);
      // 03-01 is outside 7d window (09-15) so ignored
      expect(filled.find((r) => r.date === "2026-03-10")?.clicks).toBe(2);
      expect(filled.every((r) => r.clicks !== 99)).toBe(true);
      expect(filled).toHaveLength(7);
    });

    it("handles 30d window with sparse data", () => {
      const rows = [
        { day: "2026-02-14", clicks: 1 },
        { day: "2026-03-15", clicks: 2 },
      ];
      const filled = fillMissingDays(rows, 30, fixedNow);
      expect(filled).toHaveLength(30);
      expect(filled[0]).toEqual({ date: "2026-02-14", clicks: 1 });
      expect(filled[29]).toEqual({ date: "2026-03-15", clicks: 2 });
      expect(filled[15].clicks).toBe(0);
    });

    it("ordered ascending always", () => {
      const rows = [
        { day: "2026-03-15", clicks: 5 },
        { day: "2026-03-09", clicks: 1 },
      ];
      const filled = fillMissingDays(rows, 7, fixedNow);
      expect(filled[0].date).toBe("2026-03-09");
      expect(filled[6].date).toBe("2026-03-15");
      expect(filled[0].clicks).toBe(1);
      expect(filled[6].clicks).toBe(5);
    });

    it("sums clicks if duplicate day rows exist (defensive)", () => {
      const rows = [
        { day: "2026-03-10", clicks: 2 },
        { day: "2026-03-10", clicks: 3 },
      ];
      const filled = fillMissingDays(rows, 7, fixedNow);
      // Should take last or sum? Expect sum or last wins; we assert at least not missing and numeric
      // Implementation chooses sum for safety (if DB ever duplicates)
      const val = filled.find((r) => r.date === "2026-03-10")?.clicks;
      expect(val).toBe(5);
    });
  });

  describe("aggregateTopN", () => {
    it("groups by key, sorts desc, limits to 10", () => {
      const rows = [
        { key: "Jakarta", count: 5 },
        { key: "Bandung", count: 10 },
        { key: "Surabaya", count: 2 },
      ];
      expect(aggregateTopN(rows, 2)).toEqual([
        { key: "Bandung", count: 10 },
        { key: "Jakarta", count: 5 },
      ]);
    });

    it("NULL/empty key -> Unknown and sums duplicates", () => {
      const rows = [
        { key: null, count: 3 },
        { key: "", count: 2 },
        { key: "Unknown", count: 1 },
        { key: "Jakarta", count: 4 },
        { key: null, count: "2" as unknown as number },
      ];
      const res = aggregateTopN(rows, 10);
      const unk = res.find((r) => r.key === "Unknown");
      // null 3 + ""->Unknown 2 + Unknown 1 + null "2"->2 = 8
      expect(unk?.count).toBe(8);
      expect(res[0].key).toBe("Unknown");
    });

    it("handles count as string", () => {
      const rows = [{ key: "instagram", count: "5" as unknown as number }];
      expect(aggregateTopN(rows)[0].count).toBe(5);
    });

    it("tie-break by key locale", () => {
      const rows = [
        { key: "b", count: 5 },
        { key: "a", count: 5 },
      ];
      expect(aggregateTopN(rows).map((r) => r.key)).toEqual(["a", "b"]);
    });

    it("sums duplicates defensively", () => {
      const rows = [
        { key: "mobile", count: 2 },
        { key: "mobile", count: 3 },
      ];
      expect(aggregateTopN(rows)[0]).toEqual({ key: "mobile", count: 5 });
    });
  });
});
