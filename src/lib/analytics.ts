/**
 * 이벤트 기록. 분석 도구를 정하면 여기 한 곳만 바꾸면 된다.
 * 지금은 window.dataLayer에 쌓고, 개발 중에는 콘솔에 찍는다.
 */
export type EventName = "search" | "card_click" | "eaten" | "order_click";

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export function track(name: EventName, props: Record<string, string | number | null> = {}) {
  if (typeof window === "undefined") return;
  try {
    (window.dataLayer ??= []).push({ event: name, ...props, ts: Date.now() });
    if (process.env.NODE_ENV !== "production") console.debug("[track]", name, props);
  } catch {
    // 분석 실패가 화면을 막으면 안 된다
  }
}
