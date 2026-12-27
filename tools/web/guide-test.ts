import assert from "node:assert/strict";
import { makeTurnGuide } from "../../src/player/turn-guide";
import { BufferGeometry, Float32BufferAttribute } from "three";
import { makeContourGuide } from "../../web/face-shape";

// Synthetic nonuniform keys. The library has no assumed face size or preferred angle.
const keys = [
    { degrees: 21, far: { x: -0.1, width: 0.8 }, near: { height: 1.05 } },
    { degrees: 37, far: { x: -0.2, width: 0.6 }, near: { height: 1.15 } },
    { degrees: 48, far: { x: -0.2, width: 0.62 }, near: { height: 1.15 } },
    { degrees: 80 },
];
const at = makeTurnGuide(keys, 20);
const idle = makeTurnGuide([], 20)(0);
assert.deepEqual(at(37).far, { x: -4, y: 0, width: 0.6, height: 1 });
assert.equal(makeTurnGuide(keys, 40)(37).far.x, -8);
for (const y of [0, 80, 88, 90, -90, 180]) assert.deepEqual(at(y), idle);
const stops = [0, ...keys.map(k => k.degrees), 90];
for (const [i, lo] of stops.slice(0, -1).entries()) {
    const hi = stops[i + 1];
    for (let t = lo; t <= hi; t += 0.125) {
        assert.deepEqual(at(t), at(-t));
        for (const side of ["near", "far"] as const) {
            for (const field of ["width", "height", "x", "y"] as const) {
                const a = at(lo)[side][field], b = at(hi)[side][field];
                const v = at(t)[side][field];
                assert(v >= Math.min(a,b) - 1e-10 && v <= Math.max(a,b) + 1e-10);
            }
        }
    }
}
for (const y of stops) {
    const e = 1e-5;
    const jump = at(y+e).far.width - 2 * at(y).far.width + at(y-e).far.width;
    assert(Math.abs(jump / e) < 1e-6);
}
assert.throws(() => makeTurnGuide(keys, 0));
assert.throws(() => makeTurnGuide([...keys].reverse(), 20));
assert.throws(() => makeTurnGuide([keys[0],keys[0]], 20));
for (const degrees of [0, 90, -2, NaN]) assert.throws(() => makeTurnGuide([{ degrees }], 20));
for (const near of [{width: -1}, {height: 0}, {x: Infinity}, {y: NaN}])
    assert.throws(() => makeTurnGuide([{degrees: 12, near}], 20));
assert.throws(() => at(NaN));


const surface = new BufferGeometry();
surface.setAttribute("position", new Float32BufferAttribute([0.01,0,.04, -.01,0,.04, .01,0,-.01], 3));
surface.setAttribute("uv", new Float32BufferAttribute([10,0, -10,0, 10,0], 2));
const rest = surface.attributes.position.array.slice();
const pin = { at: [10, 0], radius: [10, 10], across: 4, lift: 2 } as const;
const spec = { window: [10,30,60,80], frontDepth: [0, 40], pins: [pin] } as const;
const contour = makeContourGuide(surface, spec);
for (const yaw of [0, 10, -10, 80, -90, 135]) assert.equal(contour.geometryAt(yaw), surface);
for (const yaw of [45, 30, 45, -45, 45, -45]) {
    const out = contour.geometryAt(yaw).attributes.position;
    const moved = yaw > 0 ? 0 : 1;
    const angle = Math.abs(yaw) * Math.PI / 180;
    assert(Math.abs(out.getX(moved) - Math.sign(yaw) * (0.01 + .004 * Math.cos(angle))) < 1e-8);
    assert(Math.abs(out.getZ(moved) - (.04 - .004 * Math.sin(angle))) < 1e-8);
    assert(Math.abs(out.getY(moved) - .002) < 1e-8);
    for (const i of [1 - moved, 2]) {
        assert.deepEqual(out.array.slice(3*i, 3*i+3), rest.slice(3*i, 3*i+3));
    }
    assert.deepEqual(surface.attributes.position.array, rest);
}
assert.throws(() => contour.geometryAt(Infinity));
assert.throws(() => makeContourGuide(surface, {...spec, pins: [{...pin, radius:[0,1]}]}));
assert.throws(() => makeContourGuide(surface, {...spec, window:[0, 20, 50, 100]}));
contour.dispose();
