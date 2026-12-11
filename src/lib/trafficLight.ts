import { THRESHOLDS, type ThresholdKey } from "../../config/thresholds";
import type { Menu } from "../types/menu";

export type Light = "green" | "yellow" | "red" | "pending" | "nodata";
// pending = 판정 보류(기준량 그램 모름), nodata = 자료 부족(값이 하나도 없음)

export type Judgement = {
  light: Light;
  /** 카드 색을 결정한 항목 (초록/노랑/빨강일 때) */
  decidedBy: ThresholdKey | null;
  /** 100g 환산값 */
  per100g: Partial<Record<ThresholdKey, number>>;
  reason: string;
};

const KEYS = Object.keys(THRESHOLDS) as ThresholdKey[];
const RANK: Record<"green" | "yellow" | "red", number> = { green: 0, yellow: 1, red: 2 };

export function to100g(value: number, basisGrams: number): number {
  return (value * 100) / basisGrams;
}

function fmt(key: ThresholdKey, v: number): string {
  const t = THRESHOLDS[key];
  const n = t.unit === "mg" ? Math.round(v).toLocaleString("ko-KR") : (Math.round(v * 10) / 10).toString();
  return `${t.label} ${n}${t.unit}`;
}

export function levelOf(key: ThresholdKey, per100: number): "green" | "yellow" | "red" {
  const t = THRESHOLDS[key];
  if (per100 >= t.red) return "red";
  if (per100 >= t.yellow) return "yellow";
  return "green";
}

type JudgeInput = Pick<Menu, "basisGrams" | ThresholdKey>;

export function judge(menu: JudgeInput): Judgement {
  const present = KEYS.filter((k) => menu[k] != null);
  if (present.length === 0) {
    return { light: "nodata", decidedBy: null, per100g: {}, reason: "자료가 부족해요" };
  }
  if (menu.basisGrams == null || menu.basisGrams <= 0) {
    return {
      light: "pending",
      decidedBy: null,
      per100g: {},
      reason: "기준량 무게를 몰라서 판정은 보류했어요",
    };
  }

  const per100g: Partial<Record<ThresholdKey, number>> = {};
  let worst: { key: ThresholdKey; level: "green" | "yellow" | "red"; ratio: number } | null = null;
  for (const k of present) {
    const v = to100g(menu[k] as number, menu.basisGrams);
    per100g[k] = v;
    const level = levelOf(k, v);
    const ratio = v / THRESHOLDS[k].red; // 같은 색끼리는 빨강 기준에 더 가까운 항목이 이유가 된다
    if (!worst || RANK[level] > RANK[worst.level] || (RANK[level] === RANK[worst.level] && ratio > worst.ratio)) {
      worst = { key: k, level, ratio };
    }
  }

  const w = worst!;
  const value = fmt(w.key, per100g[w.key]!);
  const tail =
    w.level === "red" ? "100g 기준으로 높은 편" : w.level === "yellow" ? "100g 기준으로 좀 있는 편" : "100g 기준으로 낮은 편";
  return { light: w.level, decidedBy: w.key, per100g, reason: `${value}, ${tail}` };
}
