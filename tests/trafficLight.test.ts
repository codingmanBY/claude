import { describe, expect, it } from "vitest";
import { judge, levelOf } from "../src/lib/trafficLight";

const base = { basisGrams: 100, sodiumMg: null, sugarG: null, satFatG: null };

describe("levelOf 경계값", () => {
  it("나트륨 399 초록 / 400 노랑 / 500 빨강", () => {
    expect(levelOf("sodiumMg", 399)).toBe("green");
    expect(levelOf("sodiumMg", 400)).toBe("yellow");
    expect(levelOf("sodiumMg", 499)).toBe("yellow");
    expect(levelOf("sodiumMg", 500)).toBe("red");
  });
  it("당류 5/10, 포화지방 3/5", () => {
    expect(levelOf("sugarG", 4.9)).toBe("green");
    expect(levelOf("sugarG", 5)).toBe("yellow");
    expect(levelOf("sugarG", 10)).toBe("red");
    expect(levelOf("satFatG", 3)).toBe("yellow");
    expect(levelOf("satFatG", 5)).toBe("red");
  });
});

describe("judge", () => {
  it("가장 나쁜 색을 쓰고 이유에 그 항목을 쓴다", () => {
    const j = judge({ ...base, sodiumMg: 636, sugarG: 1, satFatG: 3.5 });
    expect(j.light).toBe("red");
    expect(j.decidedBy).toBe("sodiumMg");
    expect(j.reason).toBe("나트륨 636mg, 100g 기준으로 높은 편");
  });
  it("1조각(150g)은 100g으로 환산해서 판정", () => {
    // 나트륨 675mg / 150g = 450mg/100g → 노랑
    const j = judge({ basisGrams: 150, sodiumMg: 675, sugarG: null, satFatG: null });
    expect(j.light).toBe("yellow");
    expect(j.per100g.sodiumMg).toBe(450);
    expect(j.reason).toContain("나트륨 450mg");
  });
  it("그램을 모르면 판정 보류", () => {
    expect(judge({ ...base, basisGrams: null, sodiumMg: 900 }).light).toBe("pending");
  });
  it("값이 하나도 없으면 자료 부족 (그램이 없어도 자료 부족이 우선)", () => {
    expect(judge(base).light).toBe("nodata");
    expect(judge({ ...base, basisGrams: null }).light).toBe("nodata");
  });
  it("일부 값만 있어도 있는 값으로 판정", () => {
    expect(judge({ ...base, sugarG: 2 }).light).toBe("green");
  });
  it("같은 색이면 빨강 기준에 더 가까운 항목이 이유", () => {
    // 나트륨 410/500 = 0.82, 포화지방 4.5/5 = 0.9 → 포화지방
    const j = judge({ ...base, sodiumMg: 410, satFatG: 4.5 });
    expect(j.light).toBe("yellow");
    expect(j.decidedBy).toBe("satFatG");
  });
});
