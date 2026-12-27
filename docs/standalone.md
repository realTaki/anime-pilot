# Standalone character & face study

With Node 20+ and npm:

    npm ci
    npm test
    npm run build
    npm run export:glb

Open **dist/anime-pilot.html** by double-clicking it in a WebGL2 browser. No server, Clay install, or network connection is needed to **run** the built viewer. Use **Original / Refined** at a fixed angle: only the head changes. **Bare sculpt** hides the hair, eye/mouth drawings and ink, recomputes normals from the two meshes, and applies the same studio light to both. Drag freely, pick a camera angle, or select **Full body** and an animation. Neither face mode swaps flat images.

## Where the change lives

- The traced head width and centreline profile in `models/head.ts` remain the reference silhouettes. `models/facial-planes.ts` changes the intermediate depths of the same vertices: the upper lids and sockets wrap the eyes, the cheek ridge ascends toward the ear and the lower cheek falls back toward the mandible. The nose and chin centreline, front-view widths, hair-fitting envelope, ear mesh, UVs and skin weights are retained.
- The landmarks use the front and profile traces and the colour/normal turnaround in `prompt/character/` for visual orientation. Intermediate depths are hand-authored rather than an inverse reconstruction. `depthOffset` takes millimetres in the drawing's frame (before head lift/rig scale).
- The smooth geometric deformation transports normals through its Jacobian. The anime shader softly reveals the cheek plane, while the existing angle-aware drawing still controls near/far lashes, mouth visibility and the outline. Hair, body and clips use the original procedural sources.
- `tools/web/build.mjs` maps the Clay modules to `web/compat.ts` and `web/modeling.ts` and selects the stock Three/WebGL shader host. The native `clay run` entry and CAD path remain separate; the model itself is shared.
- `dist/anime-pilot.glb` is the refined mesh, skeleton and 29 animation clips with **neutral vertex-colour materials**. Standard GLB doesn't carry this app's procedural eye drawings, ink, or secondary-motion solver: use the HTML for the finished look.

## Fidelity & validation

The web port implements the CAD subset this pilot needs using Three geometry and mesh CSG. Rounded polygon corners, profile offsets and some sweeps are approximations. Native edge finishing (chamfer, fillet and softening) is not reproduced. It is a character viewer, not a reimplementation of Clay's world. The viewer runs in the browser; it doesn't send models or camera input anywhere. Credits and the bundled libraries' license notices are in the HTML.

The geometry test bakes the full character, validates attribute/index ranges and clips, checks face symmetry and nonfolding depth, and verifies that both surfaces have identical index topology, vertex UVs and joint bindings. `tools/web/capture.py` optionally renders both variants at 0/30/45/60/90 degrees with Playwright in an installed Chromium. The untextured views deliberately recompute surface normals rather than using the authored anime normals. The remaining open judgment is artistic: compare the near cheek, jaw-to-chin transition, and far eye at oblique angles.
