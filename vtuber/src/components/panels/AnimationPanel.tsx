import { Card, Seg, Slider, Switch } from '../ui';
import { settings, type EyeMode } from '../../state/store';
import { useStore } from '../../state/createStore';
import { withEngine } from '../../hooks/engine';
import { useState } from 'react';
import { GESTURES, GESTURE_NAMES } from '../../animation/gestures';
import { toast } from '../../state/store';
import { describeToScript } from '../../animation/describe';

const SAMPLE_SCRIPT = 'wave and say hi everyone, then look happy and say thank you for watching, then blow a kiss';
const EXAMPLES = [
  SAMPLE_SCRIPT,
  'turn chibi, cheer and say yay, then go back to normal',
  'think, then say I have an idea, then give a thumbs up',
  'zoom out, dance, then bow and say see you next time',
];

export function AnimationPanel() {
  const s = useStore(settings, (x) => x);
  const [script, setScript] = useState(SAMPLE_SCRIPT);
  const perform = () => {
    const r = withEngine((e) => e.perform(describeToScript(script)));
    if (r?.unknown.length) toast(`Unknown tag${r.unknown.length > 1 ? 's' : ''}: ${r.unknown.join(', ')}`, 'info', 6000);
  };
  return (
    <>
      <Card title="Tell her what to do">
        <textarea value={script} onChange={(e) => setScript(e.target.value)} rows={4} aria-label="What she should do" placeholder="wave and say hi everyone, then turn chibi and blow a kiss" />
        <button className="btn primary" onClick={perform}>
          ▶ Do it
        </button>
        <div className="tags">
          {EXAMPLES.map((ex) => (
            <button key={ex} className="btn sm" onClick={() => setScript(ex)}>
              {ex.length > 34 ? ex.slice(0, 32) + '…' : ex}
            </button>
          ))}
        </div>
        <p className="hint">
          Describe it in plain words: actions she knows (wave, blow a kiss, dance, think, cheer, bow, turn chibi, zoom in…) and what to <b>say</b>. For exact
          timing you can also write a script with tags, e.g. <code>[wave] Hi! [kiss] Mwah!</code>. She speaks with the browser voice; press <b>Record reel</b>{' '}
          first to capture it.
        </p>
      </Card>
      <Card title="Transform">
        <button className="btn primary" onClick={() => withEngine((e) => e.transform())}>
          ✨ {s.look.chibi ? 'Back to normal' : 'Turn chibi'}
        </button>
        <p className="hint">Switches between her normal body and a small, big-headed chibi form. In scripts: <code>[chibi]</code>, <code>[tall]</code> or <code>[transform]</code>.</p>
      </Card>
      <Card title="Gestures">
        <div className="grid2">
          {GESTURE_NAMES.map((name) => (
            <button key={name} className="btn sm" onClick={() => withEngine((e) => e.playGesture(name))}>
              {GESTURES[name].emoji} {GESTURES[name].label}
            </button>
          ))}
        </div>
        <p className="hint">Her arms are solved live, so gestures work on any humanoid VRM. A gesture pressed while another plays is queued.</p>
      </Card>
      <Card title="Idle life">
        <Switch label="Breathing" checked={s.breathing} onChange={(v) => settings.set({ breathing: v })} />
        <Switch label="Random blinking" hint="2–6 s intervals, occasional double blinks" checked={s.autoBlink} onChange={(v) => settings.set({ autoBlink: v })} />
        <Switch label="Little habits" hint="Now and then she glances away, touches her hair or stretches" checked={s.idleFidgets} onChange={(v) => settings.set({ idleFidgets: v })} />
        <Switch label="Head & body drift" checked={s.idleMotion} onChange={(v) => settings.set({ idleMotion: v })} />
        <Slider label="Motion amount" value={s.idleIntensity} min={0} max={2} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => settings.set({ idleIntensity: v })} />
        <Switch label="Talking head motion" hint="Nods and tilts driven by your voice" checked={s.talkMotion} onChange={(v) => settings.set({ talkMotion: v })} />
        <button className="btn" onClick={() => withEngine((e) => e.blink.trigger())}>
          Blink now (B)
        </button>
      </Card>
      <Card title="Eyes">
        <Seg<EyeMode>
          value={s.eyeMode}
          onChange={(v) => settings.set({ eyeMode: v })}
          options={[
            { value: 'camera', label: 'Look at camera' },
            { value: 'mouse', label: 'Follow cursor' },
            { value: 'wander', label: 'Wander' },
          ]}
        />
        <p className="hint">Natural micro-saccades are always layered on top. VRM eye bones / look-at expressions are driven automatically.</p>
      </Card>
    </>
  );
}
