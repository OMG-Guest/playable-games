import * as T from './vendor/three.module.js';
import {architecture,recorder} from './building.js';
import {materials,optics} from './light.js';
export async function eye(canvas,load){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
 const mat=await materials(load), scene=new T.Scene(), cam=new T.PerspectiveCamera(72,16/9,.026,55);
 const handScene=new T.Scene(),handCam=new T.PerspectiveCamera(64,16/9,.02,2);
 const fx=optics();architecture(scene,mat);const hand=recorder(handScene,mat);renderer.autoClear=false;
 let w=1,h=1;
 function size(width,height,ratio=1){
   const limit=Math.min(ratio,Math.sqrt(1843200/(width*height)),2);
   w=Math.max(2,Math.round(width*limit));h=Math.max(2,Math.round(height*limit));renderer.setSize(w,h,false);
   cam.aspect=handCam.aspect=w/h;cam.fov=w<h?88:71;cam.updateProjectionMatrix();handCam.updateProjectionMatrix();fx.target.setSize(w,h);fx.shader.uniforms.pixel.value.set(1/w,1/h);
 }
 function draw(s){
   let {x,y,z,yaw,pitch,roll=0,time=0,ping=0,step=0,pace=0,range=.2,locks=[0,0,0],next=0,fade=1}=s;
   let stride=Math.sin(step)*pace,sway=Math.cos(step*.5)*pace,wobble=Math.sin(time*2.63)*.011;
   cam.position.set(x+.023*Math.cos(yaw)*sway,y+1.57+.026*stride+wobble,z+.023*Math.sin(yaw)*sway);
   cam.rotation.set(pitch-.008*stride+wobble*.22,-yaw,.009*sway+roll+wobble*.19,'YXZ');
   const U=mat.uniform;U.clock.value=time;U.pulse.value=ping;U.locks.value.set(...locks);U.targetIndex.value=next;U.strength.value=range;U.field.value=s.lamp===false?.035:.42;
   fx.shader.uniforms.time.value=time;fx.shader.uniforms.ping.value=ping;fx.shader.uniforms.fade.value=fade;
   const palm=w<h?.78:1;
   hand.scale.setScalar(palm);
   hand.position.set(.047*palm+.009*sway,-.243+.008*stride+.045*ping+wobble*.31,-.581);
   hand.rotation.set(-.18+.036*sway+.2*ping,-.12+.04*sway,-.09+.023*stride);
   for(let i=0;i<hand.userData.bars.length;i++){
    const bar=hand.userData.bars[i];
    bar.visible=i<Math.ceil(1.3+range*9.6);bar.scale.y=.36+.41*range+.22*Math.sin(i*1.4+time*13.2);
   }
   renderer.setRenderTarget(fx.target);renderer.setClearColor(0x151517);renderer.clear();renderer.render(scene,cam);
   renderer.clearDepth();renderer.render(handScene,handCam);
   renderer.setRenderTarget(null);renderer.clear();renderer.render(fx.screen,fx.lens);
 }
 return {renderer,scene,size,draw};
}
