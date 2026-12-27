import { portableScene, skinTuple } from "./export-safety";
import "./guide-test";
import { PILOT_PROJECTION, eyeProjectionGLSL, lowerContourGLSL } from "../../src/player/face-projection";
import assert from "node:assert/strict";
import { Mesh, Bone, SkinnedMesh } from "three";
import bake from "../../models/pilot";
const { root, animations } = await bake();
// Another character can supply different landmarks and angular intervals.
const alternate = { ...PILOT_PROJECTION, farEye: { ...PILOT_PROJECTION.farEye, insetMm: 7.25 },
    lowerFace: { ...PILOT_PROJECTION.lowerFace, lateralMm: 4.5 } };
assert.notEqual(eyeProjectionGLSL(alternate),eyeProjectionGLSL(PILOT_PROJECTION));
assert.notEqual(lowerContourGLSL(alternate),lowerContourGLSL(PILOT_PROJECTION));
assert.throws(() => eyeProjectionGLSL({ ...PILOT_PROJECTION,
    farEye: { ...PILOT_PROJECTION.farEye, retireBy: 0.20 } }));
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
    assert(o instanceof SkinnedMesh);
    const weights = g.attributes.skinWeight;
    for (let i=0; i<weights.count; i++) {
        assert(Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1)<1e-5);
    }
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
assert.equal(geo.index!.count/3,49_676);
assert.equal(triangles,299_362);
console.log(JSON.stringify({ meshes, triangles, bones, animations: animations.length, faceTriangles: geo.index!.count/3 }));

assert.deepEqual(skinTuple([1, 3, 1, 0], [0.25, 0.5, 0.25, 0], 4),
    { ids: [1, 3, 0, 0], amounts: [0.5, 0.5, 0, 0] });
assert.deepEqual(skinTuple([0, 1, 0, 0], [2, 6, 0, 0], 2).amounts, [0.25, 0.75, 0, 0]);
for (const w of [-1, NaN, Infinity, 0]) assert.throws(() => skinTuple([0,1,0,0], [w,0,0,0], 2));
assert.throws(() => skinTuple([3,0,0,0], [1,0,0,0], 2));

// Convert only at the end, on the disposable bake. The normal export and viewer
// must be able to use the native attributes up to this point.
const scene = portableScene(root, animations, new Map([["Hair", [0.1,0.1,0.1] as const]]));
assert.equal(scene.children.filter(o => o instanceof SkinnedMesh).length, meshes);
for (const part of scene.children) {
    if (!(part instanceof SkinnedMesh)) continue;
    const { color, drawing, skinIndex, skinWeight } = part.geometry.attributes;
    assert.notEqual(color, drawing);
    assert.equal(color.count, drawing.count);
    assert(color.array.every((v: number) => v >= 0 && v <= 1));
    for (let i = 0; i < skinWeight.count; i++) {
        const used = new Set<number>();
        let sum = 0;
        for (let c = 0; c < 4; c++) {
            const j = skinIndex.getComponent(i,c), w = skinWeight.getComponent(i,c);
            if (w === 0) continue;
            assert(w > 0 && !used.has(j) && j < part.skeleton.bones.length);
            used.add(j);
            sum += w;
        }
        assert(Math.abs(sum - 1) < 1e-6);
    }
}
