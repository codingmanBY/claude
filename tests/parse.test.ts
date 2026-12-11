import { describe, expect, it } from "vitest";
import { parseCsv } from "../src/lib/csv";
import { parseMenusCsv, toNumberOrNull } from "../src/lib/parseMenus";
import { FIXTURE_CSV } from "./fixture";

describe("parseCsv", () => {
  it("BOM, CRLF, 따옴표 안 쉼표/따옴표를 처리한다", () => {
    expect(parseCsv('﻿a,b\r\n"x, y","say ""hi"""\r\n')).toEqual([
      ["a", "b"],
      ["x, y", 'say "hi"'],
    ]);
  });
  it("빈 줄은 무시한다", () => {
    expect(parseCsv("a\n\n\nb\n")).toEqual([["a"], ["b"]]);
  });
});

describe("toNumberOrNull", () => {
  it("빈 값은 0이 아니라 null", () => {
    expect(toNumberOrNull("")).toBeNull();
    expect(toNumberOrNull("  ")).toBeNull();
    expect(toNumberOrNull("-")).toBeNull();
    expect(toNumberOrNull("미공개")).toBeNull();
    expect(toNumberOrNull(undefined)).toBeNull();
  });
  it("쉼표가 들어간 숫자", () => {
    expect(toNumberOrNull("1,234.5")).toBe(1234.5);
    expect(toNumberOrNull("0")).toBe(0);
  });
});

describe("parseMenusCsv", () => {
  const data = parseMenusCsv(FIXTURE_CSV);
  it("기준값 행은 메뉴가 아니라 baselines로 분리", () => {
    expect(data.baselines).toHaveLength(1);
    expect(data.menus.map((m) => m.brand)).not.toContain("평균(기준값)");
    expect(data.menus).toHaveLength(7);
  });
  it("빈 셀은 null로 남긴다", () => {
    const c = data.menus.find((m) => m.brand === "테스트C")!;
    expect(c.sugarG).toBeNull();
    expect(c.satFatG).toBeNull();
    expect(c.note).toBeNull();
    const g = data.menus.find((m) => m.brand === "테스트G")!;
    expect(g.basisGrams).toBeNull();
  });
  it("타입이 맞게 변환된다", () => {
    const b = data.menus.find((m) => m.brand === "테스트B")!;
    expect(b).toMatchObject({ kcal: 1000, sodiumMg: 636, reliability: "공공조사", note: "메모, 쉼표 포함", basis: "100g", basisGrams: 100 });
  });
  it("필수 컬럼이 없으면 에러", () => {
    expect(() => parseMenusCsv("카테고리,브랜드\n치킨,A\n")).toThrow(/메뉴/);
  });
  it("모르는 신뢰도는 검증필요로 내리고 경고", () => {
    const warns: string[] = [];
    const csv = FIXTURE_CSV.replace("업체공개,A사", "몰라요,A사");
    const d = parseMenusCsv(csv, (w) => warns.push(w));
    expect(d.menus.find((m) => m.brand === "테스트A")!.reliability).toBe("검증필요");
    expect(warns).toHaveLength(1);
  });
});

describe("데이터 점검 경고", () => {
  const warnsFor = (csv: string) => {
    const w: string[] = [];
    parseMenusCsv(csv, (m) => w.push(m));
    return w;
  };
  it("깨끗한 데이터는 경고 없음", () => {
    expect(warnsFor(FIXTURE_CSV)).toEqual([]);
  });
  it("숫자 칸에 글자가 있으면 미공개로 두고 경고", () => {
    const csv = FIXTURE_CSV.replace("테스트A,구이,100g,100,200", "테스트A,구이,100g,100,약 200");
    const d = parseMenusCsv(csv);
    expect(d.menus.find((m) => m.brand === "테스트A")!.kcal).toBeNull();
    expect(warnsFor(csv).some((w) => w.includes("약 200"))).toBe(true);
  });
  it("기준량에 무게가 있는데 기준량_g가 비면 경고", () => {
    const csv = FIXTURE_CSV.replace("1조각(150g),150,400", "1조각(150g),,400");
    expect(warnsFor(csv).some((w) => w.includes("기준량_g가 비어"))).toBe(true);
  });
  it("중복 메뉴, 확인일 형식", () => {
    const dup = FIXTURE_CSV + "치킨,테스트A,구이,100g,100,200,350,1,2,25,업체공개,A사,https://example.com/1,,2026/01/02\r\n";
    const w = warnsFor(dup);
    expect(w.some((x) => x.includes("두 번"))).toBe(true);
    expect(w.some((x) => x.includes("확인일"))).toBe(true);
  });
});
