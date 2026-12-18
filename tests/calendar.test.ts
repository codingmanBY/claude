import { describe, expect, it } from "vitest";
import { dailySaved, savedLevel, type EatRecord } from "../src/lib/records";

const rec = (at: Date, savedKcal: number): EatRecord => ({ id: String(at.getTime()), menuId: "x", category: "버거", savedKcal, at: at.toISOString() });

describe("달력 기록", () => {
  it("그 달의 날짜별로 더한다 (다른 달은 빼고)", () => {
    const days = dailySaved([rec(new Date(2026, 11, 3, 12), 300), rec(new Date(2026, 11, 3, 19), 200), rec(new Date(2026, 11, 9), 100), rec(new Date(2026, 10, 3), 999)], 2026, 11);
    expect(days.get(3)?.kcal).toBe(500);
    expect(days.get(3)?.records).toHaveLength(2);
    expect(days.get(9)?.kcal).toBe(100);
    expect(days.size).toBe(2);
  });
  it("진하기 단계", () => {
    expect(savedLevel(0, false)).toBe(0);
    expect(savedLevel(0, true)).toBe(1);
    expect(savedLevel(100, true)).toBe(2);
    expect(savedLevel(400, true)).toBe(3);
    expect(savedLevel(800, true)).toBe(4);
  });
});
