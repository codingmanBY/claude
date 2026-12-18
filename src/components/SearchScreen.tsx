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
import HistoryButton from "./HistoryButton";
import { copiedMessage, openOrderApp, orderAppStore, orderQuery } from "@/lib/order";
import { APP_OPEN_TIMEOUT_MS, ORDER_APPS } from "../../config/orderApps";

type Props = { battles: Battle[]; isSample: boolean };

const noopSubscribe = () => () => {};
const clientMonthKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");

export default function SearchScreen({ battles, isSample }: Props) {
  const [toast, setToast] = useState<ToastState>(null);
  const [eating, setEating] = useState<Eating | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const records = useSyncExternalStore(recordStore.subscribe, recordStore.getSnapshot, recordStore.getServerSnapshot);
  // 이번 달은 브라우저에서만 계산한다 (정적 빌드 시점의 날짜가 박히지 않게)
  const monthKey = useSyncExternalStore(noopSubscribe, clientMonthKey, () => null);
  const now = monthKey ? new Date(`${monthKey}-15T12:00:00`) : null;
  const total = now ? monthTotal(records, now) : 0;
  const count = now ? monthRecords(records, now).length : 0;
  const top = now ? topCategory(records, now) : null;

  const orderApp = useSyncExternalStore(orderAppStore.subscribe, orderAppStore.getSnapshot, orderAppStore.getServerSnapshot);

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
      message: saved > 0 ? `${fmt(saved)}kcal 아꼈어요 👍` : "기록했어요. 이번 건 평균보다 많아서 0kcal예요",
      onUndo: () => recordStore.remove(rec.id),
    });
  };

  const onEaten = (b: Battle) =>
    askAmount({ menuId: b.main.id, name: `${b.brand} ${b.light.items.join(" + ")}`, category: b.category, basis: b.per ?? "1인분", kcal: b.light.kcal, saved: b.diff });

  const onOrder = async (b: Battle) => {
    const q = orderQuery(b.main);
    track("order_click", { app: orderApp, menuId: b.main.id, category: b.category });
    const copied = await openOrderApp(orderApp, q, APP_OPEN_TIMEOUT_MS);
    setToast({
      key: Date.now(),
      message: copied ? copiedMessage(q, orderApp) : `${ORDER_APPS[orderApp].label} 검색창에 '${q}'를 입력하세요`,
    });
  };

  const battleSources = [...new Map(battles.flatMap((b) => b.sources.map((s) => [s.url, { ...s, brand: b.brand }] as const))).values()];

  return (
    <div className="mx-auto flex min-h-dvh max-w-[560px] flex-col">
      <div className="px-4 pt-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold">
            배달에 만족<span className="text-accent">.</span>
          </h1>
          <div className="flex">
            <HistoryButton records={records} onRemove={recordStore.remove} />
            <SettingsButton app={orderApp} onChange={orderAppStore.set} />
          </div>
        </div>
        <div className="mt-2">
          <SavedSummary total={total} count={count} category={top} onShareOpen={closeToast} />
        </div>
      </div>

      <main className="flex-1 px-4 py-3">
        {isSample && (
          <p className="mb-3 rounded-xl border border-dashed border-muted px-3 py-2 text-xs text-muted">
            지금 보이는 브랜드와 수치는 개발용 샘플이에요. 실제 메뉴 정보가 아니에요.
          </p>
        )}

        <p className="mb-3 text-center text-xs text-muted">😋 먹었어요 · 🛵 바로 시키기</p>
        <ul className="flex flex-col gap-4">
          {battles.map((b) => (
            <li key={b.id}>
              <BattleCard battle={b} orderLabel={ORDER_APPS[orderApp].label} onEaten={onEaten} onOrder={onOrder} />
            </li>
          ))}
        </ul>
        <details className="mt-4 text-xs text-muted">
          <summary className="flex min-h-11 cursor-pointer items-center justify-center underline underline-offset-2">칼로리 출처 보기</summary>
          <ul>
            {battleSources.map((s) => (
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

      <footer className="border-t border-line px-4 pt-4 pb-20 text-xs leading-relaxed text-muted">
        영양 정보는 각 출처 기준이며 실제 제품과 다를 수 있어요. 의학적 조언이 아니에요. 체지방은 7,700kcal ≈ 1kg으로 계산한 추정치예요.
      </footer>

      {eating && <AmountDialog eating={eating} onSave={saveEaten} onClose={() => setEating(null)} />}
      <Toast toast={toast} onClose={closeToast} />
    </div>
  );
}
