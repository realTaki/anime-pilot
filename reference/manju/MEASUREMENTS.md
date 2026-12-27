# R3 checkpoint: what the neutral model does and does not explain

These are image-space checks, **not** percentage likeness scores. The reference
videos were generated, not shot by a calibrated camera. The four labeled views
are approximate matches, and the two recordings use different poses and scale.
The compared crops are aligned with translation and uniform scale only. No
per-angle deformation, 2D warping, or deformation of the source was used.

| Matched pose | Bare head width error / H | Hair upper-envelope width error / H |
|---|---:|---:|
| Front | 2.9% | 5.0% |
| Three-quarter | 2.8% | 4.0% |
| Near profile | 3.0% | 5.4% |
| Back | 2.8% | 3.6% |

Mean absolute differences across seven horizontal levels (bare) or five (hair),
using the contrast envelope after scaling by crown-to-chin height H for that
set. This includes the ears where the horizontal line crosses them. Lower
side hair ends, internal ink, lighting, and landmark identity are *not*
evaluated by this measurement. Maximum single-row difference on the front is
7.1% H bare and 9.1% H with hair. A single width also cannot detect a
translation or two opposite contour errors canceling out.

**Eyes.** At 245-pixel comparison size the two frontal red-iris components
measured 20×16 and 18×17 pixels in the reference, versus 19×19 and 19×19 in
the render. In the oblique view the larger/smaller widths are 18/11 versus
20/11; in the near profile one iris is visible, 9×19 versus 13×19. The
fixed surfaces naturally foreshorten and hide the far eye; the near-profile
iris remains too broad in this chosen view. These are thresholded red regions,
not hand-marked anatomical eye boxes. They should not be optimized in isolation.

**Ears.** The first prototype lost the side ear edge-on. R3 models an obliquely
oriented pinna, partial helix and three independent folds with the front root
embedded. In the bare source near-profile frame at 3.25 s, the visible outline
is about 81×128 px on a 520 px crown-to-chin span (0.156×0.246 H). The *full*
projected ear-shell bounds in our 75° view are 0.215×0.231 H; these bounds
include the embedded root and must not be read as an exact surface error.
On visual review the ear still reads wider and its internal folds are much
simpler. The jaw-to-neck overlap and rear nape need correction too.

**Hair.** The shell is contiguous from the crown to the back locks; the R1
helmet-to-tube seam is gone. External width alone hides major outstanding
errors. The current fringe is stiffer and thicker, the side locks do not
expose the ear as cleanly in profile, and the rear is missing the reference's
grouped, overlapping pointed locks and silhouetted flips. The highlights and
pink inner layer are still simplified. The cropped sailor uniform is a scale
cue, not a finished garment.

**Interpretation.** A fixed mesh can reproduce the broad cranial envelope
and much of the view-dependent appearance of the eyes *without changing their
geometry*. This is evidence for a useful starting point, not proof that the
published example used no special technique or that neutral geometry alone
reproduces every drawing. The most informative next controlled change is to
fit the ear root and the hair-clump silhouettes against matched side *and*
rear frames before introducing any camera-dependent adjustment.

## R4 measured fixed-geometry change

All rows still use the same source moments and unwarped crop. Front, oblique,
near-profile and rear bare-head mean absolute width errors are **3.0%, 2.1%,
2.8%, 2.5% H**. Hair upper-envelope errors are **4.5%, 3.1%, 6.1%, 4.8% H**.
This is not a monotonic aggregate win: R3's rear outline was closer despite
having much less useful strand detail. The full ear at 75° now projects to
0.171 by 0.223 H. The reference's partially exposed outline is ~0.156 by 0.246 H.

R4 fits the lower jaw, cheek and nose depth and smaller ear separately from the
orbital facets. Closed two-guide locks replace most generic hair ribbons.
Eight asymmetric bangs, four cheek clumps, an outer and rose rear layer, two
wrapped temple commas and two different upturned tips on each shoulder are
physical geometry. Cropped sleeves and a folded, double-striped yoke establish
bust scale. Side inspection revealed that the upper eye wing wrapped too far
backward and a temple-tip transition was too straight in profile. The rear
lining still repeated a similar pointed shape. These visual failures motivate
the next pass; none is captured by global width agreement.

## R5 endpoint: compare the stationary geometry, not just one crop

* **Face, ears and eyes.** Four-view bare envelope errors are unchanged from
  R4: 3.0/2.1/2.8/2.5% H. The macroscopic chin, rear jaw and neck were already set
  during that stage. The draped, shortened wing stops before the temple, instead
  of wrapping sharply around its side surface; the iris and sclera remain
  fixed to a shallow orbital facet. At the near-profile check the one visible
  iris measures **10×19 px**, versus **9×19** in the reference and **13×19**
  in R3. Oblique near/far widths are **17/12 px** versus **18/11** in the
  reference. Frontal irises are still axially symmetric and taller than the
  source (two 19×19 vs 20×16 and 18×17); expression and the reference's slight
  head roll are not recovered.
* **Hair.** Individual temple tips curve in depth toward the ear, not just
  sideways across frontal coordinates. The rear contains interleaved curled
  rose clumps and dark crossing blades with a short central crease. A profile
  inspection caught an isolated upper edge standing proud of the crown; the
  final root is embedded into the mantle and the rose layer is recessed above
  the ends. Upper-outline means in front/oblique/side/back: 4.4/3.0/6.1/4.8% H.
  The side hair remains too deep in the middle; forehead hairline, separate
  black accents and curl shapes differ from the drawing. The cropped uniform
  is simple and not a full-body replica.
* **Scope.** These are ordinary 3D surfaces, source-independent pigments and
  fixed outline geometry. Hair has closed cross-sections; this study does not
  claim a welded single-shell printable asset or animation-ready hair rig.
  The two render states contain **68 / 185 mesh objects**. The geometry hash
  is invariant at 72 orbit poses for each. The two rendered 72-frame orbits
  use an orthographic camera and no extra views in the inputs.
* **Interpretation.** The natural disappearance of the far eye and the readable
  profile, pinna and separate curls survive a complete camera orbit. That is a
  working demonstration for this one head under these comparisons, not proof
  that the original creator used the same pipeline or that an equivalent
  likeness is guaranteed for another style.

## R6: individual fringe and face-area inspection

R5's central hair read as one broad slab, largely because its separate lofts
shared nearly identical depth. R6 remeasures narrow tapered outlines with
independent world-space depth guides. Tips move onto the actual forehead
rather than remaining on a generic hemisphere. Roots retain a physically
continuous dark underlayer; gaps between the lower wisp tips are intentional.
A far-side forehead sliver was localized with scene ray intersections to
approximately 39–50° of the cranial front. The underlayer was adjusted in
this small anatomical interval, not according to the viewing angle.
The new locks carry tapered curved seam marks and directional pigment marks
on the very same solid surfaces.

Eyes are still stationary curved pigment geometry. The upper lash extension
now follows the actual eyelid boundary; placing the lower edge above that
boundary removes a dark detached patch seen on the white in initial R6
renders. Red iris pigment is continuous vertex coloration instead of
overlapping hard ellipse fragments. Upper-lid definition and the partial
ear's fold rendering are improved. The sailor bust now continues beyond the
comparison crop; the shoulders, lapel, sleeve seam and neckerchief fold are
3D surfaces rather than cut-off wedges.

The comparison clips are imperfect. In the hair clip, both turn passes
return via essentially the same visible face side; we have not established
an equivalent opposite-side profile. The larger inspection sheets document
the other camera renders without pretending that a mirrored source image is
additional evidence. The bald clip visibly changes side, allowing both
near-profile checks.

Limitations: collar depth and cloth folds remain simplified; long side
clumps are still broader and stiffer than the source. The aim is a
reusable, fixed-geometry modeling path rather than a production-ready asset.

## R7: join, scarf drape, and continuous rose layer

An actual R6 render at 40° had a thin line of skin between the lateral
forelock and the underlying hair. Ray intersection located the affected
forehead region at about 39–50° around the skull, at heights 0.46–0.65 H.
There was also one small frontal gap below the temporal lock. R7 fits the
physical underlayer against the cranial surface tangent, reshapes its
anatomical hem asymmetrically under the original swept bangs, and extends
the inner forelock edge. The eight original targeted rays now all
intersect the actual mantle first (previously five hit visible skin). No
ray point enters model creation, and the exact same model is rendered
from every angle. A narrow skin slit is no longer visible in those views.
The tradeoff is a smaller front-left forehead opening.

Scarf and lower collar surfaces now use the coordinate map of the real
bodice before adding a small allowance for folded fabric. Across sampled
actual mesh stations, the two upper scarf folds remain 0.0305–0.0503 H
above the bodice and the falling panel 0.0231–0.0368 H (measured by actual
ray intersection). The former visibly floating front projection is reduced.
The test checks both maximum permitted separation and penetration.

Six generic broad lower rose clumps were replaced with independently
curved narrow, turned and tapered guides. The upper rose area is restored
as a small continuous *inside* curtain, so the rear lock grouping no longer
depends on six large triangular end facets. The new geometry has the same
201 visible mesh objects as R6; it is not an escalating pile of overlay
planes. The complete shape remains an approximation: the source's
unmatched expression, long clump taper, diffuse highlight gradients, and
lower-body drape are not recovered. The source's pose asymmetry remains
documented rather than inferred away.
