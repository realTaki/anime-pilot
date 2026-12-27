import { type BufferGeometry, Matrix4, MeshStandardMaterial, Skeleton, SkinnedMesh } from "three";
import { task } from "clay";
import * as s from "clay/modeling";
import { skeleton } from "./bones";
import { buildCoat, coatChains } from "./coat";
import { figureOf } from "./figure";
import { buildHair, hairChains } from "./hair";
import { buildHead, shadeFace } from "./head";
import { buildPistol } from "./holster";
import { buildLegs } from "./legs";
import { pilotClips } from "./moves";
import { HEAD, buildRig, kneeChains } from "./rig";
import { Sculpt } from "./sculpt";
import { shadeIn } from "./shade";
import { buildTorso } from "./torso";

/** The parts to build. Leave some out for a quick bake while working on one. */
const PARTS = ["torso", "legs", "coat", "head", "hair"];

/** The pilot: her bones, the parts that hang on them, and her clips. */
export default async function bake(): Promise<s.ModelWithAnimations> {
    return buildPilot();
}

/** The viewer may also request the unmodified head for an instant, same-pose A/B. Clay uses the refined head only. */
export async function buildPilot(onClassicFace?: (geometry: BufferGeometry) => void): Promise<s.ModelWithAnimations> {
    s.units("m");
    const { root, bones } = skeleton();
    const rig = buildRig(root, bones, [...coatChains(), ...hairChains(), ...kneeChains()]), fig = figureOf(rig);
    const torso = new Sculpt(rig.segments), legs = new Sculpt(rig.segments), coat = new Sculpt(rig.segments), face = new Sculpt(rig.segments), hair = new Sculpt(rig.segments), pistol = new Sculpt(rig.segments);
    if (PARTS.includes("torso")) { await buildTorso(rig, fig, torso); }
    if (PARTS.includes("legs")) { await buildLegs(rig, fig, legs); await buildPistol(rig, fig, pistol); }
    if (PARTS.includes("coat")) { await buildCoat(rig, fig, coat); }
    if (PARTS.includes("head")) { await buildHead(rig, face); }
    if (PARTS.includes("hair")) { await buildHair(rig, hair); }
    if (PARTS.includes("head") && PARTS.includes("hair")) { await shadeFace(face, hair); }
    if (onClassicFace) {
        const classic = new Sculpt(rig.segments);
        await buildHead(rig, classic, false);
        await shadeFace(classic, hair);
        onClassicFace(classic.geometry(true));
    }
    // Her face stays clear: shade on it reads as dirt.
    await shadeIn([{ sculpt: coat, power: 1 }, { sculpt: legs, power: 0.8 }, { sculpt: torso, power: 0.8 }], [{ sculpt: coat, power: 1 }, { sculpt: torso, power: 1 }, { sculpt: legs, power: 1 }, { sculpt: hair, power: 0.6 }]);

    const joints = new Skeleton(rig.joints, rig.inverses), parts: [string, Sculpt][] = [["Torso", torso], ["Legs", legs], ["Coat", coat], ["Face", face], ["Hair", hair], ["Pistol", pistol]];
    for (const [name, sculpt] of parts) {
        if (sculpt.triangles === 0) { continue; }
        const material = new MeshStandardMaterial({ vertexColors: true });
        material.name = name;
        const mesh = new SkinnedMesh(sculpt.geometry(true), material);
        mesh.name = name;
        root.add(mesh);
        mesh.bind(joints, new Matrix4());
        console.log(name, sculpt.triangles);
        await task.wait();
    }
    rig.bones.get("Head")!.scale.setScalar(HEAD);
    root.name = "Pilot";
    return { root, animations: await pilotClips(rig) };
}
