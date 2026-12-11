"use client";

import { useRef } from "react";
import { ORDER_APP_IDS, ORDER_APPS, type OrderAppId } from "../../config/orderApps";

export default function SettingsButton({ app, onChange }: { app: OrderAppId; onChange: (a: OrderAppId) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="press -mr-3 min-h-11 px-3 text-sm text-muted">
        설정
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="settings-title"
        className="m-auto w-[min(92vw,400px)] rounded-2xl border border-line bg-paper p-4 text-ink backdrop:bg-black/50"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        <h2 id="settings-title" className="text-base font-bold">
          설정
        </h2>
        <fieldset className="mt-3">
          <legend className="text-sm text-muted">&lsquo;바로 시키기&rsquo;로 열 앱</legend>
          <div className="mt-2 flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
            {ORDER_APP_IDS.map((id, i) => (
              <label key={id} className={`flex min-h-12 cursor-pointer items-center justify-between px-4 text-base ${i > 0 ? "border-t border-line" : ""}`}>
                <span>{ORDER_APPS[id].fullName}</span>
                <input type="radio" name="orderApp" value={id} checked={app === id} onChange={() => onChange(id)} className="size-5 accent-[var(--ink)]" />
              </label>
            ))}
          </div>
        </fieldset>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          검색어를 복사하고 앱을 열어요. 앱 검색창에 붙여넣으면 돼요. 이 서비스는 배달앱과 제휴하지 않은 독립 서비스예요.
        </p>
        <button type="button" onClick={() => dialog.current?.close()} className="press mt-3 min-h-11 w-full rounded-lg border border-ink text-sm font-semibold">
          닫기
        </button>
      </dialog>
    </>
  );
}
