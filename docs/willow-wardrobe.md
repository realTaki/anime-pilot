# Willow: the travelling wardrobe

This branch adds a second character using the same no-Clay Three.js host, the
Pilot skeleton (including finger joints), anatomical fields and pattern tools.
The blue Pilot still builds as before. Willow has **no finished head or hair**.
A new head belongs at the existing `Head` joint; the current neck is the fitting
socket. No weapon or scenery is included.

## Try it

From the branch root (Node 20+):

```sh
npm ci
npm run willow:build       # open dist/willow-wardrobe.html; offline orbit viewer
npm run willow:test        # weights, deformations and garment clearance samples
npm run willow:export      # dist/willow-wardrobe.glb, four named fitting poses and one baked motion clip
```

Optional pictures, with Pillow, Playwright and compatible Chromium installed:
`CHROMIUM_PATH=/path/to/chromium python tools/web/willow-capture.py`.
This runs the actual offline WebGL model and writes 24 images and two plates
under `dist/wardrobe-fit/`. The source video and reference sheet are not needed
to build and are not redistributed.

## What to edit

- `scratch/willow/profile.ts`: named palette and measured dimensions. Copy the
  default, change its palette, skirt widths/depths, sleeve sections, neckline or
  boot/shorts proportions, and pass it to `makeWillow(profile)`. Keep heights
  in the Pilot rig's metre-based bind space. For a new stature, recalibrate
  both the rig and its anatomical fields; this is not a full auto-fitter.
- `base/garments/pattern.ts`: skinning, shell thickness and cord construction
  independent of this character. Physics is not required for the static check poses.
- `scratch/willow/model.ts`: front-gathered chemise, eight-panel stays, joined
  bifurcated shorts, crossed hip belts, two lined open coat panels, sleeves,
  shoulder insert, soft boots with cuff ties, wrap straps and soles. The
  fitted surfaces are three-dimensional at all camera angles. The skin is
  extended under visible openings, not a separate complete undressed body.
- `scratch/willow/pose.ts`: four static fitting poses (standing, stride, raised
  arm and two-handed offer). Coat panels are weighted to twelve three-joint
  chains so motion can be authored independently. See the separate continuous cloth motion study below.

The profile regression bakes an alternative garment cut: wider skirt, higher
shorts and boot openings, and another coat colour. It verifies the measured
changes, unchanged anatomical joint positions and byte-identical hand and blouse positions.
The independent mantle controls reposition themselves to the new cut.
The viewer uses the exported colours with a restrained two-tone wash and
screen-space pen edges; these live ink effects are not baked into the GLB.

## Visual checks

Original video frames drove the low shoulder roll, bare collarbone, fitted
dark bodice and gathered linen, shorts, crossed belts, long split/open blue-grey
coat and soft turned-down boots. The secondary turnaround informed partly
hidden back and seam construction. Check front, back, both three-quarters and
profile before accepting a change. The moving reference and the static
fitting poses are **not** registered digital doubles.

The automated fit check samples the **deformed vertices**, not just the
undeformed pattern dimensions: 21 front blouse-to-body probes and up to 96
probes near the paired short hems per pose. Each displacement is signed along
the underlying skinned surface normal; a nonpositive clearance fails. These
samples and the turntable catch local common fit errors, not all possible
intersections for arbitrary movement.

## Continuous cloth

`scratch/willow/cloth.ts` passes an open ring of twelve skirt ribs and four
short sleeve-fold pendants to the original Pilot `src/player/springs.ts`.
The shared solver has damped springs, constant bone lengths, leg-volume
clearance, separation of neighboring chains, and gradual sinking.
`base/garments/textile.ts` documents the reusable material parameter type
and Pilot's original heavy-coat calibration. Willow's lighter textile
settings and shell thicknesses live in `scratch/willow/profile.ts`.

The original spring API still works unchanged; an optional weather argument
adds world-space air velocity (m/s), or switches off its ambient breeze.
The optional radial slack adds a one-sided length-preserving guard on each
rib against inward wind pressure; untouched legacy Pilot uses neither option.
Call `garmentMotion` once with the model in bind pose and then advance
its solver after posing the anatomy. The demo turns, steps and settles
over five seconds at a fixed 120 Hz simulation step. The player supports
live wind adjustment, camera rotation and reproducible time seeking.
The GLB includes a 30 Hz baked still-air motion clip along with four static
poses; arbitrary live wind requires the runtime solver. This is an
art-directed bone-based cloth model, not a full finite-element fabric
simulation. No new dependencies or baked reference images are required.

To render a real multi-angle silent preview using Chromium and FFmpeg:
```sh
npm run willow:build
CHROMIUM_PATH=/path/to/chromium python tools/web/willow-motion-capture.py
```
