/**
 * "바로 시키기" 배달앱 설정.
 *
 * 조사 결과 (2026-12): 세 앱 모두 "검색어를 넘겨서 검색 화면 열기"를 공식 문서로 지원하지 않는다.
 * 그래서 기획서 2번 방식으로 간다: 검색어를 클립보드에 복사하고 앱만 연다.
 *
 * - appScheme: 앱을 여는 주소. 공식 문서로 확인된 값이 아니다. 실제 휴대폰에서 꼭 확인할 것.
 * - iosStore: App Store 주소 (2026-12 확인)
 * - androidStore: 앱 ID를 확인하지 못해서 Play 스토어 "검색" 주소를 쓴다 (공식 URL 형식)
 * - web: 데스크톱이나 실패했을 때 보낼 공식 웹사이트
 *
 * 세 앱은 같은 방식으로 다룬다. 로고 이미지는 쓰지 않고 이름만 텍스트로 쓴다.
 */
export const ORDER_APPS = {
  baemin: {
    label: "배민",
    fullName: "배달의민족",
    appScheme: "baemin://",
    iosStore: "https://apps.apple.com/kr/app/id378084485",
    androidStore: "https://play.google.com/store/search?q=%EB%B0%B0%EB%8B%AC%EC%9D%98%EB%AF%BC%EC%A1%B1&c=apps",
    web: "https://www.baemin.com",
  },
  coupangeats: {
    label: "쿠팡이츠",
    fullName: "쿠팡이츠",
    appScheme: "coupangeats://",
    iosStore: "https://apps.apple.com/kr/app/id1445504255",
    androidStore: "https://play.google.com/store/search?q=%EC%BF%A0%ED%8C%A1%EC%9D%B4%EC%B8%A0&c=apps",
    web: "https://www.coupangeats.com",
  },
  yogiyo: {
    label: "요기요",
    fullName: "요기요",
    appScheme: "yogiyolink://",
    iosStore: "https://apps.apple.com/kr/app/id543831532",
    androidStore: "https://play.google.com/store/search?q=%EC%9A%94%EA%B8%B0%EC%9A%94&c=apps",
    web: "https://www.yogiyo.co.kr",
  },
} as const;

export type OrderAppId = keyof typeof ORDER_APPS;
export const ORDER_APP_IDS = Object.keys(ORDER_APPS) as OrderAppId[];
export const DEFAULT_ORDER_APP: OrderAppId = "baemin";

/** 앱이 열렸는지 기다리는 시간. 이 안에 화면이 숨겨지지 않으면 앱이 없다고 보고 스토어로 보낸다. */
export const APP_OPEN_TIMEOUT_MS = 1500;
