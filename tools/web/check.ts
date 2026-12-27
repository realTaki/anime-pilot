import assert from "node:assert/strict";
import { Mesh, Bone, type BufferGeometry } from "three";
import { buildPilot } from "../../models/pilot";
import { depthOffset } from "../../models/facial-planes";
let ref!: BufferGeometry;
const { root, animations } = await buildPilot((g) => {
    ref = g;
});
let triangles = 0,
    bones = 0,
    meshes = 0;
root.traverse((o) => {
    if (o instanceof Bone) bones++;
    if (!(o instanceof Mesh)) return;
    meshes++;
    const g = o.geometry,
        n = g.attributes.position.count;
    for (const [name, a] of Object.entries(g.attributes)) {
        assert.equal(a.count, n, o.name + " " + name + " count");
        assert(a.array.every(Number.isFinite), o.name + " " + name + " finite");
    }
    assert(g.index.array.every((n0: number) => Number.isInteger(n0) && n0 >= 0 && n0 < n));
    triangles += g.index.count / 3;
});
assert.equal(bones, 158);
assert.equal(meshes, 6);
assert.equal(new Set(animations.map((c) => c.name)).size, 29);
for (const c of animations) {
    assert(c.validate(), c.name);
    assert(c.duration > 0);
}
const geo = (root.getObjectByName("Face") as Mesh).geometry;
assert.deepEqual(geo.index.array, ref.index!.array);
for (const k of ["uv", "skinIndex", "skinWeight"]) assert.deepEqual(geo.attributes[k].array, ref.attributes[k].array);
let changed = 0,
    maxDelta = 0;
const original = ref.attributes.position.array,
    next = geo.attributes.position.array;
for (let i = 0; i < original.length; i += 3) {
    assert.equal(next[i], original[i]);
    assert.equal(next[i + 1], original[i + 1]);
    const delta = 1000 * Math.abs(next[i + 2] - original[i + 2]);
    if (delta > 0.01) changed++;
    if (Math.abs(original[i]) < 0.002 || original[i + 2] < 0.006) assert.equal(delta, 0);
    maxDelta = Math.max(delta, maxDelta);
}
assert(changed > 500 && maxDelta > 6 && maxDelta < 24);
for (let x = 0; x <= 70; x += 2)
    for (let y = 1400; y < 1550; y += 3)
        for (let z = 0; z <= 100; z += 3) {
            const d = depthOffset(x, y, z);
            assert.equal(d, depthOffset(-x, y, z));
            // A depth warp may not fold the front skin back on itself.
            assert(1 + (depthOffset(x, y, z + 0.05) - depthOffset(x, y, z - 0.05)) / 0.1 > 0.01);
        }
console.log(
    JSON.stringify({
        meshes,
        triangles,
        bones,
        animations: animations.length,
        faceTriangles: geo.index.count / 3,
        changedFaceVertices: changed,
        maxDepthChangeMm: maxDelta,
    }),
);
