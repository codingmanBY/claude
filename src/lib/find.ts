import type { Battle } from "./battles";
import { basisUnit } from "./compare";

/** 찾기용으로 글자를 맞춘다: 대소문자, 띄어쓰기 무시 ("빅 맥" = "빅맥", "BHC" = "bhc") */
export const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, "");

/** 가게 이름, 평소 메뉴, 차라리 메뉴 중 하나라도 검색어가 들어간 카드 */
export function findBattles(battles: Battle[], query: string): Battle[] {
  const q = normalize(query);
  if (!q) return battles;
  return battles.filter((b) => [b.brand, ...b.heavy.items, ...b.light.items].some((t) => normalize(t).includes(q)));
}

/** 아침에만 파는 메뉴 (맥모닝 등). 저녁에 땡길 때 권하면 시킬 수 없어서, 원래 메뉴가 아침 메뉴일 때만 권한다 */
export const isBreakfast = (name: string) => /모닝|머핀/.test(name);

/** 찾기 칸을 눌렀을 때 보여줄 추천 검색어: 비교 카드의 "평소 메뉴" 이름 (양 표시는 뺀다) */
export function suggestions(battles: Battle[], limit = 8): string[] {
  const names = battles.map((b) => b.heavy.items[0].replace(/\s\d[\d.]*\S*$/, ""));
  return [...new Set(names)].slice(0, limit);
}

/** 카드가 없을 때 보여줄 메뉴 (열량을 아는 것만) */
export type MenuLite = { id: string; brand: string; name: string; category: string; kcal: number; basis: string };

/**
 * 비교 카드가 없는 메뉴를 찾았을 때: 메뉴 자체 + 같은 가게·같은 종류·같은 단위(1개, 100g…)에서 더 가벼운 메뉴 2개.
 * 땡기는 순간 빈손으로 보내지 않으려고.
 */
export function findMenus(menus: MenuLite[], query: string, limit = 5): { menu: MenuLite; lighter: MenuLite[] }[] {
  const q = normalize(query);
  if (!q) return [];
  return menus
    .filter((m) => normalize(`${m.brand}${m.name}`).includes(q))
    .slice(0, limit)
    .map((menu) => ({
      menu,
      lighter: menus
        // 10% 넘게 가벼운 것 중에서 원래 메뉴와 가장 비슷한(열량이 가까운) 순서. 너무 동떨어진 메뉴를 권하지 않으려고
        .filter((o) => o.brand === menu.brand && o.category === menu.category && basisUnit(o.basis) === basisUnit(menu.basis) && o.kcal <= menu.kcal * 0.9 && (!isBreakfast(o.name) || isBreakfast(menu.name)))
        .toSorted((a, b) => b.kcal - a.kcal)
        .slice(0, 2),
    }));
}
