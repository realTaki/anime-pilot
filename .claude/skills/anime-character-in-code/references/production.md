# Production repairs and acceptance

These are extensions to the reference-measure/build/render loop. They are applicable across engines. Use them when a technically working model still looks wrong, or when an animation or game needs to survive angles and poses that were not in the original drawing.

## Work on the owned geometry first

- Compare reference and actual model using a consistent neutral camera, pose and light; take close views of face, hands and costume, plus a full figure to expose proportion errors.
- A drawing or render is not the model. A character with a flattened face, two camera-specific mouths, incomplete side/back, or missing fingers can look good in one image yet fail a turntable. Work on its real geometry and continuous feature topology before masking problems with paint.
- Reuse an appropriate licensed humanoid base or hands if useful. Confirm units, orientation, bind/rest space and bone names. For hands, transfer the actual mesh, finger skeleton and normalized skin weights as a coherent unit, then test each joint, palm/thumb orientation, finger spread and reach toward the camera; correct intersections and scale. Do not assume that a model named humanoid has suitable anatomy/rigging.
- Clothes follow the body volume, not camera projections. Correct the underlying form first, then cut continuous fabric over it; maintain neckline/lining, hems and seams. Repaint or remove obsolete ink strokes when garment topology changes. Test both sides and inside-facing edges.
- Clothing fitted in a rest pose may fail on a raised leg or deep bend. Rebalance weights on body/cloth and use bounded correctives as needed, then inspect actual meshes at the failure pose. Hidden-body clipping fixes must not damage visible silhouette.

## Drawn effects are layered over a coherent asset

See [shading.md](shading.md) for the multi-pass ink method. Use separate visual rules for clean character contours and richer environmental pen marks. Real 3D nearby props and structures should remain plausible from independent side/back angles (roof undersides, closed corners, straps, eyes). Far-distance simplification is allowed but should be intentional. Keep line families, face lighting, paper/grain or hatching separately toggleable to isolate failures. 

A continuous face can still have view-dependent art corrections. Model the mouth region once and use morph targets/shape keys for expression, plus softer view-dependent feature line coverage, rather than duplicating the mesh for another camera. Any correction moves outline/depth/shadow geometry consistently. Make this a smooth parameterized transformation, not a visibly discontinuous switch.

## Animate after accepting the static asset

- Establish a recoverable skeleton, weighting and reference pose. Use a regular turntable with a neutral light to catch missing surfaces and bad proportions. Preserve previous accepted assets as named versions.
- For a motion reference, break it into poses and camera segments with timing; put body turns before delayed hair and cloth response. Check close reaching hands, wrists and fingers; camera foreshortening is not a justification for a defective model.
- Separate pose/camera trajectories from rendering style. For compositing multiple 3D passes, keep frame count, time range, lens, camera pose, resolution and coordinate axes identical. Check actual contacts with the ground, occlusion and shadows. When used, audio sync is a separate check; it does not establish model quality.
- For animation-only work, a shot-specific corrector can be appropriate. For a controllable game, test the same model with free camera movement; a correction that only works from one scripted shot is not a general solution.

## Verify a real deliverable

1. Save editable source and a reproducible export command. Reopen the saved source and render it again. Validate finite geometry/normals, indices, scale, UVs, joints/weights, closed solids where intended, and self-intersection/clipping across relevant poses. Distinguish intentional sheets/holes and overlapping material components from missing faces.
2. Import the exact GLB into a fresh second consumer. A live engine shader may not survive standard GLB (eye shader, contour hull, view deformation, dynamic cloth). Store explicit neutral and styled previews and document which effects require the host viewer. Correct double-sided materials, winding and outline culling if an exported mesh becomes a dark silhouette. Check render, not just file size or a parser.
3. Render matched front/profile/back/oblique images, bare sculpt, hands and extreme poses. Use several independent inspection cameras for objects normally occluded. Compare the same frame before/after with unchanged camera and light; verify body/background at the real shot separately.
4. In the actual consuming browser/engine verify orbit/zoom, animation and pause, render modes, mobile layout if applicable, and loading. If the project is a film, verify decoded frame count and transitions and review the actual final composite. An HTTP response, successful build, or a pre-rendered turntable is not proof of real interactive 3D or smooth playback.
5. State limits precisely: e.g. software WebGL renders verified, hardware performance not measured; a browser viewer works but native engine not tested; source geometry is valid but the artist has not accepted the likeness. Do not equate polygon count with detail quality.

## Useful public technical reading

- [Guilty Gear Xrd GDC 2015 presentation](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf): authored normals, material-specific shadows, selective outlines, and animation-oriented art direction.
- [Moebius-style post-processing](https://blog.maximeheckel.com/posts/moebius-style-post-processing/): depth/normal edges, hatching, and stylized postprocessing in the browser. Treat these as optional inspiration; evaluate each effect against the chosen reference and reproduce its intended appearance without copying protected imagery.
