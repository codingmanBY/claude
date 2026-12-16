import { describe, expect, it } from "vitest";
import { parseMenusCsv } from "../src/lib/parseMenus";
import {
  averageKcalByGroup,
  estimatedFatGrams,
  pickRecommendation,
  savedKcal,
  scoreMenus,
  searchMenus,
  sortMenus,
} from "../src/lib/compare";
import { FIXTURE_CSV } from "./fixture";

const { menus, baselines } = parseMenusCsv(FIXTURE_CSV);
const scored = scoreMenus(menus, baselines);
const by = (brand: string) => scored.find((m) => m.brand === brand)!;

describe("평균", () => {
  it("기준값 행의 공식 평균을 우선한다", () => {
    expect(averageKcalByGroup(menus, baselines).get("치킨__100g")).toBe(300);
  });
  it("기준값이 없으면 메뉴 평균 (빨강 포함, 검증필요 제외)", () => {
    const avg = averageKcalByGroup(menus, []);
    expect(avg.get("치킨__100g")).toBeCloseTo((200 + 1000 + 320) / 3);
  });
  it("같은 카테고리라도 기준량이 다르면 섞지 않는다", () => {
    const avg = averageKcalByGroup(menus, []);
    expect(avg.get("피자__1조각")).toBe(350);
    expect(avg.has("피자__100g")).toBe(false);
  });
  it("평균 대비 차이", () => {
    expect(by("테스트A").kcalDiff).toBe(-100);
  });
});

describe("정렬", () => {
  it("초록 → 노랑 → 보류/부족 → 빨강, 같은 색은 열량 낮은 순", () => {
    const order = sortMenus(scored).map((m) => m.brand);
    expect(order[0]).toBe("테스트A"); // 초록
    expect(order.indexOf("테스트C")).toBeLessThan(order.indexOf("테스트G")); // 노랑 < 보류
    expect(order.slice(-2).sort()).toEqual(["테스트B", "테스트E"]); // 빨강은 맨 뒤
  });
  it("단백질 높은 순, 값 없으면 맨 뒤", () => {
    const order = sortMenus(scored, "protein");
    expect(order[0].proteinG).toBe(25);
    expect(order.at(-1)!.proteinG).toBeNull();
  });
  it("나트륨 낮은 순은 100g 환산값 기준", () => {
    const order = sortMenus(scored, "sodium").map((m) => m.brand);
    expect(order[0]).toBe("테스트A");
  });
});

describe("추천과 누적", () => {
  it("초록 중 열량이 가장 낮은 메뉴", () => {
    expect(pickRecommendation(scored)?.brand).toBe("테스트A");
    expect(pickRecommendation(scored.filter((m) => m.judgement.light !== "green"))).toBeNull();
  });
  it("아낀 칼로리는 음수면 0", () => {
    expect(savedKcal(by("테스트A"))).toBe(100);
    expect(savedKcal(by("테스트B"))).toBe(0);
    expect(savedKcal({ avgKcal: null, kcal: 100 })).toBe(0);
  });
  it("7,700kcal ≈ 1kg", () => {
    expect(estimatedFatGrams(7700)).toBe(1000);
    expect(estimatedFatGrams(770)).toBe(100);
  });
});

describe("검색", () => {
  it("카테고리 이름이면 그 카테고리 전체", () => {
    expect(searchMenus(menus, "피자")).toHaveLength(2);
  });
  it("메뉴명/브랜드 부분 일치, 공백 무시", () => {
    expect(searchMenus(menus, "양념").map((m) => m.brand)).toEqual(["테스트B"]);
    expect(searchMenus(menus, "테스트 A 구이")).toHaveLength(1);
  });
});

describe("먹는 단위로 비교 그룹 만들기", () => {
  it("괄호 안 무게는 무시한다", async () => {
    const { basisUnit, groupKey } = await import("../src/lib/compare");
    expect(basisUnit("1개(223g)")).toBe("1개");
    expect(basisUnit("1조각(108g)")).toBe("1조각");
    expect(basisUnit("100g(먹는 부분)")).toBe("100g");
    expect(groupKey({ category: "버거", basis: "1개(223g)" })).toBe(groupKey({ category: "버거", basis: "1개(286g)" }));
    expect(groupKey({ category: "치킨", basis: "100g" })).not.toBe(groupKey({ category: "치킨", basis: "1개(292g)" }));
  });
});
