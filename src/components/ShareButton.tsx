"use client";

import { useRef, useState, type ReactNode } from "react";
import { drawShareCard, SHARE_H, SHARE_W, shareCopy, type ShareData } from "@/lib/shareCard";

async function makeImage(data: ShareData): Promise<Blob> {
  // next/font가 붙인 실제 폰트 이름을 CSS 변수에서 읽어 캔버스에 쓴다
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-pretendard").trim() || "sans-serif";
  try {
    await Promise.all([document.fonts.load(`800 100px ${family}`), document.fonts.load(`500 100px ${family}`)]);
  } catch {
    // 폰트를 못 불러와도 기본 폰트로 그린다
  }
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_W;
  canvas.height = SHARE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  drawShareCard(ctx, data, family);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/png"));
}

type Props = { data: Omit<ShareData, "now">; onOpen?: () => void; children: ReactNode };

/** children(버튼 안 글씨)을 누르면 공유 이미지를 만들어 보여준다 */
export default function ShareButton({ data, onOpen, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [img, setImg] = useState<{ url: string; file: File } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = async () => {
    setBusy(true);
    setError(null);
    try {
      const blob = await makeImage({ ...data, now: new Date() });
      if (img) URL.revokeObjectURL(img.url);
      setImg({ url: URL.createObjectURL(blob), file: new File([blob], "baedal-manjok.png", { type: "image/png" }) });
      onOpen?.();
      dialog.current?.showModal();
    } catch {
      setError("이미지를 못 만들었어요. 다시 눌러주세요");
    } finally {
      setBusy(false);
    }
  };

  const canShareFile = typeof navigator !== "undefined" && !!img && !!navigator.canShare?.({ files: [img.file] });

  const share = async () => {
    if (!img) return;
    try {
      await navigator.share({ files: [img.file], text: shareCopy({ ...data, now: new Date() }).text });
    } catch {
      // 사용자가 공유 창을 닫은 경우 등은 조용히 넘어간다
    }
  };

  return (
    <>
      <button type="button" onClick={open} disabled={busy} aria-label="이번 달 기록 공유" title={error ?? "이번 달 기록 공유"} className="press min-h-11 px-2">
        {busy ? <span className="text-xs text-muted">만드는 중…</span> : error ? <span className="text-xs text-stop-text">다시 눌러주세요</span> : children}
      </button>

      <dialog
        ref={dialog}
        aria-label="공유 이미지 미리보기"
        className="m-auto w-[min(92vw,400px)] rounded-2xl border border-line bg-paper p-4 text-ink backdrop:bg-black/50"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        {img && (
          // eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 blob 이미지라 next/image를 쓸 수 없다
          <img src={img.url} alt={shareCopy({ ...data, now: new Date() }).text} className="mx-auto aspect-[9/16] max-h-[62vh] rounded-lg border border-line" />
        )}
        <div className="mt-3 flex gap-2">
          {canShareFile && (
            <button type="button" onClick={share} className="press min-h-11 flex-1 rounded-lg bg-ink text-sm font-semibold text-paper">
              공유하기
            </button>
          )}
          {img && (
            <a href={img.url} download="baedal-manjok.png" className="press flex min-h-11 flex-1 items-center justify-center rounded-lg border border-ink text-sm font-semibold">
              이미지 저장
            </a>
          )}
          <button type="button" onClick={() => dialog.current?.close()} className="press min-h-11 rounded-lg px-4 text-sm text-muted">
            닫기
          </button>
        </div>
      </dialog>
    </>
  );
}
