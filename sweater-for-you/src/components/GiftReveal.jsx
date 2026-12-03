import { useState } from 'react';
import { motion } from 'framer-motion';
import GiftBox from './GiftBox.jsx';
import { GIFT } from '../config.js';

export default function GiftReveal({ onUnwrapped }) {
  const [opened, setOpened] = useState(false);

  const unwrap = () => {
    if (opened) return;
    if (navigator.vibrate) navigator.vibrate([12, 40, 12]);
    setOpened(true);
    setTimeout(onUnwrapped, 2300);
  };

  return (
    <section className="screen gift">
      <motion.p
        className="eyebrow"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        a little something
      </motion.p>

      <motion.button
        type="button"
        className="gift-tap"
        onClick={unwrap}
        aria-label="Unwrap your gift"
        initial={{ opacity: 0, scale: 0.7, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', bounce: 0.45, duration: 1 }}
      >
        <GiftBox opened={opened} tag={GIFT.tagText} />
      </motion.button>

      <motion.h2
        className="hand subtitle"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.8 }}
      >
        {opened ? 'Oh look... it fits perfectly ♡' : 'One special sweater, made just for you.'}
      </motion.h2>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: opened ? 0 : 1, y: 0 }}
        transition={{ delay: opened ? 0 : 0.8 }}
      >
        <motion.button
          type="button"
          className="btn btn-primary btn-big"
          onClick={unwrap}
          disabled={opened}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
        >
          Unwrap your gift 🎀
        </motion.button>
      </motion.div>
    </section>
  );
}
