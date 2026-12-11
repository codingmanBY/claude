/**
 * 신호등 기준값 (모두 100g 기준).
 * 숫자만 바꾸면 앱 전체 판정이 바뀝니다.
 */
export const THRESHOLDS = {
  sodiumMg: { label: "나트륨", unit: "mg", yellow: 400, red: 500 },
  sugarG: { label: "당류", unit: "g", yellow: 5, red: 10 },
  satFatG: { label: "포화지방", unit: "g", yellow: 3, red: 5 },
} as const;

export type ThresholdKey = keyof typeof THRESHOLDS;

/** 체지방 환산 기준: 7,700kcal ≈ 1kg (추정치) */
export const KCAL_PER_KG_FAT = 7700;

/** 평균 행으로 쓰이는 브랜드 이름 */
export const BASELINE_BRAND = "평균(기준값)";
