# Standalone character & face study

With Node 20+ and npm:

    npm ci
    npm test
    npm run build
    npm run export:glb

Open **dist/anime-pilot.html** by double-clicking it in a WebGL2 browser. No server, Clay install, or network connection is needed to **run** the built viewer. Use **Original / Anime correction** at a fixed angle: eye placement and the visible lower-face contour change with the character’s view angle. **Bare sculpt** hides the hair, eye/mouth drawings and ink, uses normals recomputed from the shared mesh, and applies the same studio light. Drag freely, pick a camera angle, or select **Full body** and an animation. Both versions paint the eye curves on the same skinned 3D surface, not on a billboard.

## Where the change lives

- `models/head.ts` retains the original traced neutral head and profile. The cheek/jaw correction is a limited view-dependent surface offset in the anterior lower-face area; front, profile, ears, upper face and hair do not receive it.
- `src/player/face-projection.ts` exports a typed **AnimeFaceProfile**, `eyeProjectionGLSL(profile)`, and `lowerContourGLSL(profile)`. These reusable shader helpers take character-specific measurements: drawing-space inset, eye width/drop and retirement windows; cheek and chin bands, local displacement, and anterior-depth range. The pilot values are an authored calibration, not a default human face. The eye code moves lid, iris, eye white and highlights with a common map, retires the far eye into the far side, and clips paint to front-facing fragments. It does not fade an eye into a transparent copy. Fill and outline consume exactly the same lower-face deformation.
- `src/player/face.ts` uses those helpers with its own illustrated eye curves, animated lids, and mouth/nose styling. A new character can use the helpers with its own eye landmarks/curves and local head axes (one millimetre across, forward, up). The existing pilot runtime was designed for one pilot; this is not yet a multi-character renderer or universal rig.
- `tools/web/build.mjs` maps the Clay modules to `web/compat.ts` and `web/modeling.ts` and selects the stock Three/WebGL shader host. The native `clay run` entry and CAD path remain separate; the model itself is shared.
- `dist/anime-pilot.glb` is the upstream-shape mesh, skeleton and 29 animation clips with **neutral vertex-colour materials**. Standard GLB doesn't carry this app's procedural eye drawings, ink, or secondary-motion solver: use the HTML for the finished look.

## Fidelity & validation

The web port implements the CAD subset this pilot needs using Three geometry and mesh CSG. Rounded polygon corners, profile offsets and some sweeps are approximations. Native edge finishing (chamfer, fillet and softening) is not reproduced. It is a character viewer, not a reimplementation of Clay's world. The viewer runs in the browser; it doesn't send models or camera input anywhere. Credits and the bundled libraries' license notices are in the HTML.

The geometry test bakes the full character, validates attribute/index ranges and clips, verifies the original topology and joint bindings. `tools/web/capture.py` optionally renders both variants at 0, ±30, ±45, ±60 and ±90 degrees with Playwright in an installed Chromium. The untextured views recompute surface normals rather than using the authored anime normals; they are identical across modes. Inspect the eyes at oblique angles and both sides, and check that the front and profile views stay unchanged.


## Calibrate a new face

The front, side and three-quarter drawing are all needed. Use the model's actual camera silhouette, not its triangle count, to choose the shape. A drawing may not be calibrated to a precise yaw; the pilot's drawn three-quarter appears closer to 30° than 45° from eye spacing. Start by aligning one eye and head height with a **similarity** transform (uniform scale, eye-line roll, translation). Do not stretch the reference until it fits. Trace visible borders only. Treat skin/hair occlusions as such and do not invent a hidden cheek.

An editable annotation for the supplied pilot reference is `tools/web/pilot-calibration.json`. Once `tools/web/capture.py` has produced the fixed-pose WebGL views:

    python tools/web/overlay.py --calibration tools/web/pilot-calibration.json --before dist/renders/ink-classic-30.png --after dist/renders/ink-refined-30.png --yaw 30 --output dist/pilot-trace-30.png

The overlay tool needs Pillow and NumPy. Its reference tracing is hand annotated; its red render border uses a palette-specific skin mask. The comparison is a diagnostic, not measured proof of exact drawing pose. The 45° comparison is intentionally labelled angle-uncertain. Reuse the tool with your own image, crop, preset-landmark JSON and skin detector for a new character. Adjust one profile family at a time, inspect the clean picture and trace, and recheck 0°, ±30°, ±45°, ±52°, ±56°, ±60°, ±75°, ±90° and intermediate rotation. View-dependent corrections live only in the viewer. Both GLB export paths retain the neutral rest shape.

## Calibrating intermediate views in the browser

The two optional controls below are independent. Neither runs by default.
Both use yaw measured in the head frame. The orbit target and the head joint
can differ, so nominal camera angles may differ slightly from head angles.
Use a neutral key before profile when endpoint images must remain unchanged.

* `pilotStudy.setTurnGuide(keys, frontalEyeWidthMm)` adds near and far eye
  controls after the character's existing projection. Each key has `degrees`
  between 0 and 90 in increasing order and optional `near` and `far` drawings.
  Use `width`, `height` as positive ratios and `x`, `y` as fractions of one
  frontal eye width. Positive X moves toward that eye's temple. Omitted fields
  equal identity at that key. The shape-preserving cubic in
  `src/player/turn-guide.ts` interpolates each field independently. It moves
  the lash, iris and blinking lid as a unit. The original visibility test
  still decides when the far eye disappears.
* `pilotStudy.setContourGuide(spec)` compiles paired, mirrored vertex offsets
  from a handful of elliptical regions in the face drawing. In
  `web/face-shape.ts`, each pin has `at: [x,y]`, `radius: [rx,ry]`,
  `across` and `lift`, all in millimetres. Positive x and across point toward
  the visible ear. The UVs must be the original drawing coordinates, the
  mesh in metres with +Z forward, and the head aligned with the mesh at rest.
  `frontDepth` gives the two Z values where front weighting begins and
  reaches one. `window` gives the start, full, hold and end angles. Both
  fill and outline use the same geometry. The cache assumes fixed rest
  positions. Recreate it after editing the neutral head. Offsets add where
  pins overlap. Check for folds, especially at the jaw and nose.

A synthetic smoke test for the supplied viewer, independent of the art presets:

```js
pilotStudy.setTurnGuide([
  { degrees: 35, near: { width: 1.1 }, far: { x: -0.08 } },
  { degrees: 80 }
], 30);
pilotStudy.setContourGuide({
  window: [10, 40, 50, 80], frontDepth: [0, 25],
  pins: [{ at: [0, 1410], radius: [32, 32], across: 6, lift: 2 }]
});
```

Orbit in **Anime correction** mode. Compare both directions at a fixed
angle. Restore with `pilotStudy.setTurnGuide([], 30)` and
`pilotStudy.setContourGuide(null)`. The controls leave **Original** and
**Bare sculpt** alone. The browser test covers reset, both turning directions,
endpoints and returning to the same pose from different directions.

## Interoperable neutral GLB

`npm run export:portable` writes `dist/anime-pilot-portable.glb` separately.
The unmodified `npm run export:glb` path preserves packed shader data in
vertex colours, including values outside the standard colour range. It can
trigger validation errors in strict glTF readers. The portable export stores
the original data in the custom `_DRAWING` attribute, emits opaque colours
with a pilot-specific hair tint, merges repeated joint influences and
normalizes them. Only direct skinned children of this bake's unanimated
identity group are lifted to scene roots. The exporter consumes a fresh bake.
Other characters must supply their own tints for packed attributes.

Both versions omit runtime ink, procedural eyes and secondary motion. Inspect
the HTML for appearance. For interchange, check the portable file with the
[Khronos validator](https://github.com/KhronosGroup/glTF-Validator) and
reload the animations in the target application. Unused TEXCOORD_0 notices
are expected for the untextured fallback materials.
