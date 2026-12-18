import { swapSteps, type Battle, type Step } from "@/lib/battles";
import { Burger, Check, Chicken, Pizza, Scooter } from "./icons";

const fmt = (n: number) => n.toLocaleString("ko-KR");
const CATEGORY_ICONS: Record<string, typeof Burger> = { 버거: Burger, 치킨: Chicken, 피자: Pizza };

/** 바뀐 것 한 줄: "후렌치 후라이 빼기", "코카콜라 → 코카콜라 제로", "맥너겟 추가" */
function StepText({ step }: { step: Step }) {
  const verb = "font-semibold text-accent";
  if (step.type === "remove")
    return (
      <>
        <span className="line-through">{step.from}</span> <span className={verb}>빼기</span>
      </>
    );
  if (step.type === "add")
    return (
      <>
        <span className="font-semibold text-ink">{step.to}</span> <span className={verb}>추가</span>
      </>
    );
  return (
    <>
      {step.from} <span className={verb}>→</span> <span className="font-semibold text-ink">{step.to}</span>
    </>
  );
}

type Props = { battle: Battle; orderLabel: string; onEaten: (b: Battle) => void; onOrder: (b: Battle) => void };

/**
 * 카드 한 장
 * 1) 가게 · 얼마나 줄어드는지
 * 2) 차라리 이거 + 열량 (연한 초록 칸: 눈이 가장 먼저 가는 곳)
 * 3) 평소 주문에서 뭘 바꾸면 되는지 (빼기 / A → B / 추가) + 평소 열량
 * 4) 버튼
 */
export default function BattleCard({ battle: b, orderLabel, onEaten, onOrder }: Props) {
  // 치킨처럼 100g 기준이면 숫자마다 "/100g"를 붙여서 한 끼 전체로 착각하지 않게 한다
  const unit = b.per ? `kcal/${b.per}` : "kcal";
  const steps = swapSteps(b.heavy, b.light);
  const Icon = CATEGORY_ICONS[b.category];
  const proteinUp = b.light.proteinG != null && b.heavy.proteinG != null ? b.light.proteinG - b.heavy.proteinG : 0;
  return (
    <article className="border-b border-line py-5">
      <h2 className="flex items-baseline justify-between text-xs text-muted">
        <span>
          <span className="font-semibold text-ink">{b.brand}</span>
          {b.userDb && " · 참고값"}
          {/* 단백질이 3g 넘게 늘어날 때만 자랑한다 (줄어드는 건 굳이 안 보여준다) */}
          {proteinUp >= 3 && <span className="num font-semibold text-go-text"> · 단백질 +{proteinUp}g</span>}
        </span>
        <span className="num text-sm font-bold text-accent">
          −{fmt(b.diff)}
          {unit}
        </span>
      </h2>

      <div className="mt-2 flex items-center gap-3 rounded-xl bg-accent/8 px-3 py-3">
        {Icon && <Icon className="size-6 shrink-0 text-accent" />}
        <p className="min-w-0 flex-1 text-base leading-snug font-bold">{b.light.items.join(" + ")}</p>
        <p className="num shrink-0 text-accent">
          <span className="text-xl font-bold">{fmt(b.light.kcal)}</span>
          <span className="text-xs font-semibold">{unit}</span>
        </p>
      </div>

      <div className="mt-2 flex items-start justify-between gap-3 px-3 text-sm text-muted">
        <ul className="min-w-0 space-y-0.5 leading-snug" aria-label="평소 주문에서 바꿀 것">
          {steps.map((s, i) => (
            <li key={i}>
              <StepText step={s} />
            </li>
          ))}
        </ul>
        <p className="num shrink-0 text-xs" title="평소 주문 열량">
          평소 <span className="line-through">{fmt(b.heavy.kcal)}</span>
        </p>
      </div>

      <div className="mt-1 flex items-center justify-between px-2">
        <button type="button" onClick={() => onEaten(b)} aria-label="이걸로 먹었어요" className="press -ml-1 flex min-h-11 items-center gap-1 px-1 text-sm text-muted">
          <Check className="size-4" />
          먹었어요
        </button>
        <button type="button" onClick={() => onOrder(b)} className="press -mr-1 flex min-h-11 items-center gap-1 px-1 text-sm font-semibold text-ink">
          <Scooter className="size-4" />
          {orderLabel}에서 시키기 <span aria-hidden>›</span>
        </button>
      </div>
    </article>
  );
}
