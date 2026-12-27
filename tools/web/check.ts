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
