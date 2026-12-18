import { sendGAEvent } from "@next/third-parties/google";

/**
 * 이벤트 기록. 분석 도구를 바꾸려면 여기 한 곳만 고치면 된다.
 *
 * - 방문자 수: Vercel Analytics (layout.tsx의 <Analytics />). Vercel 사이트에서 켜기만 하면 된다.
 * - 아래 행동(찾은 글자, 먹었어요 등): Google Analytics(GA4)로 보낸다.
 *   Vercel 설정의 환경 변수 NEXT_PUBLIC_GA_ID에 측정 ID(G-로 시작)를 넣었을 때만 켜진다.
 *   없으면 아무 데도 보내지 않는다.
 */
export type EventName = "craving" | "search" | "eaten" | "order_click";

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";

export function track(name: EventName, props: Record<string, string | number | null> = {}) {
  if (typeof window === "undefined") return;
  try {
    if (GA_ID) sendGAEvent("event", name, props);
    if (process.env.NODE_ENV !== "production") console.debug("[track]", name, props);
  } catch {
    // 분석 실패가 화면을 막으면 안 된다
  }
}
