"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { isTooSoon, monthRecords, monthTotal, recordStore, topCategory } from "@/lib/records";
import { track } from "@/lib/analytics";
import { amountLabel, type Battle } from "@/lib/battles";
import BattleCard from "./BattleCard";
import AmountDialog, { type Eating } from "./AmountDialog";
import SavedSummary from "./SavedSummary";
import Toast, { type ToastState } from "./Toast";
import SettingsButton from "./SettingsButton";
import { Burger, Chicken, Pizza } from "./icons";
import { copiedMessage, openOrderApp, orderAppStore, orderQuery } from "@/lib/order";
import { APP_OPEN_TIMEOUT_MS, ORDER_APPS } from "../../config/orderApps";

type Props = { battles: Battle[]; isSample: boolean };

const noopSubscribe = () => () => {};
const clientMonthKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

// 고른 음식 종류는 주소 끝(#치킨)에 둔다: 뒤로가기가 되고, 링크로 보낼 수도 있다
const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const readHash = () => decodeURIComponent(window.location.hash.slice(1));

/** 정렬 방법. 첫 번째가 기본 */
const SORTS = [
  { id: "default", label: "기본순" },
  { id: "saved", label: "많이 아끼는 순" },
  { id: "light", label: "칼로리 낮은 순" },
] as const;
type SortId = (typeof SORTS)[number]["id"];

function sortBattles(list: Battle[], sort: SortId): Battle[] {
  if (sort === "saved") return list.toSorted((a, b) => b.diff - a.diff);
  if (sort === "light") return list.toSorted((a, b) => a.light.kcal - b.light.kcal);
  return list; // 기본: config/battles.ts에 적은 순서
}

const CRAVING_ICONS: Record<string, typeof Burger> = { 버거: Burger, 치킨: Chicken, 피자: Pizza };

const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");

export default function HomeScreen({ battles, isSample }: Props) {
  const [toast, setToast] = useState<ToastState>(null);
  const [eating, setEating] = useState<Eating | null>(null);
  const [sort, setSort] = useState<SortId>("default");
  const closeToast = useCallback(() => setToast(null), []);

  const records = useSyncExternalStore(recordStore.subscribe, recordStore.getSnapshot, recordStore.getServerSnapshot);
  // 이번 달은 브라우저에서만 계산한다 (정적 빌드 시점의 날짜가 박히지 않게)
  const monthKey = useSyncExternalStore(noopSubscribe, clientMonthKey, () => null);
  const now = monthKey ? new Date(`${monthKey}-15T12:00:00`) : null;
  const total = now ? monthTotal(records, now) : 0;
  const count = now ? monthRecords(records, now).length : 0;
  const top = now ? topCategory(records, now) : null;

  const orderApp = useSyncExternalStore(orderAppStore.subscribe, orderAppStore.getSnapshot, orderAppStore.getServerSnapshot);

  // 음식 종류: 비교가 많은 순서로
  const counts = new Map<string, number>();
  for (const b of battles) counts.set(b.category, (counts.get(b.category) ?? 0) + 1);
  const cravings = [...counts].sort((a, b) => b[1] - a[1]);
  const hash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const craving = cravings.some(([c]) => c === hash) ? hash : null;
  const shown = sortBattles(craving ? battles.filter((b) => b.category === craving) : battles, sort);

  /** c가 ""이면 전체 */
  const pickCraving = (next: string) => {
    if (next === (craving ?? "")) return; // 이미 고른 탭
    if (next) track("craving", { category: next });
    // 주소만 바꾸고(새로고침 없이) 화면에 알린다. 뒤로가기를 누르면 브라우저가 hashchange를 보내준다
    window.history.pushState(null, "", next ? `#${encodeURIComponent(next)}` : window.location.pathname);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };

  // 1단계: 얼마나 먹었는지 팝업으로 묻는다
  const askAmount = (e: Eating) => {
    if (isTooSoon(recordStore.getSnapshot())) {
      setToast({ key: Date.now(), message: "아까 먹었다고 했어요! 1분 뒤에 다시 눌러주세요" });
      return;
    }
    setToast(null);
    setEating(e);
  };

  // 2단계: 양을 곱해서 기록한다
  const saveEaten = (e: Eating, n: number) => {
    setEating(null);
    const saved = e.saved * n;
    const rec = recordStore.add({ menuId: e.menuId, menuName: e.name, amount: amountLabel(e.basis, n), category: e.category, savedKcal: saved });
    track("eaten", { menuId: e.menuId, category: e.category, savedKcal: saved, amount: n });
    setToast({
      key: Date.now(),
      message: saved > 0 ? `${fmt(saved)}kcal 아꼈어요` : "기록했어요",
      onUndo: () => recordStore.remove(rec.id),
    });
  };

  const onEaten = (b: Battle) =>
    askAmount({ menuId: b.main.id, name: `${b.brand} ${b.light.items.join(" + ")}`, category: b.category, basis: b.per ?? "1인분", kcal: b.light.kcal, proteinG: b.light.proteinG, saved: b.diff });

  const onOrder = async (b: Battle) => {
    const q = orderQuery(b.main);
    track("order_click", { app: orderApp, menuId: b.main.id, category: b.category });
    const copied = await openOrderApp(orderApp, q, APP_OPEN_TIMEOUT_MS);
    setToast({
      key: Date.now(),
      message: copied ? copiedMessage(q, orderApp) : `${ORDER_APPS[orderApp].label} 검색창에 '${q}'를 입력하세요`,
    });
  };

  const sources = [...new Map(battles.flatMap((b) => b.sources.map((s) => [s.url, { ...s, brand: b.brand }] as const))).values()];

  return (
    <div className="mx-auto flex min-h-dvh max-w-[560px] flex-col">
      {/* 위: 한 줄 소개 + 설정 / 큰 질문(왼쪽) + 이번 달 아낀 칼로리(오른쪽). 스크롤하면 위로 사라진다 */}
      <header className="px-4 pt-1">
        <h1 className="sr-only">차라리</h1>
        <div className="flex min-h-11 items-center justify-between">
          <p className="text-sm text-muted">{records.length === 0 && "먹고 싶은 건 먹되, 더 가볍게."}</p>
          <SettingsButton app={orderApp} onChange={orderAppStore.set} />
        </div>
        <div className="mt-7 flex items-baseline justify-between gap-3">
          <p className="text-[28px] leading-none font-extrabold tracking-tight">오늘 뭐 땡겨요?</p>
          <SavedSummary records={records} total={total} count={count} category={top} onRemove={recordStore.remove} onShareOpen={closeToast} />
        </div>
      </header>

      {/* 음식 종류 탭: 스크롤해도 위에 붙어 있다 */}
      <nav aria-label="음식 종류" className="sticky top-0 z-10 mt-2 border-b border-line bg-paper px-4">
        <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto">
          {[["", battles.length] as const, ...cravings].map(([c, n]) => {
            const Icon = CRAVING_ICONS[c];
            const on = c === (craving ?? "");
            return (
              <button
                key={c || "all"}
                type="button"
                aria-pressed={on}
                onClick={() => pickCraving(c)}
                className={`flex min-h-12 shrink-0 items-center gap-1.5 border-b-2 px-2 text-base ${on ? "border-ink font-bold text-ink" : "border-transparent text-muted"}`}
              >
                {Icon && <Icon className="size-5" />}
                {c || "전체"}
                <span className="num text-xs font-normal text-muted">{n}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <main className="flex-1 px-4">
        {isSample && (
          <p className="mt-3 rounded-xl border border-dashed border-muted px-3 py-2 text-xs text-muted">
            지금 보이는 브랜드와 수치는 개발용 샘플이에요. 실제 메뉴 정보가 아니에요.
          </p>
        )}

        <div className="flex items-center justify-between pt-3 text-xs text-muted">
          <span className="num">{shown.length}개</span>
          <label className="flex items-center gap-1">
            <span className="sr-only">정렬</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortId)}
              className="min-h-11 cursor-pointer bg-transparent pr-1 text-right text-xs font-semibold text-ink outline-none"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <ul>
          {shown.map((b) => (
            <li key={b.id}>
              <BattleCard battle={b} orderLabel={ORDER_APPS[orderApp].label} onEaten={onEaten} onOrder={onOrder} />
            </li>
          ))}
        </ul>

        <details className="mt-4 text-xs text-muted">
          <summary className="flex min-h-11 cursor-pointer items-center justify-center underline underline-offset-2">칼로리 출처 보기</summary>
          <ul>
            {sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center underline underline-offset-2">
                  {s.brand} · {s.label}
                </a>
              </li>
            ))}
          </ul>
          <p>&lsquo;참고값&rsquo;은 브랜드 공식 열량이 아니라 사용자DB 값이에요.</p>
        </details>
      </main>

      <footer className="mt-6 border-t border-line px-4 pt-4 pb-20 text-xs leading-relaxed text-muted">
        영양 정보는 각 출처 기준이며 실제 제품과 다를 수 있어요. 살이 빠지는지는 하루 전체 식사에 달려 있어요. 의학적 조언이
        아니에요.
      </footer>

      {eating && <AmountDialog eating={eating} onSave={saveEaten} onClose={() => setEating(null)} />}
      <Toast toast={toast} onClose={closeToast} />
    </div>
  );
}
