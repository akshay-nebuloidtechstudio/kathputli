# Katputli

Tokens need to be saved.

- Do not go through the whole codebase. Read only the specific files that need to be edited.
- Do not use Claude in Chrome or any browser automation. The user tests in the browser themselves.

## Workflow

- Make changes directly in the files. Reply with a short list of the edited files and what to check, not the code.
- Say plainly when something is not run or verified.
- Screenshots often have white outlines marking the change wanted. Read them closely.
- Keep replies short and in plain words.
- Every time you change anything in the code, update this CLAUDE.md too, so it stays true to the code.
- Before saying a change is done, check the file on disk (timestamp, checksum or a read-back). Only claim what was checked. If a run failed or a step was skipped, say so first.
- Stage backdrop: `blender/post_stage.py` bakes `public/stage/back.png` and `front.png`. Run it with absolute paths to the scratchpad `raw` and `baked` folders, then check the output timestamps changed before copying. `render.md` has the steps for adding 3D to the stage sides on the render PC.
- Background music: `public/audio/loop.mp3` (copied from the user's recording) plays on loop from `unlockAudio()` in `src/audio.ts`, at volume 0.5. It starts on the first tap because browsers block autoplay. The old blip chime (`jingle()`) was removed, so there is no other sound effect. A sound on/off button (`.sound-button` in `src/footer.ts`) sits on the right, just left of the language button, and mutes the loop via `setMuted()`.
- Footer: Back stays in the layout when hidden (`visibility: hidden`), so the language button stays on the right on every screen. Bolder settings: the language label is 1.35cqw with a 1.5cqw globe icon, and the sound button is 3.2cqw wide with a 1.6cqw icon. The in-session countdown (`.session-timer`) is 3.4cqw and the dance headline (`.dance-big`) is 1.8cqw, both on the main screen.
- Start screen: the Play control is a real `<button id="ss-btn-wrap">` in `src/start.ts` (keyboard reachable, white focus ring in `src/style.css`). The unused start-screen classes (top corner labels, badge, status dot, subtitle, hint) were removed. The start ring spin and the language menu animation are off under `prefers-reduced-motion`. The Play button is 20vw (130–230px), its ring is 60% amber and sits 5% outside the button, and its label is 2.4vw (16–30px). These are the bolder settings, applied to the start screen only.
- The stage has no people. Side areas are dark: silhouettes (forts, trees, camels, tents) only, with low glow.

## Puppet rig

- Files: `src/puppet3d.ts` (3D rig and looks), `src/puppets.ts` (joint specs), `src/puppetArt.ts` (painted textures).
- Man: `MAN_LOOK`, `MAN_HEAD_NECK`, `MAN_FACE`. Lady: `LADY_LOOK`, `LADY_HEAD_NECK`, `LADY_FACE`, `VEIL_*`.
- The pink head veil is `paintVeil()` in `puppetArt.ts`. The lady's green choli is the first `back` colour in `LADY_LOOK.torso`.
- A torso scales about its anchor point, so raising `scaleY` raises its top and can cover the neck. Widen with `scale` alone.
- The man's torso is broad and less V-shaped: `scale` 0.66, `scaleY` 0.4455, `depth` 0.72 and `waistFill` 0.4 in `MAN_LOOK.torso`. The taller `scaleY` is matched in the `MAN` spec: crown and neck are 12 higher, and shoulder, elbow and wrist are 11 higher, so the torso doesn't cover the neck. The sash width follows the waist, and `PANTS_HIP` is set so the pants start level with the bottom of the sash, so change them together. `waistFill` widens the mesh below the widest row and the art stretches to fit (`filledHalf`, `wrapOutline`). His `MAN` shoulder, elbow and wrist x in `puppets.ts` moved out by 22 to match, the sash width is measured at its top edge, and `PANTS_HIP` widens the top of the pants.
- The man's masculine look: `paintManVest` paints a navy vest, mustard yoke and crossed sash over `men upperbody.png` at load time (`overpaint` on `TorsoArt`), hiding the pearl necklace. The PNG file is unchanged. `girth` on `BoneArt` thickens his arms and also sizes the shoulder balls, which now wear the painted torso texture (`torsoMap`). His sash runs from y 20 to -14. His face uses `manEye` (thick, level, gently arched brow, because a brow dropping to the nose looks angry), a short tilak, brown lips, a jaw shadow and a thicker moustache, with a wider jaw in `MAN_FACE` and a thicker neck. His ear studs and turban tails were removed.
- Arms: `armZ(x, y)` in `update()` blends chest depth (`ARM_CHEST_Z`) above the waist into ghagra clearance below it. When an arm swings across the chest (x near the middle, measured with `torsoHalf`), it is pushed forward by `ARM_CROSS_Z` so it stays in front of the body. Each shoulder has a ball (radius 14) that wears the torso art.
- Circle dance: opening and closing a hand 3 times within 4 s (`opens` in `main()`, `src/main.ts`) makes both puppets walk round each other and end where they started (`circlePose`, `CIRCLE_*` constants). The move is listed in the "Your Fingers" panel (`src/banners.ts`, `guide.circle` keys in `src/i18n.ts`). Other languages fall back to English for these two lines.
- Puppet spacing: the man starts at x 540 and the lady at x 1060 (`new Puppet(...)` in `main()`, `src/main.ts`). Their hand ranges (`makeRig`) are 400–700 and 900–1200, so they stay closer together.
- Thumb reading: `toPose` in `src/hands.ts` measures thumb straightness (tip to base over the joint lengths), 0.75 folded to 0.95 straight. Thumb straight reads 1, so the thumb bar should be full when it is up.
- Hand arms: `handToPose` in `src/main.ts` inverts `hand.armLeft` / `armRight` (thumb and little finger). A finger held up lowers that arm; a folded finger raises it. `puppets.ts` treats 0 as arm down and 1 as arm up.
- The man's belt is the waist ring from `paintWaistband(false)`. Nothing hangs below it.
- The man wears baggy pants, not a skirt: `MAN_LOOK` has no `skirt`, so `buildSkirt()` calls `buildPants()` in `puppet3d.ts`. Shape is `pantsRadius` and the `PANTS_*` constants, cloth is `paintPants()` in `puppetArt.ts`, and the shoes are `makeShoe()` (maroon jutti, gold sole and toe tip) in the same group. In `update()` his `flare` and `sway` are 0, so the pants never widen, twist or swing while he moves. They still bend at the waist to stay joined to the torso. His arm depth uses `pantsRadius`, not `skirtRadius`. The `!p.mirrors` branch and `sprig` in `paintSkirt` were only for his old skirt and are now unused.
- The two side guide panels (`.banner` in `src/style.css`) and the session timer (`.session-timer`) are translucent cards (0.5 alpha + backdrop blur) over the stage, not solid.
- Side panels are 15.5% of stage width (`.left-column`, `.banner`, up from 12.2%), with bigger text, to fill the extra room.
- `#stage` is back to full width. The play screen shows only the stage, the session timer, and the footer. `.left-column` (camera preview + "Dance Along" steps) and `.banner-right` (finger guide) are `display: none` in `src/style.css` — the real camera is meant to be mounted on the physical kiosk, so no on-screen video preview is shown. `HandTracker` and `DanceCoach` still run every frame behind the hidden elements, so tracking and the "finale" twirl trigger are unaffected.
- Testing: tapping the footer language button 4 times within 2s toggles `#stage.show-cam` (`src/footer.ts`), which shows `.left-column` (the camera box) again via a CSS override. The dance-coach panel inside it stays hidden (`.banner-left` is always `display: none`).
- "How to play" now lives on the start screen instead: `.ss-instructions` in `src/start.ts`, reusing the same `guide.*` i18n keys the old finger-guide panel used, so it stays translated.
- Performance: the physics loop (`Puppet.step()` in `puppets.ts`) runs at 120Hz per puppet, so it must not allocate. The joint list is built once as `allJoints` in the constructor instead of calling `Object.values(joints)` each step/iteration. `PuppetView.update()` in `puppet3d.ts` reuses instance-level `attach`/`stringTop`/`stringLine` vectors for the marionette strings instead of creating new `THREE.Vector3`s and closures every frame.
