import { MathUtils, type BufferGeometry } from "three";

/** A local displacement of the underlying skinned face. The rest-space UV
 * drawing uses mm, positive x towards the visible ear, y up. "across" moves
 * towards that ear in the horizontal view plane. Lift is along head-local Y. */
export type ContourPin = {
    at: readonly [x: number, y: number];
    radius: readonly [x: number, y: number];
    across: number;
    lift: number;
};
export type ContourGuide = {
    pins: readonly ContourPin[];
    /** Absolute head yaw in degrees. */
    window: readonly [start: number, full: number, hold: number, end: number];
    /** Suppress changes to the back of the head by rest-space Z, in mm. */
    frontDepth: readonly [start: number, full: number];
};

/** Compile both sides once. Every evaluation starts at the unmodified
 * positions. The original UVs, authored normals, joint weights and index
 * buffer are retained. Input geometry uses metres with the face looking +Z.
 */
export function makeContourGuide(surface: BufferGeometry, spec: ContourGuide) {
    const [start, full, hold, end] = spec.window, [back, front] = spec.frontDepth;
    if (!(start >= 0 && start < full && full <= hold && hold < end && end <= 90 &&
        Number.isFinite(back) && Number.isFinite(front) && back < front))
        throw new Error("Invalid turn window or rest-depth range");
    const { position: p, uv } = surface.attributes;
    if (!p || !uv || p.count !== uv.count || p.itemSize !== 3 || uv.itemSize !== 2)
        throw new Error("Expected a face drawing point for every position");
    for (const { at: [x,y], radius: [rx,ry], across, lift } of spec.pins)
        if (![x,y,rx,ry,across,lift].every(Number.isFinite) || rx <= 0 || ry <= 0)
            throw new Error("Expected finite displacements and positive pin radii");

    function compile(side: number) {
        const offsets: { i: number; dx: number; dy: number }[] = [];
        for (let i = 0; i < p.count; i++) {
            const fade = MathUtils.smoothstep(p.getZ(i) * 1000, back, front) / 1000;
            if (!fade) continue;
            const x = side * uv.getX(i), y = uv.getY(i);
            let dx = 0, dy = 0;
            for (const pin of spec.pins) {
                const r2 = ((x-pin.at[0]) / pin.radius[0]) ** 2 + ((y-pin.at[1]) / pin.radius[1]) ** 2;
                if (r2 >= 1) continue;
                // Compact support, with zero slope at the edge of the ellipse.
                const w = (1-r2) ** 2;
                dx += w * pin.across;
                dy += w * pin.lift;
            }
            if (dx || dy) offsets.push({ i, dx: dx * fade, dy: dy * fade });
        }
        return offsets;
    }
    const left = compile(-1), right = compile(1);
    const edited = surface.clone(), q = edited.attributes.position;
    let previous = NaN;
    return {
        geometryAt(signedYaw: number) {
            if (!Number.isFinite(signedYaw)) throw new Error("Invalid head yaw");
            const yaw = Math.abs(signedYaw);
            if (yaw <= start || yaw >= end) return surface;
            if (previous === signedYaw) return edited;
            const side = Math.sign(signedYaw), angle = MathUtils.degToRad(yaw);
            const strength = MathUtils.smoothstep(yaw, start, full) * (1 - MathUtils.smoothstep(yaw, hold, end));
            const across = side * Math.cos(angle) * strength, forward = -Math.sin(angle) * strength;
            if (Math.sign(previous) !== side && Number.isFinite(previous))
                for (const { i } of previous < 0 ? left : right) q.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i));
            for (const { i, dx, dy } of side < 0 ? left : right)
                q.setXYZ(i, p.getX(i) + across * dx, p.getY(i) + strength * dy, p.getZ(i) + forward * dx);
            previous = signedYaw;
            q.needsUpdate = true;
            edited.boundingBox = edited.boundingSphere = null;
            return edited;
        },
        dispose() { edited.dispose(); },
    };
}
