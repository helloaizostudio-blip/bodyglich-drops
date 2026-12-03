import { useMemo } from 'react';

const HEART_COLORS = ['#f7a8bb', '#f9c5d1', '#e98aa2', '#fbd9e1', '#f3b6a8', '#ffffff'];
const rand = (min, max) => min + Math.random() * (max - min);

export function HeartIcon({ color = '#e98aa2', size = 16, style, className }) {
  return (
    <svg viewBox="0 0 32 29" width={size} height={size} style={style} className={className} aria-hidden="true">
      <path
        d="M16 28 C 6 20, 0 14, 0 8 C 0 3.5, 3.5 0, 8 0 C 11.5 0, 14.4 2, 16 4.8 C 17.6 2, 20.5 0, 24 0 C 28.5 0, 32 3.5, 32 8 C 32 14, 26 20, 16 28 Z"
        fill={color}
      />
    </svg>
  );
}

function Star({ size, style }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={style} className="twinkle" aria-hidden="true">
      <path d="M12 0 C12.6 8 16 11.4 24 12 C16 12.6 12.6 16 12 24 C11.4 16 8 12.6 0 12 C8 11.4 11.4 8 12 0 Z" fill="#fff7d6" />
    </svg>
  );
}

// Falling hearts + twinkling stars + knit texture. Rendered once behind every screen.
export default function Background({ intensity = 1 }) {
  const hearts = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: rand(0, 100),
        size: rand(10, 26),
        duration: rand(9, 17),
        delay: -rand(0, 17),
        sway: rand(12, 40) * (Math.random() > 0.5 ? 1 : -1),
        color: HEART_COLORS[i % HEART_COLORS.length],
        opacity: rand(0.45, 0.9),
      })),
    [],
  );
  const stars = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        top: rand(2, 96),
        left: rand(2, 96),
        size: rand(8, 16),
        delay: rand(0, 4),
        duration: rand(2.4, 4.5),
      })),
    [],
  );

  return (
    <div className="bg" aria-hidden="true">
      <div className="bg-knit" />
      <div className="bg-glow bg-glow-a" />
      <div className="bg-glow bg-glow-b" />
      {stars.map((s) => (
        <Star
          key={s.id}
          size={s.size}
          style={{
            top: `${s.top}%`,
            left: `${s.left}%`,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.duration}s`,
          }}
        />
      ))}
      {hearts.slice(0, Math.round(hearts.length * intensity)).map((h) => (
        <span
          key={h.id}
          className="falling-heart"
          style={{
            left: `${h.left}%`,
            animationDuration: `${h.duration}s`,
            animationDelay: `${h.delay}s`,
            '--sway': `${h.sway}px`,
            opacity: h.opacity,
          }}
        >
          <HeartIcon color={h.color} size={h.size} />
        </span>
      ))}
    </div>
  );
}
