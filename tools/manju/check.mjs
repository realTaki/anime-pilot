import assert from 'node:assert/strict';
import {makeBust} from '../../reference/manju/model.mjs';
import {OrthographicCamera,Vector3,Matrix4} from 'three';
import {createHash} from 'node:crypto';
const make=()=>createHash('sha256');
function signature(root){let h=make();root.updateMatrixWorld();root.traverse(o=>{if(o.isMesh){h.update(o.name);const a=o.geometry.attributes.position.array;assert(a.every(Number.isFinite));h.update(Buffer.from(a.buffer));h.update(Buffer.from(new Float64Array(o.matrixWorld.elements).buffer));assert(!o.morphTargetInfluences?.length);assert(!o.isSprite);assert(!o.material.map)}});return h.digest('hex')}
for(const hair of [false,true]){const g=makeBust({hair});const original=signature(g);const cam=new OrthographicCamera(-1,1,1,-1,.02,30);
 for(let i=0;i<72;i++){const a=i*Math.PI/36;cam.position.set(5*Math.sin(a),.2,5*Math.cos(a));cam.lookAt(0,.2,0);cam.updateMatrixWorld();assert.equal(signature(g),original)}
 assert.equal(signature(makeBust({hair})),original);console.log({hair,meshes:(()=>{let n=0;g.traverse(o=>{if(o.isMesh)n++});return n})(),immutableGeometry:original})}
