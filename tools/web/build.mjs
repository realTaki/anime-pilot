import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const out = join(repo, "dist");
await mkdir(out, { recursive: true });
const plugins = [
    {
        name: "standalone-host",
        setup(ctx) {
            for (const [filter, file] of [
                [/^clay$/, "compat.ts"],
                [/^clay\/modeling$/, "modeling.ts"],
                [/^\.\/shader-host$/, "shader-host.ts"],
            ])
                ctx.onResolve({ filter }, () => ({ path: join(repo, "web", file) }));
        },
    },
];
const opts = {
    absWorkingDir: repo,
    bundle: true,
    plugins,
    loader: { ".png": "dataurl" },
    tsconfigRaw: { compilerOptions: { target: "ES2022" } },
    logLevel: "warning",
};
const cli = process.argv[2];
if (cli === "--export" || cli === "--portable" || cli === "--test") {
    const entry = cli === "--test" ? "check" : "export",
        js = join(out, entry + ".mjs");
    await build({
        ...opts,
        entryPoints: [`tools/web/${entry}.ts`],
        outfile: js,
        platform: "node",
        target: "node20",
        format: "esm",
    });
    const task = spawnSync(process.execPath, [js, cli], { stdio: "inherit", cwd: repo });
    process.exitCode = task.status ?? 1;
} else {
    const result = await build({
        ...opts,
        entryPoints: ["web/viewer.ts"],
        format: "iife",
        target: "es2020",
        minify: true,
        legalComments: "inline",
        write: false,
    });
    const html = await readFile(join(repo, "web/index.html"), "utf8");
    const licenses = await Promise.all(
        [
            "LICENSE",
            "node_modules/three/LICENSE",
            "node_modules/three-bvh-csg/LICENSE",
            "node_modules/three-mesh-bvh/LICENSE",
        ].map(async (path) => path + "\n" + (await readFile(join(repo, path), "utf8"))),
    );
    await writeFile(
        join(out, "anime-pilot.html"),
        html
            .replace(
                "<!-- licenses -->",
                () => "<pre>" + licenses.join("\n\n").replaceAll("&", "&amp;").replaceAll("<", "&lt;") + "</pre>",
            )
            .replace(
                "<!-- bundle -->",
                () => "<script>" + result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script") + "</script>",
            ),
    );
    console.log("Open dist/anime-pilot.html directly. No server or external requests.");
}
