import { writeFile } from "node:fs/promises";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import bake from "../../models/pilot";

// GLTFExporter uses the browser FileReader API for binary GLB assembly.
class BlobReader {
    result: ArrayBuffer | string | null = null;
    onloadend?: () => void;
    onerror?: (e: unknown) => void;
    readAsArrayBuffer(blob: Blob) {
        blob.arrayBuffer().then(
            (data) => {
                this.result = data;
                this.onloadend?.();
            },
            (e) => this.onerror?.(e),
        );
    }
    readAsDataURL(blob: Blob) {
        blob.arrayBuffer().then(
            (data) => {
                this.result = `data:${blob.type};base64,${Buffer.from(data).toString("base64")}`;
                this.onloadend?.();
            },
            (e) => this.onerror?.(e),
        );
    }
}
Object.defineProperty(globalThis, "FileReader", { value: BlobReader, configurable: true });
const { root, animations } = await bake();
root.updateMatrixWorld(true);
const glb = await new GLTFExporter().parseAsync(root, { binary: true, animations });
const data = Buffer.from(glb as ArrayBuffer);
if (data.toString("ascii", 0, 4) !== "glTF" || data.readUInt32LE(8) !== data.length) throw Error("Invalid GLB");
await writeFile("dist/anime-pilot.glb", data);
console.log(`dist/anime-pilot.glb: ${data.length} bytes. Geometry, skin and clips; live ink is in the HTML viewer.`);
