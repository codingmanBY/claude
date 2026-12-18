/**
 * 선 하나로 그린 미니멀 아이콘. 이모지 대신 쓴다.
 * - 글자색(currentColor)을 따라가서, className의 text-색으로 색을 바꿀 수 있다.
 * - 크기는 className의 size-5(20px), size-7(28px) 같은 것으로 정한다.
 */
import type { ReactElement, SVGProps } from "react";
import type { FoodIcon } from "@/lib/battles";

type P = SVGProps<SVGSVGElement>;

function Svg({ children, ...props }: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
      {children}
    </svg>
  );
}

/* ── 음식 ─────────────────────────── */

export const Burger = (p: P) => (
  <Svg {...p}>
    <path d="M4 10.5a8 5.5 0 0 1 16 0z" />
    <path d="M3.5 14h17" />
    <path d="M4.5 17.5h15a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z" />
  </Svg>
);

export const Fries = (p: P) => (
  <Svg {...p}>
    <path d="M8 10V4M11 10V3M14 10V4.5M17 10V6" />
    <path d="M5.5 10h13l-1.6 10h-9.8z" />
  </Svg>
);

export const Cup = (p: P) => (
  <Svg {...p}>
    <path d="M6 8h12l-1.4 12.5h-9.2z" />
    <path d="M5 8h14" />
    <path d="M12.5 8l2-5h2.5" />
  </Svg>
);

export const Pizza = (p: P) => (
  <Svg {...p}>
    <path d="M4 6.5a14 14 0 0 1 16 0L12 21z" />
    <path d="M5.6 9.5a11 11 0 0 1 12.8 0" />
    <circle cx="10.5" cy="12.5" r="0.9" />
    <circle cx="13.5" cy="15.5" r="0.9" />
  </Svg>
);

export const Chicken = (p: P) => (
  <Svg {...p}>
    <path d="M14.5 3.5a6 6 0 0 1 3 10.5c-1.5 1.2-3.5 1.5-5 1l-3 3" />
    <path d="M14.5 3.5a6 6 0 0 0-5.5 7c.2 1.2.7 2.3 1.5 3l-3 3" />
    <circle cx="6" cy="19" r="1.6" />
    <circle cx="4.5" cy="16.5" r="1.4" />
  </Svg>
);

export const Ring = (p: P) => (
  <Svg {...p}>
    <ellipse cx="12" cy="12" rx="8" ry="6.5" />
    <ellipse cx="12" cy="12" rx="3.5" ry="2.6" />
  </Svg>
);

export const FOOD_ICONS: Record<FoodIcon, (p: P) => ReactElement> = { burger: Burger, fries: Fries, cup: Cup, pizza: Pizza, chicken: Chicken, ring: Ring };

/* ── 버튼 ─────────────────────────── */

export const Check = (p: P) => (
  <Svg {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);

/** 배달 오토바이 */
export const Scooter = (p: P) => (
  <Svg {...p}>
    <circle cx="6" cy="17" r="2.5" />
    <circle cx="18" cy="17" r="2.5" />
    <path d="M8.5 17h5l3-7h-3" />
    <path d="M15.5 6h2l1 4" />
    <path d="M3.5 13.5h6v-4h-6z" />
  </Svg>
);

export const Share = (p: P) => (
  <Svg {...p}>
    <path d="M12 15V3.5M7.5 8L12 3.5 16.5 8" />
    <path d="M5 12v7.5h14V12" />
  </Svg>
);
