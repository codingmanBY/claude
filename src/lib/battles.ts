import type { BattleConfig } from "../../config/battles";
import type { Menu } from "../types/menu";
import { basisUnit } from "./compare";

/** 한쪽에 들어간 메뉴 하나. label은 화면에 보일 이름("포테이토 씬 2조각") */
export type Part = { label: string; category: string; kcal: number };

export type Side = {
  items: string[];
  parts: Part[];
  kcal: number;
  proteinG: number | null; // 하나라도 미공개면 null
};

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

const label = (menu: Menu, n: number) => (n > 1 ? `${menu.name} ${amountLabel(menu.basis, n)}` : menu.name);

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
        items: picked.map(({ menu, n }) => label(menu, n)),
        parts: picked.map(({ menu, n }) => ({ label: label(menu, n), category: menu.category, kcal: Math.round(menu.kcal! * n) })),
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

/** 소수 첫째 자리까지만: 0.30000000000000004 → 0.3 */
const round1 = (x: number) => Math.round(x * 10) / 10;

/** 먹은 양: ("1개(223g)", 2) → "2개", ("100g", 3) → "300g", ("1인분", 0.5) → "0.5인분" */
export function amountLabel(basis: string, n: number): string {
  const m = basisUnit(basis).match(/^(\d+)(.+)$/);
  return m ? `${round1(Number(m[1]) * n)}${m[2]}` : `${round1(n)}인분`;
}

/** 정렬 방법. 첫 번째가 기본 */
export const SORTS = [
  { id: "default", label: "기본순" },
  { id: "saved", label: "많이 아끼는 순" },
  { id: "light", label: "칼로리 낮은 순" },
] as const;
export type SortId = (typeof SORTS)[number]["id"];

/**
 * 정렬. 치킨처럼 "100g 기준" 카드는 한 끼 전체 카드와 숫자를 바로 비교할 수 없어서
 * (100g 236kcal이 버거 세트보다 가벼워 보이면 안 된다) 항상 뒤로 모아서 그 안에서만 정렬한다.
 */
export function sortBattles(list: Battle[], sort: SortId): Battle[] {
  if (sort === "default") return list; // 기본: config/battles.ts에 적은 순서
  const key = (b: Battle) => (sort === "saved" ? -b.diff : b.light.kcal);
  return list.toSorted((a, b) => Number(a.per != null) - Number(b.per != null) || key(a) - key(b));
}

/**
 * "뭐가 바뀌었는지" 한 단계씩.
 * - 양쪽에 똑같이 있는 메뉴는 그대로라서 뺀다 (빅맥 → 빅맥)
 * - 같은 종류(버거끼리, 음료끼리…)는 "A → B"로 짝짓는다
 * - 짝이 없으면 "빼기" 또는 "추가"
 */
export type Step = { type: "swap"; from: string; to: string } | { type: "remove"; from: string } | { type: "add"; to: string };

export function swapSteps(heavy: Side, light: Side): Step[] {
  const removed = heavy.parts.filter((h) => !light.parts.some((l) => l.label === h.label));
  const added = light.parts.filter((l) => !heavy.parts.some((h) => h.label === l.label));
  const steps: Step[] = [];
  for (const h of removed) {
    const i = added.findIndex((a) => a.category === h.category);
    if (i >= 0) steps.push({ type: "swap", from: h.label, to: added.splice(i, 1)[0].label });
    else steps.push({ type: "remove", from: h.label });
  }
  // 짝을 못 찾은 사이드는 위에서 이미 "빼기"가 됐으니, 남은 추가 메뉴 중 사이드는 앞의 빼기와 짝지어 바꾸기로 본다
  for (const a of added) {
    const j = steps.findIndex((st) => st.type === "remove");
    if (j >= 0) steps[j] = { type: "swap", from: (steps[j] as { from: string }).from, to: a.label };
    else steps.push({ type: "add", to: a.label });
  }
  return steps;
}
