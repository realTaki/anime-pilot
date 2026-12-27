# Standalone character & face study

With Node 20+ and npm:

    npm ci
    npm test
    npm run build
    npm run export:glb

Open **dist/anime-pilot.html** by double-clicking it in a WebGL2 browser. No server, Clay install, or network connection is needed to **run** the built viewer. Use **Original / Eye correction** at a fixed angle: only the three-quarter eye projection changes. **Bare sculpt** hides the hair, eye/mouth drawings and ink, uses normals recomputed from the shared mesh, and applies the same studio light. Drag freely, pick a camera angle, or select **Full body** and an animation. Both versions paint the eye curves on the same skinned 3D surface, not on a billboard.

## Where the change lives

- `models/head.ts` uses the upstream traced head mesh and nose/chin profile. The prior experimental anatomical relief is removed: the failure was the exaggerated and pinched eye presentation, not a missing realistic orbital cavity.
- `src/player/face.ts` corrects the far-eye projection only through the existing camera-relative face angle. At three-quarter view its eye-local horizontal coordinate is modestly expanded and centred inward; the same coordinate serves the lid, iris, highlight, lashes and animation, so there are no disconnected features. The near eye has a much smaller compensation. The correction fades out continuously before profile, and leaves the frontal drawing unchanged.
- The original simplified cheeks, hair, skin weights, mesh, clips, stylized normal treatment and camera-dependent cheek/ear behavior remain intact.
- `tools/web/build.mjs` maps the Clay modules to `web/compat.ts` and `web/modeling.ts` and selects the stock Three/WebGL shader host. The native `clay run` entry and CAD path remain separate; the model itself is shared.
- `dist/anime-pilot.glb` is the upstream-shape mesh, skeleton and 29 animation clips with **neutral vertex-colour materials**. Standard GLB doesn't carry this app's procedural eye drawings, ink, or secondary-motion solver: use the HTML for the finished look.

## Fidelity & validation

The web port implements the CAD subset this pilot needs using Three geometry and mesh CSG. Rounded polygon corners, profile offsets and some sweeps are approximations. Native edge finishing (chamfer, fillet and softening) is not reproduced. It is a character viewer, not a reimplementation of Clay's world. The viewer runs in the browser; it doesn't send models or camera input anywhere. Credits and the bundled libraries' license notices are in the HTML.

The geometry test bakes the full character, validates attribute/index ranges and clips, verifies the original topology and joint bindings. `tools/web/capture.py` optionally renders both variants at 0, ±30, ±45, ±60 and ±90 degrees with Playwright in an installed Chromium. The untextured views recompute surface normals rather than using the authored anime normals; they are identical across modes. Inspect the eyes at oblique angles and both sides, and check that the front and profile views stay unchanged.
