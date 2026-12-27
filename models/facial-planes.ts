// Corrections to the traced head, in drawing millimetres (+Z is forward).
// The front width, sagittal profile and ear attachment are boundary conditions.
// These are authored intermediate depths, not inferred anatomy measurements.
import type { Stamp } from "./sculpt";
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
function fade(a: number, b: number, x: number) {
    const t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
}
const sq = (a: number) => a * a;
function hill(x: number, y: number, cx: number, cy: number, w: number, h: number) {
    const r = sq((x - cx) / w) + sq((y - cy) / h);
    const t = Math.max(0, 1 - r);
    return t * t * t;
}
export function depthOffset(x: number, y: number, z: number) {
    const a = Math.abs(x);
    // Pin mouth/nose/chin centreline and roll continuously into the unchanged side/back.
    const mask = fade(2, 16, a) * fade(6, 48, z) * fade(1405, 1420, y) * fade(1540, 1512, y);
    if (!mask) return 0;
    // Away from the muzzle, the front mask transitions to a flatter, receding side plane.
    const side = -(10.6 - 4.3 * hill(a, y, 44, 1490, 52, 32)) * fade(9, 62, a);
    // Build an actual shallow corneal/lid dome, nestled inside a wider socket.
    // 36.8,1489.2 is the painted iris centre; corner tilt follows the upper/lower lid drawing.
    const ex = (a - 39) / 18.3,
        ey = (y - 1487.9 - 2.0 * ex) / 10.9;
    const lens = Math.sqrt(ex * ex + ey * ey);
    const orbit = -3.4 * hill(a, y, 38, 1490, 38, 24);
    const dome = 2.8 * (1 - fade(0.64, 1.16, lens)) + 1.5 * Math.max(0, 1 - lens * lens);
    const eyelid = 1.2 * Math.exp(-sq((lens - 1.02) / 0.24)) * fade(-0.32, 0.28, ey);
    const brow = 1.7 * hill(a, y, 35, 1507, 38, 17);
    // The zygomatic crest rises gently toward the ear; the mandible drops away beneath it.
    const cheek = 3.2 * hill(a, y - 0.16 * (a - 36), 40, 1469, 36, 27);
    const underCheek = -3.1 * hill(a, y - 0.22 * (a - 36), 40, 1443, 38, 28);
    const muzzle = 1.4 * hill(a, y, 14, 1436, 24, 16);
    const lip = 1.3 * hill(a, y, 9, 1431.8, 13, 4) - 1.1 * hill(a, y, 10, 1434.8, 14, 3);
    const chin = -2.5 * hill(a, y, 24, 1424, 26, 18);
    return mask * (side + orbit + dome + eyelid + brow + cheek + underCheek + muzzle + lip + chin);
}
// Transform the ORIGINAL mesh. Index order, UV projection, skeleton and welds do not change.
// For F=(x,y,z+d), transport normals with inverse-transpose J(F), not the old radial field.
export function sculptFacialPlanes(s: Stamp): void {
    const h = 0.08;
    for (let i = 0; i < s.position.length; i += 3) {
        const x = s.position[i] * 1000,
            y = s.position[i + 1] * 1000,
            z = s.position[i + 2] * 1000;
        const d = depthOffset(x, y, z);
        if (!d) continue;
        const dx = (depthOffset(x + h, y, z) - depthOffset(x - h, y, z)) / (2 * h);
        const dy = (depthOffset(x, y + h, z) - depthOffset(x, y - h, z)) / (2 * h);
        const dz = (depthOffset(x, y, z + h) - depthOffset(x, y, z - h)) / (2 * h);
        const nz = s.normal[i + 2] / (1 + dz),
            nx = s.normal[i] - dx * nz,
            ny = s.normal[i + 1] - dy * nz;
        const length = Math.hypot(nx, ny, nz) || 1;
        s.position[i + 2] += d * 0.001;
        s.normal[i] = nx / length;
        s.normal[i + 1] = ny / length;
        s.normal[i + 2] = nz / length;
    }
}
