# The soft product promo: playbook

Distilled from a 37s reference (16:9, 30fps) promoting an AI receptionist app. It is the opposite temperament to `reel-playbook.md`: calm, light, roomy, almost no hard shapes. Use it for an app, a service, a brand launch, anything that should feel premium and trustworthy rather than loud. Write new words and build new scenes; match the temperament, not the content.

## Shape of the reference

| Time | What happens |
|---|---|
| 0 to 3.5s | Painted sky and meadow, slow drift. A question arrives a few words at a time, small, in the sky's own blue: "what if getting / more business / isn't the [mail icon] hard part" |
| 3.5 to 4.8s | Hard cut to a dark desktop wallpaper with a dock; an app icon bounces |
| 4.8 to 7.5s | Light grey ground. An avatar dot pops, a white chat bubble grows from it, the message focuses in word by word |
| 7.5 to 10s | White ground. One short line in the centre, changing ("deliver at that level" then "everytime?"), while a dozen small photo cards bloom outward around it |
| 10 to 11.3s | Brand wordmark alone inside a soft blue glow |
| 11.3 to 15s | Dark teal gradient. A glossy 3D phone handset swings on its cord; one line of small white text swaps under it |
| 15 to 16.5s | Grey ground. A two-item list with radio dots; the filled dot steps down the list |
| 16.5 to 19s | Pale blue grid; squares blink on and off; two sculpted 3D hands rise from the bottom |
| 19 to 21.3s | The chat again, now with a reply bubble from the product's orb; the camera pushes in and tracks the reply |
| 21.3 to 25.6s | Two flat-shaded 3D illustrations in the brand blues: cards under a magnifier, then giant keyboard keys |
| 25.6 to 28s | An hourglass, centred, with the line split either side of it: "Nothing gets" (object) "left waiting" |
| 28 to 30s | Four rounded photo cards orbit the product orb, then are pulled into it |
| 30 to 33.3s | Logo, name and a one-line promise, small, centred, held |
| 33.3 to 37.3s | Dark end card: platform icon and handle |

Roughly 14 beats in 37s: a new composition every 2 to 3 seconds, with slower holds than the explainer reel and almost no camera violence.

## Style spec

- **Grounds:** light and nearly empty. Warm grey `#EEEEEF`, white, or a pale tint of the brand colour. One dark scene in the middle (deep teal to navy gradient) for contrast, and a dark end card.
- **Colour:** the brand's blue family does everything. One warm accent (a peach avatar, a pink handset) appears once or twice. No red verdict colour, no boxes.
- **Type:** one grotesk (Inter, SF-like) at regular to medium weight, tight tracking. It is **small**: running lines are 4 to 8% of frame height, in near-black or in the brand blue. Sentence case, no caps, no condensed display face. The wordmark is the only large type.
- **Space:** most of the frame is empty. One object or one line, centred. This is the one style where centred is the rule.
- **Objects:** soft 3D illustrations (glossy or clay-shaded), rounded photo cards with gentle shadows, white chat bubbles with large radii, an orb for the product itself.
- **Depth:** soft shadows, glows and blur. No outlines, no grain, no vignette.

## Move set, with what to call

| Move | When | Kit |
|---|---|---|
| Words focus in (blur to sharp, small rise), one by one | every line of text; it replaces the mask reveal | `softWords()` + `focusIn()` |
| Words blur away in the same order | line swaps | `focusIn(..., { out })` |
| Avatar pops, bubble grows from it | showing a conversation | `spring` on the dot, `scale` with origin at the dot |
| Cards bloom out from the centre around a line, then get pulled back | "all of these" moments | `scatter()` + `outExpo` out, `inExpo` back |
| Cards orbit an orb, then collapse into it | the product gathering things | `orbit()` |
| Wordmark resolves inside a breathing glow | brand reveal | radial-gradient glow + `focusIn` with a big blur |
| Line split around a centred object | a claim tied to a picture | two text blocks either side, each `focusIn` |
| Radio dot stepping down a list | options, audiences | `keys` on the dot's y |
| Squares blinking on a grid | "building", "working" | `mountPixels()` |
| Slow push on every hold | so nothing is ever frozen | `scale` 1 to 1.04 across the shot |
| Hard cut between grounds | scene changes; no whip, no wipe | switch scenes on a beat |

`examples/soft-promo/` shows the bubble, the scatter and the glow lockup together in 9 seconds.

## How its rules differ from the house rules

The main craft rules ban fades and centred titles. This style bends both on purpose, and that is fine **when it is the brief**:

- Text arrives by coming into focus. It is still staggered per word and eased, so it reads as choreography rather than as an undecided fade.
- Compositions are centred, because each holds a single object in a lot of air.
- Transitions are plain cuts between different coloured grounds. The change of ground is the transition.

What still holds: one idea per shot, eased motion, staggered arrivals, a held final frame, phone-readable text (do not go below 3% of frame height, even though the reference flirts with it).

## Sound

Quiet and musical: a soft bed around 98 BPM, light UI ticks on message arrivals, a gentle swell into the logo. No hits, no whooshes. In `cues.json` that means `tick`, `pop` and `shimmer` at low gain, and `whooshUp` at most once.

## What code cannot give you

The painted sky, the 3D handset, hands, hourglass and keyboard, and the people in the photo cards are rendered or generated imagery. In code, stand in with flat illustrations, tinted cards or the user's own photos; for the real thing use an image model (credits, ask first) or assets the user supplies. Say which you used.

## Do not copy

No reuse of the reference's brand, wordmark, tagline, photos or handle.
