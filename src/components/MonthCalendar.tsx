"use client";

import { useState } from "react";
import { dailySaved, savedLevel, type EatRecord } from "@/lib/records";

const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
// 아낀 칼로리가 많을수록 진한 초록 (0: 기록 없음)
const LEVEL_BG = ["bg-track", "bg-accent/15", "bg-accent/35", "bg-accent/65", "bg-accent"];
const LEVEL_TEXT = ["text-muted", "text-ink", "text-ink", "text-paper", "text-paper"];

type Props = { records: EatRecord[]; onRemove: (id: string) => void };

/**
 * 한 달 달력. 칸 색이 진할수록 그날 많이 아꼈다.
 * - ‹ › 로 지난달/다음 달
 * - 날짜를 누르면 그날 먹은 것만, 다시 누르면 그 달 전체 목록
 */
export default function MonthCalendar({ records, onRemove }: Props) {
  const today = new Date();
  const [view, setView] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [picked, setPicked] = useState<number | null>(null);

  const days = dailySaved(records, view.y, view.m);
  const monthKcal = [...days.values()].reduce((s, d) => s + d.kcal, 0);
  const firstWeekday = new Date(view.y, view.m, 1).getDay();
  const lastDay = new Date(view.y, view.m + 1, 0).getDate();
  const isThisMonth = view.y === today.getFullYear() && view.m === today.getMonth();

  const move = (delta: number) => {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
    setPicked(null);
  };

  // 목록: 날짜를 골랐으면 그날, 아니면 그 달 전체 (최신이 위)
  const list = (picked ? (days.get(picked)?.records ?? []) : [...days.values()].flatMap((d) => d.records)).toSorted((a, b) => b.at.localeCompare(a.at));

  const arrow = "press flex size-11 items-center justify-center text-xl text-muted disabled:opacity-30";
  return (
    <section aria-label="달력" className="mt-5">
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => move(-1)} aria-label="지난달" className={arrow}>
          ‹
        </button>
        <p className="text-sm font-semibold">
          {view.y}년 {view.m + 1}월 <span className="num font-normal text-muted">· {fmt(monthKcal)}kcal 아낌</span>
        </p>
        <button type="button" onClick={() => move(1)} aria-label="다음 달" disabled={isThisMonth} className={arrow}>
          ›
        </button>
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1 text-center">
        {WEEK.map((w) => (
          <span key={w} className="py-1 text-[11px] text-muted">
            {w}
          </span>
        ))}
        {Array.from({ length: firstWeekday }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: lastDay }, (_, i) => {
          const day = i + 1;
          const info = days.get(day);
          const level = savedLevel(info?.kcal ?? 0, !!info);
          const isToday = isThisMonth && day === today.getDate();
          const on = picked === day;
          const future = new Date(view.y, view.m, day) > today; // 아직 안 온 날은 흐리게
          return (
            <button
              key={day}
              type="button"
              disabled={!info}
              onClick={() => setPicked(on ? null : day)}
              aria-pressed={on}
              aria-label={`${view.m + 1}월 ${day}일${info ? `, ${fmt(info.kcal)}kcal 아낌, ${info.records.length}번` : ", 기록 없음"}`}
              className={`num flex aspect-square items-center justify-center rounded-md text-xs ${LEVEL_BG[level]} ${LEVEL_TEXT[level]} ${on ? "ring-2 ring-ink ring-offset-1" : ""} ${isToday && !on ? "font-bold underline underline-offset-2" : ""} ${future ? "opacity-40" : ""}`}
            >
              {day}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-muted">{picked ? `${view.m + 1}월 ${picked}일` : `${view.m + 1}월 전체`}</p>
      {list.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">이 달엔 기록이 없어요</p>
      ) : (
        <ul className="mt-1 divide-y divide-line border-y border-line">
          {list.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{r.menuName ?? r.category}</p>
                <p className="num text-xs text-muted">
                  {new Date(r.at).getDate()}일{r.amount && ` · ${r.amount}`} · {fmt(r.savedKcal)}kcal 아낌
                </p>
              </div>
              <button type="button" aria-label={`${r.menuName ?? r.category} 삭제`} onClick={() => onRemove(r.id)} className="press min-h-11 shrink-0 px-2 text-sm text-muted">
                삭제
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
