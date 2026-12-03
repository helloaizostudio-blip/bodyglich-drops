// The five sweaters, described the way a stylist (and an image model) would want them.
// Keep ids in sync with src/lib/sweaters.js.

export const SWEATER_PROMPTS = {
  pink:
    'an oversized, slouchy baby-pink chunky knit sweater with dropped shoulders, a ribbed crew neckline, ribbed cuffs and sleeves long enough to slightly cover the hands',
  cream:
    'a cream / warm ivory cable-knit fisherman sweater with classic braided cable patterns running down the front and sleeves, a ribbed crew neck, ribbed cuffs and hem',
  brown:
    'a cozy chocolate-brown knit sweater in soft wool, relaxed and slightly oversized, with a ribbed crew neck, ribbed cuffs and a gently folded hem',
  white:
    'a soft white fluffy winter sweater knitted from fuzzy mohair-like yarn with a gentle halo of fibers, a relaxed fit and a cozy ribbed neckline',
  red:
    'a romantic cherry-red knit sweater in soft wool with a fine rib texture, a relaxed fit, a ribbed crew neck and one small, subtle knitted heart on the chest',
};

export function isValidStyle(style) {
  return Object.prototype.hasOwnProperty.call(SWEATER_PROMPTS, style);
}

export function buildPrompt(style) {
  const sweater = SWEATER_PROMPTS[style];
  return [
    `Edit this photo so the person is wearing ${sweater}.`,
    'Change ONLY the clothing on the upper body. Keep everything else exactly as it is in the original photo:',
    'the same face and identity, the same facial features, expression, eyes, skin tone and makeup,',
    'the same hairstyle, hair color and hair length, the same pose, body shape, hands and accessories,',
    'the same framing, camera angle, background and surroundings.',
    'The sweater must look naturally worn by her: realistic knitted fabric with visible stitches and yarn texture,',
    'natural folds and creases where the body bends, a believable fit on the shoulders, chest and arms,',
    'and hair that falls naturally over the sweater where it did over the original clothes.',
    'Match the original lighting direction, shadows, color temperature, white balance, sharpness, noise and depth of field.',
    'The result must look like an untouched real photograph taken with the same camera — not an illustration,',
    'not a 3D render, not airbrushed, no beauty filter, no added text or watermark.',
  ].join(' ');
}
