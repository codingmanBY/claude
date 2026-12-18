"use client";

import { useEffect, useRef, useState } from "react";
import { amountLabel } from "@/lib/battles";
import { basisUnit } from "@/lib/compare";

export type Eating = { menuId: string; name: string; category: string; basis: string; kcal: number | null; proteinG: number | null; saved: number };

const MIN = 0.1;
const MAX = 20; // 100g 단위 치킨 한 마리(1kg 넘게)도 넣을 수 있게
const STEP = 0.5;
const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");
const round1 = (x: number) => Math.round(x * 10) / 10;

/** 입력 글자 → 숫자. "1,5"처럼 쉼표로 쳐도 받아준다. 범위 밖이면 null */
function parseAmount(text: string): number | null {
  const n = Number(text.replace(",", ".").trim());
  return Number.isFinite(n) && n >= MIN && n <= MAX ? round1(n) : null;
}

/** 숫자 옆에 붙일 단위: "1개" → "개", "100g" → "× 100g", 없으면 "인분" */
function unitOf(basis: string): string {
  const m = basisUnit(basis).match(/^(\d+)(.+)$/);
  if (!m) return "인분";
  return m[1] === "1" ? m[2] : `× ${m[1]}${m[2]}`;
}

/** 얼마나 먹었는지 묻는 팝업. 화면에 나타나면 바로 열린다. 숫자를 눌러 0.3처럼 직접 칠 수도 있다 */
export default function AmountDialog({ eating, onSave, onClose }: { eating: Eating; onSave: (e: Eating, n: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("1");
  const n = parseAmount(text);
  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  const bump = (dir: 1 | -1) => {
    const base = n ?? 1;
    // 0.5 칸에 맞춰 움직인다: 0.3 → (+) → 0.5, 1.2 → (−) → 1. 버튼으로는 0.5 아래로 안 내려간다
    const next = dir > 0 ? Math.floor(base / STEP + 1e-9) * STEP + STEP : Math.ceil(base / STEP - 1e-9) * STEP - STEP;
    setText(String(round1(Math.min(MAX, Math.max(STEP, next)))));
  };

  const unit = unitOf(eating.basis);
  const step = "press size-12 shrink-0 rounded-full border border-ink text-2xl disabled:border-line disabled:text-muted";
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
      <div className="my-5 flex items-center justify-center gap-4">
        <button type="button" aria-label="줄이기" disabled={n != null && n <= STEP} onClick={() => bump(-1)} className={step}>
          −
        </button>
        <label className="flex items-baseline justify-center gap-1">
          <input
            type="text"
            inputMode="decimal"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={(e) => e.target.select()}
            aria-label={`먹은 양 (${unit})`}
            aria-invalid={n == null}
            className={`num w-20 border-b-2 bg-transparent text-center text-3xl font-bold outline-none ${n == null ? "border-stop" : "border-line focus:border-ink"}`}
          />
          <span className="text-base font-semibold text-muted">{unit}</span>
        </label>
        <button type="button" aria-label="늘리기" disabled={n != null && n >= MAX} onClick={() => bump(1)} className={step}>
          +
        </button>
      </div>
      <p className="num text-center text-sm text-muted">
        {n == null ? (
          <span className="text-stop-text">0.1부터 {MAX}까지 숫자로 써주세요</span>
        ) : (
          <>
            {unit.startsWith("×") && `${amountLabel(eating.basis, n)} · `}
            {eating.kcal != null && `약 ${fmt(eating.kcal * n)}kcal`}
            {eating.proteinG != null && ` · 단백질 ${fmt(eating.proteinG * n)}g`}
          </>
        )}
      </p>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={onClose} className="press min-h-11 rounded-lg px-4 text-sm text-muted">
          취소
        </button>
        <button
          type="button"
          disabled={n == null}
          onClick={() => n != null && onSave(eating, n)}
          className="press min-h-11 flex-1 rounded-lg bg-ink text-sm font-semibold text-paper disabled:bg-track disabled:text-muted"
        >
          기록하기
        </button>
      </div>
    </dialog>
  );
}
