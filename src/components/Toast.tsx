"use client";
import { useEffect } from "react";

export type ToastState = { message: string; onUndo?: () => void; key: number } | null;

export default function Toast({ toast, onClose }: { toast: ToastState; onClose: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [toast, onClose]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-4" role="status" aria-live="polite">
      {toast && (
        <div key={toast.key} className="toast-in pointer-events-auto flex w-full max-w-[528px] items-center justify-between gap-3 rounded-xl bg-ink py-1 pr-1 pl-4 text-sm text-paper">
          <span className="py-2.5">{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                onClose();
              }}
              className="press min-h-11 shrink-0 rounded-lg px-3 font-semibold text-toast-accent"
            >
              취소
            </button>
          )}
        </div>
      )}
    </div>
  );
}
