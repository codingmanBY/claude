import { describe, expect, it } from "vitest";
import { shareCopy } from "../src/lib/shareCard";

describe("shareCopy", () => {
  const now = new Date(2026, 11, 11);
  it("카테고리와 숫자가 들어간다", () => {
    const t = shareCopy({ total: 1240, count: 5, category: "치킨", now });
    expect(t.lead).toBe("이번 달 치킨 먹고도");
    expect(t.number).toBe("1,240");
    expect(t.month).toBe("2026년 12월");
    expect(t.text).toBe("이번 달 치킨 먹고도 1,240kcal 아낌 · 배달에 만족");
  });
  it("하루 권장량으로 바꾼다", () => {
    expect(shareCopy({ total: 3000, count: 1, category: "피자", now }).days).toBe("1.5일치");
    expect(shareCopy({ total: 700, count: 1, category: "피자", now }).days).toBe("0.4일치");
  });
  it("카테고리가 없으면 '배달'", () => {
    expect(shareCopy({ total: 0, count: 0, category: null, now }).lead).toBe("이번 달 배달 먹고도");
  });
});
