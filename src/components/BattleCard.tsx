import type { Battle, Side } from "@/lib/battles";

const fmt = (n: number) => n.toLocaleString("ko-KR");

/** diff가 있으면 추천하는 쪽(오른쪽) */
function SideBox({ side, diff }: { side: Side; diff?: number }) {
  const light = diff != null;
  return (
    <div className={`min-w-0 flex-1 px-3 py-3 text-center ${light ? "bg-go/10" : "bg-stop/10"}`}>
      <p className="text-xs">{light ? (
          <>
            차라리 이거 <strong className="num text-go-text">−{fmt(diff)}</strong>
          </>
        ) : (
          "이거 먹을 바엔"
        )}</p>
      <p className="mt-2 text-4xl leading-none" aria-hidden>
        {side.icons.join("")}
      </p>
      <p className={`num mt-3 leading-none ${light ? "text-go-text" : "text-stop-text"}`}>
        <span className="text-3xl font-bold tracking-tight">{fmt(side.kcal)}</span>
        <span className="ml-0.5 text-xs">kcal</span>
      </p>
      <p className="num mt-1.5 text-sm font-semibold">단백질 {side.proteinG == null ? "미공개" : `${side.proteinG}g`}</p>
      <ul className={`mt-2 text-sm leading-snug ${light ? "font-semibold" : ""}`}>
        {side.items.map((name, i) => (
          <li key={i}>
            {i > 0 && "+ "}
            {name}
          </li>
        ))}
      </ul>
    </div>
  );
}

type Props = { battle: Battle; orderLabel: string; onEaten: (b: Battle) => void; onOrder: (b: Battle) => void };

export default function BattleCard({ battle: b, orderLabel, onEaten, onOrder }: Props) {
  const iconButton = "press flex size-11 items-center justify-center text-xl";
  return (
    <article className="overflow-hidden rounded-xl border border-line bg-surface">
      <header className="flex items-center justify-between border-b border-line pr-1 pl-4">
        <h2 className="text-base font-bold">
          {b.brand}
          <span className="text-xs font-normal text-muted">
            {b.per && ` · ${b.per} 기준`}
            {b.userDb && " · 참고값"}
          </span>
        </h2>
        <div className="flex">
          <button type="button" onClick={() => onEaten(b)} aria-label="이걸로 먹었어요" title="이걸로 먹었어요" className={iconButton}>
            😋
          </button>
          <button type="button" onClick={() => onOrder(b)} aria-label={`바로 시키기 · ${orderLabel}`} title={`바로 시키기 · ${orderLabel}`} className={iconButton}>
            🛵
          </button>
        </div>
      </header>
      <div className="flex divide-x divide-line">
        <SideBox side={b.heavy} />
        <SideBox side={b.light} diff={b.diff} />
      </div>
    </article>
  );
}
