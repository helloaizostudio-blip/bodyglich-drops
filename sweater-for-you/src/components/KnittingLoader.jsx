import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const STEPS = [
  'Picking the softest yarn...',
  'Casting on the first stitches...',
  'Counting every stitch twice...',
  'Making the sleeves extra long...',
  'Adding a little extra cozy...',
  'Tucking in a tiny bit of love...',
  'Almost there, just tying the last knot...',
];

export default function KnittingLoader({ preview, color = '#f6c1cf' }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 4200);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="knitting" role="status" aria-live="polite">
      <div className="knitting-photo">
        {preview && <img src={preview} alt="" />}
        <div className="knitting-veil" />
        <svg className="yarn" viewBox="0 0 120 120" aria-hidden="true">
          <g className="yarn-ball">
            <circle cx="60" cy="64" r="30" fill={color} />
            <g fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.2">
              <path d="M34 50 Q60 70 86 50" />
              <path d="M32 62 Q60 84 88 62" />
              <path d="M36 76 Q60 96 84 76" />
              <path d="M48 38 Q40 64 50 92" />
              <path d="M72 38 Q80 64 70 92" />
            </g>
          </g>
          <g className="needle needle-left">
            <line x1="22" y1="18" x2="74" y2="70" stroke="#b07a62" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="22" cy="18" r="4" fill="#e98aa2" />
          </g>
          <g className="needle needle-right">
            <line x1="98" y1="18" x2="46" y2="70" stroke="#b07a62" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="98" cy="18" r="4" fill="#e98aa2" />
          </g>
        </svg>
      </div>

      <h3 className="hand knitting-title">Knitting your little surprise... 🧶</h3>
      <div className="knitting-bar">
        <span />
      </div>
      <AnimatePresence mode="wait">
        <motion.p
          key={step}
          className="knitting-step"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
        >
          {STEPS[step]}
        </motion.p>
      </AnimatePresence>
      <p className="tiny">good things take a few seconds, it's usually under a minute ♡</p>
    </div>
  );
}
