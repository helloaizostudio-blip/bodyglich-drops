import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Sweater from './Sweater.jsx';
import KnittingLoader from './KnittingLoader.jsx';
import BeforeAfter from './BeforeAfter.jsx';
import SetupNotice from './SetupNotice.jsx';
import { SWEATERS, sweaterById } from '../lib/sweaters.js';
import { prepareImage, saveImage } from '../lib/image.js';
import { fetchStatus, knitSweater } from '../lib/api.js';
import { PREMADE } from '../lib/premade.js';

const enter = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
};

export default function SweaterMagic({ onDone, onSkip }) {
  const [status, setStatus] = useState(null); // backend config status
  const [photo, setPhoto] = useState(PREMADE ? { dataUrl: PREMADE.before, width: 1080, height: 1920 } : null);
  const [style, setStyle] = useState(PREMADE ? 'pink' : null);
  const [phase, setPhase] = useState(PREMADE ? 'premade' : 'pick'); // premade | pick | knitting | result | error
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [preparing, setPreparing] = useState(false);
  const fileInput = useRef(null);
  const abortRef = useRef(null);
  const topRef = useRef(null);

  useEffect(() => {
    fetchStatus().then(setStatus);
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [phase]);

  const choosePhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setPreparing(true);
    try {
      setPhoto(await prepareImage(file));
    } catch (err) {
      setError(err.message);
    } finally {
      setPreparing(false);
    }
  };

  const putItOn = async () => {
    if (!photo || !style) return;
    setError('');
    setPhase('knitting');
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const image = await knitSweater({ image: photo.dataUrl, style, signal: controller.signal });
      setResult(image);
      setPhase('result');
      if (navigator.vibrate) navigator.vibrate(30);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message);
      setPhase('error');
    }
  };

  // Her photo was already knitted (real AI edit, made in advance): play the knitting moment, then reveal it.
  const revealPremade = () => {
    setPhase('knitting');
    if (navigator.vibrate) navigator.vibrate(15);
    const t = setTimeout(() => {
      setResult(PREMADE.after);
      setPhase('result');
      if (navigator.vibrate) navigator.vibrate(30);
    }, 5600);
    abortRef.current = { abort: () => clearTimeout(t) };
  };

  const cancel = () => {
    abortRef.current?.abort();
    setPhase(PREMADE && result === null ? 'premade' : 'pick');
  };

  const chosen = sweaterById(style);

  if (status === null) {
    return (
      <section className="screen magic" ref={topRef}>
        <div className="soft-loader" aria-label="Loading" />
      </section>
    );
  }

  return (
    <section className="screen magic" ref={topRef}>
      <motion.header className="magic-head" {...enter}>
        <p className="eyebrow">{phase === 'result' ? 'ta-da ✨' : PREMADE ? 'made just for you' : 'two tiny steps'}</p>
        <h2 className="hand subtitle">Let's get you into something cozy</h2>
      </motion.header>

      {!status.configured && !PREMADE ? (
        <SetupNotice unreachable={status.unreachable} onSkip={onSkip} />
      ) : (
        <AnimatePresence mode="wait">
          {phase === 'premade' && (
            <motion.div key="premade" className="stack" {...enter}>
              <div className="card preview">
                <div className="polaroid">
                  <img src={PREMADE.before} alt="You ♡" />
                  <span className="polaroid-caption hand">my favourite ♡</span>
                </div>
                <p className="premade-text">
                  I picked my favourite photo of you and chose the softest, pinkest, coziest sweater for it...
                </p>
              </div>
              <div className="sticky-cta">
                <motion.button
                  type="button"
                  className="btn btn-primary btn-big"
                  onClick={revealPremade}
                  whileTap={{ scale: 0.96 }}
                  animate={{ scale: [1, 1.03, 1] }}
                  transition={{ duration: 1.8, repeat: Infinity }}
                >
                  Put it on me ♡
                </motion.button>
              </div>
            </motion.div>
          )}

          {phase === 'pick' && (
            <motion.div key="pick" className="stack" {...enter}>
              {/* Upload */}
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                onChange={choosePhoto}
                className="visually-hidden"
                aria-label="Choose a photo from your gallery"
              />
              {!photo ? (
                <button type="button" className="card upload" onClick={() => fileInput.current?.click()} disabled={preparing}>
                  <span className="upload-icon" aria-hidden="true">
                    {preparing ? '⏳' : '📸'}
                  </span>
                  <span className="upload-title hand">{preparing ? 'Getting your photo ready...' : 'Choose a photo of you'}</span>
                  <span className="upload-sub">from your gallery · a clear photo from the waist up works best</span>
                </button>
              ) : (
                <div className="card preview">
                  <div className="polaroid">
                    <img src={photo.dataUrl} alt="Your selected photo" />
                    <span className="polaroid-caption hand">{chosen ? `you + ${chosen.name.toLowerCase()}` : 'so pretty ♡'}</span>
                  </div>
                  <button type="button" className="btn btn-link" onClick={() => fileInput.current?.click()}>
                    ↺ choose a different photo
                  </button>
                </div>
              )}

              {error && <p className="error-inline" role="alert">{error}</p>}

              {/* Styles */}
              <div className="card">
                <h3 className="card-title hand">Pick your sweater</h3>
                <div className="styles" role="radiogroup" aria-label="Sweater styles">
                  {SWEATERS.map((s) => (
                    <motion.button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={style === s.id}
                      className={`style ${style === s.id ? 'is-selected' : ''}`}
                      onClick={() => setStyle(s.id)}
                      whileTap={{ scale: 0.95 }}
                    >
                      <Sweater color={s.color} rib={s.rib} variant={s.variant} heart={s.heart} className="style-svg" />
                      <span className="style-name">{s.name}</span>
                      <span className="style-blurb">{s.blurb}</span>
                      {style === s.id && (
                        <motion.span className="style-check" layoutId="style-check" aria-hidden="true">
                          ♡
                        </motion.span>
                      )}
                    </motion.button>
                  ))}
                </div>
              </div>

              <div className="sticky-cta">
                <motion.button
                  type="button"
                  className="btn btn-primary btn-big"
                  onClick={putItOn}
                  disabled={!photo || !style}
                  whileTap={{ scale: 0.96 }}
                >
                  Put it on me ♡
                </motion.button>
                {(!photo || !style) && (
                  <p className="tiny">{!photo ? 'first, choose a photo ↑' : 'now pick a sweater ↑'}</p>
                )}
              </div>
            </motion.div>
          )}

          {phase === 'knitting' && (
            <motion.div key="knitting" {...enter}>
              <KnittingLoader preview={photo?.dataUrl} color={chosen?.color} />
              <button type="button" className="btn btn-link center" onClick={cancel}>
                cancel
              </button>
            </motion.div>
          )}

          {phase === 'result' && result && (
            <motion.div key="result" className="stack" {...enter}>
              <div className="card result">
                <motion.h3
                  className="hand card-title"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', bounce: 0.5 }}
                >
                  Look at you!! ♡
                </motion.h3>
                <BeforeAfter before={photo.dataUrl} after={result} ratio={`${photo.width} / ${photo.height}`} />
                <p className="tiny">drag the little heart to see before & after</p>
                <div className="row">
                  <button type="button" className="btn btn-soft" onClick={() => saveImage(result, `my-${style}-sweater.jpg`)}>
                    Save my photo ⤓
                  </button>
                  {status.configured && (
                    <button
                      type="button"
                      className="btn btn-soft"
                      onClick={() => {
                        if (PREMADE) {
                          setPhoto(null);
                          setStyle(null);
                        }
                        setPhase('pick');
                      }}
                    >
                      Try another sweater
                    </button>
                  )}
                </div>
              </div>
              <motion.button
                type="button"
                className="btn btn-primary btn-big"
                onClick={() => onDone(result)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2 }}
                whileTap={{ scale: 0.96 }}
              >
                Continue ♡
              </motion.button>
            </motion.div>
          )}

          {phase === 'error' && (
            <motion.div key="error" className="card oops" role="alert" {...enter}>
              <div className="setup-emoji" aria-hidden="true">🧶😿</div>
              <h3 className="hand">Oops, a stitch slipped</h3>
              <p>{error}</p>
              <div className="row">
                <button type="button" className="btn btn-primary" onClick={putItOn}>
                  Try again ♡
                </button>
                <button type="button" className="btn btn-soft" onClick={() => setPhase('pick')}>
                  Change photo or style
                </button>
              </div>
              <button type="button" className="btn btn-link" onClick={onSkip}>
                skip to my little note →
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </section>
  );
}
