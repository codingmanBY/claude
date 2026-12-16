import type { BattleConfig } from "../../config/battles";
import type { Menu } from "../types/menu";
import { basisUnit } from "./compare";

export type Side = {
  items: string[];
  icons: string[];
  kcal: number;
  proteinG: number | null; // 하나라도 미공개면 null
};

/** 음식 그림. 브랜드 사진은 저작권이 있어서 이모지로 대신한다 */
function icon(m: Menu): string {
  if (m.category === "버거") return "🍔";
  if (m.category === "피자") return "🍕";
  if (m.category === "음료") return "🥤";
  if (/후라이|프라이|포테이토|감자/.test(m.name) && m.category === "사이드") return "🍟";
  if (/어니언/.test(m.name)) return "🧅";
  return "🍗";
}
export type Battle = {
  id: string;
  brand: string;
  category: string;
  /** 치킨처럼 100g 값으로 비교할 때만 "100g" */
  per: string | null;
  main: { id: string; brand: string; name: string }; // 오른쪽 대표 메뉴
  heavy: Side;
  light: Side;
  diff: number;
  sources: { label: string; url: string }[];
  userDb: boolean;
};

/** 설정의 메뉴 이름을 CSV에서 찾아 열량을 더한다. 못 찾거나 오른쪽이 더 가볍지 않으면 에러. */
export function resolveBattle(c: BattleConfig, menus: Menu[], index = 0): Battle {
  const used: Menu[] = [];
  const side = (names: string[]) => {
    const picked = names.map((raw) => {
      const [name, times = "1"] = raw.split("*");
      const menu = menus.find((m) => m.brand === c.brand && m.name === name);
      if (!menu || menu.kcal == null) throw new Error(`비교 목록: "${c.brand} ${name}"의 열량을 CSV에서 못 찾았어요`);
      used.push(menu);
      return { menu, n: Number(times) };
    });
    return {
      picked,
      side: {
        items: picked.map(({ menu, n }) => (n > 1 ? `${menu.name} ${amountLabel(menu.basis, n)}` : menu.name)),
        icons: picked.flatMap(({ menu, n }) => Array<string>(n).fill(icon(menu))),
        proteinG: picked.some(({ menu }) => menu.proteinG == null) ? null : Math.round(picked.reduce((s, { menu, n }) => s + menu.proteinG! * n, 0)),
        kcal: Math.round(picked.reduce((s, { menu, n }) => s + menu.kcal! * n, 0)),
      },
    };
  };
  const { side: heavy } = side(c.heavy);
  const { side: light, picked } = side(c.light);
  if (light.kcal >= heavy.kcal) throw new Error(`비교 목록: ${c.brand} "${light.items.join(" + ")}"이 더 가볍지 않아요`);
  const main = picked[0].menu;
  return {
    id: `b${index}`,
    brand: c.brand,
    category: main.category,
    per: basisUnit(main.basis).endsWith("g") ? basisUnit(main.basis) : null,
    main: { id: main.id, brand: main.brand, name: main.name },
    heavy,
    light,
    diff: heavy.kcal - light.kcal,
    sources: [...new Map(used.map((m) => [m.sourceUrl, { label: m.sourceLabel, url: m.sourceUrl }])).values()],
    userDb: used.some((m) => m.reliability === "사용자DB" || m.reliability === "검증필요" || !!m.note?.includes("사용자DB")),
  };
}

/** 화면용: CSV를 바꾸다 한 쌍이 깨져도 사이트 전체가 멈추지 않게 그 쌍만 뺀다 */
export function resolveBattles(configs: BattleConfig[], menus: Menu[]): Battle[] {
  return configs.flatMap((c, i) => {
    try {
      return [resolveBattle(c, menus, i)];
    } catch (e) {
      console.warn((e as Error).message);
      return [];
    }
  });
}

/** 먹은 양: ("1개(223g)", 2) → "2개", ("100g", 3) → "300g" */
export function amountLabel(basis: string, n: number): string {
  const m = basisUnit(basis).match(/^(\d+)(.+)$/);
  return m ? `${Number(m[1]) * n}${m[2]}` : `${n}인분`;
}
