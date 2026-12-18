/** "이걸로 먹었어요" 기록. MVP는 localStorage에만 저장한다. */
export type EatRecord = {
  id: string;
  menuId: string;
  menuName?: string; // menuId는 CSV 줄 번호라 바뀔 수 있어서 이름도 남긴다 (옛 기록엔 없음)
  amount?: string; // "2개", "300g"
  category: string;
  savedKcal: number;
  at: string; // ISO
};

export const STORAGE_KEY = "baedal:eaten:v1";

function isRecord(x: unknown): x is EatRecord {
  if (!x || typeof x !== "object") return false;
  const r = x as Record<string, unknown>;
  return typeof r.id === "string" && typeof r.menuId === "string" && typeof r.category === "string" && typeof r.savedKcal === "number" && typeof r.at === "string";
}

export function parseRecords(raw: string | null): EatRecord[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter(isRecord) : [];
  } catch {
    return [];
  }
}

export function sameMonth(iso: string, now: Date): boolean {
  const d = new Date(iso);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

export function monthRecords(records: EatRecord[], now: Date = new Date()): EatRecord[] {
  return records.filter((r) => sameMonth(r.at, now));
}

export function monthTotal(records: EatRecord[], now: Date = new Date()): number {
  return monthRecords(records, now).reduce((s, r) => s + Math.max(0, r.savedKcal), 0);
}

/** 이 시간 안에 "먹었어요"를 또 누르면 기록하지 않는다 (연타·장난 방지) */
export const REPEAT_BLOCK_MS = 60_000;

export function isTooSoon(records: EatRecord[], now: Date = new Date()): boolean {
  return records.some((r) => {
    const passed = now.getTime() - new Date(r.at).getTime();
    return passed >= 0 && passed < REPEAT_BLOCK_MS;
  });
}

/** 이번 달 가장 많이 먹은 카테고리 (공유 카드 문구용) */
export function topCategory(records: EatRecord[], now: Date = new Date()): string | null {
  const counts = new Map<string, number>();
  for (const r of monthRecords(records, now)) counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
  let best: string | null = null;
  let n = 0;
  for (const [c, k] of counts) if (k > n) [best, n] = [c, k];
  return best;
}

/** 달력용: 그 달의 날짜(1~31)별로 아낀 칼로리와 기록. month0은 0=1월 */
export function dailySaved(records: EatRecord[], year: number, month0: number): Map<number, { kcal: number; records: EatRecord[] }> {
  const days = new Map<number, { kcal: number; records: EatRecord[] }>();
  for (const r of records) {
    const d = new Date(r.at);
    if (d.getFullYear() !== year || d.getMonth() !== month0) continue;
    const day = days.get(d.getDate()) ?? { kcal: 0, records: [] };
    day.kcal += Math.max(0, r.savedKcal);
    day.records.push(r);
    days.set(d.getDate(), day);
  }
  return days;
}

/** 달력 칸 진하기 0~4. 0은 기록 없음, 1은 기록은 있지만 아낀 게 거의 없음 */
export function savedLevel(kcal: number, hasRecord: boolean): 0 | 1 | 2 | 3 | 4 {
  if (!hasRecord) return 0;
  if (kcal >= 800) return 4;
  if (kcal >= 400) return 3;
  if (kcal >= 100) return 2;
  return 1;
}

// ---- 저장소 (try/catch로 감싸서, 사파리 사생활 보호 모드 등에서도 앱이 죽지 않게) ----

let cache: EatRecord[] | null = null;
const listeners = new Set<() => void>();
const EMPTY: EatRecord[] = [];

function read(): EatRecord[] {
  if (cache) return cache;
  try {
    cache = parseRecords(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: EatRecord[]) {
  cache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 저장 실패해도 이번 세션 동안은 메모리에 남는다
  }
  listeners.forEach((l) => l());
}

export const recordStore = {
  subscribe(l: () => void) {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        cache = null;
        l();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener("storage", onStorage);
    };
  },
  getSnapshot: read,
  getServerSnapshot: () => EMPTY,
  add(r: Omit<EatRecord, "id" | "at">): EatRecord {
    const rec: EatRecord = { ...r, savedKcal: Math.max(0, Math.round(r.savedKcal)), id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: new Date().toISOString() };
    write([...read(), rec]);
    return rec;
  },
  remove(id: string) {
    write(read().filter((r) => r.id !== id));
  },
};
