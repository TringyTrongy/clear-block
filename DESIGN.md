---
name: Clear Block
description: A Chettinad courtyard at noon, where a clear block turns moved sunlight into a picture.
colors:
  oxide: "#6d160d"
  ink: "#17130f"
  tile: "#f3efe4"
  mustard: "#f0b429"
  sunwhite: "#ffffff"
  cement-white: "#f1ede2"
  cement-mustard: "#e0a11b"
  cement-green: "#0f5b3d"
  cement-red: "#a32417"
typography:
  display:
    fontFamily: "Arima, sans-serif"
    fontSize: "clamp(2.25rem, min(6vw, 10svh), 5.5rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Arima, sans-serif"
    fontSize: "clamp(2rem, 4.6vw, 3.75rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  state:
    fontFamily: "Catamaran, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "Catamaran, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Catamaran, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1
rounded:
  track: "3px"
  control: "6px"
spacing:
  row-tight: "6px"
  row: "8px"
  section-head: "26px"
  end: "44px"
components:
  button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sunwhite}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "2px 14px 0"
    height: "46px"
  button-hover:
    backgroundColor: "{colors.mustard}"
    textColor: "{colors.ink}"
  button-pressed:
    backgroundColor: "{colors.tile}"
    textColor: "{colors.ink}"
  button-primary:
    backgroundColor: "{colors.mustard}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: "46px"
  input-text:
    backgroundColor: "{colors.tile}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: "46px"
  lift-thumb:
    backgroundColor: "{colors.mustard}"
    rounded: "{rounded.control}"
    size: "34px"
  lift-track:
    backgroundColor: "{colors.tile}"
    rounded: "{rounded.track}"
    height: "6px"
---

# Design System: Clear Block

## Overview

**Creative North Star: "The Courtyard at Noon"**

A Chettinad courtyard with the sun straight overhead. Polished red-oxide floor fills the stage, a band of Athangudi-style cement tile crosses it in front, and a clear block hangs above. The sunlight is the content: the picture exists only as light on the floor, and nothing is shown before the visitor finds it by lifting.

The page is warm, hard-lit and plain-spoken. Big Arima headings sit directly on the floor, one line of state underneath says what the light is doing, and the controls rest on a dark sill below. It rejects the optics-lab bench and the glowing dark hero.

**Key Characteristics:**

- The rendered scene is the hero; type and controls stay out of its way.
- Oxide floor above, ink ground below; mustard marks what the hand can move or take.
- Depth comes from rendered sunlight, never from CSS shadows.
- Short first-person copy, one state sentence at a time.

## Colors

Red oxide, near-black, bone and mustard, with the four cement-tile pigments kept inside the tile.

### Primary

- **Red Oxide** (`oxide`): the floor behind the canvas, the browser theme color and the caret in the word field. The rendered floor reads brighter than this base because the shader lights it.

### Secondary

- **Temple Mustard** (`mustard`): the lift thumb, the primary actions, button hover, links, text selection and the scrollbar thumb.

### Neutral

- **Sill Ink** (`ink`): the page ground, default buttons, the thumb's border and text on light fills.
- **Lime Tile** (`tile`): button and field borders, the pressed button, the word field and the lift track.
- **Sun White** (`sunwhite`): text on oxide and ink, link hover and the focus ring.

### Tile pigments

- **Cement White, Cement Mustard, Bottle Green, Kumkum Red** (`cement-white`, `cement-mustard`, `cement-green`, `cement-red`): drawn into the floor tile together with `ink`. They belong to the tile art.

The block itself has no token: its pale green edge and tint are computed in the shader.

### Named Rules

**The Mustard Means Touch Rule.** Mustard marks something the visitor can move, press or follow. It is not a decorative accent on headings or panels.

**The Pigments Stay In The Tile Rule.** Green and red live in the floor art, not in interface chrome.

## Typography

**Display Font:** Arima 700 (with `sans-serif`), self-hosted, with a Tamil subset.
**Body Font:** Catamaran 400 and 600 (with `sans-serif`), self-hosted.

**Character:** Arima gives the headings a hand-drawn swell that suits a tiled floor; Catamaran stays clear and even for instructions and explanation.

### Hierarchy

- **Display** (700, `display` size, line-height 1, -0.03em, max 9.5ch, balanced): the single page headline, on the floor. At 860px and below it becomes `clamp(1.75rem, 8.4vw, 3.25rem)` with no measure cap.
- **Headline** (700, `headline` size, 1.05, -0.02em, balanced): section headings. The closing section steps down to `clamp(1.75rem, 3vw, 2.5rem)`.
- **State** (600, 1.375rem, 1.35, max 23ch): the live sentence under the headline. 1.0625rem and 34ch on narrow screens.
- **Body** (400, 1.125rem, 1.55): explanation, set in columns.
- **Label** (600, 1.0625rem, 1): buttons and the word field. The lift label is 600 at 1.125rem.

The word the block holds is also drawn in Arima 700. The lift readout uses tabular numerals.

## Layout

The stage is one screen tall (`100svh`, 600px to 1100px): a flexible floor over a control sill. Side padding is shared by everything (`clamp(16px, 4vw, 60px)`). On wide screens the words sit top left and the block right of them; otherwise the block is centred below the words, and the camera is framed in script to fit.

The sill wraps the lift control (340px to 620px), the picture buttons (8px apart) and the word form, with 10px by 40px gaps. Below the stage, text sections use `clamp(56px, 8vw, 110px)` vertical padding and a three-column grid (gaps 24px by 48px); the closing section uses two columns capped at 1120px.

- **860px and below:** the sill stacks, picture buttons form a four-column grid with 6px gaps, text goes to one column. In portrait the stage is 64px short of the screen so the next section shows.
- **Phone on its side** (max-height 540px, landscape): scene left, a 316px control column right.
- **374px and below:** picture buttons go two by two.

## Elevation & Depth

No CSS shadows. The page is flat: the oxide floor, the ink sill and ink sections separate by tone. All depth belongs to the rendered scene, where the block's height, its refraction, the floor's reflection and the light and dark on the floor carry it.

### Named Rules

**The Only Light Rule.** Brightness in the scene must come from the traced sunlight and the courtyard it reflects. No decorative glows, gradients or drop shadows are added to the interface.

## Shapes

Controls have gently eased corners (6px), like worn tile edges; the lift track is 3px. The thumb is a rounded square, not a circle. Controls carry 2px tile borders and the thumb a 4px ink border. The block, the light square and the tile band are square-cornered.

## Components

### Buttons

Solid and tactile, 46px tall with a 2px tile border.

- **Default:** ink fill, white text.
- **Hover** (hover-capable pointers only): mustard fill, ink text, 0.15s.
- **Pressed choice** (`aria-pressed="true"`): tile fill, ink text.
- **Primary** (carve, download): mustard fill and border, ink text.
- **Active:** moves down 1px. **Disabled:** 50% opacity, default cursor.
- **Focus:** 3px white outline, 3px offset (all focusable elements).
- On narrow screens the picture buttons are 44px tall with 1rem text.

### Inputs / Fields

The word field is a tile fill with ink text, oxide caret, 2px tile border and 6px corners, paired with its primary button.

### Lift control (signature)

A label with a right-aligned centimetre readout over a 44px-tall range input: a 6px tile track and a 34px mustard thumb with a 4px ink border. Cursor is grab, then grabbing. The scene can also be dragged vertically with mouse or pen; touch scrolls the page and uses the slider.

### State line (signature)

One sentence under the headline that changes with height and says what the light is doing. It reserves its own height so the scene does not jump, and is announced to screen readers through the slider's value text and a status region.

### Courtyard scene (signature)

A WebGL 2 canvas: polished oxide floor, tile band, clear block with bright edges, and the traced light. The block eases toward its target height, a new surface blends in over 500ms, and both are immediate under reduced motion.

### Links

Mustard with a 3px underline offset; white on hover.

## Do's and Don'ts

### Do:

- **Do** let the scene carry the picture and keep interface chrome flat.
- **Do** keep mustard for things the visitor can move, press or follow.
- **Do** set headings in Arima 700 and everything else in Catamaran 400 or 600.
- **Do** write state and body copy as short, plain sentences.
- **Do** keep the slider, the 3px white focus ring, the screen-reader state and the reduced-motion behavior.
- **Do** keep text at WCAG AA contrast against the lit floor, not only against the base oxide.

### Don't:

- **Don't** turn the page into an optics-lab bench or a glowing dark hero.
- **Don't** show the finished picture before the block has been lifted to it.
- **Don't** add glow effects beyond the light itself.
- **Don't** use the tile's green or red for interface states.
