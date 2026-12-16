"use client";

import { useRef } from "react";
import type { EatRecord } from "@/lib/records";

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { year: "numeric", month: "numeric", day: "numeric" });

export default function HistoryButton({ records, onRemove }: { records: EatRecord[]; onRemove: (id: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="press min-h-11 px-3 text-sm text-muted">
        기록
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="history-title"
        className="m-auto w-[min(92vw,400px)] rounded-2xl border border-line bg-paper p-4 text-ink backdrop:bg-black/50"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        <h2 id="history-title" className="text-base font-bold">
          먹은 기록
        </h2>
        {records.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">아직 기록이 없어요</p>
        ) : (
          <ul className="mt-3 max-h-[60vh] divide-y divide-line overflow-y-auto rounded-xl border border-line bg-surface">
            {records.toReversed().map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 py-2 pr-1 pl-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{r.menuName ?? r.category}</p>
                  <p className="num text-xs text-muted">{fmtDate(r.at)}{r.amount && ` · ${r.amount}`}</p>
                </div>
                <span className="num shrink-0 text-sm">{r.savedKcal.toLocaleString("ko-KR")}kcal 아낌</span>
                <button
                  type="button"
                  aria-label={`${r.menuName ?? r.category} 삭제`}
                  onClick={() => onRemove(r.id)}
                  className="press min-h-11 shrink-0 px-3 text-sm text-muted"
                >
                  삭제
                </button>
              </li>
            ))}
          </ul>
        )}
        <button type="button" onClick={() => dialog.current?.close()} className="press mt-3 min-h-11 w-full rounded-lg border border-ink text-sm font-semibold">
          닫기
        </button>
      </dialog>
    </>
  );
}
