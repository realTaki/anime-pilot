/** Standalone implementation of the Clay modeling subset used by this character.
 * Input is Z-up CAD; stamped Three geometry is Y-up. See docs/standalone.md for fidelity limits.
 */
import * as T from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { Brush, Evaluator, INTERSECTION, SUBTRACTION } from "three-bvh-csg";
export type Part = { name: string; mesh: T.Mesh };
export class Profile {
    constructor(public shapes: T.Shape[]) {}
}
export type ModelWithAnimations = { root: T.Object3D; animations: T.AnimationClip[] };
const YUP = new T.Matrix4().makeRotationX(-Math.PI / 2),
    INV = YUP.clone().invert();
let resolution = 20;
export const units = (unit: string) => {
    if (unit !== "m") throw Error("Expected metre units");
};
export function detail(n: number, fn?: () => any) {
    let old = resolution;
    resolution = Math.max(12, n * 3);
    if (fn) {
        try {
            return fn();
        } finally {
            resolution = old;
        }
    }
}
export function remove(p: Part) {
    p.mesh.geometry.dispose();
}
function part(name: string, g: T.BufferGeometry): Part {
    g.applyMatrix4(YUP);
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    if (!g.getAttribute("uv"))
        g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2));
    return { name, mesh: new T.Mesh(g) };
}
export class Path {
    constructor(
        public points: T.Vector3[],
        public closed = false,
    ) {}
}
function shape(points: T.Vector2[]) {
    const s = new T.Shape(points);
    s.closePath();
    return s;
}
export function poly(points: T.Vector2[], _round = 0): Profile {
    return new Profile([shape(points)]);
}
export function rect(w: number, h: number, r = 0): Profile {
    if (!r)
        return poly([
            new T.Vector2(-w / 2, -h / 2),
            new T.Vector2(w / 2, -h / 2),
            new T.Vector2(w / 2, h / 2),
            new T.Vector2(-w / 2, h / 2),
        ]);
    r = Math.min(r, w / 2, h / 2);
    const pts: T.Vector2[] = [];
    for (let k = 0; k < 4; k++) {
        let a = (k * Math.PI) / 2,
            cx = (k === 0 || k === 3 ? 1 : -1) * (w / 2 - r),
            cy = (k < 2 ? 1 : -1) * (h / 2 - r);
        for (let i = 0; i <= 4; i++) {
            let t = a + (i * Math.PI) / 8;
            pts.push(new T.Vector2(cx + r * Math.cos(t), cy + r * Math.sin(t)));
        }
    }
    return poly(pts);
}
export function ellipse(w: number, h: number) {
    return poly(
        Array.from(
            { length: resolution },
            (_, i) =>
                new T.Vector2(
                    (w / 2) * Math.cos((i * 2 * Math.PI) / resolution),
                    (h / 2) * Math.sin((i * 2 * Math.PI) / resolution),
                ),
        ),
    );
}
export const circle = (d: number) => ellipse(d, d);
export function spline(p: T.Vector3[], closed = false) {
    if (closed) {
        const c = new T.CatmullRomCurve3(p, true);
        return poly(c.getPoints(Math.max(p.length * 3, resolution)).map((v) => new T.Vector2(v.x, v.y)));
    }
    return new Path(p);
}
export function atProfile(p: Profile, { x = 0, y = 0, rz = 0 }: any) {
    const angle = (rz * Math.PI) / 180;
    return {
        shapes: p.shapes.map((q) => {
            const tr = (v: T.Vector2) =>
                new T.Vector2(
                    v.x * Math.cos(angle) - v.y * Math.sin(angle) + x,
                    v.x * Math.sin(angle) + v.y * Math.cos(angle) + y,
                );
            const a = shape(q.getPoints().map(tr));
            a.holes = q.holes.map((h) => new T.Path(h.getPoints().map(tr)));
            return a;
        }),
    };
}
export function offset(p: Profile, d: number) {
    return {
        shapes: p.shapes.map((q) => {
            let pts = q.getPoints(),
                c = pts.reduce((s, v) => s.add(v), new T.Vector2()).multiplyScalar(1 / pts.length);
            return shape(pts.map((v) => v.clone().addScaledVector(v.clone().sub(c).normalize(), d)));
        }),
    };
}
export function addProfiles(...p: Profile[]) {
    return { shapes: p.flatMap((q) => q.shapes) };
}
export function subtractProfiles(a: Profile, b: Profile) {
    return {
        shapes: a.shapes.map((q) => {
            let c = shape(q.getPoints());
            c.holes = [...q.holes, ...b.shapes.map((s) => new T.Path(s.getPoints()))];
            return c;
        }),
    };
}
export function extrude(name: string, p: Profile, h: number, opts: any = {}): Part {
    const g = new T.ExtrudeGeometry(p.shapes, { depth: Math.abs(h), bevelEnabled: false, curveSegments: resolution });
    if (opts.both) g.translate(0, 0, -h / 2);
    if (h < 0) g.scale(1, 1, -1);
    return part(name, g);
}
export function box(name: string, w: number, d: number, h: number) {
    let g = new T.BoxGeometry(w, d, h);
    g.translate(0, 0, h / 2);
    return part(name, g);
}
export function cylinder(name: string, d: number, h: number) {
    let g = new T.CylinderGeometry(d / 2, d / 2, h, resolution);
    g.rotateX(Math.PI / 2).translate(0, 0, h / 2);
    return part(name, g);
}
export function tube(name: string, outer: number, inner: number, h: number) {
    return extrude(name, subtractProfiles(circle(outer), circle(inner)), h);
}
export function torus(name: string, d: number, t: number) {
    return part(name, new T.TorusGeometry(Math.max(0.0001, (d - t) / 2), t / 2, 10, resolution));
}
export function at(p: Part, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0 }: any) {
    let m = new T.Matrix4()
        .makeRotationFromEuler(new T.Euler((rx * Math.PI) / 180, (ry * Math.PI) / 180, (rz * Math.PI) / 180, "XYZ"))
        .setPosition(x, y, z);
    p.mesh.geometry.applyMatrix4(YUP.clone().multiply(m).multiply(INV));
    return p;
}
export function hull(name: string, p: T.Vector3[]) {
    return part(name, new ConvexGeometry(p));
}
export function revolve(name: string, p: T.Vector2[]) {
    const g = new T.LatheGeometry(p, resolution);
    g.rotateX(Math.PI / 2);
    return part(name, g);
}
export const station = (y: number, w: number, d: number, x = 0, z = 0, power = 2) => ({ y, w, d, x, z, power });
function grid(name: string, rows: T.Vector3[][]) {
    let positions: number[] = [],
        uv: number[] = [],
        ind: number[] = [];
    const n = rows[0].length;
    rows.forEach((row, i) =>
        row.forEach((p, j) => {
            positions.push(p.x, p.y, p.z);
            uv.push(j / (n - 1), i / (rows.length - 1));
            if (i && j) {
                let a = (i - 1) * n + j - 1,
                    b = a + 1,
                    c = a + n,
                    d = c + 1;
                ind.push(a, b, c, b, d, c);
            }
        }),
    );
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ind);
    g.computeVertexNormals();
    return part(name, g);
}
export function loft(name: string, stations: any[]) {
    let rows = stations.map((r) =>
        Array.from({ length: resolution + 1 }, (_, j) => {
            let a = (j * 2 * Math.PI) / resolution,
                co = Math.cos(a),
                si = Math.sin(a),
                k = 2 / r.power;
            return new T.Vector3(
                r.x + (r.w / 2) * Math.sign(co) * Math.pow(Math.abs(co), k),
                r.z + (r.d / 2) * Math.sign(si) * Math.pow(Math.abs(si), k),
                r.y,
            );
        }),
    );
    return grid(name, rows);
}
export function sweep(name: string, profile: Profile, path: Path, opts: any = {}) {
    const curve = new T.CatmullRomCurve3(path.points, path.closed),
        seg = Math.max(10, path.points.length * 5),
        frames = curve.computeFrenetFrames(seg, path.closed),
        pts = profile.shapes[0].getPoints();
    if (!pts[0].equals(pts.at(-1)!)) pts.push(pts[0]);
    const rows = Array.from({ length: seg + 1 }, (_, i) => {
        let t = i / seg,
            c = curve.getPointAt(t),
            k = 1 + (Number(opts.scale ?? 1) - 1) * t;
        return pts.map((p) =>
            c
                .clone()
                .addScaledVector(frames.normals[i], p.x * k)
                .addScaledVector(frames.binormals[i], p.y * k),
        );
    });
    return grid(name, rows);
}
export function wire(name: string, path: Path, opts: any = {}) {
    return sweep(name, circle(opts.diameter ?? 0.003), path);
}
export function body(name: string, plan: T.Vector2[], top: T.Vector2[], low: T.Vector2[], _p: number) {
    const n = 20;
    let rows = plan.map((v, i) =>
        Array.from({ length: n + 1 }, (_, j) => {
            let a = (j * 2 * Math.PI) / n;
            return new T.Vector3(
                Math.sin(a) * v.y,
                v.x,
                (top[i].y + low[i].y) / 2 + ((top[i].y - low[i].y) / 2) * Math.cos(a),
            );
        }),
    );
    return grid(name, rows);
}
const ev = new Evaluator();
ev.attributes = ["position", "normal", "uv"];
ev.useGroups = false;
function boolean(a: Part, b: Part, op: any) {
    try {
        let A = new Brush(a.mesh.geometry),
            B = new Brush(b.mesh.geometry);
        A.updateMatrixWorld();
        B.updateMatrixWorld();
        let out = ev.evaluate(A, B, op);
        a.mesh.geometry = out.geometry;
        return a;
    } catch (e) {
        throw new Error("Boolean on " + a.name + " failed", { cause: e });
    }
}
export const intersect = (a: Part, b: Part) => boolean(a, b, INTERSECTION);
export function cut(a: Part, ...bs: Part[]) {
    for (const b of bs) boolean(a, b, SUBTRACTION);
    return a;
}
// This port preserves the parent shape for native-only edge finishing.
export const chamfer = (p: Part, ..._: any[]) => p,
    chamferEdges = chamfer,
    fillet = chamfer,
    soften = chamfer,
    shade = chamfer;
