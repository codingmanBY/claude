import { BASELINE_BRAND } from "../../config/thresholds";
import { RELIABILITIES, type Baseline, type Menu, type MenuData, type Reliability } from "../types/menu";
import { parseCsv } from "./csv";
import { groupKey } from "./compare";

const COLUMNS = {
  category: "카테고리",
  brand: "브랜드",
  name: "메뉴",
  basis: "기준량",
  basisGrams: "기준량_g",
  kcal: "열량(kcal)",
  sodiumMg: "나트륨(mg)",
  sugarG: "당류(g)",
  satFatG: "포화지방(g)",
  proteinG: "단백질(g)",
  reliability: "자료 신뢰도",
  sourceLabel: "출처",
  sourceUrl: "출처URL",
  note: "메모",
  checkedAt: "확인일",
} as const;

/** 빈 셀, "-", "미공개" 등은 null. 절대 0으로 채우지 않는다. */
const EMPTY_TOKENS = new Set(["", "-", "미공개", "N/A"]);
function isEmptyToken(raw: string | undefined): boolean {
  return EMPTY_TOKENS.has((raw ?? "").trim().toUpperCase() === "N/A" ? "N/A" : (raw ?? "").trim());
}

export function toNumberOrNull(raw: string | undefined): number | null {
  if (raw == null) return null;
  const s = raw.trim().replace(/,/g, "");
  if (s === "" || s === "-" || s === "미공개" || s.toUpperCase() === "N/A") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function toTextOrNull(raw: string | undefined): string | null {
  const s = (raw ?? "").trim();
  return s === "" ? null : s;
}

export function toReliability(raw: string | undefined, warn?: (m: string) => void): Reliability {
  const s = (raw ?? "").trim();
  if ((RELIABILITIES as readonly string[]).includes(s)) return s as Reliability;
  warn?.(`알 수 없는 자료 신뢰도 "${s}" → "검증필요"로 처리`);
  return "검증필요";
}

export function parseMenusCsv(text: string, warn: (m: string) => void = () => {}): MenuData {
  const [header, ...body] = parseCsv(text);
  if (!header) throw new Error("CSV가 비어 있어요");
  const headerTrim = header.map((h) => h.trim());

  const idx = {} as Record<keyof typeof COLUMNS, number>;
  for (const [key, col] of Object.entries(COLUMNS) as [keyof typeof COLUMNS, string][]) {
    const i = headerTrim.indexOf(col);
    if (i === -1) throw new Error(`CSV에 "${col}" 컬럼이 없어요`);
    idx[key] = i;
  }

  const menus: Menu[] = [];
  const baselines: Baseline[] = [];

  body.forEach((cells, rowIdx) => {
    const get = (k: keyof typeof COLUMNS) => cells[idx[k]];
    const line = rowIdx + 2;
    const num = (k: keyof typeof COLUMNS) => {
      const raw = get(k);
      const v = toNumberOrNull(raw);
      if (v == null && !isEmptyToken(raw)) warn(`${line}행: "${COLUMNS[k]}" 값 "${raw}"은 숫자가 아니라서 미공개로 처리`);
      return v;
    };
    const common = {
      category: (get("category") ?? "").trim(),
      basis: (get("basis") ?? "").trim(),
      basisGrams: num("basisGrams"),
      kcal: num("kcal"),
      sodiumMg: num("sodiumMg"),
      sugarG: num("sugarG"),
      satFatG: num("satFatG"),
      proteinG: num("proteinG"),
      reliability: toReliability(get("reliability"), (m) => warn(`${line}행: ${m}`)),
      sourceLabel: (get("sourceLabel") ?? "").trim(),
      sourceUrl: (get("sourceUrl") ?? "").trim(),
      note: toTextOrNull(get("note")),
      checkedAt: (get("checkedAt") ?? "").trim(),
    };
    if (!common.category) {
      warn(`${line}행: 카테고리가 비어 있어 건너뜀`);
      return;
    }
    const brand = (get("brand") ?? "").trim();
    if (brand === BASELINE_BRAND) {
      baselines.push({ id: `baseline-${line}`, ...common });
      return;
    }
    menus.push({ id: `m${line}`, brand, name: (get("name") ?? "").trim(), ...common });
  });

  checkRows(menus, baselines, warn);
  const isSample = [...menus, ...baselines].some((r) => r.sourceLabel.includes("샘플"));
  return { menus, baselines, isSample };
}

/** 데이터 담당자가 실수하기 쉬운 부분을 빌드 때 알려준다. 데이터는 바꾸지 않는다. */
function checkRows(menus: Menu[], baselines: Baseline[], warn: (m: string) => void) {
  const seen = new Set<string>();
  for (const m of menus) {
    const label = `${m.category} · ${m.brand} ${m.name}`;
    const key = `${m.category}|${m.brand}|${m.name}|${m.basis}`;
    if (seen.has(key)) warn(`${label}: 같은 메뉴가 두 번 있어요`);
    seen.add(key);
    if (!m.brand || !m.name) warn(`${label}: 브랜드나 메뉴 이름이 비어 있어요`);
    if (m.kcal == null) warn(`${label}: 열량이 비어 있어서 평균 비교가 안 돼요`);
    const g = m.basis.match(/(\d+(?:\.\d+)?)\s*g/);
    if (g && m.basisGrams == null) warn(`${label}: 기준량 "${m.basis}"에 무게가 있는데 기준량_g가 비어 있어요`);
    if (g && m.basisGrams != null && Number(g[1]) !== m.basisGrams) warn(`${label}: 기준량 "${m.basis}"과 기준량_g ${m.basisGrams}가 달라요`);
  }
  for (const r of [...menus, ...baselines]) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.checkedAt)) warn(`${r.id}: 확인일 "${r.checkedAt}"은 2026-12-11 같은 형식이어야 해요`);
    if (r.sourceUrl && !/^https?:\/\//.test(r.sourceUrl)) warn(`${r.id}: 출처URL이 http로 시작하지 않아요`);
    if (!r.sourceUrl && !r.sourceLabel.includes("샘플")) warn(`${r.id}: 출처URL이 비어 있어요 (카드에 링크가 안 나와요)`);
  }
  const groups = new Set(menus.map(groupKey));
  for (const b of baselines) if (!groups.has(groupKey(b))) warn(`기준값 ${b.category} (${b.basis}): 같은 카테고리·먹는 단위 메뉴가 없어서 쓰이지 않아요`);
}
