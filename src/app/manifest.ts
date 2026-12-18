import type { MetadataRoute } from "next";
import { APP_NAME } from "../../config/app";

/** '홈 화면에 추가'하면 주소창 없이 앱처럼 열리게 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    description: "이거 먹을 바엔, 차라리 이거. 배달 메뉴 가볍게 고르기.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
