import * as T from 'three';
import {illustratedFill,penPass} from './willow-ink';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeWillow} from '../scratch/willow/model';
import {wardrobePoser,type Pose} from '../scratch/willow/pose';
import {wardrobeMotion,demoDuration} from '../scratch/willow/motion';
async function studio(){
 const canvas=document.querySelector('canvas')!,r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
 r.setClearColor(0xffffff,0);r.setPixelRatio(1);const scene=new T.Scene();
 const cam=new T.OrthographicCamera(-.8,.8,.8,-.8,.01,20);const orbit=new OrbitControls(cam,canvas);orbit.enablePan=false;orbit.enableZoom=true;
 const size=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;r.setSize(w,h,false);cam.top=.82;cam.bottom=-.82;const extend=Math.max(.82,.775*h/w);cam.top=extend;cam.bottom=-extend;cam.left=-extend*w/h;cam.right=extend*w/h;cam.updateProjectionMatrix();};
 const {root,rig}=await makeWillow(),pose=wardrobePoser(rig),motion=wardrobeMotion(root,rig);
 const meshes:T.SkinnedMesh[]=[];root.traverse(o=>{if(o instanceof T.SkinnedMesh)meshes.push(o)});
 for(const m of meshes){const a=m.material as T.MeshStandardMaterial;m.material=illustratedFill(a.color,m.name);}
 scene.add(root);const pp=penPass(r,scene,cam);
 const render=()=>{const size=r.getDrawingBufferSize(new T.Vector2());pp.size(size.x,size.y);pp.render();};
 const still=(fit:Pose)=>{root.position.set(0,0,0);root.rotation.set(0,0,0);pose(fit);};
 const view=(angle:number,fit:Pose='standing')=>{still(fit);orbit.target.set(0,.735,0);const az=T.MathUtils.degToRad(angle);cam.position.set(3*sin(az),.78,3*cos(az));cam.lookAt(orbit.target);cam.updateProjectionMatrix();orbit.update();render();};
 const sin=Math.sin,cos=Math.cos;
 size();view(0);orbit.addEventListener('change',render);
 window.addEventListener('resize',()=>{size();render()});
 const sel=document.querySelector('select')!,play=document.querySelector<HTMLButtonElement>('#play')!,time=document.querySelector<HTMLInputElement>('#time')!,air=document.querySelector<HTMLInputElement>('#wind')!;
 let anim=0,start=0,playing=false,moving=false;
 const stop=()=>{playing=false;cancelAnimationFrame(anim);play.textContent='Play cloth study'};
 const seek=(t:number,w:number)=>{moving=true;motion.advance(t,w);time.value=String(t);render()};
 const frame=(now:number)=>{if(!playing)return;const t=(now-start)/1000;if(t>=demoDuration){seek(demoDuration,+air.value);stop();return;}seek(t,+air.value);anim=requestAnimationFrame(frame)};
 play.onclick=()=>{if(playing){stop();return;}motion.reset(+air.value);playing=true;play.textContent='Pause';start=performance.now();anim=requestAnimationFrame(frame)};
 time.oninput=()=>{stop();motion.reset(+air.value);seek(+time.value,+air.value)};
 air.oninput=()=>{stop();motion.reset(+air.value);seek(+time.value,+air.value)};
 sel.onchange=()=>{stop();moving=false;still(sel.value as Pose);render()};
 document.querySelectorAll<HTMLButtonElement>('button[data-yaw]').forEach(b=>b.onclick=()=>{const yaw=Number(b.dataset.yaw);
  if(moving){const a=T.MathUtils.degToRad(yaw);cam.position.set(3*sin(a),.78,3*cos(a));orbit.update();}else view(yaw,sel.value as Pose)});
 (window as any).willowStudy={view,
  capture:(angle:number,p:Pose)=>{stop();moving=false;view(angle,p);return canvas.toDataURL('image/png')},
  startMotion:(angle:number,w=0)=>{stop();view(angle,'standing');motion.reset(w);moving=true;render()},
  captureMotion:(t:number,w=0)=>{seek(t,w);return canvas.toDataURL('image/png')}
 };
 document.body.classList.add('ready');
}
studio().catch(e=>{document.querySelector('output')!.textContent=String(e);throw e});
