import { motion } from 'framer-motion';

const show = (delay) => ({
  initial: { opacity: 0, y: 14, filter: 'blur(4px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  transition: { delay, duration: 0.9, ease: [0.22, 1, 0.36, 1] },
});

export default function LoveNote({ photo, onNext }) {
  return (
    <section className="screen note">
      {photo && (
        <motion.div
          className="polaroid polaroid-tilt"
          initial={{ opacity: 0, rotate: -14, y: 30 }}
          animate={{ opacity: 1, rotate: -4, y: 0 }}
          transition={{ type: 'spring', bounce: 0.35, duration: 1.2 }}
        >
          <span className="tape" aria-hidden="true" />
          <img src={photo} alt="You in your new sweater" />
          <span className="polaroid-caption hand">officially cozy ♡</span>
        </motion.div>
      )}

      <motion.article
        className="letter"
        initial={{ opacity: 0, y: 24, rotate: 1.5 }}
        animate={{ opacity: 1, y: 0, rotate: 0.6 }}
        transition={{ delay: photo ? 0.5 : 0.1, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="seal" aria-hidden="true">♥</span>
        <motion.h2 className="hand letter-title" {...show(photo ? 1 : 0.6)}>
          Okay, now you're officially wearing my favourite sweater.
        </motion.h2>
        <motion.p className="hand letter-body" {...show(photo ? 2 : 1.6)}>
          Imagine me giving you this sweater, wrapping it around you and making sure you stay warm.
        </motion.p>
        <motion.p className="hand letter-body" {...show(photo ? 3 : 2.6)}>
          Since I can't do that right now, here's my little digital version.
        </motion.p>
      </motion.article>

      <motion.div {...show(photo ? 4 : 3.6)}>
        <motion.button
          type="button"
          className="btn btn-primary btn-big"
          onClick={onNext}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
        >
          One last thing... ♡
        </motion.button>
      </motion.div>
    </section>
  );
}
