/**
 * View-dependent drawing corrections for a procedural anime head.
 *
 * Coordinates are authored drawing millimetres; X is lateral, Y is up and Z
 * is anterior. A turn is the absolute signed side exposure of a head
 * (0 front, 1 profile), not a fixed world-camera yaw.
 *
 * A character supplies its own landmarks, depth window and desired silhouette.
 * This does not prescribe human facial anatomy.
 */
export type TurnWindow = readonly [start: number, full: number, hold: number, end: number];
export type AnimeFaceProfile = {
    eyeWindow: TurnWindow;
    farEye: {
        insetMm: number; widthGain: number; heightLoss: number; dropMm: number;
        retireFrom: number; retireBy: number; retireOutMm: number; retireWidthLoss: number;
        silhouetteMargin: number; exitMargin: number;
    };
    nearEyeWidthGain: number;
    lowerFace: {
        window: TurnWindow;
        frontDepth: readonly [start: number, full: number];
        /** Drawing-space cutoff and offset from the head joint to its depth origin. */
        halfWidthMm: number; depthOriginMm: number;
        heights: readonly [bottom: number, full: number, hold: number, top: number];
        chinBand: readonly [bottom: number, full: number, hold: number, top: number];
        lateralMm: number; forwardMm: number; chinExtraLateralMm: number; chinLiftMm: number;
    };
    noseSpreadReduction: number;
    mouth: { yMm: number; halfWidthMm: number; curve: number; halfStrokeMm: number };
};

/** Pilot-specific calibration, based on the supplied blue-haired turnaround. */
export const PILOT_PROJECTION: AnimeFaceProfile = {
    eyeWindow: [0.035, 0.25, 0.40, 0.76],
    farEye: {
        insetMm: 10.6, widthGain: 0.17, heightLoss: 0.024, dropMm: 0.75,
        retireFrom: 0.43, retireBy: 0.58, retireOutMm: 30, retireWidthLoss: 0.30,
        silhouetteMargin: 0.055, exitMargin: 0.42,
    },
    nearEyeWidthGain: 0.055,
    lowerFace: {
        window: [0.008, 0.085, 0.40, 0.74],
        frontDepth: [12, 54], halfWidthMm: 75, depthOriginMm: 6,
        heights: [1399, 1410, 1455, 1480],
        chinBand: [1399, 1408, 1417, 1439],
        lateralMm: 6.5, forwardMm: 1.7, chinExtraLateralMm: 2.5, chinLiftMm: 2.0,
    },
    noseSpreadReduction: 0.50,
    mouth: { yMm: 1434.5, halfWidthMm: 10.9, curve: 0.0085, halfStrokeMm: 0.55 },
};

const f = (x: number) => { if (!Number.isFinite(x)) throw new Error("Non-finite face calibration"); return x.toFixed(6); };
const band = (m: TurnWindow | readonly [number, number, number, number], x: string) => {
    if (!(m[0]<m[1] && m[1]<=m[2] && m[2]<m[3])) throw new Error("Invalid projection window");
    return `(smoothstep(${f(m[0])},${f(m[1])},${x})*(1.0-smoothstep(${f(m[2])},${f(m[3])},${x})))`;
};

/** The generated mapping is shared by every mark of an eye, including blinks. */
export function eyeProjectionGLSL(p: AnimeFaceProfile): string {
    const e = p.farEye;
    if (!(e.retireFrom >= 0 && e.retireFrom < e.retireBy && e.retireBy <= 1 &&
          e.heightLoss >= 0 && e.heightLoss < 1 && e.retireWidthLoss >= 0 && e.retireWidthLoss < 1 &&
          e.widthGain > -1 && p.nearEyeWidthGain > -1 && e.silhouetteMargin >= 0 && e.silhouetteMargin + e.exitMargin < 1))
        throw new Error("Invalid eye projection ranges");
    return `
float eyeOblique(float side) { return ${band(p.eyeWindow,"abs(side)")}; }
vec2 eyeDrawing(vec2 drawing, vec2 centre, float side, float farEye, float enabled) {
    float oblique = eyeOblique(side)*enabled;
    float retire = smoothstep(${f(e.retireFrom)},${f(e.retireBy)},abs(side))*farEye*enabled;
    float width = (1.0+oblique*mix(${f(p.nearEyeWidthGain)},${f(e.widthGain)},farEye))*(1.0-${f(e.retireWidthLoss)}*retire);
    centre.x += -${f(e.insetMm)}*oblique*farEye+${f(e.retireOutMm)}*retire;
    centre.y -= ${f(e.dropMm)}*oblique*farEye;
    return (drawing-centre)/vec2(width,1.0-${f(e.heightLoss)}*oblique*farEye);
}
/** Clip paint to a front-facing patch. The threshold moves away from the
 * tangent during retirement. This is an antialiased geometric edge, not an
 * opacity fade of the iris; hidden eye paint reveals the original skin.
 */
float eyeCoverage(float facing,float side,float farEye,float enabled) {
    float retire=smoothstep(${f(e.retireFrom)},${f(e.retireBy)},abs(side))*farEye*enabled;
    float limit=${f(e.silhouetteMargin)}+${f(e.exitMargin)}*retire;
    float aa=max(0.012,0.7*fwidth(facing));
    return mix(1.0,smoothstep(limit-aa,limit+aa,facing),farEye*enabled*smoothstep(0.04,0.20,abs(side)));
}`;
}

/** Use exactly the same vertex displacement for the filled mesh and ink hull.
 *  The original neutral geometry is kept for rigging and GLB export.
 */
export function lowerContourGLSL(p: AnimeFaceProfile): string {
    const j=p.lowerFace;
    if (!(j.halfWidthMm > 0 && j.frontDepth[1] > j.frontDepth[0])) throw new Error("Invalid lower-face profile");
    return `
vec3 jawContour(vec3 at,vec2 spot) {
    if (uFaceProjection<0.5 || abs(spot.x)>${f(j.halfWidthMm)} || spot.y<${f(j.heights[0])} || spot.y>${f(j.heights[3])}) return vec3(0.0);
    float yaw=abs(uSide), turn=${band(j.window,"yaw")};
    float depth=dot(at-uMiddle,uAhead)/dot(uAhead,uAhead)-${f(j.depthOriginMm)};
    float front=smoothstep(${f(j.frontDepth[0])},${f(j.frontDepth[1])},depth);
    float lower=${band(j.heights,"spot.y")}, chin=${band(j.chinBand,"spot.y")};
    vec3 up=normalize(cross(uAhead,uAcross))*length(uAcross);
    return turn*front*(-sign(uSide)*uAcross*(lower*${f(j.lateralMm)}+chin*${f(j.chinExtraLateralMm)})
      + lower*uAhead*${f(j.forwardMm)} + chin*up*${f(j.chinLiftMm)});
}`;
}
