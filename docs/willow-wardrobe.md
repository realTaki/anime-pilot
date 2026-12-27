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
npm run willow:export      # dist/willow-wardrobe.glb, four named fitting poses
```

Optional pictures, with Pillow, Playwright and compatible Chromium installed:
`CHROMIUM_PATH=/path/to/chromium python tools/web/willow-capture.py`.
This runs the actual offline WebGL model and writes 24 images and two plates
under `dist/wardrobe-fit/`. The source video and reference sheet are not needed
to build and are not redistributed.

## What to edit

- `models/willow/profile.ts`: named palette and measured dimensions. Copy the
  default, change its palette, skirt widths/depths, sleeve sections, neckline or
  boot/shorts proportions, and pass it to `makeWillow(profile)`. Keep heights
  in the Pilot rig's metre-based bind space. For a new stature, recalibrate
  both the rig and its anatomical fields; this is not a full auto-fitter.
- `models/willow/pattern.ts`: skinning, shell thickness and cord construction
  independent of this character. Physics is not required for the check poses.
- `models/willow/model.ts`: front-gathered chemise, eight-panel stays, joined
  bifurcated shorts, crossed hip belts, two lined open coat panels, sleeves,
  shoulder insert, soft boots with cuff ties, wrap straps and soles. The
  fitted surfaces are three-dimensional at all camera angles. The skin is
  extended under visible openings, not a separate complete undressed body.
- `models/willow/pose.ts`: four static fitting poses (standing, stride, raised
  arm and two-handed offer). Coat panels are weighted to eight three-joint
  chains so motion can be authored independently. No claim of physical cloth
  collision simulation or of a finished walking animation.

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
