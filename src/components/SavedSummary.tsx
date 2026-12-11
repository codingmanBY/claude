"use client";
import { estimatedFatGrams } from "@/lib/compare";
import { useCountUp } from "./useCountUp";
import ShareButton from "./ShareButton";

type Props = { total: number; count: number; category: string | null; onShareOpen?: () => void };

export default function SavedSummary({ total, count, category, onShareOpen }: Props) {
  const shown = useCountUp(total);
  return (
    <section aria-label="이번 달 기록" className="rounded-xl border border-line bg-surface px-4 py-3">
      <p className="text-xs text-muted">이번 달 아낀 칼로리</p>
      <p className="num mt-0.5 leading-none" aria-live="polite">
        <span className="text-4xl font-bold tracking-tight">{shown.toLocaleString("ko-KR")}</span>
        <span className="ml-1 text-base text-muted">kcal</span>
      </p>
      <p className="num mt-1.5 text-sm">
        체지방 약 <strong>{estimatedFatGrams(total).toLocaleString("ko-KR")}g</strong>
        <span className="text-muted"> 추정 · {count === 0 ? "아직 기록이 없어요" : `${count}번 기록`}</span>
      </p>
      <ShareButton data={{ total, count, category }} onOpen={onShareOpen} />
    </section>
  );
}
