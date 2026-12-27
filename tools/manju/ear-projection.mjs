// Object-space ear projections at the same orthographic scale as the private
// captures. These are full-shell bounds (an exposed rim can be smaller).
import {makeBust} from '../../reference/manju/model.mjs';
import {OrthographicCamera,Vector3} from 'three';
let g=makeBust({hair:false});g.updateMatrixWorld(true);
for(const deg of [0,75,90]){
 const a=deg*Math.PI/180,s=1.38,cam=new OrthographicCamera(-s/2,s/2,s/2,-s/2,.02,50);
 cam.position.set(5*Math.sin(a),.43,5*Math.cos(a));cam.lookAt(0,.43,0);cam.updateMatrixWorld();
 let obj=g.children.find(x=>x.name==='sloped ear pinna 1');const arr=obj.geometry.attributes.position,b=[Infinity,Infinity,-Infinity,-Infinity];
 for(let i=0;i<arr.count;i++){const p=new Vector3().fromBufferAttribute(arr,i).applyMatrix4(obj.matrixWorld).project(cam);
 const x=(1+p.x)*280,y=(1-p.y)*280;b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}
 console.log(JSON.stringify({degrees:deg,xyxy_px:b.map(Math.round),width_to_head:(b[2]-b[0])/406,height_to_head:(b[3]-b[1])/406}));
}
