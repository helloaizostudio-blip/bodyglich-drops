import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import Background from './components/Background.jsx';
import MusicToggle from './components/MusicToggle.jsx';
import Landing from './components/Landing.jsx';
import GiftReveal from './components/GiftReveal.jsx';
import SweaterMagic from './components/SweaterMagic.jsx';
import LoveNote from './components/LoveNote.jsx';
import FinalSurprise from './components/FinalSurprise.jsx';
import { musicBox } from './lib/music.js';
import { GIFT } from './config.js';

const SCREENS = ['landing', 'gift', 'magic', 'note', 'final'];

export default function App() {
  const [screen, setScreen] = useState('landing');
  const [photo, setPhoto] = useState(null);
  const [musicOn, setMusicOn] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [screen]);

  const startMusic = useCallback(() => {
    if (musicOn) return;
    setMusicOn(true);
    musicBox.start(GIFT.musicUrl);
  }, [musicOn]);

  const toggleMusic = () => {
    if (!musicOn) {
      setMuted(false);
      musicBox.setMuted(false);
      startMusic();
      return;
    }
    const next = !muted;
    setMuted(next);
    musicBox.setMuted(next);
  };

  const go = (next) => setScreen(next);

  return (
    <MotionConfig reducedMotion="user">
      <Background intensity={screen === 'magic' ? 0.5 : 1} />
      <MusicToggle playing={musicOn} muted={muted} onToggle={toggleMusic} />

      <main className="app">
        <AnimatePresence mode="wait">
          <motion.div
            key={screen}
            className="screen-wrap"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.98 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            {screen === 'landing' && (
              <Landing
                onOpen={() => {
                  startMusic();
                  go('gift');
                }}
              />
            )}
            {screen === 'gift' && <GiftReveal onUnwrapped={() => go('magic')} />}
            {screen === 'magic' && (
              <SweaterMagic
                onDone={(img) => {
                  setPhoto(img);
                  go('note');
                }}
                onSkip={() => go('note')}
              />
            )}
            {screen === 'note' && <LoveNote photo={photo} onNext={() => go('final')} />}
            {screen === 'final' && <FinalSurprise photo={photo} onReplay={() => go('landing')} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="progress" aria-label="Progress">
        {SCREENS.map((s) => (
          <span key={s} className={`dot ${s === screen ? 'is-active' : ''} ${SCREENS.indexOf(s) < SCREENS.indexOf(screen) ? 'is-done' : ''}`} />
        ))}
      </nav>
    </MotionConfig>
  );
}
