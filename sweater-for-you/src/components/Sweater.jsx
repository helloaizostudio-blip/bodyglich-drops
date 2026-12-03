import { useId } from 'react';

// Hand-drawn knitted sweater illustration. Variants: plain | cable | heart | fluffy.
const BODY =
  'M72 20 Q100 40 128 20 L158 30 Q177 38 185 68 L197 126 L170 135 L158 86 L157 158 Q100 170 43 158 L42 86 L30 135 L3 126 L15 68 Q23 38 42 30 Z';

function braid(x, dir) {
  let d = `M${x + 6 * dir} 34`;
  for (let y = 34, k = dir; y < 150; y += 16, k = -k) {
    d += ` C${x + 6 * k} ${y + 8}, ${x - 6 * k} ${y + 8}, ${x - 6 * k} ${y + 16}`;
  }
  return d;
}

export default function Sweater({
  color = '#f6c1cf',
  rib = '#eaa0b4',
  variant = 'plain',
  heart = '#ffffff',
  className,
  style,
  title,
}) {
  const uid = useId().replace(/:/g, '');
  const clip = `clip-${uid}`;
  const knit = `knit-${uid}`;
  const shade = `shade-${uid}`;

  return (
    <svg
      viewBox="0 0 200 175"
      className={className}
      style={style}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <clipPath id={clip}>
          <path d={BODY} />
        </clipPath>
        <pattern id={knit} width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 1 L4 6 L8 1" fill="none" stroke={rib} strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
        </pattern>
        <linearGradient id={shade} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.08" />
        </linearGradient>
      </defs>

      {variant === 'fluffy' && (
        <path d={BODY} fill="none" stroke={rib} strokeWidth="7" strokeDasharray="0.5 5" strokeLinecap="round" opacity="0.9" />
      )}

      <path d={BODY} fill={color} />

      <g clipPath={`url(#${clip})`}>
        <rect width="200" height="175" fill={`url(#${knit})`} />

        {variant === 'cable' &&
          [70, 100, 130].map((x) => (
            <g key={x} fill="none" stroke={rib} strokeWidth="3.2" strokeLinecap="round">
              <path d={braid(x, -1)} />
              <path d={braid(x, 1)} />
              <line x1={x - 13} x2={x - 13} y1="36" y2="148" strokeWidth="1.4" strokeDasharray="2 3" />
              <line x1={x + 13} x2={x + 13} y1="36" y2="148" strokeWidth="1.4" strokeDasharray="2 3" />
            </g>
          ))}

        {variant === 'fluffy' &&
          Array.from({ length: 46 }, (_, i) => (
            <circle key={i} cx={(i * 37) % 196 + 2} cy={((i * 53) % 150) + 20} r={1.4} fill={rib} opacity="0.8" />
          ))}

        {/* ribbed hem + cuffs */}
        <rect x="0" y="146" width="200" height="30" fill={rib} />
        {Array.from({ length: 34 }, (_, i) => (
          <line key={i} x1={i * 6 + 2} x2={i * 6 + 2} y1="148" y2="172" stroke={color} strokeWidth="1.6" opacity="0.55" />
        ))}
        <polygon points="2,126 30,135 33,121 6,112" fill={rib} />
        <polygon points="198,126 170,135 167,121 194,112" fill={rib} />

        <rect width="200" height="175" fill={`url(#${shade})`} />
      </g>

      {/* ribbed neckline */}
      <path d="M72 20 Q100 40 128 20" fill="none" stroke={rib} strokeWidth="8" strokeLinecap="round" />
      <path d="M74 21 Q100 38 126 21" fill="none" stroke={color} strokeWidth="1.2" strokeDasharray="2 3" opacity="0.7" />

      {variant === 'heart' && (
        <path
          d="M100 82 C 92 74, 80 80, 86 90 L100 103 L114 90 C 120 80, 108 74, 100 82 Z"
          fill={heart}
          opacity="0.95"
        />
      )}

      {/* soft outline */}
      <path d={BODY} fill="none" stroke="#5a3a2e" strokeOpacity="0.12" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
