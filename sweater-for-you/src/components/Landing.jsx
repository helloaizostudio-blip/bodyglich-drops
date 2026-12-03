import { motion } from 'framer-motion';
import Sweater from './Sweater.jsx';
import { HeartIcon } from './Background.jsx';
import { SWEATERS } from '../lib/sweaters.js';
import { GIFT } from '../config.js';

const line = ['pink', 'cream', 'red'].map((id) => SWEATERS.find((s) => s.id === id));

const fadeUp = (delay) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.8, ease: [0.22, 1, 0.36, 1] },
});

export default function Landing({ onOpen }) {
  return (
    <section className="screen landing">
      {/* little clothesline of sweaters */}
      <motion.div className="clothesline" {...fadeUp(0.1)} aria-hidden="true">
        <svg className="rope" viewBox="0 0 320 40" preserveAspectRatio="none">
          <path d="M0 6 Q160 40 320 6" fill="none" stroke="#c9a38f" strokeWidth="2" strokeDasharray="1 0" />
        </svg>
        {line.map((s, i) => (
          <div key={s.id} className={`hanging hanging-${i}`}>
            <span className="peg" />
            <Sweater color={s.color} rib={s.rib} variant={s.variant} heart={s.heart} />
          </div>
        ))}
      </motion.div>

      <motion.p className="pill" {...fadeUp(0.35)}>
        <HeartIcon size={12} color="#e98aa2" /> {GIFT.occasion}
      </motion.p>

      <motion.h1 className="hand title" {...fadeUp(0.55)}>
        Hey, my favourite person <span className="heart-glyph">♡</span>
      </motion.h1>

      <motion.p className="lede" {...fadeUp(0.85)}>
        I couldn't give you a sweater through the screen...
        <br />
        so I made you one.
      </motion.p>

      <motion.div {...fadeUp(1.15)}>
        <motion.button
          type="button"
          className="btn btn-primary btn-big"
          onClick={onOpen}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          animate={{ boxShadow: ['0 10px 30px -8px rgba(217,98,130,.45)', '0 14px 40px -6px rgba(217,98,130,.7)', '0 10px 30px -8px rgba(217,98,130,.45)'] }}
          transition={{ duration: 2.4, repeat: Infinity }}
        >
          Open your little gift ♡
        </motion.button>
      </motion.div>

      <motion.p className="hint" {...fadeUp(1.5)}>
        🎧 sound on for a little music
      </motion.p>
    </section>
  );
}
