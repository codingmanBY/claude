"use client";

import { useRef } from "react";
import type { EatRecord } from "@/lib/records";
import { useCountUp } from "./useCountUp";
import ShareButton from "./ShareButton";
import { Share } from "./icons";

type Props = {
  records: EatRecord[];
  total: number;
  count: number;
  category: string | null;
  onRemove: (id: string) => void;
  onShareOpen?: () => void;
};

const fmt = (n: number) => n.toLocaleString("ko-KR");
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { year: "numeric", month: "numeric", day: "numeric" });

/**
 * 오른쪽 위 큰 숫자 "이번 달 아낀 kcal". 누르면 기록 창이 열린다.
 * - 기록 창: 이번 달 아낀 칼로리를 크게 + 공유 + 먹은 목록
 * - 기록이 하나도 없으면 숫자(0)만 보이고 눌리지 않는다
 */
export default function SavedSummary({ records, total, count, category, onRemove, onShareOpen }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = useCountUp(total);

  // 작은 설명 위, 큰 숫자 아래. 둘 다 왼쪽 시작점을 맞춘다.
  // 숫자가 아래에 있어야 옆의 "오늘 뭐 땡겨요?"와 바닥 줄이 맞는다
  const number = (
    // 폭을 고정(w-32)해서 숫자가 0이든 12,345든 글자 시작점이 움직이지 않게 한다
    <span className="relative block w-32 text-left">
      {/* 설명은 숫자 바로 위에 띄워서, 줄 맞춤은 숫자 기준으로만 한다 */}
      <span className="absolute bottom-full left-0 mb-1 text-[11px] whitespace-nowrap text-muted">이번 달 아낀 kcal</span>
      {/* total이 바뀌면 key가 바뀌어서 pop 애니메이션이 다시 돈다 */}
      <span key={total} className={`num text-4xl leading-none font-extrabold tracking-tighter text-accent ${total > 0 ? "pop" : ""}`}>
        {fmt(shown)}
      </span>
    </span>
  );

  if (records.length === 0) return number;

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} aria-label={`이번 달 ${fmt(total)}kcal 아낌, 기록 보기`} className="press -mr-1 px-1 py-1">
        {number}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="history-title"
        className="m-auto w-[min(92vw,400px)] rounded-2xl border border-line bg-paper p-5 text-ink backdrop:bg-black/50"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        <h2 id="history-title" className="text-xs text-muted">
          이번 달 아낀 칼로리 · {count}번
        </h2>
        <p className="num mt-2 flex items-end gap-1.5 leading-none text-accent">
          <span className="text-6xl font-extrabold tracking-tighter">{fmt(total)}</span>
          <span className="pb-1.5 text-base font-semibold">kcal</span>
        </p>
        {count > 0 && (
          <div className="mt-3 -ml-2">
            <ShareButton data={{ total, count, category }} onOpen={onShareOpen}>
              <span className="flex items-center gap-1 text-sm font-semibold">
                <Share className="size-4" />
                이미지로 공유
              </span>
            </ShareButton>
          </div>
        )}

        <ul className="mt-4 max-h-[45vh] divide-y divide-line overflow-y-auto border-y border-line">
          {records.toReversed().map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{r.menuName ?? r.category}</p>
                <p className="num text-xs text-muted">
                  {fmtDate(r.at)}
                  {r.amount && ` · ${r.amount}`} · {fmt(r.savedKcal)}kcal 아낌
                </p>
              </div>
              <button
                type="button"
                aria-label={`${r.menuName ?? r.category} 삭제`}
                onClick={() => onRemove(r.id)}
                className="press min-h-11 shrink-0 px-2 text-sm text-muted"
              >
                삭제
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => dialog.current?.close()} className="press mt-4 min-h-11 w-full rounded-xl border border-line text-sm font-semibold">
          닫기
        </button>
      </dialog>
    </>
  );
}
