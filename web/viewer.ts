import { makeContourGuide, type ContourGuide } from "./face-shape";
import * as T from "three";
import { makeTurnGuide, type TurnKey } from "../src/player/turn-guide";
import { readyTextures } from "./compat";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import bake from "../models/pilot";
import { paintPilot } from "../src/player/look";
import { Knees } from "../src/player/knees";
import { Springs } from "../src/player/springs";
import { updateToon } from "../src/player/toon";
import { KEY } from "../src/world/light";

type Variant = "classic" | "refined";
type Style = "ink" | "sculpt";
const el = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
async function start() {
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(innerWidth, innerHeight);
    el("view").append(renderer.domElement);
    const scene = new T.Scene();
    scene.background = new T.Color(0xd5d7df);
    const key = new T.DirectionalLight(0xfff8f2, 2.2);
    key.position.copy(KEY).multiplyScalar(6);
    scene.add(key, new T.HemisphereLight(0xf5f5ff, 0x807c8b, 1.2));
    const camera = new T.PerspectiveCamera(28, innerWidth / innerHeight, 0.01, 100);
    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.enableDamping = false;
    orbit.minDistance = 0.23;
    orbit.maxDistance = 8;
    const { root, animations } = await bake();
    scene.add(root);
    root.updateMatrixWorld(true);
    const painted = paintPilot(root);
    let guide: ReturnType<typeof makeTurnGuide> | null = null;
    const mesh = root.getObjectByName("Face") as T.SkinnedMesh,
        outline = root.getObjectByName("Face outline") as T.Mesh;
    const surface = mesh.geometry;
    let contour: ReturnType<typeof makeContourGuide> | null = null;
    const inkSkin = mesh.material;
    // Recompute actual geometric normals, without the authored anime lighting normals.
    const form = surface.clone();
    form.computeVertexNormals();
    const porcelain = new T.MeshStandardMaterial({ color: 0xe4d9d1, roughness: 0.84 });
    const keySculpt = new T.DirectionalLight(0xfff3dd, 2.1);
    keySculpt.position.set(-3, 4, 3);
    scene.add(keySculpt);
    let variant: Variant = "refined",
        style: Style = "ink",
        wide = false;
    const initialHead = new T.Box3().setFromObject(mesh, true).getCenter(new T.Vector3());
    const targets = [initialHead, new T.Vector3(0, 0.89, 0)];
    const mixer = new T.AnimationMixer(root);
    const knees = new Knees(root);
    const bone = (n: string) => {
        const b = root.getObjectByName(n);
        if (!b) throw Error("Missing joint: " + n);
        return b;
    };
    const chains = (prefix: string) => {
        const out: string[] = [];
        root.traverse((o) => {
            if (o instanceof T.Bone && o.name.startsWith(prefix) && o.name.endsWith("_0"))
                out.push(o.name.slice(0, -2));
        });
        return out;
    };
    const limb = (a: string, b: string, r: number, tip: number) => ({ a: bone(a), b: bone(b), r, tip });
    const locks = ["hair7", "hair8"];
    const springs = new Springs(
        root,
        [
            {
                chains: chains("coat"),
                stiff: 15,
                loose: 9,
                damping: 0.5,
                air: 1.15,
                inertia: 0.29,
                weight: 5,
                limit: 0.19,
                clear: 0.026,
                open: true,
                inside: [
                    limb("thigh_l", "calf_l", 0.08, 0.062),
                    limb("thigh_r", "calf_r", 0.08, 0.062),
                    limb("calf_l", "foot_l", 0.066, 0.059),
                    limb("calf_r", "foot_r", 0.066, 0.059),
                ],
            },
            {
                chains: chains("hair").filter((n) => !locks.includes(n)),
                stiff: 17,
                loose: 9,
                damping: 0.6,
                air: 1.35,
                inertia: 0.32,
                weight: 18,
                limit: 0.26,
                guide: { depth: [-0.142, -0.196, -0.176, -0.148] },
            },
            {
                chains: locks,
                stiff: 25,
                loose: 15,
                damping: 0.68,
                air: 0.78,
                inertia: 0.15,
                weight: 6,
                limit: 0.19,
                lies: {
                    on: bone("Torso") as T.Mesh,
                    hold: [0.15, 0.7, 1, 1],
                    loose: [0.014, 0.008, 0.006, 0.006],
                    aside: [0.03, 0.022, 0.018, 0.018],
                },
            },
        ],
        bone("spine_03"),
    );
    const pelvis = bone("pelvis"),
        motion = el<HTMLSelectElement>("motion");
    for (const c of animations) motion.add(new Option(c.name, c.name));
    const rest = new Map<T.Object3D, [T.Vector3, T.Quaternion, T.Vector3]>();
    root.traverse((o) => {
        if (o instanceof T.Bone) rest.set(o, [o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
    });
    motion.onchange = () => {
        mixer.stopAllAction();
        for (const [o, [p, q, s]] of rest) {
            o.position.copy(p);
            o.quaternion.copy(q);
            o.scale.copy(s);
        }
        if (motion.value) {
            const clip = animations.find((c) => c.name === motion.value);
            if (clip) mixer.clipAction(clip).play();
        }
        root.updateMatrixWorld(true);
        draw(0);
    };
    function apply(v: Variant, mode: Style) {
        variant = v;
        style = mode;
        const ink = mode === "ink";
        for (const o of root.children) if (o instanceof T.Mesh) o.visible = ink || o === mesh;
        keySculpt.visible = !ink;
        key.intensity = ink ? 2.2 : 0.35;
        (inkSkin as T.ShaderMaterial).uniforms.uFaceProjection.value = v === "refined" ? 1 : 0;
        mesh.geometry = ink ? surface : form;
        mesh.material = ink ? inkSkin : porcelain;
        outline.geometry = surface;
        el<HTMLSelectElement>("style").value = mode;
        for (const name of ["classic", "refined"]) el(name).setAttribute("aria-pressed", String(name === v));
    }
    function preset(yaw: number, full = wide) {
        wide = full;
        const r = T.MathUtils.degToRad(yaw);
        const d = (wide ? 4.45 : 0.69) / Math.min(1, camera.aspect);
        orbit.target.copy(targets[wide ? 1 : 0]);
        camera.position.copy(orbit.target).add(new T.Vector3(d * Math.sin(r), 0, d * Math.cos(r)));
        orbit.update();
        el("frame").textContent = wide ? "Face study" : "Full body";
    }
    let elapsed = 0,
        previous = performance.now(),
        dirty = true;
    function draw(dt: number) {
        if (motion.value) {
            elapsed += dt;
            mixer.update(dt);
            root.updateMatrixWorld(true);
            knees.update();
            springs.update(pelvis.getWorldPosition(new T.Vector3()), new T.Vector3(), 0, elapsed, dt);
        }
        root.updateMatrixWorld(true);
        painted.face.update(camera, motion.value ? dt : 0);
        if (style === "ink") {
            const yaw = Math.sign(painted.face.uniforms.uSlant.value.x) * painted.face.yawDegrees;
            mesh.geometry = outline.geometry = contour && variant === "refined" ? contour.geometryAt(yaw) : surface;
        }
        if (guide) {
            const { near, far } = guide(painted.face.yawDegrees);
            painted.face.nearDrawing.value.set(near.x, near.y, near.width, near.height);
            painted.face.farDrawing.value.set(far.x, far.y, far.width, far.height);
        }
        updateToon(camera);
        renderer.render(scene, camera);
        dirty = false;
    }
    orbit.addEventListener("change", () => {
        dirty = true;
    });
    const refresh = () => {
        apply(variant, style);
        draw(0);
    };
    for (const name of ["classic", "refined"] as const)
        el(name).onclick = () => {
            variant = name;
            refresh();
        };
    el<HTMLSelectElement>("style").onchange = (e) => {
        style = (e.target as HTMLSelectElement).value as Style;
        refresh();
    };
    const yaw = el<HTMLSelectElement>("yaw");
    yaw.onchange = () => {
        preset(parseFloat(yaw.value));
        draw(0);
    };
    el("frame").onclick = () => {
        preset(T.MathUtils.radToDeg(orbit.getAzimuthalAngle()), !wide);
        draw(0);
    };
    onresize = () => {
        renderer.setSize(innerWidth, innerHeight);
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        dirty = true;
    };
    await readyTextures();
    apply("refined", "ink");
    preset(45);
    draw(0);
    const tick = (now: number) => {
        const dt = Math.min(0.05, (now - previous) / 1000);
        previous = now;
        if (dirty || motion.value) draw(dt);
        requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    el("loading").remove();
    el("status").textContent = "Drag to orbit · scroll to zoom";
    // Deterministic test/inspection entry: rest pose and fixed lens for both versions.
    Object.assign(window, {
        pilotStudy: {
            setContourGuide(spec: ContourGuide | null) {
                const next = spec ? makeContourGuide(surface, spec) : null;
                contour?.dispose();
                contour = next;
                if (style === "ink") mesh.geometry = outline.geometry = surface;
                dirty = true;
            },
            setTurnGuide(keys: TurnKey[], eyeWidthMm: number) {
                guide = keys.length ? makeTurnGuide(keys, eyeWidthMm) : null;
                painted.face.nearDrawing.value.set(0, 0, 1, 1);
                painted.face.farDrawing.value.set(0, 0, 1, 1);
                dirty = true;
            },
            capture(yaw: number, v: Variant, mode: Style, full = false, withInk = true) {
                if (motion.value) throw Error("Select the rest pose before a comparison");
                apply(v, mode);
                preset(yaw, full);
                outline.visible = mode === "ink" && withInk;
                draw(0);
                return renderer.domElement.toDataURL("image/png");
            },
            outline(visible:boolean) { outline.visible=visible; draw(0); },
            stats: {
                bones: rest.size,
                clips: animations.length,
                center: initialHead.toArray(),
                meshes: painted.meshes.length,
            },
        },
    });
}
start().catch((e) => {
    console.error(e);
    el("loading").textContent = String(e);
    el("status").textContent = "Unable to start WebGL2";
});
