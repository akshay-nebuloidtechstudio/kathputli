---
name: Kathputli
description: A touchless puppet kiosk, a dim tent lit by one warm lamp, where the visitor's hands move two puppets.
colors:
  night-black: "#000000"
  shade-deep: "#080406"
  shade-plum: "#0e080c"
  menu-brown-black: "#1a1014"
  lamp-amber: "#f5a623"
  lamp-amber-bright: "#ffbc47"
  lamp-gold-light: "#ffd27a"
  ink-on-amber: "#1a0a00"
  cream-text: "#f7efe0"
  soft-cream-text: "#cfc4b0"
  focus-white: "#ffffff"
  finger-pink: "#ff7fae"
  finger-marigold: "#f4a81d"
  finger-teal: "#7fd9c4"
  finger-cream: "#efe4cc"
typography:
  display:
    fontFamily: "'Yatra One', serif"
    fontSize: "4.7cqw"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "0.04em"
  title:
    fontFamily: "'Yatra One', serif"
    fontSize: "1.9cqw"
    fontWeight: 400
    lineHeight: 1.15
  body:
    fontFamily: "'Rajdhani', 'Noto Sans Devanagari', sans-serif"
    fontSize: "1.6cqw"
    fontWeight: 500
  label:
    fontFamily: "'Rajdhani', 'Noto Sans Devanagari', sans-serif"
    fontSize: "0.98cqw"
    fontWeight: 700
    lineHeight: 1.25
rounded:
  rounded-tight: "0.4cqw"
  rounded-soft: "0.6cqw"
  rounded-panel: "0.8cqw"
  rounded-card: "12px"
  rounded-pill: "2cqw"
  rounded-round: "50%"
components:
  button-play:
    backgroundColor: "{colors.lamp-amber}"
    textColor: "{colors.ink-on-amber}"
    rounded: "{rounded.rounded-round}"
  button-play-hover:
    backgroundColor: "{colors.lamp-amber-bright}"
    textColor: "{colors.ink-on-amber}"
    rounded: "{rounded.rounded-round}"
  button-language:
    backgroundColor: "{colors.lamp-amber}"
    textColor: "{colors.ink-on-amber}"
    rounded: "{rounded.rounded-pill}"
    padding: "0.35cqw 0.8cqw"
  button-back:
    backgroundColor: "transparent"
    textColor: "{colors.cream-text}"
    rounded: "{rounded.rounded-pill}"
    padding: "0.35cqw 1cqw"
  panel-banner:
    backgroundColor: "{colors.shade-plum}"
    textColor: "{colors.cream-text}"
    rounded: "{rounded.rounded-panel}"
    padding: "0.9cqw 0.8cqw"
---

# Design System: Kathputli

## Overview

**Creative North Star: "The Lit Shrine"**

A visitor steps into a dim tent. One warm lamp is the only light on the controls, and the two puppets on the stage are the only bright things in the room. Everything else recedes into the dark, so the eye goes to the puppets and to the amber that says "this one is yours to move."

The product is a touchless kiosk at a fair. Adults and children stand in front of a camera and use their hands. The interface must be readable at a distance, short in its words, and quiet enough that the stage stays the centre of attention.

**Current build and direction.** The shipped interface is dark, with amber as the only accent, and it already follows the flat lamp-glow rule below. The brief asks for something more clearly rooted in Rajasthan, unique and not a plain professional look. The confirmed Rajasthan reference is the jharokha arch and carved stone. Arches and carved edges are still direction for the interface shell; the stage itself carries the arch.

**Key Characteristics:**
- One warm lamp: amber is the only interface accent.
- Dark tent, bright stage: the controls sit in shadow and the puppets carry the light.
- Flat by default: depth comes from glow on lit things, not from drop shadows.
- Short, readable words in Rajdhani and Yatra One.
- Round controls, like lamp glass.

## Colors

A warm, near-black palette with one amber accent. The puppet artwork has its own traditional colours from the kathputli blueprint (base red, pink/magenta, gold/yellow, green, teal, kohl); those belong to the artwork and are not interface tokens.

### Primary
- **Lamp Amber** (#f5a623): the single accent. Play button, language button, panel borders, the session timer's border and the headline colour. Used on a small share of any screen, so it still reads as lamp light.
- **Lamp Amber Bright** (#ffbc47): hover state on the amber controls.
- **Lamp Gold Light** (#ffd27a): the session timer and the circle-dance title. The softest warm highlight.

### Secondary
- **Cream Text** (#f7efe0): primary text on dark panels and the back button.
- **Soft Cream Text** (#cfc4b0): secondary text, such as the footer and the note under the finger guide.

### Tertiary
- **Ink on Amber** (#1a0a00): text sitting on an amber button. Near-black brown, not pure black.
- **Finger Colours** (#ff7fae pink, #f4a81d marigold, #7fd9c4 teal, #efe4cc cream): used only in the finger guide and the hand overlay, to tell the fingers apart. These are the one exception to the single accent.

### Neutral
- **Night Black** (#000000): the page behind the stage.
- **Shade Deep** (#080406): the footer gradient and the start-screen overlay tint.
- **Shade Plum** (#0e080c): panel background at 72% opacity, used for the finger guide and the session timer.
- **Menu Brown Black** (#1a1014): the open language menu.
- **Focus White** (#ffffff): the focus ring on every control.

### Named Rules
**The One Lamp Rule.** Amber is the only accent on the interface. The finger colours appear only where they name a finger, and nowhere else.

## Typography

**Display Font:** Yatra One (with serif fallback). Titles and the circle-dance headline.
**Body Font:** Rajdhani (with Noto Sans Devanagari for the Hindi, Marathi, Gujarati, Bengali, Tamil and Punjabi text).
**Label Font:** Rajdhani, bold.

**Character:** A carved, theatrical display face for the name, paired with a plain, slightly condensed sans for everything a visitor has to read quickly.

### Hierarchy
- **Display** (Yatra One, 400, 4.7cqw, line-height 1.15, +0.04em): the product title on the start screen.
- **Title** (Yatra One, 400, 1.9cqw, line-height 1.15): panel headings in the finger guide and the raise-your-hands hint.
- **Body** (Rajdhani, 500, 1.6cqw): the start-screen tagline, as plain text.
- **Label** (Rajdhani, 700, 0.98cqw, line-height 1.25): finger names, the Play label and the language name.

### Named Rules
**The Joined Letters Rule.** In the Indic scripts, letter-spacing is zero. Spaced letters break apart joined characters, so `:root:not([lang="en"])` clears the spacing.

**The Plain Labels Rule.** Labels are the body face, in sentence or lower case, with no tracked capitals. Words are short enough to read from a step back.

## Layout

The stage is a 16:9 frame, scaled to fit the screen, and most sizes are container-query units (cqw) of the stage width, so the layout scales as one picture. The footer is 5.8% of the stage height at the bottom. The left column (camera) is 12.2% of the width, starting 0.8% from the left. The finger-guide and dance panels sit on the right. The start screen is deliberately open, with four things evenly spaced and no panels: the title, one line of tagline, the Play control, and a single row with the two hands and what each fingertip does. All of its sizes are in cqw, so it can never overflow the frame. During a session, a raise-your-hands hint sits over the roof when the camera sees no hands, clear of the puppets.

The container is never wider than the 16:9 frame. Gutters grow with the screen, the frame does not.

## Elevation & Depth

Flat by default. Surfaces do not cast shadows. Depth comes from glow on the things that are lit or active: the Play button and the title glow in amber, and the start screen blurs the stage behind it.

The one drop shadow is the open language menu, which lifts it off the footer.

### Shadow Vocabulary
- **Lamp glow** (`box-shadow: 0 0 30px rgba(245, 166, 35, 0.5)`): resting glow on the Play button.
- **Lamp glow, hover** (`box-shadow: 0 0 50px rgba(245, 166, 35, 0.7)`): hover on the Play button.
- **Title glow** (`text-shadow: 0 0 40px rgba(245, 166, 35, 0.4)`): the product title.
- **Menu lift** (`box-shadow: 0 0.5cqw 1.5cqw rgba(0, 0, 0, 0.6)`): the open language menu only.

### Named Rules
**The Flat Lamp Rule.** Panels and cards are flat at rest. A surface glows only when it is lit or active. The menu lift is the only exception.

## Shapes

Round, like lamp glass. Controls are circles (the Play button, the sound button) or pills (the back and language buttons). Panels have small, even corners (0.8cqw). Text-sized things use the smallest radius (0.4cqw).

The jharokha arch is the confirmed Rajasthan shape direction. It was tried on start-screen panels and removed, because the screen felt cluttered. Keep that screen free of panels.

## Components

### Play Button
- **Shape:** circle, 15cqw wide, with a dashed amber ring (60% amber) turning slowly around it, 5% wider than the button on each side. The label is 2.4cqw, so it reads from a step back.
- **Primary:** amber fill, ink label, amber glow.
- **Hover / Focus:** hover brightens to Lamp Amber Bright and grows the glow; press shrinks to 0.97. Focus shows a 3px white ring, 6px outside the circle.

### Language Button and Menu
- **Shape:** pill, amber fill, ink text, with a small globe icon and a caret. Label 1.35cqw, padding 0.45cqw by 1cqw, icon 1.5cqw.
- **Menu:** opens upward from the button, Menu Brown Black, with a thin amber border and the menu lift shadow. The selected language is amber with ink text.

### Back Button
- **Shape:** pill, transparent, amber outline, cream text. Hidden with its space kept, so the language button never moves.

### Sound Button
- **Shape:** circle, 3.2cqw wide, amber outline, cream icon at 1.6cqw. Shows a speaker with waves when on and a crossed-out speaker when muted.

### Panels (finger guide, dance list, session timer)
- **Shape:** rounded panel, Shade Plum at 72% opacity, a thin amber border, cream text.
- **Rows:** a finger row has a coloured dot, the name in bold, and what it does in its finger colour.

### Start-Screen Legend
- **Row:** no panel. Two open hands, thumbs inward, with each fingertip in its finger colour, either side of what each finger does (1.6cqw, bold) in that same colour. It explains the moves to visitors who may not read the text.

### Raise-Your-Hands Hint and Timer
- **Hint:** a panel over the roof, shown 1.5 seconds after the camera loses the hands in a session.
- **Timer:** in the last 10 seconds it turns Lamp Amber Bright and gains the lamp glow.

## Do's and Don'ts

### Do:
- **Do** keep amber as the only accent on the controls (The One Lamp Rule).
- **Do** keep text short and set in Rajdhani or Yatra One.
- **Do** give every control a visible white focus ring.
- **Do** clear letter-spacing for the Indic scripts.
- **Do** turn off decorative animation when the device asks for reduced motion (the start ring and the language menu rise).

### Don't:
- **Don't** add a second accent colour to the controls. The finger colours stay in the finger guide.
- **Don't** put drop shadows on panels or cards at rest.
- **Don't** use tracked uppercase labels. (The old top-corner labels that did this were removed.)
- **Don't** crowd the start screen with cards or panels; it stays open.
- **Don't** use a plain grey card or a blue primary button. Those read as a generic app.
- **Don't** redraw or recolour the puppet artwork to match the interface. The stage is the centre of attention.
