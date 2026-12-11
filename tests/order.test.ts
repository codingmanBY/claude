import { describe, expect, it } from "vitest";
import { ORDER_APP_IDS, ORDER_APPS } from "../config/orderApps";
import { copiedMessage, detectPlatform, fallbackUrl, orderQuery, toOrderAppId } from "../src/lib/order";

describe("바로 시키기", () => {
  it("검색어는 브랜드 + 메뉴명", () => {
    expect(orderQuery({ brand: "샘플치킨A", name: " 오븐구이 " })).toBe("샘플치킨A 오븐구이");
  });
  it("토스트 문구", () => {
    expect(copiedMessage("굽네 오리지널", "baemin")).toBe("'굽네 오리지널' 복사했어요 · 배민 검색창에 붙여넣으세요");
  });
  it("플랫폼 판별", () => {
    expect(detectPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe("ios");
    expect(detectPlatform("Mozilla/5.0 (Linux; Android 15; SM-S928N)")).toBe("android");
    expect(detectPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe("ios"); // iPad
    expect(detectPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0)).toBe("desktop");
  });
  it("앱이 없을 때 보낼 곳", () => {
    expect(fallbackUrl("coupangeats", "ios")).toContain("apps.apple.com");
    expect(fallbackUrl("coupangeats", "android")).toContain("play.google.com");
    expect(fallbackUrl("coupangeats", "desktop")).toBe(ORDER_APPS.coupangeats.web);
  });
  it("저장값이 이상하면 기본값 배민", () => {
    expect(toOrderAppId(null)).toBe("baemin");
    expect(toOrderAppId("hacked")).toBe("baemin");
    expect(toOrderAppId("yogiyo")).toBe("yogiyo");
  });
  it("세 앱 모두 같은 항목을 갖는다", () => {
    for (const id of ORDER_APP_IDS) {
      const a = ORDER_APPS[id];
      expect(a.appScheme).toMatch(/^[a-z]+:\/\/$/);
      expect(a.iosStore).toMatch(/^https:\/\/apps\.apple\.com\//);
      expect(a.androidStore).toMatch(/^https:\/\/play\.google\.com\//);
      expect(a.web).toMatch(/^https:\/\//);
    }
  });
});
