// Optional "already knitted" photo pair. Put before.jpg + after.jpg in src/private/
// (git-ignored, so private photos never land in the repo). When both exist, the gift
// shows her real AI-edited photo straight away instead of asking her to upload one.
const files = import.meta.glob('../private/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const pick = (name) => Object.entries(files).find(([path]) => path.split('/').pop().startsWith(name))?.[1];

const before = pick('before');
const after = pick('after');

export const PREMADE = before && after ? { before, after } : null;
