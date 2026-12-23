import { cn } from "@/lib/utils";
import s from "./hero.module.css";

const NAVY = "#2c3e50";
const TEAL = "#2d8b92";
const TEAL_LIGHT = "#65b8b5";
const GOLD = "#d6a253";

const CONFETTI: { x: number; y: number; r: number; color: string }[] = [
  { x: 24, y: 1, r: 35, color: GOLD },
  { x: 3, y: 24, r: 30, color: TEAL },
  { x: 14, y: 33, r: -50, color: GOLD },
  { x: 98, y: 91, r: 50, color: GOLD },
  { x: 86, y: 8, r: -40, color: TEAL_LIGHT },
  { x: 94, y: 26, r: 25, color: GOLD },
  { x: 98, y: 41, r: 40, color: NAVY },
  { x: 82, y: 37, r: 30, color: TEAL },
  { x: 97, y: 70, r: -45, color: TEAL_LIGHT },
  { x: 5, y: 95, r: -55, color: TEAL_LIGHT },
];

const BURSTS: { x: number; y: number; size: number; color: string }[] = [
  { x: 10, y: 6, size: 9, color: TEAL },
  { x: 90, y: 13, size: 9, color: GOLD },
  { x: 1, y: 31, size: 6, color: TEAL_LIGHT },
];

function Check() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.500 10 17.500 19.500 7" />
    </svg>
  );
}

function Tick({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 18 20"
      className={s.labelTick}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      fill="none"
      stroke={TEAL}
      strokeWidth="1.800"
      strokeLinecap="round"
    >
      <path d="M1 6 9 18M8 2l8 13" />
    </svg>
  );
}

/** 2026年の振り返りから2027年の準備へ移る様子を表すイラスト（文字はすべてHTML） */
export function HeroVisual() {
  return (
    <div className={s.visual}>
      {/* 初日の出 */}
      <svg aria-hidden="true" viewBox="0 0 440 240" className={s.sunrise}>
        <defs>
          <linearGradient id="hero-sun" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#bfe3e3" />
            <stop offset="1" stopColor="#e7f3f3" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 220a220 220 0 0 1 440 0v20H0z" fill="url(#hero-sun)" />
        <g stroke="#fff" strokeWidth="4" strokeLinecap="round">
          <path d="M220 88V20M190 93 170 34M250 93l20-59M164 108l-40-46M276 108l40-46M144 132l-52-30M296 132l52-30" />
        </g>
        <path d="M160 160a60 60 0 0 1 120 0z" fill="#fff" />
      </svg>

      {BURSTS.map((b) => (
        <svg
          key={`${b.x}-${b.y}`}
          aria-hidden="true"
          viewBox="0 0 40 40"
          className={s.burst}
          style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.size}%` }}
          fill="none"
          stroke={b.color}
          strokeWidth="1.800"
          strokeLinecap="round"
        >
          <path d="M20 2v10M20 28v10M2 20h10M28 20h10M7.300 7.300l7 7M25.700 25.700l7 7M7.300 32.700l7-7M25.700 14.300l7-7" />
        </svg>
      ))}
      {CONFETTI.map((c) => (
        <span
          key={`${c.x}-${c.y}`}
          aria-hidden="true"
          className={s.confetti}
          style={{ left: `${c.x}%`, top: `${c.y}%`, rotate: `${c.r}deg`, backgroundColor: c.color }}
        />
      ))}

      <p className={s.label}>
        <Tick />
        <span className={s.labelText}>年末年始チャレンジ</span>
        <Tick flip />
      </p>

      <div className={cn(s.card, s.card2026, s.rise, s.d1)}>
        <p className={s.cardHead}>
          <span className={s.cardYear}>2026</span>
          <span className={s.cardWord}>REVIEW</span>
        </p>
        <div aria-hidden="true" className={s.cardBody}>
          {[0, 1, 2].map((i) => (
            <div key={i} className={s.checkRow}>
              <span className={s.checkBox}>
                <Check />
              </span>
              <span className={s.bars}>
                <i />
                <i />
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className={cn(s.card, s.card2027, s.rise, s.d2)}>
        <p className={s.cardHead}>
          <span className={s.cardYear}>2027</span>
          <span className={s.cardWord}>READY</span>
        </p>
        <div aria-hidden="true" className={s.cardBody}>
          <svg viewBox="0 0 180 140" className={s.calendar}>
            <rect x="6" y="18" width="146" height="112" rx="13" fill="#fff" stroke="#a9d5d5" strokeWidth="4" />
            <path d="M6 48V31a13 13 0 0 1 13-13h120a13 13 0 0 1 13 13v17z" fill={TEAL} />
            <g stroke="#fff" strokeWidth="13" strokeLinecap="round">
              <path d="M44 11v18M114 11v18" />
            </g>
            <g stroke={TEAL_LIGHT} strokeWidth="6" strokeLinecap="round">
              <path d="M44 11v18M114 11v18" />
            </g>
            <g fill={TEAL_LIGHT} opacity=".7">
              {[60, 81, 102].map((y, row) =>
                [22, 46, 70, 94, 118]
                  .slice(0, row === 2 ? 3 : 5)
                  .map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="14" height="13" rx="2.500" />),
              )}
            </g>
            <circle cx="142" cy="106" r="32" fill={TEAL} stroke="#fff" strokeWidth="5" />
            <path
              d="m127 107 11 11 20-23"
              fill="none"
              stroke="#fff"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* 2026 → 2027 をつなぐ点線。白い線のマスクを描くことで、点線が伸びるように見せる */}
      <svg aria-hidden="true" viewBox="0 0 184 60" className={s.arrow} fill="none">
        <mask id="hero-arrow" maskUnits="userSpaceOnUse" x="0" y="0" width="184" height="60">
          <path className={s.draw} pathLength="1" d="M8 8C32 52 108 66 164 24" stroke="#fff" strokeWidth="14" />
        </mask>
        <path
          d="M8 8C32 52 108 66 160 27"
          stroke={TEAL}
          strokeWidth="4.500"
          strokeLinecap="round"
          strokeDasharray="0 10"
          mask="url(#hero-arrow)"
        />
        <path className={s.tip} d="M176 12 173 36 153 18z" fill={TEAL} />
      </svg>
    </div>
  );
}
