"use client";

import { THRESHOLDS, type ThresholdKey } from "../../config/thresholds";
import type { ScoredMenu } from "@/lib/compare";
import type { Light } from "@/lib/trafficLight";
import type { Reliability } from "@/types/menu";

const LIGHT: Record<Light, { bar: string; dot: string; label: string }> = {
  green: { bar: "bg-go", dot: "bg-go", label: "괜찮아요" },
  yellow: { bar: "bg-warn", dot: "bg-warn", label: "조금 세요" },
  red: { bar: "bg-stop", dot: "bg-stop", label: "주의" },
  pending: { bar: "bg-hold", dot: "bg-hold", label: "판정 보류" },
  nodata: { bar: "bg-hold", dot: "bg-hold", label: "자료 부족" },
};

const BADGE: Record<Reliability, string> = {
  공공조사: "border-ink text-ink",
  업체공개: "border-line text-ink",
  사용자DB: "border-line text-muted",
  검증필요: "border-dashed border-muted text-muted",
};

const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");
const fmt1 = (n: number) => (Math.round(n * 10) / 10).toString();

function KcalDiff({ diff }: { diff: number | null }) {
  if (diff == null) return <span className="text-sm text-muted">비교할 평균이 없어요</span>;
  if (diff === 0) return <span className="text-base font-semibold">평균이랑 같아요</span>;
  const less = diff < 0;
  return (
    <span className="text-right leading-tight">
      <span className="block text-xs text-muted">같은 종류 평균보다</span>
      <span className={`num text-xl font-bold ${less ? "text-go-text" : "text-ink"}`}>
        {fmt(Math.abs(diff))}kcal {less ? "덜" : "더"}
      </span>
    </span>
  );
}

type Row = { key: ThresholdKey | "proteinG"; label: string; unit: string; value: number | null };

function NutrientRow({ row, menu }: { row: Row; menu: ScoredMenu }) {
  const { judgement, basisGrams } = menu;
  let width: number | null = null;
  let per100Text: string | null = null;
  let color = "bg-muted";
  if (row.value != null && basisGrams) {
    const per100 = (row.value * 100) / basisGrams;
    if (basisGrams !== 100) per100Text = `100g당 ${row.unit === "mg" ? fmt(per100) : fmt1(per100)}`;
    if (row.key === "proteinG") {
      width = Math.min(1, per100 / 30);
    } else {
      const t = THRESHOLDS[row.key];
      width = Math.min(1, per100 / (t.red * 1.5));
      color = per100 >= t.red ? "bg-stop" : per100 >= t.yellow ? "bg-warn" : "bg-go";
    }
  }
  const decided = judgement.decidedBy === row.key;
  return (
    <div className="grid grid-cols-[4.5rem_1fr_5rem] items-center gap-2 border-t border-dotted border-line py-1.5 text-sm">
      <span className={decided ? "font-semibold" : "text-muted"}>{row.label}</span>
      <span className="h-1.5 overflow-hidden rounded-full bg-track" aria-hidden>
        {width != null && <span className={`block h-full rounded-full ${color}`} style={{ width: `${width * 100}%` }} />}
      </span>
      <span className={`num text-right leading-tight ${row.value == null ? "text-muted" : decided ? "font-semibold" : ""}`}>
        {row.value == null ? "미공개" : `${row.unit === "mg" ? fmt(row.value) : fmt1(row.value)}${row.unit}`}
        {per100Text && <span className="block text-[11px] font-normal text-muted">{per100Text}</span>}
      </span>
    </div>
  );
}

type CardProps = {
  menu: ScoredMenu;
  orderLabel: string;
  onEaten: (m: ScoredMenu) => void;
  onOrder: (m: ScoredMenu) => void;
  onCardClick?: (m: ScoredMenu) => void;
};

export default function MenuCard({ menu, orderLabel, onEaten, onOrder, onCardClick }: CardProps) {
  const light = LIGHT[menu.judgement.light];
  const rows: Row[] = [
    { key: "sodiumMg", label: "나트륨", unit: "mg", value: menu.sodiumMg },
    { key: "sugarG", label: "당류", unit: "g", value: menu.sugarG },
    { key: "satFatG", label: "포화지방", unit: "g", value: menu.satFatG },
    { key: "proteinG", label: "단백질", unit: "g", value: menu.proteinG },
  ];

  return (
    <article id={`card-${menu.id}`} onClick={() => onCardClick?.(menu)} className="relative scroll-mt-48 overflow-hidden rounded-xl border border-line bg-surface">
      <span className={`absolute inset-y-0 left-0 w-1.5 ${light.bar}`} aria-hidden />
      <div className="py-3 pr-4 pl-5">
        <header className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-muted">
              {menu.brand} · {menu.basis} 기준
            </p>
            <h2 className="truncate text-base font-semibold">{menu.name}</h2>
          </div>
          <span className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[11px] ${BADGE[menu.reliability]}`}>{menu.reliability}</span>
        </header>

        <div className="mt-2 flex items-end justify-between gap-3">
          <p className="num leading-none">
            <span className="text-3xl font-bold tracking-tight">{menu.kcal == null ? "미공개" : fmt(menu.kcal)}</span>
            {menu.kcal != null && <span className="ml-1 text-sm text-muted">kcal</span>}
          </p>
          <KcalDiff diff={menu.kcalDiff} />
        </div>

        <p className="mt-2 text-sm leading-snug">
          <span className={`mr-1.5 inline-block size-2 rounded-full align-middle ${light.dot}`} aria-hidden />
          <span className="font-semibold whitespace-nowrap">{light.label}</span>
          <span className="text-muted"> · {menu.judgement.reason}</span>
        </p>

        <div className="mt-2">
          {rows.map((r) => (
            <NutrientRow key={r.key} row={r} menu={menu} />
          ))}
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEaten(menu);
            }}
            className="press min-h-11 rounded-lg border border-ink text-sm font-semibold"
          >
            이걸로 먹었어요
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOrder(menu);
            }}
            className="press min-h-11 rounded-lg border border-line text-sm"
          >
            바로 시키기 · {orderLabel}
          </button>
        </div>

        <footer className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2 text-xs text-muted">
          {menu.sourceUrl ? (
            <a href={menu.sourceUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="-my-3 flex min-h-11 min-w-0 items-center underline underline-offset-2">
              <span className="truncate">출처: {menu.sourceLabel}</span>
            </a>
          ) : (
            <span className="truncate">출처: {menu.sourceLabel}</span>
          )}
          <span className="num shrink-0">확인 {menu.checkedAt}</span>
        </footer>
      </div>
    </article>
  );
}
