"use client";
import { useCountUp } from "./useCountUp";
import ShareButton from "./ShareButton";
import { Share } from "./icons";

type Props = { total: number; count: number; category: string | null; onShareOpen?: () => void };

/** 이번 달 아낀 칼로리: 숫자만 크게. 기록이 있을 때만 눌러서 공유할 수 있다 */
export default function SavedSummary({ total, count, category, onShareOpen }: Props) {
  const shown = useCountUp(total);
  const number = (
    <span className="num flex items-end gap-1.5 leading-none text-accent" aria-live="polite">
      <span className="text-7xl font-extrabold tracking-tighter">{shown.toLocaleString("ko-KR")}</span>
      <span className="pb-2 text-base font-semibold">kcal</span>
      {count > 0 && <Share className="mb-2.5 ml-1 size-5 text-muted" />}
    </span>
  );

  return (
    <section aria-label="이번 달 아낀 칼로리">
      <p className="text-xs text-muted">이번 달 아낀 칼로리</p>
      <div className="mt-2 -ml-2">
        {count > 0 ? (
          <ShareButton data={{ total, count, category }} onOpen={onShareOpen}>
            {number}
          </ShareButton>
        ) : (
          <div className="px-2">{number}</div>
        )}
      </div>
    </section>
  );
}
