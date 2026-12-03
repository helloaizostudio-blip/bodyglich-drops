import { motion } from 'framer-motion';
import Sweater from './Sweater.jsx';
import { HeartIcon } from './Background.jsx';
import { saveImage } from '../lib/image.js';
import { GIFT } from '../config.js';

const show = (delay) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.9, ease: [0.22, 1, 0.36, 1] },
});

export default function FinalSurprise({ photo, onReplay }) {
  return (
    <section className="screen final">
      {/* heart confetti */}
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 22 }, (_, i) => (
          <motion.span
            key={i}
            initial={{ y: 0, x: 0, opacity: 0, rotate: 0 }}
            animate={{
              y: [0, -160 - (i % 5) * 30, 260],
              x: (i - 11) * 16 + ((i * 37) % 23) - 11,
              opacity: [0, 1, 0],
              rotate: (i % 2 ? 1 : -1) * 120,
            }}
            transition={{ duration: 2.8 + (i % 4) * 0.3, delay: 0.2 + (i % 6) * 0.06, ease: 'easeOut' }}
          >
            <HeartIcon size={10 + (i % 4) * 4} color={['#e98aa2', '#f7a8bb', '#fbd9e1', '#d9485f'][i % 4]} />
          </motion.span>
        ))}
      </div>

      <motion.div
        className="big-heart"
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', bounce: 0.55, duration: 1.2 }}
      >
        <motion.div animate={{ scale: [1, 1.12, 1, 1.08, 1] }} transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 0.6 }}>
          <HeartIcon size={92} color="#e98aa2" />
        </motion.div>
      </motion.div>

      <motion.h1 className="hand title" {...show(0.6)}>
        Happy Couple Sweater Day, my love <span className="heart-glyph">♡</span>
      </motion.h1>

      <motion.p className="lede" {...show(1.2)}>
        Even if we're miles apart, I hope you always feel a little warmth from me.
      </motion.p>

      {/* his & hers sweaters, sleeves touching */}
      <motion.div className="couple" {...show(1.8)} aria-hidden="true">
        <motion.div className="couple-one" animate={{ rotate: [-6, -3, -6] }} transition={{ duration: 3, repeat: Infinity }}>
          <Sweater color="#f6c1cf" rib="#eaa0b4" variant="heart" heart="#fff" />
        </motion.div>
        <motion.span
          className="couple-heart"
          animate={{ y: [0, -8, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 1.8, repeat: Infinity }}
        >
          <HeartIcon size={26} color="#d9485f" />
        </motion.span>
        <motion.div className="couple-two" animate={{ rotate: [6, 3, 6] }} transition={{ duration: 3, repeat: Infinity }}>
          <Sweater color="#f3e6cf" rib="#e2cfae" variant="cable" />
        </motion.div>
      </motion.div>

      <motion.p className="signature hand" {...show(2.4)}>
        Made with love, just for you.
        {GIFT.fromName && <span className="from">— {GIFT.fromName}</span>}
      </motion.p>

      <motion.div className="row final-actions" {...show(3)}>
        {photo && (
          <button type="button" className="btn btn-soft" onClick={() => saveImage(photo, 'my-sweater.jpg')}>
            Keep my sweater photo ⤓
          </button>
        )}
        <button type="button" className="btn btn-link" onClick={onReplay}>
          ↺ open it again
        </button>
      </motion.div>
    </section>
  );
}
