import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const pretendard = localFont({
  src: "./PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "45 920",
  display: "swap",
});

// 링크 미리보기 그림 주소를 만들 때 쓰는 사이트 주소. 배포 주소가 바뀌면 여기도 바꾼다
const SITE_URL = "https://delivery-kcal.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "차라리",
  description: "이거 먹을 바엔, 차라리 이거. 배달 메뉴 가볍게 고르기.",
  openGraph: { title: "차라리", description: "이거 먹을 바엔, 차라리 이거. 배달 메뉴, 같은 가게에서 더 가볍게.", url: "/", siteName: "차라리", locale: "ko_KR", type: "website" },
  appleWebApp: { title: "차라리", capable: true, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={pretendard.variable}>
      <body className="min-h-dvh bg-paper font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
