import { ImageResponse } from "next/og";
import data from "@/generated/menus.json";
import type { MenuData } from "@/types/menu";
import { resolveBattles } from "@/lib/battles";
import { BRAND_GREEN, brandFont } from "@/lib/brandFont";
import { BATTLES } from "../../config/battles";
import { APP_ICON_CHAR, APP_NAME } from "../../config/app";

/** 카톡 등에 링크를 보냈을 때 뜨는 미리보기 그림 */
export const alt = `${APP_NAME} — 이거 먹을 바엔, 차라리 이거`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// 글꼴은 파일을 열 때 한 번만 읽는다 (그래야 빌드 때 그림을 미리 만들어 둔다)
const font = await brandFont();

const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");

export default async function Image() {
  // 첫 번째 비교 카드를 예시로 (숫자를 직접 적지 않아서, 데이터가 바뀌어도 그림이 맞다)
  const [b] = resolveBattles(BATTLES, (data as MenuData).menus);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#ffffff", padding: "72px 80px", fontFamily: "Pretendard", color: "#111111" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 36 }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: BRAND_GREEN, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>{APP_ICON_CHAR}</div>
          {APP_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 92, lineHeight: 1.15, letterSpacing: -2 }}>
          <div>이거 먹을 바엔,</div>
          <div style={{ color: BRAND_GREEN }}>차라리 이거.</div>
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 20, fontSize: 34, color: "#767676" }}>
          <span>{b.brand}</span>
          <span style={{ textDecoration: "line-through" }}>{fmt(b.heavy.kcal)}</span>
          <span>→</span>
          <span style={{ color: "#111111" }}>{fmt(b.light.kcal)}kcal</span>
          <span style={{ color: BRAND_GREEN }}>−{fmt(b.diff)}</span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Pretendard", data: font, weight: 800, style: "normal" }] },
  );
}
