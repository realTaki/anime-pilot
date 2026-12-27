import { portableScene } from "./export-safety";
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
const portable = process.argv.includes("--portable");
// Hair RGB stores strand coordinates. Use the pilot's flat navy from paint/hair.ts.
const model = portable ? portableScene(root, animations, new Map([["Hair", [0.0385, 0.049, 0.118] as const]])) : root;
const glb = await new GLTFExporter().parseAsync(model, { binary: true, animations });
const data = Buffer.from(glb as ArrayBuffer);
if (data.toString("ascii", 0, 4) !== "glTF" || data.readUInt32LE(8) !== data.length) throw Error("Invalid GLB");
const path = portable ? "dist/anime-pilot-portable.glb" : "dist/anime-pilot.glb";
await writeFile(path, data);
console.log(`${path}: ${data.length} bytes. Geometry, skin and clips; live ink is in the HTML viewer.`);
