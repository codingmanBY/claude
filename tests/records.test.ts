import { describe, expect, it } from "vitest";
import { isTooSoon, monthTotal, parseRecords, topCategory, type EatRecord } from "../src/lib/records";

const r = (at: string, savedKcal: number, category = "치킨"): EatRecord => ({ id: at, menuId: "m", category, savedKcal, at });
const now = new Date(2026, 11, 15); // 2026-12-15

describe("records", () => {
  it("이번 달 기록만 더한다", () => {
    const list = [r(new Date(2026, 11, 1).toISOString(), 100), r(new Date(2026, 11, 14).toISOString(), 50), r(new Date(2026, 10, 30).toISOString(), 999)];
    expect(monthTotal(list, now)).toBe(150);
  });
  it("음수는 0으로", () => {
    expect(monthTotal([r(now.toISOString(), -30)], now)).toBe(0);
  });
  it("망가진 저장값은 빈 배열", () => {
    expect(parseRecords("{oops")).toEqual([]);
    expect(parseRecords('{"a":1}')).toEqual([]);
    expect(parseRecords('[{"id":1}]')).toEqual([]);
    expect(parseRecords(null)).toEqual([]);
  });
  it("1분 안에 또 누르면 막는다", () => {
    const ago = (ms: number) => [r(new Date(now.getTime() - ms).toISOString(), 1)];
    expect(isTooSoon([], now)).toBe(false);
    expect(isTooSoon(ago(0), now)).toBe(true);
    expect(isTooSoon(ago(59_999), now)).toBe(true);
    expect(isTooSoon(ago(60_000), now)).toBe(false);
  });
  it("가장 많이 먹은 카테고리", () => {
    const t = now.toISOString();
    expect(topCategory([r(t, 1, "피자"), r(t, 1, "치킨"), r(t, 1, "치킨")], now)).toBe("치킨");
    expect(topCategory([], now)).toBeNull();
  });
});
