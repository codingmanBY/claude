import { ImageResponse } from "next/og";
import { BRAND_GREEN, brandFont } from "@/lib/brandFont";
import { APP_ICON_CHAR } from "../../config/app";

/** 아이폰 '홈 화면에 추가' 아이콘 (모서리는 아이폰이 알아서 둥글게 깎는다) */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// 글꼴은 파일을 열 때 한 번만 읽는다 (그래야 빌드 때 그림을 미리 만들어 둔다)
const font = await brandFont();

export default async function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: BRAND_GREEN, color: "#fff", fontFamily: "Pretendard", fontSize: 106, paddingBottom: 8 }}>
        {APP_ICON_CHAR}
      </div>
    ),
    { ...size, fonts: [{ name: "Pretendard", data: font, weight: 800, style: "normal" }] },
  );
}
