# A Sweater For You 🧶

A tiny interactive gift for **December 3rd, Couple Sweater Day**.
She opens a link on her phone, unwraps a gift box, uploads a photo, and a real AI image-editing model
knits a cozy sweater onto *her actual photo* (her face, hair, pose and background are kept). Then
she gets a love note and a final surprise.

```
Landing ─▶ Gift box ─▶ Sweater magic (upload → pick style → AI edit → before/after) ─▶ Love note ─▶ Final surprise
```

- React 19 + Vite, Framer Motion, no UI kit: every illustration is hand-built SVG
- Mobile-first, works on any phone browser, nothing to install
- A secure backend (Netlify Functions) calls the AI. **API keys never reach the browser**
- An original music-box lullaby generated live with Web Audio (mute button top-right), or drop in your own mp3
- Honest AI: if no key is configured, she sees a friendly "still being set up" card (with a "skip to my note" button), never a fake result

---

## 1. Pick an AI provider (you need one key)

| Provider | Model | Why | Approx. cost / photo |
|---|---|---|---|
| **Replicate** (recommended) | `black-forest-labs/flux-kontext-pro` | Built for instruction-based photo edits; very good at keeping the same face; ~5–15 s | ~$0.04 |
| **OpenAI** | `gpt-image-1` via the Responses API, `input_fidelity: "high"` | Strong at realistic clothing edits; ~30–60 s | ~$0.05–0.20 |

- Replicate token: https://replicate.com/account/api-tokens (add a little credit under Billing)
- OpenAI key: https://platform.openai.com/api-keys (image models may require **organization verification** in OpenAI settings)

If both keys are set, Replicate is used unless you set `AI_PROVIDER=openai`.

### How the edit works

1. The browser shrinks her photo to ≤1280 px JPEG (fast upload, EXIF rotation respected).
2. `POST /api/knit` → the server builds a careful prompt (change *only* the upper-body clothing; keep
   face, identity, hair, pose, body, background, lighting, grain; look like a real photo) and starts an
   async job with the provider.
3. The browser polls `GET /api/knit-status?id=…` every 2 s while the knitting animation plays.
4. The finished image is returned inline, so the before/after slider, **Save photo** (share sheet on
   phones) and the final-screen polaroid all work without relying on temporary provider URLs.

The async start-then-poll design keeps each serverless call short, so it fits free hosting time limits.

---

## 2. Run it locally

Requires Node 18.18+ (Node 20/22 recommended).

```bash
cd sweater-for-you
npm install
cp .env.example .env        # then paste your key into .env
npm run check:api           # optional: verifies the key
npm run dev                 # http://localhost:5173 (also printed: a LAN URL to open on your phone)
```

`npm run dev` serves the same `/api/*` handlers as production (see `vite.config.js`), reading keys from
`.env` on the server side only. `npm run build && npm run preview` works too.

---

## 3. Deploy and get a shareable link (Netlify, free)

The repo already has `netlify.toml` and functions in `netlify/functions/`.

**Option A: from GitHub (recommended)**

1. Push this repo to GitHub.
2. https://app.netlify.com → **Add new project → Import an existing project** → choose the repo.
3. **Base directory:** `sweater-for-you` (the folder with this README). Build command and publish
   directory are read from `netlify.toml` (`npm run build`, `dist`).
4. **Site configuration → Environment variables** → add `REPLICATE_API_TOKEN` (or `OPENAI_API_KEY`).
   Mark it as a secret.
5. **Deploys → Trigger deploy**. You get a link like `https://something.netlify.app`.
6. Optional: **Site configuration → Change site name** → e.g. `a-sweater-for-you` →
   `https://a-sweater-for-you.netlify.app` 💌

**Option B: from your terminal**

```bash
cd sweater-for-you
npx netlify-cli login
npx netlify-cli init                       # create a new site
npx netlify-cli env:set REPLICATE_API_TOKEN r8_xxx --secret
npx netlify-cli deploy --build --prod
```

Then open the link on your own phone once and try it with your photo before sending it to her.

### Lock it so only she can use your credits (optional but recommended)

Set `GIFT_CODE` (any word, e.g. `pumpkin`) in Netlify's environment variables and redeploy. Then send her:

```
https://a-sweater-for-you.netlify.app/?k=pumpkin
```

Anyone without the code can still see the pages, but the AI endpoint refuses to run.

> Other hosts: the frontend is static (`dist/`), and the backend is three tiny web-standard
> handlers in `server/http.js`. Netlify is the zero-config path; porting to Vercel or Cloudflare
> means adding three small wrapper files that call the same handlers.

---

## 4. Personalise

- `src/config.js`: your name under the signature, the gift-tag text, the occasion pill, custom music
- Your own song: put `music.mp3` in `public/`. It's used automatically instead of the built-in lullaby
  (only use music you have the rights to)
- Copy for each screen lives in `src/components/*.jsx`
- Sweater prompts: `server/styles.js`. Visual swatches: `src/lib/sweaters.js`

## Environment variables

| Name | Required | Description |
|---|---|---|
| `REPLICATE_API_TOKEN` | one of these two | Replicate API token |
| `OPENAI_API_KEY` | one of these two | OpenAI API key |
| `AI_PROVIDER` | no | `auto` (default), `replicate`, or `openai` |
| `REPLICATE_MODEL` | no | default `black-forest-labs/flux-kontext-pro` (try `flux-kontext-max`) |
| `OPENAI_MODEL` | no | Responses-API model that calls the image tool, default `gpt-4.1` |
| `OPENAI_IMAGE_MODEL` | no | image model for the tool, e.g. `gpt-image-1` (OpenAI default if unset) |
| `GIFT_CODE` | no | if set, `/api/knit` requires `?k=<code>` in the page URL |

## Project structure

```
sweater-for-you/
├─ index.html                 fonts, meta, favicon
├─ netlify.toml               build + functions config
├─ netlify/functions/         status.mjs, knit.mjs, knit-status.mjs (thin wrappers)
├─ server/
│  ├─ knit.js                 providers (Replicate / OpenAI), validation, friendly errors
│  ├─ http.js                 Request → Response handlers (shared by Netlify + Vite dev)
│  └─ styles.js               the five sweater prompts
├─ scripts/check-api.mjs      `npm run check:api`
├─ public/                    favicon.svg, apple-touch-icon.png (+ optional music.mp3)
└─ src/
   ├─ App.jsx                 screen flow, music, progress dots
   ├─ config.js               personalisation
   ├─ components/             Landing, GiftReveal, GiftBox, SweaterMagic, KnittingLoader,
   │                          BeforeAfter, SetupNotice, LoveNote, FinalSurprise, Sweater, Background, MusicToggle
   └─ lib/                    api.js, image.js, music.js, sweaters.js
```

## Troubleshooting

- **"The sweater machine is still being set up"**: no key is visible to the server. Add it in Netlify
  env vars and **redeploy** (env changes need a new deploy), or check `.env` locally and restart `npm run dev`.
- **"API key was rejected" / "out of credits"**: check the key or add billing credit with the provider.
- **"The AI was a bit shy about this photo"**: the provider's safety filter declined it. Use a clear,
  well-lit photo from the waist up.
- **Music doesn't play**: browsers only allow sound after a tap. It starts when she taps
  "Open your little gift", and phones in silent mode may mute web audio.
- **Logs**: Netlify → Logs → Functions shows `[knit]` lines with the provider's exact error.

Made with love ♡
