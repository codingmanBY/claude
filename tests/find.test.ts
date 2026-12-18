import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BATTLES } from "../config/battles";
import { resolveBattles } from "../src/lib/battles";
import { findBattles, findMenus, isBreakfast, normalize, suggestions, type MenuLite } from "../src/lib/find";
import { parseMenusCsv } from "../src/lib/parseMenus";

const { menus } = parseMenusCsv(readFileSync("data/menus.csv", "utf8"));
const battles = resolveBattles(BATTLES, menus);
const lite: MenuLite[] = menus.flatMap((m) => (m.kcal == null ? [] : [{ id: m.id, brand: m.brand, name: m.name, category: m.category, kcal: m.kcal, basis: m.basis }]));

describe("빠른 찾기", () => {
  it("띄어쓰기와 대소문자는 무시한다", () => {
    expect(normalize("빅 맥 BHC")).toBe("빅맥bhc");
  });
  it("빈 검색어면 전부", () => {
    expect(findBattles(battles, "  ")).toHaveLength(battles.length);
  });
  it("평소 메뉴로도, 차라리 메뉴로도, 가게 이름으로도 찾는다", () => {
    expect(findBattles(battles, "뿌링클").map((b) => b.brand)).toEqual(["bhc"]); // 평소 메뉴 "뿌링클"
    expect(findBattles(battles, "제로").length).toBeGreaterThan(0); // 차라리 메뉴
    expect(findBattles(battles, "굽 네").every((b) => b.brand === "굽네")).toBe(true);
  });
  it("카드가 없으면 메뉴와 더 가벼운 같은 종류 메뉴를 준다", () => {
    const [hit] = findMenus(lite, "황금올리브치킨");
    expect(hit.menu.brand).toBe("BBQ");
    for (const l of hit.lighter) {
      expect(l.brand).toBe(hit.menu.brand);
      expect(l.kcal).toBeLessThanOrEqual(hit.menu.kcal * 0.9);
    }
  });
  it("저녁 메뉴에 아침 메뉴(머핀, 모닝)를 권하지 않는다", () => {
    const [hit] = findMenus(lite, "1955");
    expect(hit.lighter.length).toBeGreaterThan(0);
    expect(hit.lighter.some((l) => isBreakfast(l.name))).toBe(false);
  });
  it("추천 검색어는 평소 메뉴 이름, 양 표시 없이, 중복 없이", () => {
    const s = suggestions(battles, 99);
    expect(s).toContain("빅맥");
    expect(s.some((x) => /\d+조각$/.test(x))).toBe(false);
    expect(new Set(s).size).toBe(s.length);
  });
  it("더 가벼운 메뉴는 원래 메뉴와 가까운 순서", () => {
    const [hit] = findMenus(lite, "몬스터와퍼");
    expect(hit.lighter.length).toBeGreaterThan(0);
    expect(hit.lighter[0].kcal).toBeGreaterThanOrEqual(hit.lighter.at(-1)!.kcal);
  });
});
