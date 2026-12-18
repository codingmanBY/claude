import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * 링크 미리보기 그림·앱 아이콘에 쓰는 글꼴 (Pretendard ExtraBold).
 * 그림 만드는 도구는 woff2를 못 읽어서, pretendard 패키지에 든 otf 파일을 쓴다.
 * 빌드할 때 한 번만 그림을 만들기 때문에 실제 사용자에게 글꼴 파일이 가지 않는다.
 */
export const brandFont = () => readFile(join(process.cwd(), "node_modules/pretendard/dist/public/static/Pretendard-ExtraBold.otf"));

export const BRAND_GREEN = "#00a85a";
