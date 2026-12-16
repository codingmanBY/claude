"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { pickRecommendation, savedKcal, searchMenus, sortMenus, type ScoredMenu, type SortMode } from "@/lib/compare";
import { monthRecords, monthTotal, recordStore, topCategory } from "@/lib/records";
import { track } from "@/lib/analytics";
import MenuCard from "./MenuCard";
import SavedSummary from "./SavedSummary";
import Toast, { type ToastState } from "./Toast";
import SettingsButton from "./SettingsButton";
import HistoryButton from "./HistoryButton";
import { copiedMessage, openOrderApp, orderAppStore, orderQuery } from "@/lib/order";
import { APP_OPEN_TIMEOUT_MS, ORDER_APPS } from "../../config/orderApps";

type Props = { menus: ScoredMenu[]; categories: string[]; isSample: boolean };

const SORTS: { mode: SortMode; label: string }[] = [
  { mode: "light", label: "덜 부담스러운 순" },
  { mode: "sodium", label: "나트륨 낮은 순" },
  { mode: "protein", label: "단백질 높은 순" },
];

const noopSubscribe = () => () => {};
const clientMonthKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");

export default function SearchScreen({ menus, categories, isSample }: Props) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("light");
  const [redOpenFor, setRedOpenFor] = useState<string | null>(null); // 검색어가 바뀌면 다시 접힌다
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const records = useSyncExternalStore(recordStore.subscribe, recordStore.getSnapshot, recordStore.getServerSnapshot);
  // 이번 달은 브라우저에서만 계산한다 (정적 빌드 시점의 날짜가 박히지 않게)
  const monthKey = useSyncExternalStore(noopSubscribe, clientMonthKey, () => null);
  const now = monthKey ? new Date(`${monthKey}-15T12:00:00`) : null;
  const total = now ? monthTotal(records, now) : 0;
  const count = now ? monthRecords(records, now).length : 0;
  const top = now ? topCategory(records, now) : null;

  const orderApp = useSyncExternalStore(orderAppStore.subscribe, orderAppStore.getSnapshot, orderAppStore.getServerSnapshot);

  const found = useMemo(() => searchMenus(menus, query), [menus, query]);
  const sorted = useMemo(() => sortMenus(found, sort), [found, sort]);
  const safe = sorted.filter((m) => m.judgement.light !== "red");
  const red = sorted.filter((m) => m.judgement.light === "red");
  const pick = pickRecommendation(found);
  const showRed = redOpenFor === query;

  // 검색어 이벤트: 입력이 멈추고 0.8초 뒤 한 번
  useEffect(() => {
    const q = query.trim();
    if (!q) return;
    const t = setTimeout(() => track("search", { query: q, results: found.length }), 800);
    return () => clearTimeout(t);
  }, [query, found.length]);

  const onEaten = (m: ScoredMenu) => {
    const saved = savedKcal(m);
    const rec = recordStore.add({ menuId: m.id, menuName: `${m.brand} ${m.name}`, category: m.category, savedKcal: saved });
    track("eaten", { menuId: m.id, category: m.category, savedKcal: saved });
    setToast({
      key: Date.now(),
      message: saved > 0 ? `${fmt(saved)}kcal 아꼈어요 👍` : "기록했어요. 이번 건 평균보다 많아서 0kcal예요",
      onUndo: () => recordStore.remove(rec.id),
    });
  };

  const onOrder = async (m: ScoredMenu) => {
    const q = orderQuery(m);
    track("order_click", { app: orderApp, menuId: m.id, category: m.category });
    const copied = await openOrderApp(orderApp, q, APP_OPEN_TIMEOUT_MS);
    setToast({
      key: Date.now(),
      message: copied ? copiedMessage(q, orderApp) : `${ORDER_APPS[orderApp].label} 검색창에 '${q}'를 입력하세요`,
    });
  };

  const onCardClick = (m: ScoredMenu) => track("card_click", { menuId: m.id, category: m.category, light: m.judgement.light });

  const chip = (label: string, value: string) => {
    const on = (label === "전체" && query.trim() === "") || query.trim() === value && value !== "";
    return (
      <button
        key={label}
        type="button"
        onClick={() => setQuery(value)}
        aria-pressed={on}
        className={`press min-h-11 shrink-0 rounded-full border px-4 text-sm ${on ? "border-ink bg-ink text-paper" : "border-line bg-surface text-ink"}`}
      >
        {label}
      </button>
    );
  };

  const list = (items: ScoredMenu[]) => (
    <ul className="flex flex-col gap-2.5">
      {items.map((m) => (
        <li key={m.id} className="card-cv">
          <MenuCard menu={m} orderLabel={ORDER_APPS[orderApp].label} onEaten={onEaten} onOrder={onOrder} onCardClick={onCardClick} />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="mx-auto flex min-h-dvh max-w-[560px] flex-col">
      <div className="px-4 pt-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold">
            배달에 만족<span className="text-accent">.</span>
          </h1>
          <div className="flex">
            <HistoryButton records={records} />
            <SettingsButton app={orderApp} onChange={orderAppStore.set} />
          </div>
        </div>
        <div className="mt-2">
          <SavedSummary total={total} count={count} category={top} onShareOpen={closeToast} />
        </div>
      </div>

      <header className="sticky top-0 z-10 mt-3 border-b border-line bg-paper px-4 pt-2 pb-2">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
          <label htmlFor="q" className="sr-only">
            메뉴 검색
          </label>
          <input
            id="q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="치킨, 피자, 메뉴 이름"
            autoComplete="off"
            enterKeyHint="search"
            className="h-12 w-full rounded-xl border border-line bg-surface pr-12 pl-4 text-base outline-none placeholder:text-muted focus:border-ink"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="검색어 지우기"
              className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-xl text-muted"
            >
              ×
            </button>
          )}
        </form>
        <nav aria-label="카테고리" className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
          {chip("전체", "")}
          {categories.map((c) => chip(c, c))}
        </nav>
      </header>

      <main className="flex-1 px-4 py-3">
        {isSample && (
          <p className="mb-3 rounded-xl border border-dashed border-muted px-3 py-2 text-xs text-muted">
            지금 보이는 브랜드와 수치는 개발용 샘플이에요. 실제 메뉴 정보가 아니에요.
          </p>
        )}

        {sorted.length > 0 ? (
          <>
            {pick && (
              <a
                href={`#card-${pick.id}`}
                onClick={() => track("card_click", { menuId: pick.id, category: pick.category, from: "recommend" })}
                className="mb-3 block rounded-xl border-l-4 border-go bg-surface px-4 py-3 text-sm ring-1 ring-line"
              >
                <span className="text-muted">오늘은 </span>
                <strong>
                  {pick.brand} {pick.name}
                </strong>
                <span className="text-muted"> 어때요?</span>
                <span className="num mt-0.5 block text-base font-semibold">
                  {pick.kcalDiff != null && pick.kcalDiff < 0 ? `평균보다 ${fmt(-pick.kcalDiff)}kcal 덜이에요` : "이 중에서 제일 가벼워요"}
                </span>
              </a>
            )}

            <div role="tablist" aria-label="정렬" className="no-scrollbar -mx-4 mb-2 flex gap-1 overflow-x-auto px-4">
              {SORTS.map((s) => (
                <button
                  key={s.mode}
                  role="tab"
                  type="button"
                  aria-selected={sort === s.mode}
                  onClick={() => setSort(s.mode)}
                  className={`min-h-11 shrink-0 border-b-2 px-2 text-sm ${sort === s.mode ? "border-accent font-semibold text-ink" : "border-transparent text-muted"}`}
                >
                  {s.label}
                </button>
              ))}
              <span className="num ml-auto shrink-0 self-center pl-2 text-xs text-muted">{sorted.length}개</span>
            </div>

            {safe.length > 0 ? list(safe) : <p className="py-4 text-center text-sm text-muted">이 중엔 가벼운 메뉴가 없어요. 아래 메뉴도 수치를 보고 골라요.</p>}

            {red.length > 0 && (
              <div className="mt-3">
                {showRed ? (
                  list(red)
                ) : (
                  <button
                    type="button"
                    onClick={() => setRedOpenFor(query)}
                    className="press min-h-11 w-full rounded-xl border border-line bg-surface text-sm"
                  >
                    <span className="mr-1.5 inline-block size-2 rounded-full bg-stop align-middle" aria-hidden />
                    주의 메뉴 <span className="num font-semibold">{red.length}</span>개 더 보기
                  </button>
                )}
              </div>
            )}
          </>
        ) : (
          <section className="py-10 text-center">
            <p className="text-base font-semibold">아직 이 메뉴는 조사 중이에요.</p>
            <p className="mt-1 text-sm text-muted">대신 이건 어때요?</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">{categories.map((c) => chip(c, c))}</div>
          </section>
        )}
      </main>

      <footer className="border-t border-line px-4 pt-4 pb-20 text-xs leading-relaxed text-muted">
        영양 정보는 각 출처 기준이며 실제 제품과 다를 수 있어요. 의학적 조언이 아니에요. 체지방은 7,700kcal ≈ 1kg으로 계산한 추정치예요.
      </footer>

      <Toast toast={toast} onClose={closeToast} />
    </div>
  );
}
