import * as T from 'three';
import {illustratedFill,penPass} from './willow-ink';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeWillow} from '../models/willow/model';
import {wardrobePoser, type Pose} from '../models/willow/pose';
async function studio(){
 const canvas=document.querySelector('canvas')!,r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
 r.setClearColor(0xffffff,0);r.setPixelRatio(1);const scene=new T.Scene();
 const cam=new T.OrthographicCamera(-.8,.8,.8,-.8,.01,20);const orbit=new OrbitControls(cam,canvas);orbit.enablePan=false;orbit.enableZoom=true;
 const size=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;r.setSize(w,h,false);cam.top=.82;cam.bottom=-.82;const extend=Math.max(.82,.775*h/w);cam.top=extend;cam.bottom=-extend;cam.left=-extend*w/h;cam.right=extend*w/h;cam.updateProjectionMatrix();};
 const {root,rig}=await makeWillow(),pose=wardrobePoser(rig);
 const meshes:T.SkinnedMesh[]=[];root.traverse(o=>{if(o instanceof T.SkinnedMesh)meshes.push(o)});
 for(const m of meshes){const a=m.material as T.MeshStandardMaterial;m.material=illustratedFill(a.color,m.name);}
 scene.add(root);const pp=penPass(r,scene,cam);
 const render=()=>{const size=r.getDrawingBufferSize(new T.Vector2());pp.size(size.x,size.y);pp.render();};
 const view=(angle:number,fit:Pose='standing')=>{pose(fit);orbit.target.set(0,.735,0);const az=T.MathUtils.degToRad(angle);cam.position.set(3*sin(az),.78,3*cos(az));cam.lookAt(orbit.target);cam.updateProjectionMatrix();orbit.update();render();};
 const sin=Math.sin,cos=Math.cos;
 size();view(0);orbit.addEventListener('change',render);
 window.addEventListener('resize',()=>{size();render()});
 const sel=document.querySelector('select')!;sel.onchange=()=>{pose(sel.value as Pose);render()};
 document.querySelectorAll('button').forEach(b=>b.onclick=()=>view(Number(b.dataset.yaw),sel.value as Pose));
 (window as any).willowStudy={view,capture:(angle:number,p:Pose)=>{view(angle,p);return canvas.toDataURL('image/png')}};
 document.body.classList.add('ready');
}
studio().catch(e=>{document.querySelector('output')!.textContent=String(e);throw e});
