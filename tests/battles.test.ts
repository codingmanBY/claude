import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BATTLES } from "../config/battles";
import { amountLabel, resolveBattle, resolveBattles, sortBattles } from "../src/lib/battles";
import { parseMenusCsv } from "../src/lib/parseMenus";

const { menus } = parseMenusCsv(readFileSync("data/menus.csv", "utf8"));

describe("battles", () => {
  it.each(BATTLES.map((b, i) => [`${b.brand} ${b.light.join("+")}`, b, i] as const))("실제 데이터와 맞는다: %s", (_, b, i) => {
    expect(resolveBattle(b, menus, i).diff).toBeGreaterThan(0);
  });
  it("열량을 더한다", () => {
    const b = resolveBattle(BATTLES[0], menus);
    expect([b.heavy.kcal, b.light.kcal]).toEqual([1039, 582]);
    expect([b.heavy.proteinG, b.light.proteinG]).toEqual([32, 27]);
  });
  it("없는 메뉴는 에러", () => {
    expect(() => resolveBattle({ brand: "맥도날드", heavy: ["없는버거"], light: ["빅맥"] }, menus)).toThrow("없는버거");
  });
  it("먹은 양 표시", () => {
    expect(amountLabel("1개(223g)", 2)).toBe("2개");
    expect(amountLabel("100g", 3)).toBe("300g");
    expect(amountLabel("1조각(150g)", 1)).toBe("1조각");
    expect(amountLabel("1개(223g)", 0.5)).toBe("0.5개");
    expect(amountLabel("100g", 0.3)).toBe("30g");
    expect(amountLabel("1인분", 1.5)).toBe("1.5인분");
  });
  it("정렬: 100g 기준 카드는 항상 뒤로", () => {
    const all = resolveBattles(BATTLES, menus);
    for (const sort of ["saved", "light"] as const) {
      const sorted = sortBattles(all, sort);
      const firstPer = sorted.findIndex((b) => b.per != null);
      expect(sorted.slice(firstPer).every((b) => b.per != null)).toBe(true);
    }
  });
  it("정렬: 칼로리 낮은 순 / 많이 아끼는 순", () => {
    const meals = sortBattles(resolveBattles(BATTLES, menus), "light").filter((b) => b.per == null);
    expect(meals.map((b) => b.light.kcal)).toEqual(meals.map((b) => b.light.kcal).toSorted((a, b) => a - b));
    const saved = sortBattles(resolveBattles(BATTLES, menus), "saved").filter((b) => b.per == null);
    expect(saved.map((b) => b.diff)).toEqual(saved.map((b) => b.diff).toSorted((a, b) => b - a));
  });
});
