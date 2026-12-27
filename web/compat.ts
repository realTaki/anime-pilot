import { TextureLoader, Texture, type AnimationClip } from "three";
import clear from "../assets/textures/clear.png";
import coat from "../assets/textures/coat.png";
import legs from "../assets/textures/legs.png";

const sheets = new Map([
    ["clear", clear],
    ["coat", coat],
    ["legs", legs],
]);
const loader = new TextureLoader();
const textures = new Map<string, Texture>();
const pending: Promise<void>[] = [];
export const assets = {
    texture(path: string): Texture {
        const key = path.split("/").pop()?.replace(/\.png$/, "") ?? "";
        const loaded = textures.get(key);
        if (loaded) return loaded;
        const sheet = sheets.get(key);
        if (!sheet) throw new Error("Unknown paint sheet: " + path);
        let tex!: Texture;
        pending.push(new Promise<void>((resolve,reject) => {
            tex = loader.load(sheet, () => resolve(), undefined, reject);
        }));
        textures.set(key, tex);
        return tex;
    },
};
export function readyTextures() { return Promise.all(pending); }
// Release the main thread periodically during the procedural bake.
let lastYield = 0;
export const task = {
    async wait() {
        if (typeof window === "undefined" || performance.now() - lastYield < 50) return;
        await new Promise((resolve) => setTimeout(resolve, 0));
        lastYield = performance.now();
    },
};
export function setAnimationMarkers(clip: AnimationClip & { userData?: object }, markers: unknown) {
    clip.userData = { ...clip.userData, markers };
}
