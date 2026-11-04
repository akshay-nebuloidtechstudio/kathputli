# Stage render: add 3D to the sides

**Status (2026-11-04): done once.** Rendered `exporter.blend` at 512 samples, 100% (back 68 s, front 46 s on OptiX). `post_stage.py` now drops the flat side scenery and pastes the old centre back. Measured: max difference 0 in every channel inside the mask, both files. Python here is a venv made from Blender's bundled Python. To redo it, get the old centre with `git show a9e5861:public/stage/back.png` (and `front.png`) into the `keep` folder.

Instructions for Claude Code on the render PC (RTX 5060 Ti). The user reads this too and does the modelling decisions.

## The job

Add real 3D objects to the left and right of the stage, render, and bake new `public/stage/back.png` and `public/stage/front.png`.

**The centre must not change.** The theatre, roof, curtains and arch stay exactly as they are now, pixel for pixel. Only the side areas may change.

## How the stage works

- The app shows three layers: `back.png`, the live 3D puppets, then `front.png` on top. No app code changes for this job.
- Both PNGs are 3840 x 2160. `back.png` is RGB and `front.png` is RGBA.
- The puppet canvas covers x 1018 to 2822 and y 0 to 1918 in those pixels (`puppetPanel` in `src/config.ts`). It lines up with the render only while the camera stays put.
- `blender/render_layers.py` renders the raw `back.png` and `front.png` with Cycles. It adds the backdrop and the holdout itself and never saves the `.blend`.
- The holdout plane is at Blender y = 9.365, the puppets' line. Objects behind it (larger y) land in `back.png`. Objects in front of it land in `front.png` and draw over the puppets.
- `blender/post_stage.py` finishes the raw layers: it dims the painting, adds the night sky, and paints the current side scenery as flat 2D shapes.

## Before you start

The user must supply these. Stop and ask if any is missing.

1. **The `.blend` file. It is not in the repo.** On the render PC it is `D:\BLENDER\exporter.blend` (Cycles, 3840 x 2160, theatre merged into one mesh `Plane.002`, camera named `Camera` at (0, -49.797, 8.814), 50 mm). It already holds lit side props (tents, lanterns, camels, cart wheels, pots, a sign). `Part1.blend` and `Part2.blend` in the same folder are older versions.
2. **What to add to the sides,** and whether the user models it or you build it with a Blender Python script. A script is quicker; hand-modelled objects look more detailed.

Then set up:

- Clone `https://github.com/nebuloidgames/Katputli.git`. It holds `main` at `339a7be`, or newer if the user has pushed since.
- Install a recent Blender. Check the installed driver and Blender support the 5060 Ti with OptiX.
- Install Python, then: `pip install numpy pillow opencv-python-headless scipy`
- Keep these outside the repo: a `raw` folder and a `baked` folder. They must be different folders, because both hold files with the same names.
- Back up the current `public/stage/back.png` and `front.png` to a `keep` folder. Nothing else can restore the centre.

## Rules for the new objects

- Do not move or change the camera (`Camera` in `exporter.blend`), its lens, or the render resolution.
- Do not move or change the theatre, its materials or its lights.
- Keep new objects outside the theatre, and behind y = 9.365 unless they are meant to draw over the puppets.
- The stage has no people. The sides stay dark: forts, trees, camels and tents with low glow. Warm dusk colours, Rajasthan fair at night.
- A new light must not reach the theatre. Use light linking so it only lights the new objects.
- Save the edited scene as a new `.blend` and keep the original untouched.

## Steps

### 1. Fix the hardcoded path

Done: `blender/render_layers.py` now loads `public/artwork/3891.png` relative to the script, so it works from any clone.

### 2. Test render

```
blender -b scene.blend --python blender/render_layers.py -- <raw folder> 32 25
```

The arguments after `--` are the output folder, samples, and resolution percent.

- Check the log line starting `###DEVICE`. It must name OPTIX and the 5060 Ti. If it doesn't, you are probably rendering on the CPU, so fix that first.
- Show the user this test before going further. Do not run `post_stage.py` on it.

### 3. Final render

Use percent **100**. `post_stage.py` uses fixed pixel positions, so any other size breaks it. The samples used for the original render are not recorded. Pick a count from the test, and tell the user the time per layer from the `###RENDERED` log lines.

### 4. Change `blender/post_stage.py`

Two changes are needed:

- **Remove the flat scenery you replaced.** The calls on lines 203 to 226 (`sky_lantern`, `kite`, `fort`, `tree`, `tent`, `camel`, `lights`) paint over the render, so they would cover the new 3D objects. Keep the sky and stars. Ask the user before removing anything they may want to keep.
- **Paste the old centre back.** After composing, overwrite the centre of both layers with the files in `keep`, using a third command-line argument for that folder. Use one mask for both layers, and feather only its side edges so no hard seam shows.

Find the mask's left and right edges by measuring the theatre. Use the alpha of `keep/front.png` and check it against the picture. From a screenshot, the roof runs roughly from x 440 to x 3430, which is only an estimate. The mask must fully contain x 1018 to 2822 with no feathering inside that range.

### 5. Bake

Copy `public/artwork/3891.png` into the `raw` folder, because `post_stage.py` reads it from there. Use absolute paths:

```
python blender/post_stage.py <raw folder> <baked folder> <keep folder>
```

Check the timestamps of both output files changed before copying anything.

### 6. Prove the centre did not change

Compare `baked` with `keep` using numpy, on both files. Inside the mask, away from the feather, the largest difference must be exactly 0 in every channel. Report the number. If it isn't 0, the job is not done.

Also confirm both outputs are still 3840 x 2160, `back.png` is RGB and `front.png` is RGBA.

### 7. Hand over

Copy the two baked files to `public/stage/`. The user checks the result in the browser; do not use browser automation.

Report plainly what ran, what was checked and what was skipped. Do not commit or push unless the user asks. The development PC has uncommitted work in `src/`, so only change `blender/` and `public/stage/` here. These are the files to bring back:

- `public/stage/back.png`
- `public/stage/front.png`
- `blender/post_stage.py`
- `blender/render_layers.py`

Keep the new `.blend` safe too, since it isn't in git.

## Known risk

Shadows and glow from new objects can't reach the pasted centre, so a faint seam can show at the mask's edges. If it does, keep the side objects and their lights away from the theatre, or widen the feather. Do not feather into the centre to hide it.
