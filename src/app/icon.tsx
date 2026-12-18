import { ImageResponse } from "next/og";
import { BRAND_GREEN, brandFont } from "@/lib/brandFont";
import { APP_ICON_CHAR } from "../../config/app";

/** 브라우저 탭·안드로이드 홈 화면 아이콘: 초록 바탕에 흰 글자 하나 (config/app.ts) */
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

// 글꼴은 파일을 열 때 한 번만 읽는다 (그래야 빌드 때 그림을 미리 만들어 둔다)
const font = await brandFont();

export default async function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: BRAND_GREEN, color: "#fff", fontFamily: "Pretendard", fontSize: 300, paddingBottom: 24 }}>
        {APP_ICON_CHAR}
      </div>
    ),
    { ...size, fonts: [{ name: "Pretendard", data: font, weight: 800, style: "normal" }] },
  );
}
