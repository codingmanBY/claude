import { DEFAULT_ORDER_APP, ORDER_APP_IDS, ORDER_APPS, type OrderAppId } from "../../config/orderApps";

export type Platform = "ios" | "android" | "desktop";

export function detectPlatform(ua: string, maxTouchPoints = 0): Platform {
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  // iPadOS 13+는 데스크톱 사파리처럼 보인다
  if (/macintosh/i.test(ua) && maxTouchPoints > 1) return "ios";
  return "desktop";
}

/** 배달앱 검색창에 붙여넣을 검색어 */
export function orderQuery(m: { brand: string; name: string }): string {
  return `${m.brand} ${m.name}`.replace(/\s+/g, " ").trim();
}

export function fallbackUrl(app: OrderAppId, platform: Platform): string {
  const a = ORDER_APPS[app];
  return platform === "ios" ? a.iosStore : platform === "android" ? a.androidStore : a.web;
}

export function toOrderAppId(raw: string | null | undefined): OrderAppId {
  return (ORDER_APP_IDS as string[]).includes(raw ?? "") ? (raw as OrderAppId) : DEFAULT_ORDER_APP;
}

export function copiedMessage(query: string, app: OrderAppId): string {
  return `'${query}' 복사했어요 · ${ORDER_APPS[app].label} 검색창에 붙여넣으세요`;
}

// ---- 기본 앱 선택 저장 (localStorage, try/catch) ----

export const ORDER_APP_KEY = "baedal:orderApp:v1";
let current: OrderAppId | null = null;
const listeners = new Set<() => void>();

export const orderAppStore = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  getSnapshot(): OrderAppId {
    if (current) return current;
    try {
      current = toOrderAppId(window.localStorage.getItem(ORDER_APP_KEY));
    } catch {
      current = DEFAULT_ORDER_APP;
    }
    return current;
  },
  getServerSnapshot: (): OrderAppId => DEFAULT_ORDER_APP,
  set(app: OrderAppId) {
    current = app;
    try {
      window.localStorage.setItem(ORDER_APP_KEY, app);
    } catch {
      // 저장이 막혀도 이번 방문 동안은 유지
    }
    listeners.forEach((l) => l());
  },
};

// ---- 실제 동작 (브라우저) ----

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 오래된 브라우저용
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * 1) 검색어 복사 → 2) 앱 열기 → 3) 일정 시간 안에 앱으로 안 넘어가면 스토어(모바일) / 웹사이트(데스크톱)
 * 반환값: 복사 성공 여부
 */
export async function openOrderApp(app: OrderAppId, query: string, timeoutMs: number): Promise<boolean> {
  const platform = detectPlatform(navigator.userAgent, navigator.maxTouchPoints);
  const copied = await copyText(query);

  if (platform === "desktop") {
    window.open(ORDER_APPS[app].web, "_blank", "noopener");
    return copied;
  }

  let left = false;
  const onHide = () => {
    if (document.visibilityState === "hidden") left = true;
  };
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", onHide);
  window.location.href = ORDER_APPS[app].appScheme;
  window.setTimeout(() => {
    document.removeEventListener("visibilitychange", onHide);
    window.removeEventListener("pagehide", onHide);
    if (!left && document.visibilityState === "visible") window.location.href = fallbackUrl(app, platform);
  }, timeoutMs);
  return copied;
}
