import * as T from 'three';
/** Diffuse illustrative fill. Surface normals come from the posed 3D mesh.
 * Short pen edges are computed on the real image, not drawn per camera angle.
 * No bitmap of the reference enters the scene or shader.
 */
export function illustratedFill(c:T.Color,name:string){
 const m=new T.MeshBasicMaterial({color:c,side:T.DoubleSide});
 const white=/Linen chemise|shorts|Shorts yoke|Scalloped neckline/.test(name),isSkin=/Shoulders|Bare leg|Hands/.test(name);
 const low=white?[.89,.87,.87]:isSkin?[.92,.85,.83]:/mantle|Mantle|Bishop sleeve|shoulder roll/i.test(name)?[.67,.70,.75]:[.78,.77,.79];
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vWillowNormal;\n'+s.vertexShader.replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\n vWillowNormal = normalize(transformedNormal);');
  s.fragmentShader='varying vec3 vWillowNormal;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 wn=normalize(vWillowNormal)*(gl_FrontFacing?1.0:-1.0);
   float wl=dot(wn,normalize(vec3(-.47,.69,.56)));
   float shadow=1.-smoothstep(-.12,.15,wl);
   diffuseColor.rgb *= mix(vec3(1.),vec3(${low.map(v=>v.toFixed(4)).join(',')}),shadow);
  `);
 };
 m.customProgramCacheKey=()=>low.join('-');return m;
}
export function penPass(r:T.WebGLRenderer,scene:T.Scene,camera:T.Camera){
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,samples:4});
 const pass=new T.Scene(),oc=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const mat=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
  uniforms:{sceneInk:{value:target.texture},texel:{value:new T.Vector2(1,1)}},
  vertexShader:'varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 coord;uniform sampler2D sceneInk;uniform vec2 texel;
  void main(){
   vec4 c=texture2D(sceneInk,coord); if(c.a<.01){gl_FragColor=vec4(0);return;}
   vec3 col=c.rgb/max(.001,c.a);float edge=0.,cut=0.;
   for(int i=0;i<4;i++){
    vec2 d=(i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1))*texel*1.26;
    vec4 n=texture2D(sceneInk,coord+d);cut=max(cut,max(0.,c.a-n.a));
    vec3 nc=n.rgb/max(.001,n.a);
    if(n.a>.6)edge=max(edge,dot(nc-col,vec3(.24,.56,.20)));
   }
   float line=max(smoothstep(.12,.58,cut),smoothstep(.055,.25,edge)*.84);
   col=mix(col,vec3(.053,.037,.030),line*.91);gl_FragColor=vec4(col,c.a);
   #include <colorspace_fragment>
  }`});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);quad.frustumCulled=false;pass.add(quad);
 return {size(w:number,h:number){target.setSize(w,h);mat.uniforms.texel.value.set(1/w,1/h)},
  render(){r.setRenderTarget(target);r.render(scene,camera);r.setRenderTarget(null);r.render(pass,oc)}};
}
