"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { isTooSoon, monthRecords, monthTotal, recordStore, topCategory } from "@/lib/records";
import { track } from "@/lib/analytics";
import { amountLabel, SORTS, sortBattles, type Battle, type SortId } from "@/lib/battles";
import { findBattles, findMenus, suggestions, type MenuLite } from "@/lib/find";
import BattleCard from "./BattleCard";
import AmountDialog, { type Eating } from "./AmountDialog";
import SavedSummary from "./SavedSummary";
import Toast, { type ToastState } from "./Toast";
import SettingsButton from "./SettingsButton";
import { Burger, Check, Chicken, Pizza, Scooter, Search } from "./icons";
import { copiedMessage, openOrderApp, orderAppStore, orderQuery } from "@/lib/order";
import { APP_OPEN_TIMEOUT_MS, ORDER_APPS } from "../../config/orderApps";
import { APP_NAME } from "../../config/app";

type Props = { battles: Battle[]; menus: MenuLite[]; isSample: boolean };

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

const CRAVING_ICONS: Record<string, typeof Burger> = { 버거: Burger, 치킨: Chicken, 피자: Pizza };

const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");

/** 비교 카드가 없을 때: 찾은 메뉴 + 같은 가게의 더 가벼운 메뉴. 그것도 없으면 다른 걸 고르게 안내 */
type NotFoundProps = {
  query: string;
  results: ReturnType<typeof findMenus>;
  orderLabel: string;
  onEaten: (from: MenuLite, to: MenuLite) => void;
  onOrder: (m: MenuLite) => void;
  onReset: () => void;
};

function NotFound({ query, results, orderLabel, onEaten, onOrder, onReset }: NotFoundProps) {
  const unit = (m: MenuLite) => (m.basis === "100g" ? "kcal/100g" : "kcal");
  return (
    <section className="py-4">
      <p className="text-base font-bold">&lsquo;{query}&rsquo; 비교는 아직 없어요</p>
      {results.length > 0 ? (
        <ul className="mt-3 divide-y divide-line">
          {results.map(({ menu, lighter }) => (
            <li key={menu.id} className="py-3">
              <p className="flex items-baseline justify-between gap-3 text-sm">
                <span>
                  <span className="text-muted">{menu.brand}</span> <span className="font-semibold">{menu.name}</span>
                </span>
                <span className="num shrink-0 text-muted">
                  {fmt(menu.kcal)}
                  {unit(menu)}
                </span>
              </p>
              {lighter.length > 0 ? (
                <ul className="mt-2 divide-y divide-accent/15 rounded-xl bg-accent/8 px-3 py-1">
                  {lighter.map((l) => (
                    <li key={l.id} className="py-1 text-sm">
                      <p className="flex items-baseline justify-between gap-3">
                        <span>
                          <span className="font-semibold text-accent">차라리</span> <span className="font-semibold">{l.name}</span>
                        </span>
                        <span className="num shrink-0 font-semibold text-accent">
                          −{fmt(menu.kcal - l.kcal)}
                          {unit(l)}
                        </span>
                      </p>
                      {/* 카드와 똑같이 바로 기록하거나 시킬 수 있게 (막다른 길이 되지 않게) */}
                      <div className="-mx-1 flex items-center justify-between">
                        <button type="button" onClick={() => onEaten(menu, l)} aria-label={`${l.name} 먹었어요`} className="press flex min-h-10 items-center gap-1 px-1 text-xs text-muted">
                          <Check className="size-4" />
                          먹었어요
                        </button>
                        <button type="button" onClick={() => onOrder(l)} className="press flex min-h-10 items-center gap-1 px-1 text-xs font-semibold">
                          <Scooter className="size-4" />
                          {orderLabel}에서 시키기 <span aria-hidden>›</span>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-muted">같은 가게에 더 가벼운 {menu.category} 정보는 아직 없어요</p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-muted">아직 조사하지 못한 메뉴예요. 위 탭에서 비슷한 걸 골라보세요.</p>
      )}
      <button type="button" onClick={onReset} className="press mt-2 min-h-11 text-sm font-semibold underline underline-offset-2">
        전체 비교 보기
      </button>
    </section>
  );
}

export default function HomeScreen({ battles, menus, isSample }: Props) {
  const [toast, setToast] = useState<ToastState>(null);
  const [eating, setEating] = useState<Eating | null>(null);
  const [sort, setSort] = useState<SortId>("default");
  const [query, setQuery] = useState("");
  const [findFocused, setFindFocused] = useState(false);
  const searching = query.trim() !== "";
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
  // 찾는 중이면 탭과 상관없이 전체에서 찾는다 (치킨 탭에서 "빅맥"을 쳐도 나오게)
  const shown = sortBattles(searching ? findBattles(battles, query) : craving ? battles.filter((b) => b.category === craving) : battles, sort);
  // 비교 카드가 없으면: 그 메뉴와 같은 가게의 더 가벼운 메뉴라도 보여준다
  const fallback = searching && shown.length === 0 ? findMenus(menus, query) : [];
  const quickPicks = suggestions(battles);

  // 검색어 기록: 입력이 멈추고 0.8초 뒤 한 번 (사람들이 뭘 찾는데 없는지 알려고)
  useEffect(() => {
    const q = query.trim();
    if (!q) return;
    const t = setTimeout(() => track("search", { query: q, results: shown.length }), 800);
    return () => clearTimeout(t);
  }, [query, shown.length]);

  /** c가 ""이면 전체 */
  const pickCraving = (next: string) => {
    setQuery(""); // 탭을 누르면 찾기는 지운다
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
      ...(saved > 0 ? { big: `−${fmt(saved)}kcal`, message: "아꼈어요. 잘 골랐어요!" } : { message: "기록했어요" }),
      onUndo: () => recordStore.remove(rec.id),
    });
  };

  const onEaten = (b: Battle) =>
    askAmount({ menuId: b.main.id, name: `${b.brand} ${b.light.items.join(" + ")}`, category: b.category, basis: b.per ?? "1인분", kcal: b.light.kcal, proteinG: b.light.proteinG, saved: b.diff });

  const onOrder = (b: Battle) => orderMenu(b.main, b.category);
  const orderMenu = async (m: { id: string; brand: string; name: string }, category: string) => {
    const q = orderQuery(m);
    track("order_click", { app: orderApp, menuId: m.id, category });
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
        <h1 className="sr-only">{APP_NAME}</h1>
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
      <nav aria-label="음식 종류" className="sticky top-0 z-10 mt-2 border-b border-line bg-paper px-4 pt-2">
        {/* 빠른 찾기: 땡기는 메뉴를 바로 찾는다. 글자는 16px(text-base)이라야 아이폰이 화면을 확대하지 않는다 */}
        <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFindFocused(true)}
            onBlur={() => setFindFocused(false)}
            placeholder="메뉴나 가게 이름 (뿌링클, 빅맥…)"
            aria-label="메뉴나 가게 이름으로 찾기"
            autoComplete="off"
            enterKeyHint="search"
            className="h-11 w-full rounded-xl bg-track pr-11 pl-11 text-base outline-none placeholder:text-muted focus:ring-2 focus:ring-ink"
          />
          {searching && (
            <button type="button" onClick={() => setQuery("")} aria-label="찾기 지우기" className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-xl text-muted">
              ×
            </button>
          )}
        </form>
        {/* 찾기 칸을 누르면 자주 땡기는 메뉴를 바로 고를 수 있게 */}
        {findFocused && !searching && (
          <div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4" aria-label="추천 검색어">
            {quickPicks.map((s) => (
              <button
                key={s}
                type="button"
                // 누르는 순간 찾기 칸이 포커스를 잃어 버튼이 사라지지 않게
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setQuery(s)}
                className="press min-h-9 shrink-0 rounded-full border border-line px-3 text-sm"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <div className="no-scrollbar -mx-1 mt-1 flex gap-1 overflow-x-auto">
          {[["", battles.length] as const, ...cravings].map(([c, n]) => {
            const Icon = CRAVING_ICONS[c];
            const on = !searching && c === (craving ?? "");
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

        <div className={`flex items-center justify-between pt-2 ${searching && shown.length === 0 ? "hidden" : ""}`}>
          <p className="text-sm text-muted" aria-live="polite">
            {searching && shown.length > 0 && (
              <>
                &lsquo;{query.trim()}&rsquo; 비교 <span className="num font-semibold text-ink">{shown.length}</span>개
              </>
            )}
          </p>
          <label className="flex items-center gap-1">
            <span className="sr-only">정렬</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortId)}
              className="min-h-11 cursor-pointer bg-transparent pr-1 text-right text-base text-muted outline-none"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {searching && shown.length === 0 && (
          <NotFound
            query={query.trim()}
            results={fallback}
            orderLabel={ORDER_APPS[orderApp].label}
            onEaten={(from, to) =>
              askAmount({ menuId: to.id, name: `${to.brand} ${to.name}`, category: to.category, basis: to.basis, kcal: to.kcal, proteinG: null, saved: from.kcal - to.kcal })
            }
            onOrder={(m) => orderMenu(m, m.category)}
            onReset={() => setQuery("")}
          />
        )}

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
        아니에요. 더 나은 앱을 위해 방문 통계(어떤 메뉴를 찾고 눌렀는지)를 이름 없이 모아요. 먹은 기록은 이 기기에만 저장돼요.
      </footer>

      {eating && <AmountDialog eating={eating} onSave={saveEaten} onClose={() => setEating(null)} />}
      <Toast toast={toast} onClose={closeToast} />
    </div>
  );
}
