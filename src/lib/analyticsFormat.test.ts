import { describe, it, expect } from "vitest";
import { analyticsCsv, axisMax, labelledIndexes, shortDay } from "./analyticsFormat";

describe("chart helpers", () => {
  it("formats a day without shifting it across timezones", () => {
    expect(shortDay("2026-12-01")).toBe("1 Dec");
  });

  it("picks an even axis top at or above the largest value", () => {
    expect(axisMax(0)).toBe(2);
    expect(axisMax(7)).toBe(8);
    expect(axisMax(45)).toBe(60);
    expect(axisMax(100)).toBe(100);
  });

  it("thins labels and keeps the latest day", () => {
    const shown = labelledIndexes(90);
    expect(shown.size).toBeLessThanOrEqual(4);
    expect(shown.has(89)).toBe(true);
  });
});

describe("analyticsCsv", () => {
  const csv = analyticsCsv(
    {
      days: 7,
      totalEvents: 150000,
      uniqueSessions: 24,
      uniqueUsers: 1,
      eventCounts: {},
      funnel: { productViews: 0, addToCarts: 0, checkoutStarts: 0, ordersPlaced: 0 },
    },
    [],
    [],
    [{ userId: "u", email: "a@b.co", firstName: "=1+1", lastName: 'Rao, "S"', eventCount: 3, lastSeen: "x" }]
  );

  it("writes large numbers without grouping commas", () => {
    expect(csv).toContain("Total Events,150000\n");
  });

  it("neutralises formulas and quotes commas", () => {
    expect(csv).toContain(`a@b.co,'=1+1,"Rao, ""S""",3,x`);
  });
});
