export const RELIABILITIES = ["공공조사", "업체공개", "사용자DB", "검증필요"] as const;
export type Reliability = (typeof RELIABILITIES)[number];

export type Menu = {
  id: string;
  category: string;
  brand: string;
  name: string;
  basis: string; // "100g" | "1조각(150g)" | "1개" ...
  basisGrams: number | null;
  kcal: number | null;
  sodiumMg: number | null;
  sugarG: number | null;
  satFatG: number | null;
  proteinG: number | null;
  reliability: Reliability;
  sourceLabel: string;
  sourceUrl: string;
  note: string | null;
  checkedAt: string; // 자료 확인 날짜
};

/** 브랜드가 "평균(기준값)"인 행. 메뉴로 보여주지 않고 카테고리 기준선으로만 쓴다. */
export type Baseline = Omit<Menu, "id" | "brand" | "name"> & { id: string };

export type MenuData = {
  menus: Menu[];
  baselines: Baseline[];
  /** 출처에 "샘플"이 들어간 행이 있으면 true → 화면에 샘플 데이터 안내를 띄운다 */
  isSample: boolean;
};
