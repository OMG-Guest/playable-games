import * as T from './vendor/three.module.js';
export async function materials(load=async url=>new T.TextureLoader().loadAsync(url)) {
 const [plaster,roof,stone,steel,marks]=await Promise.all(['plaster.jpg','roof.jpg','floor.jpg','rust.jpg','marks.webp'].map(async f=>{
   const tex=await load('./maps/'+f);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=4;tex.needsUpdate=true;return tex;
 }));
 const uniform={wall:{value:plaster},stone:{value:stone},roof:{value:roof},steel:{value:steel},marks:{value:marks},clock:{value:0},pulse:{value:0},strength:{value:.1},locks:{value:new T.Vector3()},targetIndex:{value:0},field:{value:.14}};
 const world=new T.ShaderMaterial({side:T.DoubleSide,uniforms:uniform,vertexShader:/*glsl*/`
 attribute vec3 tint;
 attribute float family;
 varying vec3 p,albedo,N;
 varying vec2 st;
 varying float role;
 void main(){ vec4 wp=modelMatrix*vec4(position,1.0);p=wp.xyz;albedo=tint;N=mat3(modelMatrix)*normal;st=uv;role=family;gl_Position=projectionMatrix*viewMatrix*wp;}
 `, fragmentShader:/*glsl*/`
 uniform sampler2D wall,stone,roof,steel,marks;
 uniform float clock,pulse,field,strength,targetIndex;
 uniform vec3 locks;
 varying vec3 p,albedo,N;
 varying vec2 st;
 varying float role;
 float sat(float f){return clamp(f,0.,1.);}
 float way(float f,float a,float b){return smoothstep(a,b,f);}
 float pane(vec2 d,vec2 wh,float blur){
   vec2 w=1.-smoothstep(wh*.5-blur,wh*.5+blur,abs(d));
   vec2 q=abs(fract(d*vec2(3.,2.)/wh+.5)-.5)*wh/vec2(3.,2.);
   float grid=min(abs(q.y),abs(q.x-wh.x/6.));
   return w.x*w.y*mix(.24,1.,smoothstep(.006,.036+blur,grid));
 }
 float firstWindow(float z){return z+clamp(floor((2.35-z)/4.7+.0),0.,2.)*4.7+2.4;}
 float spacing(float z){return z+clamp(floor((-z-.05)/4.7),0.,2.)*4.7+2.4;}
 float lightcut(float z){return 1.-smoothstep(1.2,1.65,abs(spacing(z)));}
 void main(){
  vec3 n=normalize(N);
  vec3 v=cameraPosition-p;
  float range=length(v);
  v/=max(range,.001);
  if(dot(n,v)<0.)n=-n;
  int m=int(role+.5);
  vec3 color=albedo;
  if(m==7){
   vec3 q=texture2D(wall,st).rgb;
   float mask=1.-smoothstep(.37,.51,max(abs(st.x-.5),abs(st.y-.5)));
   float dirt=mix(q.r,1.,mask);
   gl_FragColor=vec4(color*(.89+.4*dirt),1.);return;
  }
  if(m>=10&&m<=12){
    int ix=m-10;
    bool done=locks[ix]>.5;
    bool now=abs(targetIndex-float(ix))<.1;
    gl_FragColor=vec4(done?vec3(.02,.75,.59):now?mix(vec3(.65,.18,.02),vec3(1.,.74,.25),.5+.5*sin(clock*5.)):vec3(.15,.11,.07),1.);return;
  }
  vec2 uvw=abs(n.y)>.55?p.xz:abs(n.x)>.55?vec2(-p.z,p.y):p.xy;
  vec3 q=texture2D(wall,uvw/3.94).rgb;
  vec3 detail=texture2D(wall,uvw*.79+.21).rgb;
  float grain=detail.r-.68;
  float wet=0.;
  if(m==1||m==8){
    q=texture2D(stone,uvw*.31).rgb;
    color*=mix(.24+q.r*.95+grain*.16,q.r*1.42+grain*.29,step(.88,n.y));
    wet=m==1?q.b:0.;
  }else if(m==2){
    q=texture2D(roof,uvw*.245).rgb;
    color*=.22+q.r*.97+grain*.22;
  }else if(m==3){
    q=texture2D(steel,uvw*.55).rgb;
    color*=mix(vec3(.87,.94,1.0),vec3(.95,.77,.63),sat((q.b-.36)*1.7))*(q.r*1.55+grain*.43);
  }else if(m==4){
    color*=.83+grain*.42;
  }else if(m==5){
    vec4 decal=texture2D(marks,st);
    if(decal.a<.12)discard;
    color*=q.r*1.25+grain*.3;color=mix(color,decal.rgb*(.40+q.r*.94),decal.a*smoothstep(.17,.56,q.r));
  }else if(m==6){
    float k=distance(st,vec2(.5));if(k>.5)discard;
    gl_FragColor=vec4(.026,.021,.023,(1.-smoothstep(.03,.52,k))*color.r);return;
  }else if(m==9){
    color*=.82+q.r*.38;gl_FragColor=vec4(color,1.);return;
  }else if(m==13){
    color*=.58+q.r*.71+grain*.25;
    float rim=pow(1.-abs(dot(n,v)),2.45);
    color+=vec3(.071,.085,.104)*rim;
    float glint=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-1.1,.9,.35)))),8.);
    color+=vec3(.18,.19,.22)*glint;
    gl_FragColor=vec4(color,1.);return;
  }else{
    color*=vec3(1.025,1.,.97)*((.31+q.r*.85+grain*.23))*mix(vec3(.84,.87,.9),vec3(1.16,1.13,1.09),q.b);
    float scar=texture2D(roof,uvw*.144).r;
    float stress=texture2D(wall,uvw*vec2(.41,.051)+.18).r;
    float drip=texture2D(roof,uvw*vec2(1.7,.043)).r;
    float wash=(1.-smoothstep(.37,.64,stress))*(.40+.60*smoothstep(.50,1.8,p.y));
    color*=.97+.17*(scar-.55)-wash*.145-.14*pow(1.-drip,2.);
    color*=mix(vec3(.96,.95,.955),vec3(1.06,1.035,.99),smoothstep(.4,.67,scar));
    color+=vec3(.035,.03,.018)*smoothstep(.7,.86,q.r);
  }
  float rough=(q.g-.53)*1.03+grain*.33;
  float zone=smoothstep(-16.3,-14.7,p.z);
  float side=smoothstep(1.48,1.82,p.x)*zone;
  float hd=abs(spacing(p.z));
  float fx=max(.0,p.x+1.5);
  float falloff=1./(1.+.19*fx*fx+.7*pow(max(0.,hd-1.),2.)+.28*pow(abs(p.y-1.78),2.));
  vec3 lightVec=normalize(vec3(-1.54,1.8,p.z-spacing(p.z))-p);
  float dotL=dot(n,lightVec);
  float hc=.245+.18*max(n.y,.0)+falloff*(.55+max(dotL,0.)*.87+rough);
  // Oblique daylight through the gridded windows.
  vec2 spot=vec2(spacing(p.z-.40*fx),p.y+fx*1.14);
  float sun=pane(spot-vec2(0.,1.89),vec2(2.69,1.97),.012+.015*fx);
  hc+=sun*1.7*max(dot(n,normalize(vec3(-1.,1.15,-.4))),0.);
  float stairDist=distance(p,vec3(-2.55,3.10,-23.));
  float stairFill=1./(1.+.104*stairDist*stairDist);
  float highFill=1./(1.+.135*dot(p-vec3(-.15,5.15,-16.),p-vec3(-.15,5.15,-16.)));
  float sc=.235+.16*max(n.y,0.)+stairFill*(0.72+.35*rough+max(0.,dot(n,normalize(vec3(-2.55,3.1,-23.)-p)))*.46)+highFill*(.73+.4*rough);
  float sf=p.z+23.;
  sc+=1.04*pane(vec2(p.x+2.48-sf*.42,p.y-3.08+sf*1.04),vec2(2.77,2.7),.055)*max(.0,dot(n,normalize(vec3(-.42,1.,-1.))));
  float light=mix(sc,hc,zone);
  float shade=1.;
  float roomDis=abs(p.z+3.3);float sideDoor=min(roomDis,abs(p.z+9.55));
  float roomWin=distance(p,vec3(6.31,1.7,-2.55));
  float inside=.148+.98/(1.+roomWin*roomWin*.86)+.36/(1.+3.*sideDoor*sideDoor+pow(abs(p.x-1.64),2.));
  light=mix(light,inside,side);
  // Pavement contact falloff, wall/ceiling occlusion, dirt bands.
  if(abs(n.y)<.55){
    shade*=mix(.5,1.,smoothstep(0.,.68,p.y));
    shade*=mix(.72,1.,smoothstep(0.,.64,abs(3.48-p.y))*zone+1.-zone);
    shade*=mix(.70,1.,smoothstep(0.,.14,abs(p.y-3.65)));
    shade*=.88+.12*smoothstep(.35,1.45,p.y);
  }else{
    float d=min(abs(p.x+1.55),abs(p.x-1.55));
    shade*=mix(1.,.38+.62*smoothstep(0.,.69,d),zone);
    shade*=.46+.54*smoothstep(0.,.87,min(abs(p.z+23.3),abs(p.x+4.9)));
    shade*=1.-.36*(1.-smoothstep(0.,.56,abs(p.x-6.4)))*side;
  }
  if(p.z<-15.85){
    float endZ=min(abs(p.z+23.27),abs(p.z+15.84));
    float endX=min(abs(p.x+4.89),abs(p.x-1.52));
    float occlusion=abs(n.x)>.7?endZ:abs(n.z)>.7?endX:min(endZ,endX);
    shade*=.64+.36*smoothstep(.01,.84,occlusion);
    if(p.y<1.82 && p.z<-20.9)shade*=.52+.48*smoothstep(.1,1.9,p.y);
    if(n.y<-.63)shade*=.54;
    if(p.x>-.67 && p.y<3.)shade*=.76;
    if(p.y<3.6 && p.z>-17.66 && n.y>.6)shade*=.71;
   }
   light*=shade;
  if(p.x<-2.55&&p.z<-15.84&&p.z>-18.92&&p.y<2.6){
    float plasterPool=max(0.,1.-length((p-vec3(-4.3,.34,-16.69))*vec3(.66,.47,.72)));
    light+=1.16*plasterPool;
    if(p.x< -4.84){
     float chips=texture2D(roof,p.zy*.54).r;
     float bite=(1.-smoothstep(.35,.66,chips))*smoothstep(-17.75,-16.91,p.z)*smoothstep(.18,.6,p.y);
     color=mix(color,vec3(.48,.495,.55)*(q.r+.27),bite*(1.-smoothstep(1.62,2.6,p.y)));
     light+=.19*smoothstep(-18.92,-17.66,p.z)*(1.-smoothstep(1.62,2.6,p.y));
    }
  }
  // Warm spot on the handheld receiver, coaxial with the view.
  float beam=sat((dot(v,vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]))-.69)/.31);
  float lamp=(field+pulse*.35)*pow(beam,3.)/(1.+.22*range*range);
  vec3 lit=color*(light*mix(vec3(1.056,1.,.935),vec3(.84,.92,1.04),side*.73+.57*(1.-zone))+lamp*vec3(1.18,1.08,.9));
  if(m==1 && n.y>.84 && zone>.6 && side<.1){
   vec3 ray=reflect(-v,n);
   if(ray.x<-.015){
    vec3 hit=p+ray*(fx/max(.03,-ray.x));
    float rfl=pane(vec2(spacing(hit.z),hit.y-1.83)+rough*.19,vec2(2.69,1.97),.13+range*.037);
    lit+=vec3(.8,.875,1.02)*(rfl*(.16+.56*wet)+.06*wet)*(1.-.32*v.y);
   }
  }
  if(m==3||m==4)lit+=vec3(.72,.77,.82)*pow(1.-abs(dot(n,v)),4.)*.056*light;
  if(pulse>.004)lit+=pulse*vec3(.92,.75,.43)*.26*pow(sat(1.-abs(range-5.*(1.-pulse))/.35),2.);
  float fog=1.-exp(-range*.009);
  lit=mix(lit,vec3(.37,.354,.348),fog);
  if(side<.5&&m!=5){vec3 hot=max(lit-.79,vec3(0.));lit=min(lit,vec3(.79))+.32*(1.-exp(-3.12*hot));}
  gl_FragColor=vec4(max(lit,.0),1.);
 }`});
 const shade=world.clone();shade.uniforms=uniform;shade.transparent=true;shade.depthWrite=false;
 return {uniform,world,shade};
}
export function optics(){
 const target=new T.WebGLRenderTarget(2,2,{depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 const screen=new T.Scene(), lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const shader=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{feed:{value:target.texture},time:{value:0},fade:{value:1},ping:{value:0},pixel:{value:new T.Vector2(1/1280,1/720)}},
 vertexShader:`varying vec2 st;void main(){gl_Position=vec4(position.xy,0.,1.);st=uv;}`,
 fragmentShader:`
 varying vec2 st;
 uniform sampler2D feed;
 uniform float time, fade,ping;
 uniform vec2 pixel;
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 void main(){
   vec2 pos=st-.5;
   float rr=dot(pos*2.,pos*2.);
   vec2 z=pos*(.869+.104*rr)+.5;
   z.x+=ping*(hash(vec2(floor(st.y*179.),floor(time*26.)))-.5)*.0023;
   vec2 ab=pos*(.00075+.005*rr*rr);
   vec3 col=vec3(texture2D(feed,z+ab).r,texture2D(feed,z).g,texture2D(feed,z-ab).b);
   vec3 bloom=vec3(.0);
   for(int i=0;i<12;i++){
    float a=float(i)*2.39996;
    vec2 offset=(.002+float(i)*.0028)*vec2(cos(a),sin(a));
    vec3 s=texture2D(feed,z+offset).rgb;
    bloom+=s*s*s*s*s*(1.-float(i)*.047);
   }
   col+=bloom*.025;
   float lum=dot(col,vec3(.299,.587,.114));
   col=mix(vec3(lum),col,.78);
   col=pow(max(col,vec3(.0)),vec3(1.045))*1.045;
   col*=1.-smoothstep(.33,2.1,rr)*.72;
   col*=1.-smoothstep(1.25,2.08,rr)*.81;
   float dither=hash(floor(gl_FragCoord.xy)+floor(time*37.))-.5;
   col+=dither*(.037+ping*.12);
   col+=vec3(.012,.014,.02);
   gl_FragColor=vec4(col*fade,1.);
 }`});
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
 return {target,screen,lens,shader};
}
