import type { Battle } from "@/lib/battles";
import { Check, Scooter } from "./icons";

const fmt = (n: number) => n.toLocaleString("ko-KR");

type Props = { battle: Battle; orderLabel: string; onEaten: (b: Battle) => void; onOrder: (b: Battle) => void };

/**
 * 카드 한 장 = 네 줄.
 * 1) 가게 · 얼마나 줄어드는지  2) 차라리 이거 + 열량  3) 평소 메뉴(흐리게)  4) 버튼
 */
export default function BattleCard({ battle: b, orderLabel, onEaten, onOrder }: Props) {
  // 치킨처럼 100g 기준이면 숫자마다 "/100g"를 붙여서 한 끼 전체로 착각하지 않게 한다
  const unit = b.per ? `kcal/${b.per}` : "kcal";
  return (
    <article className="border-b border-line py-5">
      <h2 className="text-xs text-muted">
        <span className="font-semibold text-ink">{b.brand}</span>
        {b.userDb && " · 참고값"}
        <span className="num font-semibold text-accent"> · −{fmt(b.diff)}{unit}</span>
      </h2>

      {/* 눈이 가장 먼저 가야 하는 곳: 연한 초록 칸 */}
      <div className="mt-2 flex items-baseline justify-between gap-3 rounded-xl bg-accent/8 px-3 py-3">
        <p className="min-w-0 text-base leading-snug font-bold">{b.light.items.join(" + ")}</p>
        <p className="num shrink-0 text-accent">
          <span className="text-xl font-bold">{fmt(b.light.kcal)}</span>
          <span className="text-xs font-semibold">{unit}</span>
        </p>
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-3 px-3 text-sm text-muted">
        <p className="min-w-0 leading-snug">{b.heavy.items.join(" + ")} 대신</p>
        <p className="num shrink-0 line-through">
          {fmt(b.heavy.kcal)}
          {unit}
        </p>
      </div>

      <div className="mt-1 flex items-center justify-between px-2">
        <button type="button" onClick={() => onEaten(b)} aria-label="이걸로 먹었어요" className="press -ml-1 flex min-h-11 items-center gap-1 px-1 text-sm text-muted">
          <Check className="size-4" />
          먹었어요
        </button>
        <button
          type="button"
          onClick={() => onOrder(b)}
          className="press -mr-1 flex min-h-11 items-center gap-1 px-1 text-sm font-semibold text-ink"
        >
          <Scooter className="size-4" />
          {orderLabel}에서 시키기 <span aria-hidden>›</span>
        </button>
      </div>
    </article>
  );
}
