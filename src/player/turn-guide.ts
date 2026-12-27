/** Optional art direction on top of an existing face projection.
 * Offsets are fractions of the frontal eye width. Positive X is outwards
 * on either side. Width and height are multipliers, not absolute pixels.
 * Use the angle in head space. One shared curve serves both turn directions.
 */
export interface EyeKey {
    width?: number;
    height?: number;
    x?: number;
    y?: number;
}
export interface TurnKey { degrees: number; near?: EyeKey; far?: EyeKey }
export type EyeTransform = { x: number; y: number; width: number; height: number };

const identity = (): EyeTransform => ({ x: 0, y: 0, width: 1, height: 1 });
function values(key: EyeKey | undefined): EyeTransform {
    const v = { ...identity(), ...key };
    if (![v.width, v.height, v.x, v.y].every(Number.isFinite) || v.width <= 0 || v.height <= 0)
        throw new Error("Expected finite offsets and positive eye dimensions");
    return v;
}

/** Shape-preserving cubic interpolation. Zero velocity at endpoints and
 * extrema avoids popping when turning around or entering true profile.
 */
function curve(xs: number[], ys: number[]) {
    const slopes = ys.slice(1).map((y, i) => (y - ys[i]) / (xs[i + 1] - xs[i]));
    const tangents = ys.map((_, i) => {
        const a = slopes[i - 1], b = slopes[i];
        if (!a || !b || Math.sign(a) !== Math.sign(b)) return 0;
        const h = xs[i] - xs[i - 1], k = xs[i + 1] - xs[i];
        return 3 * (h + k) / ((2 * k + h) / a + (k + 2 * h) / b);
    });
    return (i: number, t: number) => {
        const h = xs[i + 1] - xs[i], s = 1 - t;
        return ys[i] + (ys[i + 1] - ys[i]) * t * t * (3 - 2 * t)
            + h * t * s * (s * tangents[i] - t * tangents[i + 1]);
    };
}

export type TurnGuide = (headYawDegrees: number) => { near: EyeTransform; far: EyeTransform };
export function makeTurnGuide(keys: readonly TurnKey[], eyeWidthMm: number): TurnGuide {
    if (!Number.isFinite(eyeWidthMm) || eyeWidthMm <= 0) throw new Error("Invalid frontal eye width");
    const angles = [0, ...keys.map(k => k.degrees), 90];
    for (let i = 1; i < angles.length; i++)
        if (!Number.isFinite(angles[i]) || angles[i] <= angles[i - 1])
            throw new Error("Use strictly increasing oblique angles between 0 and 90 degrees");
    const compile = (side: "near" | "far") => {
        const track = [identity(), ...keys.map(key => values(key[side])), identity()];
        const x = curve(angles, track.map(v => v.x * eyeWidthMm));
        const y = curve(angles, track.map(v => v.y * eyeWidthMm));
        const w = curve(angles, track.map(v => v.width));
        const h = curve(angles, track.map(v => v.height));
        return (i: number, t: number) => ({ x: x(i,t), y: y(i,t), width: w(i,t), height: h(i,t) });
    };
    const near = compile("near"), far = compile("far");
    return (angle: number) => {
        if (!Number.isFinite(angle)) throw new Error("Invalid head angle");
        const a = Math.abs(angle);
        if (a === 0 || a >= 90) return { near: identity(), far: identity() };
        let i = 0;
        while (angles[i + 1] < a) i++;
        const t = (a - angles[i]) / (angles[i + 1] - angles[i]);
        return { near: near(i,t), far: far(i,t) };
    };
}
