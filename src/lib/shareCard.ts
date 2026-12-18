import { DAILY_KCAL } from "../../config/nutrition";
import { APP_NAME } from "../../config/app";

export const SHARE_W = 1080;
export const SHARE_H = 1920;

export type ShareData = { total: number; count: number; category: string | null; now: Date };

export function shareCopy({ total, count, category, now }: ShareData) {
  const month = `${now.getFullYear()}년 ${now.getMonth() + 1}월`;
  const lead = category ? `이번 달 ${category} 먹고도` : "이번 달 배달 먹고도";
  return {
    month,
    lead,
    number: total.toLocaleString("ko-KR"),
    unit: "kcal 아낌",
    /** 아낀 칼로리를 하루 권장량으로 바꾼 것: 3,000kcal → "1.5일치" */
    days: `${(Math.round((total / DAILY_KCAL) * 10) / 10).toLocaleString("ko-KR")}일치`,
    count: `${count}번 덜 부담스러운 걸로 골랐어요`,
    /** 공유 시트에 같이 들어가는 글 */
    text: `${lead} ${total.toLocaleString("ko-KR")}kcal 아낌 · ${APP_NAME}`,
  };
}

const C = {
  paper: "#FFFFFF",
  ink: "#111111",
  muted: "#767676",
  line: "#ECECEC",
  accent: "#00A85A",
  go: "#00A85A",
};

/** 1080×1920 인스타그램 스토리 이미지. 위아래 250px은 스토리 UI가 덮으니 핵심 내용을 넣지 않는다. */
export function drawShareCard(ctx: CanvasRenderingContext2D, data: ShareData, font: string) {
  const t = shareCopy(data);
  const f = (weight: number, size: number) => `${weight} ${size}px ${font}`;
  const X = 96;
  const R = SHARE_W - 96;

  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, SHARE_W, SHARE_H);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  // 상단: 서비스 이름 + 월
  ctx.fillStyle = C.ink;
  ctx.font = f(800, 56);
  ctx.fillText(APP_NAME, X, 360);
  const w = ctx.measureText(APP_NAME).width;
  ctx.fillStyle = C.accent;
  ctx.beginPath();
  ctx.arc(X + w + 18, 350, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.muted;
  ctx.font = f(500, 40);
  ctx.textAlign = "right";
  ctx.fillText(t.month, R, 360);
  ctx.textAlign = "left";

  ctx.fillStyle = C.ink;
  ctx.fillRect(X, 410, R - X, 4);

  // 본문
  ctx.fillStyle = C.ink;
  ctx.font = f(700, 76);
  ctx.fillText(t.lead, X, 640);

  // 큰 숫자: 폭이 넘치면 줄인다
  let size = 300;
  ctx.font = f(800, size);
  while (ctx.measureText(t.number).width > R - X && size > 120) {
    size -= 10;
    ctx.font = f(800, size);
  }
  ctx.fillStyle = C.go;
  ctx.fillText(t.number, X - 8, 640 + 40 + size * 0.82);
  const numBottom = 640 + 40 + size * 0.82;

  ctx.fillStyle = C.ink;
  ctx.font = f(700, 92);
  ctx.fillText(t.unit, X, numBottom + 140);

  // 영수증 느낌의 아래 줄들
  let y = numBottom + 280;
  const row = (label: string, value: string, bold = false) => {
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(X, y);
    ctx.lineTo(R, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = f(500, 42);
    ctx.fillStyle = C.muted;
    ctx.fillText(label, X, y + 76);
    ctx.font = f(bold ? 700 : 500, 42);
    ctx.fillStyle = C.ink;
    ctx.textAlign = "right";
    ctx.fillText(value, R, y + 76);
    ctx.textAlign = "left";
    y += 116;
  };
  row("기록", `${data.count}번`);
  row("아낀 칼로리", `${t.number}kcal`, true);
  row("하루 권장량으로", t.days);

  ctx.fillStyle = C.ink;
  ctx.fillRect(X, y, R - X, 4);

  // 하단 (스토리 UI 영역 위)
  ctx.font = f(500, 32);
  ctx.fillStyle = C.muted;
  ctx.fillText(`하루 ${DAILY_KCAL.toLocaleString("ko-KR")}kcal 기준이에요. 의학적 조언이 아니에요.`, X, SHARE_H - 300);
}
