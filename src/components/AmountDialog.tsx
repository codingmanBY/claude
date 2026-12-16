"use client";

import { useEffect, useRef, useState } from "react";
import { amountLabel } from "@/lib/battles";

export type Eating = { menuId: string; name: string; category: string; basis: string; kcal: number | null; saved: number };

const MAX = 10;
const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");

/** 얼마나 먹었는지 묻는 팝업. 화면에 나타나면 바로 열린다. */
export default function AmountDialog({ eating, onSave, onClose }: { eating: Eating; onSave: (e: Eating, n: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [n, setN] = useState(1);
  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  const step = "press size-12 rounded-full border border-ink text-2xl disabled:border-line disabled:text-muted";
  return (
    <dialog
      ref={dialog}
      aria-labelledby="amount-title"
      className="m-auto w-[min(92vw,400px)] rounded-2xl border border-line bg-paper p-4 text-ink backdrop:bg-black/50"
      onCancel={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
    >
      <h2 id="amount-title" className="text-base font-bold">
        얼마나 먹었어요?
      </h2>
      <p className="mt-1 text-sm text-muted">{eating.name}</p>
      <div className="my-5 flex items-center justify-center gap-6">
        <button type="button" aria-label="줄이기" disabled={n === 1} onClick={() => setN(n - 1)} className={step}>
          −
        </button>
        <span className="num min-w-24 text-center text-3xl font-bold" aria-live="polite">
          {amountLabel(eating.basis, n)}
        </span>
        <button type="button" aria-label="늘리기" disabled={n === MAX} onClick={() => setN(n + 1)} className={step}>
          +
        </button>
      </div>
      {eating.kcal != null && <p className="num text-center text-sm text-muted">약 {fmt(eating.kcal * n)}kcal</p>}
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={onClose} className="press min-h-11 rounded-lg px-4 text-sm text-muted">
          취소
        </button>
        <button type="button" onClick={() => onSave(eating, n)} className="press min-h-11 flex-1 rounded-lg bg-accent text-sm font-semibold text-on-accent">
          기록하기
        </button>
      </div>
    </dialog>
  );
}
