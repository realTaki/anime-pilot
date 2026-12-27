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

The overlay tool needs Pillow and NumPy. Its reference tracing is hand annotated; its red render border uses a palette-specific skin mask. The comparison is a diagnostic, not measured proof of exact drawing pose. The 45° comparison is intentionally labelled angle-uncertain. Reuse the tool with your own image, crop, preset-landmark JSON and skin detector for a new character. Adjust one profile family at a time, inspect the clean picture and trace, and recheck 0°, ±30°, ±45°, ±52°, ±56°, ±60°, ±75°, ±90° and intermediate rotation. The original neutral GLB remains valid because the illustrated view correction is a runtime effect.
