import { useEffect, useMemo, useState } from "react";

const SCENE_DURATION_MS = 12000;
const BALLOON_COUNT = 24;
const CONFETTI_COUNT = 60;

const BALLOON_COLORS = [
  "hsl(var(--primary))",
  "#E8B04B",
  "#5AA9E6",
  "#E06C75",
  "#7FB77E",
  "#C77DFF",
];

const CONFETTI_COLORS = [
  "hsl(var(--primary))",
  "#E8B04B",
  "#5AA9E6",
  "#E06C75",
  "#7FB77E",
  "#F5F0E6",
];

const random = (min: number, max: number) => min + Math.random() * (max - min);

type Balloon = {
  id: number;
  left: number;
  scale: number;
  riseDuration: number;
  delay: number;
  swayDuration: number;
  color: string;
};

type Confetti = {
  id: number;
  left: number;
  size: number;
  round: boolean;
  fallDuration: number;
  delay: number;
  spinDuration: number;
  color: string;
};

function BalloonSvg({ color }: { color: string }) {
  return (
    <svg width="46" height="112" viewBox="0 0 46 112" fill="none" aria-hidden="true">
      {/* corpo */}
      <ellipse cx="23" cy="30" rx="20" ry="26" fill={color} />
      {/* brilho */}
      <ellipse cx="15" cy="21" rx="6" ry="9" fill="#ffffff" opacity="0.32" />
      {/* nó */}
      <path d="M20 55 L26 55 L23 62 Z" fill={color} />
      {/* barbante */}
      <path
        d="M23 62 Q30 74 23 86 Q16 98 23 110"
        stroke={color}
        strokeOpacity="0.55"
        strokeWidth="1.2"
        fill="none"
      />
    </svg>
  );
}

export function BirthdayCelebration({ celebrantName }: { celebrantName?: string | null }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), SCENE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const balloons = useMemo<Balloon[]>(
    () =>
      Array.from({ length: BALLOON_COUNT }, (_, id) => ({
        id,
        left: random(0, 96),
        scale: random(0.7, 1.25),
        riseDuration: random(6.5, 9.5),
        delay: random(0, 3),
        swayDuration: random(2.2, 4),
        color: BALLOON_COLORS[id % BALLOON_COLORS.length],
      })),
    [],
  );

  const confetti = useMemo<Confetti[]>(
    () =>
      Array.from({ length: CONFETTI_COUNT }, (_, id) => {
        const size = random(5, 11);
        return {
          id,
          left: random(0, 99),
          size,
          round: id % 3 === 0,
          fallDuration: random(4, 7.5),
          delay: random(0, 4),
          spinDuration: random(0.8, 1.8),
          color: CONFETTI_COLORS[id % CONFETTI_COLORS.length],
        };
      }),
    [],
  );

  if (!visible) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
      aria-hidden="true"
    >
      <style>{`
        @keyframes gb-rise {
          0% { transform: translateY(0); opacity: 1; }
          72% { opacity: 1; }
          100% { transform: translateY(-135vh); opacity: 0; }
        }
        @keyframes gb-sway {
          0%, 100% { transform: translateX(-14px) rotate(-4deg); }
          50% { transform: translateX(14px) rotate(4deg); }
        }
        @keyframes gb-fall {
          0% { transform: translateY(0); opacity: 1; }
          72% { opacity: 1; }
          100% { transform: translateY(125vh); opacity: 0; }
        }
        @keyframes gb-spin {
          0% { transform: rotate(0deg) scaleX(1); }
          50% { transform: rotate(180deg) scaleX(0.2); }
          100% { transform: rotate(360deg) scaleX(1); }
        }
        @keyframes gb-message {
          0% { opacity: 0; transform: translateY(18px) scale(0.94); }
          12% { opacity: 1; transform: translateY(0) scale(1); }
          85% { opacity: 1; transform: translateY(0) scale(1); }
          100% { opacity: 0; transform: translateY(-10px) scale(0.98); }
        }
      `}</style>

      {balloons.map((balloon) => (
        <div
          key={`balloon-${balloon.id}`}
          className="absolute bottom-[-22vh]"
          style={{
            left: `${balloon.left}%`,
            animation: `gb-rise ${balloon.riseDuration}s linear ${balloon.delay}s forwards`,
          }}
        >
          <div
            style={{
              transformOrigin: "bottom center",
              animation: `gb-sway ${balloon.swayDuration}s ease-in-out infinite`,
            }}
          >
            <div style={{ transform: `scale(${balloon.scale})`, transformOrigin: "bottom center" }}>
              <BalloonSvg color={balloon.color} />
            </div>
          </div>
        </div>
      ))}

      {confetti.map((piece) => (
        <div
          key={`confetti-${piece.id}`}
          className="absolute top-[-12vh]"
          style={{
            left: `${piece.left}%`,
            animation: `gb-fall ${piece.fallDuration}s linear ${piece.delay}s forwards`,
          }}
        >
          <div
            style={{
              width: piece.size,
              height: piece.round ? piece.size : piece.size * 1.6,
              backgroundColor: piece.color,
              borderRadius: piece.round ? "9999px" : "1px",
              animation: `gb-spin ${piece.spinDuration}s linear infinite`,
            }}
          />
        </div>
      ))}

      {celebrantName && (
        <div className="absolute inset-0 flex items-center justify-center px-6">
          <p
            className="text-center font-display text-4xl text-primary drop-shadow-lg sm:text-6xl"
            style={{ animation: `gb-message ${SCENE_DURATION_MS / 1000}s ease-out forwards` }}
          >
            Parabéns, {celebrantName}!
          </p>
        </div>
      )}
    </div>
  );
}
