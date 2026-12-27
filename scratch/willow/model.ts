import * as T from 'three';
import { skeleton } from '../../models/bones';
import { buildRig, kneeChains, boundArms } from '../../models/rig';
import { figureOf, flesh, rim } from '../../models/figure';
import { carve, table } from '../../models/form';
import { Sculpt } from '../../models/sculpt';
import { buildHands } from '../../models/hands';
import { willow as defaultWillow,MANTLE_RIBS,type WillowProfile } from './profile';
import { V, TAU, mix, sat, smooth, path, Patterns, type Carry } from '../../base/garments/pattern';

const sin=Math.sin, cos=Math.cos, abs=Math.abs, max=Math.max;
const sample=(rows:ReadonlyArray<readonly number[]>,x:number,k:number)=>table(rows as number[][],x,k);
const loops=(fn:(a:number)=>T.Vector3)=>path(64,u=>fn(u*TAU),true);

const tag=(s:number)=>s>0?'l':'r';

function drapeShape(W:WillowProfile,a:number,v:number) {
  const r=W.mantle,t=1-v,back=.5*(1-cos(a));
  // Folds fan out from the belt into alternating broad flutes, with unequal
  // widths and phases around the pattern. They alter the full 3D silhouette.
  const bend=a+.17*t*sin(a+.65)+.12*t*t*sin(2*a-.6);
  const flutes=.55*cos(7*bend+.8*v)+.31*cos(11*bend-1.8*v)+.14*cos(4*bend+.3);
  const gather=(.009+.043*t*t)*flutes+.009*sin(3*a-2.4*v)*sin(Math.PI*v);
  const curl=.009*Math.sin(18*bend)*smooth(.27,0,v);
  const dipped=.340+.054*cos(3*a+.67)+.025*cos(5*a-1.12)+.019*sin(2*a+.54)+.026*flutes;
  const y=mix(dipped,1.228+.023*abs(sin(a))-.012*cos(a),v)-.016*back*sin(Math.PI*v);
  const spread=.029+.012*sin(Math.PI*v),lean=.018*t*t;
  return V(sin(a)*(sample(r,v,1)+spread+gather+curl)+lean*t*cos(a),y,
    sample(r,v,4)+cos(a)*(sample(r,v,cos(a)>0?2:3)+.027+gather+curl)-.024*t*t*back);
}
export async function makeWillow(W:WillowProfile=defaultWillow) {
  const C=W.palette,coatShape=(a:number,v:number)=>drapeShape(W,a,v);
  const {root,bones}=skeleton();
  const angles=MANTLE_RIBS;
  const binds=[.88,.47,0];const chains=angles.map((a,i)=>({name:'mantle'+i,parent:'pelvis',points:binds.map(v=>coatShape(a,v))}));
  // Small sewn sleeve folds hang from the middle of the arm; the shoulder
  // seam and wrist cuffs stay attached to the anatomical arm.
  const arms=boundArms(),sleeveChains=['l','r'].flatMap(side=>['upperarm','lowerarm'].map((part,i)=>{
    const parent=part+'_'+side,a=arms.get(parent)!,b=arms.get((i===0?'lowerarm':'hand')+'_'+side)!;
    const center=a.clone().lerp(b,.55);
    return {name:'sleeve_'+part+'_'+side,parent,points:[center,center.clone().add(V(0,-.065,0))]};
  }));
  const rig=buildRig(root,bones,[...kneeChains(),...chains,...sleeveChains]), fig=figureOf(rig), P=new Patterns(root,rig);
  const f=flesh(rig,fig);const skin:Carry=(p,add)=>f(p.x,p.y,p.z,add);
  const torso:Carry=(p,add)=>f(p.x*.83,p.y,p.z*.82,add);
  const hip=P.rigid('pelvis');
  const limb=(s:number,area:'leg'|'arm'):Carry=>{
    const side=tag(s), names=area==='leg'?['foot','calf','thigh','pelvis']:['hand','lowerarm','upperarm'];
    const ids=names.map(n=>P.joint(n==='pelvis'?n:n+'_'+side));
    return (p,add)=>{
      if(area==='leg'){const a=smooth(.085,.151,p.y),b=smooth(.467,.552,p.y),c=smooth(.837,.921,p.y);
        [1-a,a-b,b-c,c].forEach((w,i)=>add(ids[i],max(0,w)));return;}
      const d=fig.arm(abs(p.x),p.y,p.z).down,e=smooth(.204,.267,d),w=smooth(.445,.480,d);
      add(ids[0],w);add(ids[1],e-w);add(ids[2],1-e);
    };
  };
  // Shoulder/arm volume is the very same Pilot figure against which the blouse is cut.
  // Keep only the section of skin which can actually be seen, plus overlap under each opening.
  const shoulders=await carve((x,y,z)=>Math.max(fig.body(x,y,z),1.186-y,y-1.458),
    V(-.56,1.175,-.163),V(.56,1.465,.194),.0057);
  P.stamp('Shoulders and nape',shoulders,C.skin,skin);
  const hands=new Sculpt(rig.segments);await buildHands(rig,hands);
  P.skin('Hands - articulated fingers',hands.geometry(true),C.skin);
  const torsoAt=(a:number,y:number,grow:number)=>rim(a,y,grow);
  // Curved stays: the seam arches over each side of the hip, dipping at the busk.
  const stayAt=(a:number,v:number,out=0)=>{
    const y=mix(W.stays.bottom-.028*Math.pow(max(0,cos(a)),6)+.008*cos(2*a),W.stays.top+.004-.009*cos(a*2),v);
    return torsoAt(a,y,.008+out+.0025*cos(8*a)*sin(Math.PI*v));
  };
  P.surface('Bodice - eight panel stays',64,22,(u,v)=>stayAt(TAU*u,v),C.bodice,torso);
  for(const [i,a] of W.stays.boning.entries()) P.cord('Bodice channel '+i,path(13,v=>stayAt(a*(.94+.06*v),v,.0012)),.0016,C.bone,torso);
  for(const v of [0,1])P.cord('Bound bodice edge '+v,loops(a=>stayAt(a,v,.0015)),.0024,C.edge,torso,true);
  P.cord('Front busk',path(16,v=>stayAt(0,v,.001)),.0023,C.bone,torso);
  const blouseAt=(a:number,v:number)=>{
    const front=max(0,cos(a)),ax=abs(sin(a)),heart=front*(.012*Math.exp(-((ax-.47)**2)/.12)-.025*Math.exp(-(ax**2)/.024));
    const top=W.blouse.top+heart+.0018*cos(a*26), bottom=W.blouse.bottom+.012*front*Math.exp(-(ax*ax)/.019)-.012*front*Math.exp(-((ax-.48)**2)/.09);
    const y=mix(bottom,top,v),wave=(.001+.0018*Math.pow(abs(2*v-1),1.5))*cos(W.blouse.pleats*a+1.15*sin(v*3+a));
    const p=torsoAt(a,y,.013+.006*sin(Math.PI*v)+wave);p.z+=front*.013*Math.exp(-((ax-.46)**2)/.11)*sin(Math.PI*v);return p;
  };
  P.surface('Linen chemise - gathered',112,18,(u,v)=>blouseAt(u*TAU,v),C.ivory,torso);
  const ruffleAt=(a:number,v:number)=>{const p=blouseAt(a,.87+.13*v);const k=.0025+.005*v;
    p.x+=sin(a)*k;p.z+=cos(a)*k;p.y+=.004*v*(1+cos(26*a));return p;};
  P.surface('Scalloped neckline',128,4,(u,v)=>ruffleAt(u*TAU,v),C.lace,torso);
  P.cord('Linen gathering cord',loops(a=>ruffleAt(a,.13)),.00125,C.warmSeam,torso,true);
  P.cord('Central chemise gather',path(16,t=>{const p=blouseAt(.008*sin(2*Math.PI*t),.18+.72*t);p.z+=.0025;return p;}),
    t=>.00055+.00072*sin(t*Math.PI),C.warmSeam,torso);
  // A gathered central tie and curved, individually authored folds give the
  // linen its two soft domes, rather than painting two discs on the front.
  for(const side of [-1,1]){
    for(const [i,mid] of [.19,.42,.69].entries()){
      const pleat=path(13,t=>{const a=side*mix(mid*.76,mid,t),p=blouseAt(a,mix(.78,.978,t));p.z+=.0013;return p;});
      P.cord('Radial linen dart '+side+'-'+i,pleat,.00085,C.warmSeam,torso);
    }
    const tuft=path(13,t=>{const a=side*.155*sin(t*Math.PI),p=blouseAt(a,.67+.21*t);p.z+=.0036+.006*sin(t*Math.PI);return p;});
    P.cord('Chemise tie loop '+side,tuft,.0023,C.lace,torso);
  }
  // The top half of each shorts panel is a half-pelvis. The medial arc meets its
  // mirror along a *shared crotch seam* instead of two intersecting cylinders.
  const sTop=(a:number,y:number,s:number,g=.009)=>{const p=torsoAt(a,y,g);p.x*=s;return p};
  for(const s of [1,-1]){
    const side=tag(s),lg=limb(s,'leg');
    const legAt=(a:number,y:number,g=0)=>fig.leg(s,y,a,g);
    P.surface('Bare leg '+side,36,44,(u,v)=>legAt(u*TAU,mix(.425,W.shorts.hem+.035,v)),C.skin,lg,true,0);
    const panel=(a:number,v:number)=>{
      const inner=max(0,-sin(a)),h=W.shorts.hem+.016*sin(a),p=legAt(a*(s>0?1:-1),h,.008+.002*cos(a*5));
      let q=sTop(a,W.shorts.seam,s,.01);
      if(inner>0){q.x=0;q.y-=(W.shorts.seam-W.shorts.fork)*inner;q.z-=.0015*cos(a);}

      const e=p.lerp(q,v); const lift=.0015*sin(a*6+.7*v)*sin(Math.PI*v);
      e.x+=s*sin(a)*lift;e.z+=cos(a)*lift;
      // Give the actual three-dimensional thigh envelope clearance where it
      // continues under the hem. A linear loft bows inwards over the quadriceps.
      if(e.y<W.shorts.hem+.066){
        const front=legAt(0,e.y),axis=fig.bone(s,e.y),cx=front.x,cz=axis.z;
        const width=legAt(Math.PI/2,e.y).x-cx,depth=e.z>cz?front.z-cz:cz-legAt(Math.PI,e.y).z;
        const dx=e.x-cx,dz=e.z-cz,ang=Math.atan2(dx/width,dz/depth);
        const maxPoint=legAt(ang,e.y,.009),rr=Math.hypot(dx,dz),need=Math.hypot(maxPoint.x-cx,maxPoint.z-cz);
        const factor=1+(1-smooth(W.shorts.hem+.038,W.shorts.hem+.066,e.y))*Math.max(0,need/Math.max(rr,.0001)-1);
        e.x=cx+dx*factor;e.z=cz+dz*factor;
      }
      return e;
    };
    // Right-hand panels are traversed the other way to preserve outward normals.
    const arc=(u:number)=>s>0?TAU*u:-TAU*u;
    P.surface('Linen shorts panel '+side,64,16,(u,v)=>panel(arc(u),v),C.ivory,lg);
    P.cord('Turned shorts hem '+side,loops(a=>panel(a,0)),.00165,C.warmSeam,lg,true);
    P.cord('Shorts side seam '+side,path(16,v=>panel(Math.PI*.49,v)),.0014,C.lace,lg);
  }
  P.surface('Shorts yoke',64,13,(u,v)=>torsoAt(u*TAU,mix(W.shorts.seam,W.shorts.waist,v),.01),C.ivory,hip);
  for(const s of [1,-1]){const a=.75*s;
    P.cord('Pocket opening '+tag(s),path(10,t=>torsoAt(a*(.40+.95*t),mix(.966,.908,t),.011)),.0016,C.warmSeam,hip);}
  // Crossed belts differ in height/depth at crossover, across front and back.
  for(const [i,s] of [1,-1].entries()){
    const belt=(a:number,v:number)=>{const y=1.001+.043*s*sin(a)+.004*cos(a)+(v-.5)*.027;
      return torsoAt(a,y,.016+.0035*i);};
    P.surface('Saddle belt '+i,96,4,(u,v)=>belt(TAU*u,v),C.leather,hip);
    for(const v of [0,1])P.cord('Belt welt '+i+'-'+v,loops(a=>belt(a,v)),.00125,C.edge,hip,true);
    if(i===1){
      const buckle=(a:number,v:number)=>{const p=belt(a,v);p.z+=.005;return p};
      const pts=[[.51,-.04],[.76,-.04],[.79,1.06],[.54,1.06]].map(([a,v])=>buckle(a,v));
      P.cord('Brass frame buckle',pts,.003,C.brass,hip,true);
      P.cord('Buckle tongue',[buckle(.64,.51),buckle(.79,.52)],.0017,C.brass,hip);
      for(let j=0;j<4;j++){const a=-.09-.15*j;P.cord('Belt hole '+j,[buckle(a,.5),buckle(a+.006,.5)],.0015,C.edge,hip);}
    }
  }
  // A split-back travelling coat is a pair of open, lined panels. Edge guides
  // follow the same hem and armature as the cloth; the back slit is real.
  const cloth:Carry=(p,add)=>{
    const a=(Math.atan2(p.x,(p.z+.016)*1.26)+TAU)%TAU,angle= Math.max(angles[0],Math.min(angles[angles.length-1],a));
    let i=0;while(i<angles.length-2&&angle>angles[i+1])i++;
    const q=sat((angle-angles[i])/(angles[i+1]-angles[i]));
    const upper=smooth(.978,1.138,p.y),zone=p.y>.81?[0,1]:[1,2];
    const v=p.y>.81?1-smooth(.81,1.085,p.y):1-smooth(.42,.81,p.y);
    for(const [j,w] of [[i,1-q],[i+1,q]])for(const [k,kW] of [[zone[0],1-v],[zone[1],v]])add(P.joint('mantle'+j+'_'+k),w*kW*(1-upper));
    if(upper)torso(p,(j,w)=>add(j,w*upper));
  };
  for(const s of [1,-1]){
    const side=tag(s),coat=(u:number,v:number)=>{const gap=1.10+.07*(1-v)+.055*sin(2*Math.PI*v);
      const slit=.003+.136*(1-smooth(.03,.57,v))+.013*sin(v*Math.PI);
      const a=s*mix(gap,Math.PI-slit,u);return coatShape(a,v);};
    P.surface('Open mantle panel '+side,35,32,(u,v)=>coat(s>0?u:1-u,v),C.coat,cloth,false,W.fabric.mantle.thickness);
    for(const edge of [0,1])P.cord('Mantle facing '+side+edge,path(35,v=>coat(edge,v)),.0024,C.piping,cloth);
    P.cord('Mantle hem '+side,path(45,u=>coat(u,0)),.0022,C.piping,cloth);
    // The open front's broad turned-back facing gives the coat a real lining.
    P.surface('Broad mantle facing '+side,6,31,(u,v)=>{
      const p=coat(.002+.080*u,v);p.x+=s*(.0025+.005*sin(Math.PI*u));p.z+=.003;return p;
    },C.collar,cloth,false,.0015);
    // Sparse tapered seam marks trace real folds; deliberately leave space
    // between strokes instead of striping every centimetre of the coat.
    for(const [i,[frac,lo,hi]] of [[.16,.06,.57],[.34,.37,.86],[.61,.11,.63],[.83,.51,.94]].entries()){
      const sline=path(36,t=>{const v=mix(lo,hi,t),u=frac+.043*sin(Math.PI*v*1.6+.5*i);
        const p=coat(u,v);p.x+=s*.0018;p.z-=.002;return p;});
      P.cord('Falling tail dart '+side+i,sline,t=>.00036+.00091*sin(Math.PI*t),C.piping,cloth);
    }
    const shoulder=fig.shoulder.clone();shoulder.x*=s;
    const elbow=fig.elbow.clone();elbow.x*=s;
    const wrist=fig.wrist.clone();wrist.x*=s;
    const axis=wrist.clone().sub(shoulder).normalize(),B=V(0,0,1),A=axis.clone().cross(B).normalize();
    const sleeve=(a:number,t:number,out=0)=>{
      const along=mix(.085,.465,t),center=shoulder.clone().addScaledVector(axis,along),r=sample(W.sleeves,t,1)+out;
      const fl=(.008*cos(5*a+t*3)+.006*cos(3*a-t*4))*sin(Math.PI*t)+.0015*sin(8*a)+.0035*cos(22*t+2*sin(a))*sin(Math.PI*t);
      center.y-=.015*sin(Math.PI*t);center.addScaledVector(A,(r+fl)*sin(a));center.addScaledVector(B,(r+fl)*cos(a)*1.03);return center;
    };
    const armCarry=limb(s,'arm'),armArc=(u:number)=>TAU*(1-u);
    const sleeveCarry:Carry=(p,add)=>{
      const d=fig.arm(abs(p.x),p.y,p.z).down;
      const mid=shoulder.clone().addScaledVector(axis,d);
      const drape=sat(.60+(mid.y-p.y)*14);
      const free=.70*drape*smooth(.15,.213,d)*(1-smooth(.355,.432,d));
      const lower=smooth(.205,.275,d);
      armCarry(p,(bone,w)=>add(bone,w*(1-free)));
      add(P.joint('sleeve_upperarm_'+side+'_0'),free*(1-lower));
      add(P.joint('sleeve_lowerarm_'+side+'_0'),free*lower);
    };
    P.surface('Bishop sleeve '+side,52,26,(u,v)=>sleeve(armArc(u),1-v),C.coat,sleeveCarry,true,W.fabric.sleeve.thickness);
    const cuff=(a:number,v:number)=>sleeve(a,.923+.077*v,.004+.004*sin(Math.PI*v));
    P.surface('Gathered linen cuff '+side,48,5,(u,v)=>cuff(armArc(u),1-v),C.collar,armCarry);
    const roll=(a:number,v:number)=>sleeve(a,.012+v*.18+.024*sin(a),.004+.012*sin(Math.PI*v));
    P.surface('Folded shoulder roll '+side,54,9,(u,v)=>roll(armArc(u),1-v),C.collar,armCarry);
    for(const t of [.01,.89])P.cord('Shoulder roll seam '+side+t,loops(a=>roll(a,t)),.0015,C.piping,armCarry,true);
    // Sewn sleeve crease sits on the actual surface and follows elbow flexion.
    for(const [i,phase] of [.3,2.5,4.5].entries())P.cord('Sleeve tuck '+side+i,path(12,v=>{
      const t=mix(.67,.955,v);return sleeve(phase+.24*sin(Math.PI*v),t,.001);
    }),.0011,C.piping,sleeveCarry);
    // A curved, folded back collar joins sleeves and coat without wrapping the bare front.
    const shawl=(u:number,v:number)=>{const a=s*mix(1.08,Math.PI,u),p=coatShape(a,1);
      const sideMix=Math.pow(sat((cos(a)+1)/1.47),2);
      p.x+=s*.031*sideMix+.014*sin(a)*sin(v*Math.PI);p.z+=.014*cos(a)*sin(v*Math.PI);
      const back=(1-cos(a))*.5;p.y+=.035*v-.016*sideMix-.047*back*(1-v)*(1-v);p.z-=.009*back*(1-v);return p;};
    P.surface('Back shoulder shawl '+side,31,7,(u,v)=>shawl(s>0?u:1-u,v),C.collar,cloth,false,.0018);
    // Sleeve insert: a bias-cut bridge from the back edge of each sleeve to
    // the body. Transfer attachment continuously from upper-arm to torso
    // rather than leaving two disconnected rigid pieces when the arm lifts.
    const armpit=(v:number)=>coat(.36-.08*v,.888+.104*v);
    const backSleeve=(v:number)=>sleeve(s>0?mix(2.42,3.06,v):mix(3.87,3.22,v),mix(.21,.055,v),-.001);
    const gusCarry:Carry=(_p,add,u=.5,v=.5)=>{
      const w=smooth(0,1,u);
      armCarry(backSleeve(v),(b,share)=>add(b,share*w));
      cloth(armpit(v),(b,share)=>add(b,share*(1-w)));
    };
    const gus=(u:number,v:number)=>{const p=armpit(v).lerp(backSleeve(v),u);p.z-=.006*sin(Math.PI*u);return p;};
    P.surface('Back sleeve gusset '+side,12,10,gus,C.coat,gusCarry,false,.0018);
    // Soft calf-height boot: separate toe box, stacked sole and folded cuff,
    // not just a cylinder extending to the floor. Outside crease follows ankle.
    const bootCarry=limb(s,'leg'),foot=P.rigid('foot_'+side);
    // y, half width, centre z, forward depth, back depth
    const shoeRows=[[.013,.051,.011,.146,.093],[.026,.052,.011,.145,.093],[.046,.052,.006,.141,.087],[.065,.047,-.002,.120,.082],[.092,.040,-.009,.076,.070],[.128,.037,-.017,.053,.062],[.157,.035,-.021,.049,.060],[.205,.035,-.017,.039,.054],[.276,.040,-.013,.044,.056],[.343,.050,-.005,.044,.068],[.392,.055,-.002,.049,.073],[.451,.052,.000,.050,.068]];
    const boot=(a:number,y:number,g=0)=>{const b=fig.bone(s,y),x=sample(shoeRows,y,1),cz=sample(shoeRows,y,2),d=sample(shoeRows,y,cos(a)>0?3:4);
      const flex=(.0047*sin((y-.07)*78+1.7*sin(a))+.002*cos(4*a-17*y))*(1-smooth(.30,.40,y))*smooth(.075,.105,y);
      return V(b.x+(x+g+flex)*sin(a),y,cz+cos(a)*(d+g+flex));};
    P.surface('Suede boot '+side,52,48,(u,v)=>boot(u*TAU,mix(.018,.45,v)),C.boot,bootCarry);
    const sole=(a:number,v:number)=>{const arch=.013*Math.exp(-((cos(a)+.42)**2)/.13);const y=mix(W.boots.sole-.014+arch,W.boots.sole+.005+.36*arch,v)+.013*max(0,cos(a))**4;return boot(a,y,.004);};
    P.surface('Boot welt and sole '+side,52,5,(u,v)=>sole(u*TAU,v),C.sole,foot);
    P.surface('Outsole '+side,52,5,(u,v)=>{const a=u*TAU,p=sole(a,0),x=fig.bone(s,.02).x;return V(mix(x,p.x,v),p.y-.001,mix(.015,p.z,v));},C.sole,foot,true,0);
    const fold=(a:number,v:number)=>{
      const hang=.014*sin(2*a-.5*s)-.018*max(0,cos(a+.6*s))**5+.008*sin(3*a+.7*s);
      const lip=.012*cos(a-.55*s)-.007*cos(2*a+.5)+.004*sin(3*a);
      const y=mix(W.boots.cuffLow+hang,W.boots.top+lip,v);
      const curl=.008+.013*(1-v)+.005*sin(v*Math.PI)+.004*cos(3*a+v*1.7);
      return boot(a,y,curl);};
    P.surface('Turnover boot cuff '+side,52,10,(u,v)=>fold(u*TAU,v),C.cuff,bootCarry);
    for(const v of [0,1])P.cord('Turnover binding '+side+v,loops(a=>fold(a,v)),.0024,C.boot,bootCarry,true);
    // Visible rolled inner lip is a return of the suede, with a real mouth
    // around the calf rather than a sealed ring or a puffy rubber collar.
    P.surface('Soft cuff inner return '+side,56,6,(u,v)=>{
      const a=u*TAU,p=fold(a,1),q=boot(a,p.y-.018,-.001);return p.lerp(q,v);
    },C.boot,bootCarry,true,.0014);
    P.cord('Folded cuff crease '+side,path(22,t=>{const a=s*mix(-1.22,1.01,t),p=fold(a,.31+.21*sin(Math.PI*t));p.z+=.0015;return p;}),
      t=>.0004+.0009*sin(Math.PI*t),C.edge,bootCarry);
    // The original footage also shows side ties and crossed ankle straps.
    for(const d of [-1,1]){
      const knot=fold(s*1.37,.63);
      const bowLoop=path(25,t=>{const phase=t*TAU;return knot.clone().add(V(s*(.009+.007*sin(phase)),.002+.008*cos(phase)+.010*d*sin(phase/2),d*.020*sin(phase/2)));});
      P.cord('Suede cuff bow '+side+d,bowLoop,.0038,C.boot,bootCarry);
      const tail=path(12,t=>knot.clone().add(V(s*(.007+.009*sin(Math.PI*t)),-.041*t,.022*d*t*t)));
      P.cord('Suede cuff ribbon '+side+d,tail,.0032,C.boot,bootCarry);
      const strap=(a:number,v:number)=>boot(a,mix(W.boots.ankle+.018,W.boots.ankle+.037,v)+.031*d*sin(a),.004+.0015*(d+1));
      P.surface('Ankle crossover '+side+d,48,4,(u,v)=>strap(u*TAU,v),C.cuff,bootCarry);
    }
    for(const [j,[y,orient]] of [[.201,-.9],[.274,1.22],[.340,-1.20]].entries()){
      const welt=(u:number,v:number)=>{
        const a=orient+(u-.5)*2.51, mid=y+.020*(u-.48)*(j%2?1:-1)+.005*cos(a*2);
        const offset=.0008+.005*sin(Math.PI*v)*sin(Math.PI*u);
        return boot(a,mid+(v-.5)*.012*sin(Math.PI*u),offset);
      };
      P.surface('Ruched boot fold '+side+j,20,5,welt,C.boot,bootCarry,false,.0008);
    }
    P.cord('Instep stitching '+side,path(22,v=>boot(mix(-1.39,1.39,v),.049+.040*(1-sin(Math.PI*v)),.0015)),.00165,C.cuff,foot);
  }
  root.name='Willow wardrobe';root.userData.character=W.id;root.userData.headSocket=W.headSocket;
  root.updateMatrixWorld(true);return {root,rig,patterns:P};
}
