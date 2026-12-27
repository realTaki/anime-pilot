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
