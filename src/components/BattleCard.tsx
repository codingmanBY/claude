import type { Battle, Side } from "@/lib/battles";
import { Check, FOOD_ICONS, Scooter } from "./icons";

const fmt = (n: number) => n.toLocaleString("ko-KR");

/** diff가 있으면 추천하는 쪽(오른쪽): 진하게, 없으면 흐리게 */
function SideBox({ side, diff, other }: { side: Side; diff?: number; other?: Side }) {
  const pick = diff != null;
  // 추천 쪽에만: 단백질이 얼마나 줄거나 느는지
  const proteinDiff = pick && other && side.proteinG != null && other.proteinG != null ? side.proteinG - other.proteinG : null;
  return (
    <div className={`min-w-0 flex-1 ${pick ? "text-ink" : "text-muted"}`}>
      <p className="text-xs text-muted">
        {pick ? (
          <>
            차라리 이거 <strong className="num font-semibold text-accent">−{fmt(diff)}</strong>
          </>
        ) : (
          "이거 먹을 바엔"
        )}
      </p>
      <p className="mt-3 flex gap-1">
        {side.icons.map((name, i) => {
          const Icon = FOOD_ICONS[name];
          return <Icon key={i} className="size-6" />;
        })}
      </p>
      <p className={`num mt-3 leading-none ${pick ? "text-accent" : ""}`}>
        <span className="text-3xl font-bold tracking-tight">{fmt(side.kcal)}</span>
        <span className="ml-0.5 text-sm font-semibold">kcal</span>
      </p>
      <ul className={`mt-3 text-sm leading-snug ${pick ? "font-semibold" : ""}`}>
        {side.items.map((name, i) => (
          <li key={i}>
            {i > 0 && "+ "}
            {name}
          </li>
        ))}
      </ul>
      <p className="num mt-1.5 text-xs text-muted">
        단백질 {side.proteinG == null ? "미공개" : `${side.proteinG}g`}
        {proteinDiff != null && proteinDiff !== 0 && (
          <span className={proteinDiff > 0 ? "font-semibold text-go-text" : ""}> ({proteinDiff > 0 ? `+${proteinDiff}` : `−${-proteinDiff}`}g)</span>
        )}
      </p>
    </div>
  );
}

type Props = { battle: Battle; orderLabel: string; onEaten: (b: Battle) => void; onOrder: (b: Battle) => void };

export default function BattleCard({ battle: b, orderLabel, onEaten, onOrder }: Props) {
  const button = "press flex min-h-11 items-center gap-1 px-2 text-sm text-muted";
  return (
    <article className="border-b border-line py-6">
      <header className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">
          {b.brand}
          <span className="font-normal text-muted">
            {b.per && ` · ${b.per} 기준`}
            {b.userDb && " · 참고값"}
          </span>
        </h2>
        <div className="-mr-2 flex">
          <button type="button" onClick={() => onEaten(b)} aria-label="이걸로 먹었어요" className={button}>
            <Check className="size-4" />
            먹었어요
          </button>
          <button type="button" onClick={() => onOrder(b)} aria-label={`바로 시키기 · ${orderLabel}`} className={button}>
            <Scooter className="size-4" />
            시키기
          </button>
        </div>
      </header>

      <div className="mt-3 flex gap-4">
        <SideBox side={b.heavy} />
        <SideBox side={b.light} diff={b.diff} other={b.heavy} />
      </div>
    </article>
  );
}
