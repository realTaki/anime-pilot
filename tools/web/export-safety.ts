import { Matrix4, Scene, SkinnedMesh, type Group, type AnimationClip } from "three";

/** Merge repeated influences before normalizing. Returns zero-padded four-tuples. */
export function skinTuple(indices: number[], weights: number[], jointCount: number) {
    if (weights.length !== 4 || indices.length !== 4) throw new Error("Expected four influences");
    const joints = new Map<number, number>();
    for (let k = 0; k < 4; k++) {
        const w = weights[k], j = indices[k];
        if (!Number.isFinite(w) || w < 0) throw new Error("Invalid skin weight");
        if (w === 0) continue;
        if (!Number.isInteger(j) || j < 0 || j >= jointCount) throw new Error("Invalid skin joint");
        joints.set(j, (joints.get(j) ?? 0) + w);
    }
    let total = 0;
    for (const weight of joints.values()) total += weight;
    if (!Number.isFinite(total) || !total) throw new Error("No valid skin weights");
    const ids = [0,0,0,0], amounts = [0,0,0,0];
    let i = 0;
    for (const [id, weight] of joints) {
        ids[i] = id;
        amounts[i++] = weight / total;
    }
    return { ids, amounts };
}

type RGB = readonly [number, number, number];

/** Consumes a dedicated fresh bake, never the live viewer. Only the flat, unanimated
 * identity container used by this exporter can be lifted without rebinding joints.
 * Preserve the shader's packed colours in _DRAWING and output opaque RGB for viewers.
 */
export function portableScene(root: Group, clips: AnimationClip[], albedo: ReadonlyMap<string, RGB>) {
    root.updateMatrixWorld(true);
    if (root.parent || !root.matrix.equals(new Matrix4()) ||
        clips.some(clip => clip.tracks.some(t => t.name.startsWith(root.name + ".") ||
            t.name.startsWith(root.uuid + ".") || t.name.startsWith("."))))
        throw new Error("Cannot flatten a transformed or animated character root");
    const scene = new Scene();
    scene.add(root);
    for (const part of [...root.children]) {
        if (!(part instanceof SkinnedMesh)) continue;
        const g = part.geometry;
        const { skinIndex: j, skinWeight: w, color } = g.attributes;
        if (!j || !w || !color || j.itemSize !== 4 || w.itemSize !== 4 || color.itemSize !== 4 ||
            j.count !== w.count || j.count !== color.count || g.hasAttribute("drawing"))
            throw new Error("Expected unconverted RGBA and four joint influences per vertex");
        const rgb = color.clone(), tint = albedo.get(part.name);
        for (let i = 0; i < w.count; i++) {
            const { ids, amounts } = skinTuple(
                [j.getX(i), j.getY(i), j.getZ(i), j.getW(i)],
                [w.getX(i), w.getY(i), w.getZ(i), w.getW(i)], part.skeleton.bones.length);
            j.setXYZW(i, ids[0], ids[1], ids[2], ids[3]);
            w.setXYZW(i, amounts[0], amounts[1], amounts[2], amounts[3]);
            const c = tint ?? [color.getX(i), color.getY(i), color.getZ(i)];
            if (!c.every(v => Number.isFinite(v) && v >= 0 && v <= 1))
                throw new Error("Supply a portable colour for " + part.name);
            rgb.setXYZW(i, c[0], c[1], c[2], 1);
        }
        g.setAttribute("drawing", color);
        g.setAttribute("color", rgb);
        scene.add(part);
    }
    scene.updateMatrixWorld(true);
    return scene;
}
