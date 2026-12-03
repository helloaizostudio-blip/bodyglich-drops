import { motion, AnimatePresence } from 'framer-motion';
import Sweater from './Sweater.jsx';
import { HeartIcon } from './Background.jsx';

// Pastel gift box. `opened` sends the lid flying and lets a sweater peek out.
export default function GiftBox({ opened, tag = 'for you ♡' }) {
  return (
    <div className="giftbox-wrap">
      <AnimatePresence>
        {opened && (
          <motion.div
            className="gift-glow"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1.25 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {opened && (
          <motion.div
            className="gift-sweater"
            initial={{ y: 70, scale: 0.5, opacity: 0, rotate: -6 }}
            animate={{ y: -58, scale: 1, opacity: 1, rotate: [-6, 4, -2, 0] }}
            transition={{ delay: 0.35, duration: 1.1, type: 'spring', bounce: 0.45 }}
          >
            <Sweater color="#f6c1cf" rib="#eaa0b4" variant="heart" />
          </motion.div>
        )}
      </AnimatePresence>

      {opened &&
        Array.from({ length: 12 }, (_, i) => {
          const angle = (i / 12) * Math.PI * 2;
          return (
            <motion.span
              key={i}
              className="burst-heart"
              initial={{ x: 0, y: 0, opacity: 0, scale: 0.3 }}
              animate={{
                x: Math.cos(angle) * (110 + (i % 3) * 25),
                y: Math.sin(angle) * (90 + (i % 2) * 30) - 50,
                opacity: [0, 1, 0],
                scale: [0.3, 1.1, 0.8],
              }}
              transition={{ delay: 0.3 + (i % 4) * 0.05, duration: 1.4, ease: 'easeOut' }}
            >
              <HeartIcon size={14 + (i % 3) * 5} color={i % 2 ? '#f7a8bb' : '#e98aa2'} />
            </motion.span>
          );
        })}

      <motion.svg
        viewBox="0 0 220 220"
        className="giftbox"
        aria-hidden="true"
        animate={opened ? { rotate: [0, -4, 4, -3, 3, 0] } : { rotate: [0, -1.5, 1.5, 0], y: [0, -4, 0] }}
        transition={opened ? { duration: 0.45 } : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <defs>
          <linearGradient id="box-side" x1="0" x2="1">
            <stop offset="0" stopColor="#fbd3dc" />
            <stop offset="1" stopColor="#f5b5c4" />
          </linearGradient>
          <pattern id="box-dots" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="9" cy="9" r="2.2" fill="#fff" opacity="0.6" />
          </pattern>
        </defs>

        {/* shadow */}
        <ellipse cx="110" cy="208" rx="82" ry="9" fill="#c98e9c" opacity="0.25" />

        {/* box body */}
        <rect x="34" y="96" width="152" height="110" rx="12" fill="url(#box-side)" />
        <rect x="34" y="96" width="152" height="110" rx="12" fill="url(#box-dots)" />
        <rect x="98" y="96" width="24" height="110" fill="#fffaf3" />
        <rect x="98" y="96" width="24" height="110" fill="#e98aa2" opacity="0.18" />

        {/* tag */}
        <g transform="rotate(-8 160 150)">
          <path d="M122 120 Q140 128 150 140" stroke="#b07a62" strokeWidth="1.5" fill="none" />
          <rect x="140" y="138" width="58" height="30" rx="6" fill="#fffaf3" stroke="#e5c9b6" />
          <circle cx="147" cy="153" r="2.5" fill="#e5c9b6" />
          <text x="173" y="158" textAnchor="middle" className="tag-text">
            {tag}
          </text>
        </g>

        {/* lid */}
        <motion.g
          style={{ originX: '110px', originY: '92px' }}
          animate={opened ? { y: -170, x: 60, rotate: 38, opacity: 0 } : { y: 0, x: 0, rotate: 0, opacity: 1 }}
          transition={opened ? { duration: 0.9, ease: [0.3, 0.1, 0.2, 1] } : { duration: 0.3 }}
        >
          <rect x="26" y="74" width="168" height="32" rx="10" fill="#f8c4d0" />
          <rect x="26" y="74" width="168" height="32" rx="10" fill="url(#box-dots)" />
          <rect x="98" y="74" width="24" height="32" fill="#fffaf3" />
          {/* bow */}
          <path d="M110 74 C 80 40, 52 56, 70 74 Z" fill="#fffaf3" stroke="#f1d6c6" strokeWidth="2" />
          <path d="M110 74 C 140 40, 168 56, 150 74 Z" fill="#fffaf3" stroke="#f1d6c6" strokeWidth="2" />
          <path d="M104 76 L92 100 L100 98 L104 106 Z" fill="#fffaf3" />
          <path d="M116 76 L128 100 L120 98 L116 106 Z" fill="#fffaf3" />
          <circle cx="110" cy="74" r="9" fill="#fffaf3" stroke="#f1d6c6" strokeWidth="2" />
          <path d="M110 77 c -2 -3 -6 -1 -3.5 2 l 3.5 3 l 3.5 -3 c 2.5 -3 -1.5 -5 -3.5 -2 z" fill="#e98aa2" />
        </motion.g>
      </motion.svg>
    </div>
  );
}
