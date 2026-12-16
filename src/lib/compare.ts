import { KCAL_PER_KG_FAT } from "../../config/thresholds";
import type { Baseline, Menu } from "../types/menu";
import { judge, type Judgement, type Light } from "./trafficLight";

/**
 * 먹는 단위: 괄호 안 무게를 뺀 기준량. "1개(223g)" → "1개", "100g(먹는 부분)" → "100g"
 * 버거는 1개끼리, 피자는 1조각끼리, 치킨은 100g끼리 비교한다.
 */
export function basisUnit(basis: string): string {
  return basis.replace(/\(.*?\)/g, "").replace(/\s+/g, "").trim();
}

/** 비교 그룹: 같은 카테고리 + 같은 먹는 단위 */
export function groupKey(m: { category: string; basis: string }): string {
  return `${m.category}__${basisUnit(m.basis)}`;
}

/**
 * 그룹별 평균 열량.
 * - 기준값 행에 공식 평균 열량이 있으면 그 값을 우선
 * - 없으면 같은 그룹에서 열량 값이 있는 메뉴 평균 (빨강 포함, "검증필요" 제외)
 */
export function averageKcalByGroup(menus: Menu[], baselines: Baseline[]): Map<string, number> {
  const out = new Map<string, number>();
  const sums = new Map<string, { sum: number; n: number }>();
  for (const m of menus) {
    if (m.reliability === "검증필요" || m.kcal == null) continue;
    const k = groupKey(m);
    const s = sums.get(k) ?? { sum: 0, n: 0 };
    s.sum += m.kcal;
    s.n += 1;
    sums.set(k, s);
  }
  for (const [k, s] of sums) out.set(k, s.sum / s.n);
  for (const b of baselines) if (b.kcal != null) out.set(groupKey(b), b.kcal);
  return out;
}

export type ScoredMenu = Menu & {
  judgement: Judgement;
  avgKcal: number | null;
  /** 메뉴 열량 − 평균. 음수면 평균보다 덜. */
  kcalDiff: number | null;
};

export function scoreMenus(menus: Menu[], baselines: Baseline[]): ScoredMenu[] {
  const avg = averageKcalByGroup(menus, baselines);
  return menus.map((m) => {
    const a = avg.get(groupKey(m)) ?? null;
    return {
      ...m,
      judgement: judge(m),
      avgKcal: a,
      kcalDiff: a != null && m.kcal != null ? Math.round(m.kcal - a) : null,
    };
  });
}

const LIGHT_ORDER: Record<Light, number> = { green: 0, yellow: 1, pending: 2, nodata: 3, red: 4 };
const nullLast = (a: number | null, b: number | null, dir: 1 | -1) => {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  return (a - b) * dir;
};

export type SortMode = "light" | "sodium" | "protein";

export function sortMenus(list: ScoredMenu[], mode: SortMode = "light"): ScoredMenu[] {
  const copy = [...list];
  copy.sort((a, b) => {
    if (mode === "sodium") return nullLast(a.judgement.per100g.sodiumMg ?? a.sodiumMg, b.judgement.per100g.sodiumMg ?? b.sodiumMg, 1);
    if (mode === "protein") return nullLast(a.proteinG, b.proteinG, -1);
    const d = LIGHT_ORDER[a.judgement.light] - LIGHT_ORDER[b.judgement.light];
    return d !== 0 ? d : nullLast(a.kcal, b.kcal, 1);
  });
  return copy;
}

/** 초록 중 열량이 가장 낮은 메뉴 */
export function pickRecommendation(list: ScoredMenu[]): ScoredMenu | null {
  const greens = list.filter((m) => m.judgement.light === "green" && m.kcal != null);
  if (greens.length === 0) return null;
  return greens.reduce((best, m) => (m.kcal! < best.kcal! ? m : best));
}

/** "이걸로 먹었어요" 누적량: 평균 − 메뉴 열량, 음수면 0 */
export function savedKcal(m: Pick<ScoredMenu, "avgKcal" | "kcal">): number {
  if (m.avgKcal == null || m.kcal == null) return 0;
  return Math.max(0, Math.round(m.avgKcal - m.kcal));
}

/** 체지방 추정 (g) */
export function estimatedFatGrams(kcal: number): number {
  return Math.round((kcal / KCAL_PER_KG_FAT) * 1000);
}

/** 카테고리 이름과 같으면 그 카테고리, 아니면 브랜드/메뉴명 부분 일치 */
export function searchMenus<T extends Menu>(list: T[], query: string): T[] {
  const q = query.trim().replace(/\s+/g, "").toLowerCase();
  if (!q) return list;
  const norm = (s: string) => s.replace(/\s+/g, "").toLowerCase();
  const byCategory = list.filter((m) => norm(m.category) === q);
  if (byCategory.length > 0) return byCategory;
  return list.filter((m) => norm(m.category).includes(q) || norm(m.brand).includes(q) || norm(m.name).includes(q) || norm(m.brand + m.name).includes(q));
}
