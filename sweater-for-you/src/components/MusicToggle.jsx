import { motion } from 'framer-motion';

export default function MusicToggle({ muted, playing, onToggle }) {
  const on = playing && !muted;
  return (
    <motion.button
      type="button"
      className={`music-toggle ${on ? 'is-on' : ''}`}
      onClick={onToggle}
      whileTap={{ scale: 0.9 }}
      aria-label={on ? 'Mute music' : 'Play music'}
      aria-pressed={on}
      title={on ? 'Mute music' : 'Play music'}
    >
      <span className="music-note" aria-hidden="true">
        {on ? '♫' : '♪'}
      </span>
      {on ? (
        <span className="eq" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      ) : (
        <span className="music-off" aria-hidden="true">
          off
        </span>
      )}
    </motion.button>
  );
}
