import { useRef, useState } from 'react';
import { Card, Seg, Slider, Switch } from '../ui';
import { settings, status, toast } from '../../state/store';
import { useStore } from '../../state/createStore';
import { withEngine } from '../../hooks/engine';
import { describeError } from '../../utils/errors';
import { loadModelUrl, loadUserModel, resetToPlaceholder, SAMPLE_VRM_URL } from '../../vrm/modelLibrary';
import { defaultLook, defaultShape, initialLook, type BodyShape, type Look, type LookPart, type SkirtStyle, WARDROBE_DEFAULTS } from '../../vrm/recolor';
import type { LegStyle, TopStyle } from '../../vrm/wardrobe';

/** part, label, colour shown in the picker while the part is still original */
const LOOK_PARTS: [LookPart, string, string][] = [
  ['hair', 'Hair', '#5a2f2a'],
  ['eyes', 'Eyes', '#a8643c'],
  ['skin', 'Skin tint', '#ffffff'],
  ['top', 'Top', '#f3d9dc'],
  ['bottom', 'Bottoms', '#2c2c36'],
  ['shoes', 'Shoes', '#3a2a2a'],
];

const BLUE = { hair: '#8cc3e6', eyes: '#3d86d8', headphones: true, buns: true, choker: true };

const LOOK_PRESETS: { name: string; look: Partial<Look>; bg?: string; room?: boolean }[] = [
  { name: 'Original', look: {} },
  { name: 'Blue idol', look: initialLook, bg: '#d98fae' },
  {
    name: 'Silver suit',
    look: { ...BLUE, wearCardigan: false, wearShorts: false, paintTop: 'halter', paintLegs: 'leggings', paintTopColor: '#aeb6c6', paintLegsColor: '#a7afc0', shoes: '#dfe3ea', metallic: true },
    room: true,
  },
  { name: 'Sporty', look: { ...BLUE, wearCardigan: false, wearShorts: false, paintTop: 'tank', paintLegs: 'shorts', paintTopColor: '#f06aa0', paintLegsColor: '#3b4a7a', shoes: '#f3f3f6' }, room: true },
  { name: 'Crop & thigh-highs', look: { ...BLUE, wearCardigan: false, paintTop: 'crop', paintLegs: 'thighhighs', paintTopColor: '#ffffff', paintLegsColor: '#22222a' }, room: true },
  { name: 'Camisole', look: { ...BLUE, wearCardigan: false }, room: true },
  { name: 'Sundress', look: { ...BLUE, wearCardigan: false, wearShorts: false, paintTop: 'tank', paintLegs: 'bare', skirt: 'long', paintTopColor: '#ef7fae', paintLegsColor: '#ef7fae', skirtColor: '#ef7fae', shoes: '#f3f3f6' }, room: true },
  {
    name: 'Preppy',
    look: { ...BLUE, wearShorts: false, paintLegs: 'thighhighs', skirt: 'pleated', top: '#f4f4f8', paintLegsColor: '#2c3558', skirtColor: '#2c3558', shoes: '#2a2a33' },
    room: true,
  },
  { name: 'Cosy hoodie', look: { ...BLUE, hoodie: true, hoodieColor: '#8f7ad6', paintLegs: 'thighhighs', paintLegsColor: '#f4f4f8' }, room: true },
  { name: 'Party dress', look: { ...BLUE, wearCardigan: false, wearShorts: false, paintTop: 'halter', paintLegs: 'bare', skirt: 'mini', paintTopColor: '#1b1b21', paintLegsColor: '#1b1b21', skirtColor: '#1b1b21', shoes: '#1b1b21' }, room: true },
  { name: 'Streetwear', look: { ...BLUE, top: '#121216', bottom: '#101014', shoes: '#f3f3f6' }, room: true },
  { name: 'Blue-eyed brunette', look: { hair: '#6b4630', eyes: '#3f8fe0' } },
  { name: 'Blonde', look: { hair: '#e8c477', eyes: '#3fa6d9', top: '#cfe3f7' } },
  { name: 'Pink', look: { hair: '#f29bc1', eyes: '#c2409a', top: '#fff0f6', bottom: '#7a4a8c' } },
  { name: 'Silver', look: { hair: '#c9cfe0', eyes: '#8a6fe0', top: '#2f3148', bottom: '#1c1c28' } },
  { name: 'Black & red', look: { hair: '#1d1a22', eyes: '#d23a4a', top: '#2a2a33', bottom: '#8c1f2e' } },
];

const SHAPE_SLIDERS: [keyof BodyShape, string][] = [
  ['height', 'Height'],
  ['head', 'Head size'],
  ['shoulders', 'Shoulder width'],
  ['chest', 'Chest'],
  ['hips', 'Hip width'],
  ['legs', 'Leg length'],
  ['limbs', 'Arm & leg thickness'],
  ['eyes', 'Eye size'],
  ['eyeGap', 'Eye spacing'],
  ['cheeks', 'Cheeks'],
  ['chin', 'Chin length'],
  ['faceWidth', 'Face width'],
  ['soft', 'Soft shading'],
];

let lookTimer = 0;
/** Colour pickers fire continuously while dragging; repainting textures on every event would stutter. */
function setLookSoon(part: LookPart | 'paintTopColor' | 'paintLegsColor' | 'skirtColor' | 'hoodieColor', value: string) {
  window.clearTimeout(lookTimer);
  lookTimer = window.setTimeout(() => settings.set({ look: { ...settings.get().look, [part]: value } }), 120);
}

export function CharacterPanel() {
  const model = useStore(status, (s) => s.model);
  const hairColor = useStore(settings, (s) => s.hairColor);
  const eyeColor = useStore(settings, (s) => s.eyeColor);
  const avatarStyle = useStore(settings, (s) => s.avatarStyle);
  const look = useStore(settings, (s) => s.look);
  const fileInput = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');

  const run = (p: Promise<unknown>) => p.catch((e) => toast(describeError(e), 'error', 9000));

  return (
    <>
      <Card title="Avatar model">
        <div className="dropzone" onClick={() => fileInput.current?.click()} role="button" tabIndex={0}>
          <b>Upload .vrm model</b>
          Click or drag & drop onto the stage · VRM 0.x and 1.0
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".vrm,.glb"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void run(loadUserModel(f));
            e.target.value = '';
          }}
        />
        <div className="row">
          <input className="grow" type="url" placeholder="https://…/avatar.vrm" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button className="btn" disabled={!url} onClick={() => run(loadModelUrl(url))}>
            Load
          </button>
        </div>
        <div className="row wrap">
          <button className="btn sm" onClick={() => run(loadModelUrl(SAMPLE_VRM_URL))} title={SAMPLE_VRM_URL}>
            Try three-vrm sample (online)
          </button>
          {model?.kind === 'vrm' && (
            <button className="btn sm danger" onClick={() => run(resetToPlaceholder())}>
              Use placeholder
            </button>
          )}
        </div>
        <p className="hint">
          No avatar yet? Create one for free in <a href="https://vroid.com/en/studio" target="_blank" rel="noreferrer">VRoid Studio</a>{' '}
          (long brown hair, blue eyes…) and export as VRM, or download one you have rights to from{' '}
          <a href="https://hub.vroid.com/en" target="_blank" rel="noreferrer">VRoid Hub</a>. Put a file in <code>public/models/</code> and
          open <code>?model=/models/name.vrm</code> to auto-load it (useful for OBS).
        </p>
      </Card>

      {model && (
        <Card title="Model info" right={<span className={`tag ${model.kind === 'vrm' ? '' : 'miss'}`}>{model.kind === 'vrm' ? model.version : 'placeholder'}</span>}>
          <dl className="kv">
            <dt>Name</dt>
            <dd title={model.name}>{model.name}</dd>
            {model.author && (
              <>
                <dt>Author</dt>
                <dd title={model.author}>{model.author}</dd>
              </>
            )}
            {model.license && (
              <>
                <dt>License</dt>
                <dd title={model.license}>{model.license}</dd>
              </>
            )}
            <dt>Spring joints</dt>
            <dd>{model.kind === 'vrm' ? model.springBones : 'GPU sway (approx.)'}</dd>
          </dl>
          <div className="lbl">Expressions available</div>
          <div className="tags">
            {model.supported.map((e) => (
              <span key={e} className="tag">
                {e}
              </span>
            ))}
          </div>
          {model.missing.length > 0 && (
            <>
              <div className="lbl">Missing (skipped gracefully)</div>
              <div className="tags">
                {model.missing.map((e) => (
                  <span key={e} className="tag miss">
                    {e}
                  </span>
                ))}
              </div>
            </>
          )}
        </Card>
      )}

      {model?.kind === 'vrm' && (
        <Card
          title="Appearance"
          right={
            <button className="btn sm" onClick={() => settings.set({ look: { ...defaultLook } })}>
              Reset
            </button>
          }
        >
          <div className="tags">
            {LOOK_PRESETS.map((p) => (
              <button
                key={p.name}
                className="btn sm"
                onClick={() =>
                  settings.set({
                    look: { ...defaultLook, ...p.look },
                    ...(p.bg ? { background: 'solid' as const, bgColor: p.bg } : {}),
                    ...(p.room ? { background: 'room' as const } : {}),
                  })
                }
              >
                {p.name}
              </button>
            ))}
          </div>
          {LOOK_PARTS.map(([part, label, fallback]) => (
            <div className="row" key={part}>
              <span className="grow">{label}</span>
              {look[part] && (
                <button className="btn sm" onClick={() => settings.set({ look: { ...look, [part]: '' } })} aria-label={`Reset ${label}`}>
                  ↺
                </button>
              )}
              <input type="color" value={look[part] || fallback} onChange={(e) => setLookSoon(part, e.target.value)} aria-label={label} />
            </div>
          ))}
          <Switch label="Headphones" checked={look.headphones} onChange={(v) => settings.set({ look: { ...look, headphones: v } })} />
          <Switch label="Hair buns" checked={look.buns} onChange={(v) => settings.set({ look: { ...look, buns: v } })} />
          <Switch label="Chibi form" checked={look.chibi} onChange={(v) => withEngine((e) => e.transform(v))} />
          <Switch label="Choker" checked={look.choker} onChange={(v) => settings.set({ look: { ...look, choker: v } })} />
          <Switch label="Metallic clothes" checked={look.metallic} onChange={(v) => settings.set({ look: { ...look, metallic: v } })} />
          <p className="hint">Colours are repainted onto her textures, so shading and patterns are kept. Shapes (hairstyle, face, outfit) come from the VRM file.</p>
        </Card>
      )}

      {model?.kind === 'vrm' && (
        <Card title="Wardrobe">
          <p className="hint">Take pieces off, swap the garments painted on her body, or add a skirt or hoodie. Each has its own colour here.</p>
          <Switch label="Cardigan" checked={look.wearCardigan} onChange={(v) => settings.set({ look: { ...look, wearCardigan: v } })} />
          <Switch label="Shorts" checked={look.wearShorts} onChange={(v) => settings.set({ look: { ...look, wearShorts: v } })} />
          <Switch label="Shoes" checked={look.wearShoes} onChange={(v) => settings.set({ look: { ...look, wearShoes: v } })} />
          <div className="row">
            <span className="grow">Oversized hoodie</span>
            <input type="color" value={look.hoodieColor || WARDROBE_DEFAULTS.hoodie} onChange={(e) => setLookSoon('hoodieColor', e.target.value)} aria-label="Hoodie colour" />
          </div>
          <Switch label="Wear hoodie" checked={look.hoodie} onChange={(v) => settings.set({ look: { ...look, hoodie: v } })} />
          <div className="row">
            <span className="grow">Top</span>
            <input type="color" value={look.paintTopColor || WARDROBE_DEFAULTS.top} onChange={(e) => setLookSoon('paintTopColor', e.target.value)} aria-label="Top colour" />
            <select value={look.paintTop} onChange={(e) => settings.set({ look: { ...look, paintTop: e.target.value as TopStyle } })} aria-label="Top style">
              <option value="original">Camisole (original)</option>
              <option value="tank">Tank top</option>
              <option value="crop">Crop top</option>
              <option value="longsleeve">Long sleeve</option>
              <option value="halter">Halter bodysuit</option>
            </select>
          </div>
          <div className="row">
            <span className="grow">Skirt</span>
            <input type="color" value={look.skirtColor || WARDROBE_DEFAULTS.skirt} onChange={(e) => setLookSoon('skirtColor', e.target.value)} aria-label="Skirt colour" />
            <select value={look.skirt} onChange={(e) => settings.set({ look: { ...look, skirt: e.target.value as SkirtStyle } })} aria-label="Skirt style">
              <option value="none">None</option>
              <option value="mini">Mini skirt</option>
              <option value="pleated">Pleated skirt</option>
              <option value="long">Long skirt</option>
            </select>
          </div>
          <div className="row">
            <span className="grow">Legs</span>
            <input type="color" value={look.paintLegsColor || WARDROBE_DEFAULTS.legs} onChange={(e) => setLookSoon('paintLegsColor', e.target.value)} aria-label="Legwear colour" />
            <select value={look.paintLegs} onChange={(e) => settings.set({ look: { ...look, paintLegs: e.target.value as LegStyle } })} aria-label="Leg style">
              <option value="original">Tights (original)</option>
              <option value="bare">Bare legs</option>
              <option value="shorts">Fitted shorts</option>
              <option value="leggings">Leggings</option>
              <option value="thighhighs">Thigh-highs</option>
            </select>
          </div>
        </Card>
      )}

      {model?.kind === 'vrm' && (
        <Card
          title="Body & face"
          right={
            <button className="btn sm" onClick={() => settings.set({ look: { ...look, shape: { ...defaultShape } } })}>
              Reset
            </button>
          }
        >
          <div className="tags">
            <button
              className="btn sm"
              onClick={() => settings.set({ look: { ...look, shape: { ...defaultShape, head: -0.55, eyes: -0.6, chin: 0.5, faceWidth: -0.35, legs: 0.35, shoulders: 0.2, soft: 0.85 } } })}
            >
              More realistic
            </button>
            <button className="btn sm" onClick={() => settings.set({ look: { ...look, shape: { ...defaultShape, head: 0.5, eyes: 0.5, cheeks: 0.5, legs: -0.3 } } })}>
              More anime
            </button>
          </div>
          <Switch
            label="Realistic rendering (experimental)"
            hint="Real light, shadows and reflections instead of anime shading"
            checked={look.realistic}
            onChange={(v) => settings.set({ look: { ...look, realistic: v } })}
          />
          {SHAPE_SLIDERS.map(([key, label]) => (
            <Slider
              key={key}
              label={label}
              value={look.shape[key]}
              min={key === 'soft' ? 0 : -1}
              max={1}
              step={0.02}
              format={(v) => (key === 'soft' ? `${Math.round(v * 100)}%` : v === 0 ? '0' : (v > 0 ? '+' : '') + Math.round(v * 100))}
              onChange={(v) => settings.set({ look: { ...look, shape: { ...look.shape, [key]: v } } })}
            />
          ))}
          <p className="hint">
            Sliders reshape her by scaling her skeleton and reshaping her face in the shader, so they combine with the chibi form and every gesture. Soft shading
            smooths the toon shadows and removes the outlines; it does not make her photorealistic.
          </p>
        </Card>
      )}

      {model?.kind === 'placeholder' && (
        <Card title="Placeholder look">
          <p>Look of the temporary stand-in. Real avatars get their look from the VRM file.</p>
          <Seg
            value={avatarStyle}
            onChange={(v) => settings.set({ avatarStyle: v })}
            options={[
              { value: 'miyu', label: 'Miyu (bob + buns + hoodie)' },
              { value: 'classic', label: 'Classic (long hair)' },
            ]}
          />
          <div className="row">
            <span className="grow">Hair colour</span>
            <input type="color" value={hairColor} onChange={(e) => settings.set({ hairColor: e.target.value })} aria-label="Hair colour" />
          </div>
          <div className="row">
            <span className="grow">Eye colour</span>
            <input type="color" value={eyeColor} onChange={(e) => settings.set({ eyeColor: e.target.value })} aria-label="Eye colour" />
          </div>
        </Card>
      )}
    </>
  );
}
