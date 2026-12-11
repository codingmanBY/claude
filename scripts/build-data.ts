/**
 * data/menus.csv → src/generated/menus.json
 * 사용: npm run data   (dev / build 전에 자동 실행)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseMenusCsv } from "../src/lib/parseMenus";

const root = resolve(__dirname, "..");
const input = resolve(root, "data/menus.csv");
const output = resolve(root, "src/generated/menus.json");

if (!existsSync(input)) {
  console.error(`✗ ${input} 파일이 없어요. menus.csv를 data/ 폴더에 넣어주세요.`);
  process.exit(1);
}

const warnings: string[] = [];
const data = parseMenusCsv(readFileSync(input, "utf8"), (m) => warnings.push(m));
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(data, null, 2) + "\n");

if (data.isSample) console.warn("! 샘플 데이터예요. 실제 출시 전에 진짜 수치로 바꿔주세요.");
warnings.forEach((w) => console.warn(`! ${w}`));
console.log(`✓ 메뉴 ${data.menus.length}개, 기준값 ${data.baselines.length}개 → src/generated/menus.json`);
