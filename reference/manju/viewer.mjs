import * as T from 'three';
import {makeBust} from './model.mjs';
const canvas=document.querySelector('#scene');
const r=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true});
const scene=new T.Scene();scene.background=new T.Color('#ede8e2');scene.add(new T.AmbientLight(0xfffaf9,1.79));
const sun=new T.DirectionalLight(0xfff4ec,1.55);sun.position.set(-2,4,4);scene.add(sun);
const ambientFill=new T.DirectionalLight(0xffe4e7,.42);ambientFill.position.set(3,1,-2);scene.add(ambientFill);
const bare=makeBust({hair:false}),hair=makeBust();scene.add(bare,hair);bare.visible=false;
const cam=new T.OrthographicCamera(-.78,.78,.78,-.78,.02,50);
let y=0,shown=true,playing=false,raf;
function draw(angle=y,withHair=shown,size=640,range=null,middle=null){
 y=angle;shown=withHair;bare.visible=!withHair;hair.visible=withHair;
 const span=range??(shown?2.15:1.38),mid=middle??(shown?.15:.43);cam.left=-span/2;cam.right=span/2;cam.top=span/2;cam.bottom=-span/2;
 const a=y*Math.PI/180;cam.position.set(5*Math.sin(a),mid,5*Math.cos(a));cam.lookAt(0,mid,0);cam.updateProjectionMatrix();
 r.setSize(size,size,false);r.render(scene,cam);return canvas;
}
function updateUi(){document.querySelector('#toggle').textContent=shown?'Remove hair':'Add hair';document.querySelector('#deg').textContent=Math.round(y)+'°';document.querySelector('#yaw').value=y}
function step(){if(!playing)return;y=(y+.8+180)%360-180;draw();updateUi();raf=requestAnimationFrame(step);}
document.querySelector('#toggle').onclick=()=>{draw(y,!shown);updateUi()};
document.querySelector('#play').onclick=e=>{playing=!playing;e.target.textContent=playing?'Pause':'Turn';if(playing)step();else cancelAnimationFrame(raf)};
document.querySelector('#yaw').oninput=e=>{draw(Number(e.target.value));updateUi()};
window.manjuStudy={capture:(angle,wig=true,size=640,range=null,middle=null)=>draw(angle,wig,size,range,middle).toDataURL('image/png'),draw,meshCount:(()=>{let n=0;hair.traverse(o=>{if(o.isMesh)n++});return n})(),stats:()=>({...r.info.render})};draw();updateUi();
