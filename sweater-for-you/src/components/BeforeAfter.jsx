import { useCallback, useEffect, useRef, useState } from 'react';
import { animate } from 'framer-motion';

// Drag (or use arrow keys) to compare the original photo and the sweater version.
export default function BeforeAfter({ before, after, ratio }) {
  const [pos, setPos] = useState(100);
  const box = useRef(null);
  const dragging = useRef(false);

  // A little "peek" animation so she discovers the slider on her own.
  useEffect(() => {
    const controls = animate(100, 50, {
      duration: 1.6,
      delay: 0.5,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setPos(v),
    });
    return () => controls.stop();
  }, [after]);

  const moveTo = useCallback((clientX) => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return;
    const p = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.max(0, Math.min(100, p)));
  }, []);

  const onPointerDown = (e) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    moveTo(e.clientX);
  };
  const onPointerMove = (e) => dragging.current && moveTo(e.clientX);
  const onPointerUp = () => {
    dragging.current = false;
  };

  return (
    <div
      ref={box}
      className="compare"
      style={{ aspectRatio: ratio || '3 / 4' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <img src={before} alt="Your original photo" className="compare-img" draggable="false" />
      <div className="compare-after" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={after} alt="You, wearing your new sweater" className="compare-img" draggable="false" />
      </div>
      <span className="compare-label compare-label-left" style={{ opacity: pos > 18 ? 1 : 0 }}>
        with sweater ♡
      </span>
      <span className="compare-label compare-label-right" style={{ opacity: pos < 82 ? 1 : 0 }}>
        before
      </span>
      <div className="compare-handle" style={{ left: `${pos}%` }}>
        <span className="compare-knob">‹ ♡ ›</span>
      </div>
      <input
        className="compare-range"
        type="range"
        min="0"
        max="100"
        value={Math.round(pos)}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Compare before and after"
      />
    </div>
  );
}
