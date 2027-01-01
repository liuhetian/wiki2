import * as THREE from 'three';
const $=i=>document.getElementById(i),msg=$('msg');
const fail=e=>{msg.hidden=false;msg.textContent='场景没能加载：'+(e?.message||e)};
addEventListener('error',e=>fail(e.error||e.message));addEventListener('unhandledrejection',e=>fail(e.reason));

/* 坐标：以画家的眼睛为准，x 向右、y 向上、Z 向画面深处（three.js 里取 -Z） */
const S=await(await fetch('scene.json')).json();
const [W,H]=S.size,{cx,hy,f,eye:E,ceil:C}=S,EYE=new THREE.Vector3(0,E,0);
const v3=(x,y,z)=>new THREE.Vector3(x,y,-z);
const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
renderer.outputColorSpace=THREE.LinearSRGBColorSpace;          // 颜色原样输出，不做光照换算
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
const load=u=>new THREE.TextureLoader().loadAsync('assets/'+u).then(t=>{t.colorSpace=THREE.NoColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t});
const names=['bedroom.jpg','mask.png','floor.jpg','ceiling.jpg',...Object.keys(S.walls).map(n=>`wall_${n}.jpg`)];
const T=Object.fromEntries(await Promise.all(names.map(async n=>[n,await load(n)])));
const scene=new THREE.Scene(),room=new THREE.Group();scene.add(room);

/* ---------- 材质：把原画从画家的视点投影回模型 ---------- */
const depthRT=new THREE.WebGLRenderTarget(W,H,{type:THREE.FloatType,format:THREE.RGBAFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
const VS=`attribute vec4 patchR;attribute float shade;varying vec3 P,N;varying vec2 fuv;varying vec4 pr;varying float sh;
void main(){P=position;N=normal;fuv=uv;pr=patchR;sh=shade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const COMMON=`precision highp float;varying vec3 P,N;varying vec2 fuv;varying vec4 pr;varying float sh;
uniform sampler2D art,mask,fill,depthT;uniform float cut;uniform float edge;
vec2 home(){float Z=max(-P.z,.05);return vec2((${cx}.+${f}.*P.x/Z)/${W}.,1.-(${hy}.+${f}.*(${E}-P.y)/Z)/${H}.);}
float inside(vec2 q){vec2 e=smoothstep(vec2(.002),vec2(edge),q)*smoothstep(vec2(.002),vec2(edge),1.-q);return e.x*e.y*step(.3,-P.z);}
`;
const CUT={value:0};
const U=x=>Object.fromEntries(Object.entries({art:T['bedroom.jpg'],mask:T['mask.png'],depthT:depthRT.texture,...x}).map(([k,v])=>[k,{value:v}]).concat([['cut',CUT]]));
const objMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U({fill:T['bedroom.jpg']}),vertexShader:VS,fragmentShader:COMMON+`
void main(){if(cut>.5&&-P.z<1.002)discard;vec2 q=home();vec2 t=abs(mod(fuv,2.)-1.);vec2 w=pr.xy+pr.zw*t;
 vec3 c=texture2D(fill,vec2(w.x,1.-w.y)).rgb*sh;
 vec3 toE=vec3(0.,${E},0.)-P;float face=dot(normalize(N),normalize(toE));
 float vis=step(-P.z,texture2D(depthT,q).r+.05)*step(.06,face)*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
 gl_FragColor=vec4(mix(c,texture2D(art,q).rgb,vis),1.);}`});
const roomMat=(t,edge=.012)=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U({fill:t,edge}),vertexShader:VS,fragmentShader:COMMON+`
void main(){if(cut>.5&&-P.z<1.002)discard;vec2 q=home();float m=inside(q)*(1.-smoothstep(.0,.5,texture2D(mask,q).r));
 gl_FragColor=vec4(mix(texture2D(fill,fuv).rgb,texture2D(art,q).rgb,m*sh),1.);}`});

/* ---------- 建模 ---------- */
class Mesh{constructor(){this.p=[];this.n=[];this.u=[];this.r=[];this.s=[]}
  tri(a,b,c,ua,ub,uc,patch=[0,0,1,1],shade=1,out){
    const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();if(out&&n.dot(out)<0){n.negate();[b,c]=[c,b];[ub,uc]=[uc,ub]}
    for(const v of[a,b,c]){this.p.push(v.x,v.y,v.z);this.n.push(n.x,n.y,n.z);this.r.push(...patch);this.s.push(shade)}
    this.u.push(...ua,...ub,...uc)}
  quad(a,b,c,d,ua,ub,uc,ud,...o){this.tri(a,b,c,ua,ub,uc,...o);this.tri(a,c,d,ua,uc,ud,...o)}
  build(m){const g=new THREE.BufferGeometry(),A=(n,d,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(d,k));
    A('position',this.p,3);A('normal',this.n,3);A('uv',this.u,2);A('patchR',this.r,4);A('shade',this.s,1);const o=new THREE.Mesh(g,m);room.add(o);return o}}
const ray=(px,py)=>v3((px-cx)/f,(hy-py)/f,1);                                 // 穿过画上某点的视线
const planeXZ=(a,b)=>({n:new THREE.Vector3(b[1]-a[1],0,b[0]-a[0]),o:v3(a[0],0,a[1])}); // 过两点的竖直平面
const hit=(px,py,{n,o})=>{const d=ray(px,py);return EYE.clone().addScaledVector(d,o.clone().sub(EYE).dot(n)/d.dot(n))};
const wallSeg=n=>S.walls[n].map(i=>S.plan[i]);
function wallPlane(n,off){const p=planeXZ(...wallSeg(n)),k=p.n.clone().normalize();if(k.dot(EYE.clone().sub(p.o))<0)k.negate();return{n:k,o:p.o.clone().addScaledVector(k,off)}}
const patch=n=>{const[x,y,w,h]=S.patches[n];return[x/W,y/H,w/W,h/H]};
const M=new Mesh(),SC=2.2;
const triang=poly=>THREE.ShapeUtils.triangulateShape(poly.map(p=>new THREE.Vector2(...p)),[]);
function solid(poly,front,back,pt,uvw,flip=1){  // 前后两个面加一圈侧面
  const fc=triang(poly),mid=front.reduce((a,b)=>a.add(b),new THREE.Vector3()).divideScalar(front.length);
  const mb=back.reduce((a,b)=>a.add(b),new THREE.Vector3()).divideScalar(back.length),dir=mid.clone().sub(mb);
  for(const[a,b,c]of fc){M.tri(front[a],front[b],front[c],uvw(front[a]),uvw(front[b]),uvw(front[c]),pt,1,dir);
    M.tri(back[a],back[b],back[c],uvw(back[a]),uvw(back[b]),uvw(back[c]),pt,.88,dir.clone().negate())}
  const area=THREE.ShapeUtils.area(poly.map(p=>new THREE.Vector2(...p)));let L=0;
  poly.forEach((_,i)=>{const j=(i+1)%poly.length,l=front[i].distanceTo(front[j]),t=front[i].distanceTo(back[i]);
    const e=front[j].clone().sub(front[i]),o=e.cross(dir).multiplyScalar(area*flip>0?-1:1);
    const vert=Math.abs(front[i].y-front[j].y)>l*.6,q=(a,b)=>vert?[b*SC*2,a*SC]:[a*SC,b*SC*2];
    M.quad(front[i],front[j],back[j],back[i],q(L,0),q(L+l,0),q(L+l,t),q(L,t),pt,vert||Math.abs(o.y)<o.length()*.3?.80:(o.y>0?1.04:.70),o);L+=l})}
for(const p of S.pieces){
  const pl=p.wall?wallPlane(p.wall,p.off):p.plane.z?planeXZ([-1,p.plane.z],[1,p.plane.z])
    :planeXZ(...[p.plane.a,p.plane.b].map(([x,z])=>[(x-cx)*z/f,z]));
  const fr=p.poly.map(q=>hit(...q,pl)),bk=fr.map(q=>{const d=q.clone().sub(EYE);return EYE.clone().addScaledVector(d,1+p.t/-d.z)});
  const ax=new THREE.Vector3(-pl.n.z,0,pl.n.x).normalize();
  solid(p.poly,fr,bk,patch(p.fill),q=>[q.dot(ax)*SC,q.y*SC]);
}
for(const p of S.slabs){const pl={n:new THREE.Vector3(0,1,0),o:v3(0,p.y,0)},fr=p.poly.map(q=>hit(...q,pl));
  solid(p.poly,fr,fr.map(q=>q.clone().setY(p.y-p.t)),patch(p.fill),q=>[q.x*SC,q.z*SC])}
for(const p of S.boxes){const b=p.plan.map(q=>v3(q[0],p.y0,q[1])),t=p.plan.map(q=>v3(q[0],p.y1,q[1]));
  solid(p.plan,t,b,patch(p.fill),q=>[q.x*SC,q.z*SC],-1)}
M.build(objMat);

for(const n in S.walls){const[a,b]=wallSeg(n),m=new Mesh();
  m.quad(v3(a[0],0,a[1]),v3(b[0],0,b[1]),v3(b[0],C,b[1]),v3(a[0],C,a[1]),[0,0],[1,0],[1,1],[0,1],[0,0,1,1],'BRL'.includes(n)?1:0);m.build(roomMat(T[`wall_${n}.jpg`]))}
{ const fc=triang(S.plan),fl=new Mesh(),ce=new Mesh(),fu=p=>[(p[0]+2.05)/4.5,(p[1]+.95)/5.8];
  for(const[a,b,c]of fc){const p=[a,b,c].map(i=>S.plan[i]);
    fl.tri(...p.map(q=>v3(q[0],0,q[1])),...p.map(fu),[0,0,1,1],1);
    ce.tri(...p.map(q=>v3(q[0],C,q[1])),...p.map(fu),[0,0,1,1],1)}
  fl.build(roomMat(T['floor.jpg'],.1));ce.build(roomMat(T['ceiling.jpg'])) }

/* 从画家视点渲染一次深度，用来判断哪些表面在原画里看得见 */
{ const cam=new THREE.PerspectiveCamera();cam.position.copy(EYE);const n=.1;
  cam.projectionMatrix.makePerspective(-cx/f*n,(W-cx)/f*n,hy/f*n,-(H-hy)/f*n,n,30);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  scene.overrideMaterial=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:`varying float z;void main(){z=-position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying float z;void main(){gl_FragColor=vec4(z,0.,0.,1.);}`});
  renderer.setRenderTarget(depthRT);renderer.render(scene,cam);renderer.setRenderTarget(null);scene.overrideMaterial=null }

/* ---------- 展厅里的画，以及房间后墙上的“出口” ---------- */
const PX=(W/2-cx)/f,PY=E+(hy-H/2)/f,PW=W/f,PH=H/f;       // 画挂在离画家视点 1 米处
const basic=o=>new THREE.MeshBasicMaterial(o);
function framed(w,h){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.PlaneGeometry(w,h),basic({map:T['bedroom.jpg']})));
  const t=w*.045;[[0,h/2+t/2,w+2*t,t,'#a8812f'],[0,-h/2-t/2,w+2*t,t,'#6f5119'],[-w/2-t/2,0,t,h,'#94702a'],[w/2+t/2,0,t,h,'#7d5d20']].forEach(([x,y,a,b,c])=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,.03),basic({color:new THREE.Color().setStyle(c,THREE.LinearSRGBColorSpace)}));m.position.set(x,y,.01);g.add(m)});return g}
const gallery=framed(PW,PH);gallery.position.set(PX,PY,-1);
{ const s=new THREE.Shape([[-30,-30],[30,-30],[30,30],[-30,30]].map(p=>new THREE.Vector2(...p)));
  s.holes.push(new THREE.Path([[-PW/2,-PH/2],[-PW/2,PH/2],[PW/2,PH/2],[PW/2,-PH/2]].map(p=>new THREE.Vector2(...p))));
  const m=new THREE.Mesh(new THREE.ShapeGeometry(s),new THREE.ShaderMaterial({vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){vec2 d=max(abs(p)-vec2(${PW/2},${PH/2}),0.);float g=exp(-length(p*vec2(.75,.9)-vec2(0.,.25))*1.1);
     float s=smoothstep(.16,.0,length(max(abs(p+vec2(-.02,.05))-vec2(${PW/2+.05},${PH/2+.05}),0.)));vec3 c=mix(vec3(.10,.12,.135),vec3(.36,.40,.42),g)*(1.-.45*s);gl_FragColor=vec4(c,1.);}`}));
  gallery.add(m) }
scene.add(gallery);const canvasMat=gallery.children[0].material;canvasMat.transparent=true;
const portal=framed(1.6,1.6*H/W);portal.position.copy(v3(.2,1.45,-.87));room.add(portal);   // 后墙朝向画面深处
portal.rotation.y=Math.PI;

/* ---------- 镜头与行走 ---------- */
const FOV0=61.5,FOV1=68;                                    // 看画时 / 行走时的视角
const cam=new THREE.PerspectiveCamera(FOV0,1,.03,60);
const st={mode:'gallery',t:0,x:PX,y:PY,z:-1.6,yaw:0,pitch:0};let back=2.6;const keys=new Set();
const yaw1=Math.atan(.16),pit1=-Math.atan(.24);
const ease=x=>x<.5?4*x*x*x:1-(2-2*x)**3/2,mix=(a,b,k)=>a+(b-a)*k,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
function resize(){renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;
  const t=Math.tan(FOV0*Math.PI/360);back=Math.max(PH*1.62/2/t,PW*1.18/2/(t*cam.aspect))}
addEventListener('resize',resize);resize();
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const poly=S.plan,box=[[.62,2.02],[2.2,2.02],[2.2,4.3],[.62,4.3]];
const inPoly=(x,z,p)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[c,d]=p[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)r=!r}return r};
const segD=(x,z,[a,b],[c,d])=>{const u=cl(((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2));return Math.hypot(x-a-u*(c-a),z-b-u*(d-b))};
const near=(x,z,p,r)=>p.some((q,i)=>segD(x,z,q,p[(i+1)%p.length])<r);
const solids=[[box,.12],[[[-1.15,3.3],[.02,3.3],[.02,4.3],[-1.15,4.3]],.16],[[[-1.2,2.0],[-.62,2.0],[-.62,2.6],[-1.2,2.6]],.16],[[[.12,3.6],[.62,3.6],[.62,4.3],[.12,4.3]],.14]];
const free=(x,z)=>inPoly(x,z,poly)&&!near(x,z,poly,.28)&&!solids.some(([p,r])=>inPoly(x,z,p)||near(x,z,p,r));
// 撞墙时沿墙滑动：原方向走不通，就依次试偏转后的方向
function step(dx,dz){for(const a of[0,.25,-.25,.5,-.5,.8,-.8,1.1,-1.1,1.4,-1.4]){const c=Math.cos(a),s=Math.sin(a),x=(dx*c-dz*s)*c,z=(dx*s+dz*c)*c;
  if(free(st.x+x,st.z+z)){st.x+=x;st.z+=z;return[x,z]}}return[0,0]}

const cv=$('c'),show=(n,on)=>$(n).classList.toggle('off',!on),touch=matchMedia('(any-pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;
const phy={vx:0,vz:0,y:0,vy:0,crouch:0,bob:0,amp:0,dip:0,fov:0};let paused=false,locked=false,lockAt=0,canLock=!touch&&'requestPointerLock'in cv,from=null;
let sens=1;try{sens=+localStorage.getItem('sens')||1}catch{}
$('sens').value=sens;$('sens').oninput=e=>{sens=+e.target.value;try{localStorage.setItem('sens',sens)}catch{}};
document.body.classList.toggle('touch',touch);
const active=()=>st.mode==='walk'&&!paused;

/* 锁定鼠标：移动鼠标就是转头，不用按住 */
async function lock(){if(!canLock)return true;
  try{await cv.requestPointerLock({unadjustedMovement:true});return true}
  catch(e){if(e.name==='NotSupportedError')try{await cv.requestPointerLock();return true}catch{}return false}}
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv;lockAt=performance.now();if(!locked&&st.mode==='walk')pause();else if(locked&&paused)resume()});
function pause(){if(st.mode!=='walk')return;paused=true;keys.clear();stick.x=stick.y=0;show('pause',true);show('hud',false);$('resume').focus()}
function resume(){paused=false;show('pause',false);show('hud',true);cv.focus()}
async function tryResume(){if(!canLock)return resume();$('hint').textContent='';
  if(!await lock())$('hint').textContent='浏览器刚释放鼠标，请等一秒再点一次。'}
$('resume').onclick=tryResume;$('exit').onclick=()=>leave();$('menu').onclick=pause;

function enter(){if(st.mode!=='gallery')return;st.mode='in';st.t=0;st.yaw=st.pitch=0;show('cap',false);cv.focus();lock()}
function leave(){if(st.mode!=='walk')return;st.mode='out';st.t=0;from={x:st.x,y:cam.position.y,z:st.z,yaw:Math.atan2(Math.sin(st.yaw),Math.cos(st.yaw)),pitch:st.pitch,fov:cam.fov};
  paused=false;show('hud',false);show('pause',false);keys.clear();if(document.pointerLockElement)document.exitPointerLock()}
$('enter').onclick=enter;

const K={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',ShiftLeft:'run',ShiftRight:'run',KeyC:'c',Space:'jump'};
addEventListener('keydown',e=>{
  if(e.code==='Escape'&&active()&&!locked)return pause();
  if(st.mode!=='walk'&&st.mode!=='in'||paused||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='KeyE'&&!e.repeat&&aim)return leave();
  if(K[e.code]){keys.add(K[e.code]);e.preventDefault()}});
addEventListener('keyup',e=>keys.delete(K[e.code]));addEventListener('blur',()=>{keys.clear();if(active())pause()});

function look(dx,dy,k){const e=st.mode==='in';                           // 进场途中也能转头，只是幅度有限
  st.yaw+=dx*k*sens;st.pitch-=dy*k*sens;if(e)st.yaw=cl(st.yaw,-.3,.3);st.pitch=cl(st.pitch,e?-.3:-1.5,e?.3:1.5)}
const canLook=()=>active()||st.mode==='in';
document.addEventListener('mousemove',e=>{if(locked&&canLook()&&performance.now()-lockAt>120)look(   // 刚锁定时浏览器可能报一次假的大位移
  cl(e.movementX,-250,250),cl(e.movementY,-250,250),.0022)});
let drag=null;                                                        // 触屏，或浏览器不支持锁定时
cv.onpointerdown=e=>{if(locked){if(active()&&aim)leave();return}if(!drag){drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};cv.setPointerCapture(e.pointerId)}};
cv.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.abs(dx)+Math.abs(dy);if(canLook())look(dx,dy,.005)};
cv.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;if(drag.d<8){if(st.mode==='gallery')enter();else if(active()){if(aim)leave();else if(!touch)lock()}}drag=null};
cv.onpointercancel=()=>drag=null;

/* 触屏摇杆 */
const stick={x:0,y:0,id:null},sk=$('stick'),kn=sk.firstElementChild;
const setStick=e=>{const b=sk.getBoundingClientRect(),R=b.width/2;let x=(e.clientX-b.left)/R-1,y=(e.clientY-b.top)/R-1;const n=Math.max(1,Math.hypot(x,y));stick.x=x/n;stick.y=y/n;kn.style.transform=`translate(${stick.x*R*.6}px,${stick.y*R*.6}px)`};
sk.onpointerdown=e=>{stick.id=e.pointerId;sk.setPointerCapture(e.pointerId);setStick(e)};sk.onpointermove=e=>{if(e.pointerId===stick.id)setStick(e)};
sk.onpointerup=sk.onpointercancel=()=>{stick.id=null;stick.x=stick.y=0;kn.style.transform=''};
$('jump').onpointerdown=()=>{if(phy.y===0)phy.vy=3.1};

/* 准星对着后墙上的画、且离得够近时可以离开 */
const rc=new THREE.Raycaster(),mid=new THREE.Vector2();let aim=false;
function checkAim(){rc.setFromCamera(mid,cam);rc.far=2.6;const on=active()&&rc.intersectObject(portal).length>0;if(on!==aim){aim=on;show('use',on);$('cross').classList.toggle('on',on)}}

function place(x,y,z,yaw,pitch,fov=FOV1){cam.fov=fov;cam.position.set(x,y,-z);cam.rotation.set(pitch,-yaw,0,'YXZ');cam.updateProjectionMatrix()}

/* 画 → 房间：沿画家的视线把整个房间压扁到画布平面上（k=0 时与画完全重合），再逐渐拉回真实深度（k=1）。
   这是一个射影变换，任何中间状态都是连续的，不需要淡入淡出切换。 */
room.matrixAutoUpdate=false;room.traverse(o=>o.frustumCulled=false);
function morph(t){const k=Math.max(.02,4*t/(1+3*t));
  room.matrix.set(1,0,0,0, 0,1,-E*(1-k),E*(k-1), 0,0,1,0, 0,0,k-1,k);room.matrixWorldNeedsUpdate=true}
const smooth=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const Z1=1.06,X1=.05,Y1=1.6;                                           // 刚穿过画框的位置，从这里交给玩家
function outside(on){gallery.visible=on;portal.visible=!on;CUT.value=on?1:0;if(!on)morph(1)}
function path(s){const z=mix(1-back,Z1,s),o=smooth(.15,1,s);
  outside(z<1);if(z<1){morph(smooth(.07,.74,s));canvasMat.opacity=1-smooth(0,.07,s);gallery.children[0].visible=canvasMat.opacity>0}
  return[mix(PX,X1,s),mix(PY,Y1,s),z,o*yaw1,o*pit1,mix(FOV0,FOV1,o)]}
const TIN=2.8,VEND=.9,glide=u=>(3-VEND)*u*u+(VEND-2)*u*u*u;             // 从静止起步，到画框时仍在前进

function walk(dt){
  let fw=keys.has('f')-keys.has('b')-stick.y,rt=keys.has('r')-keys.has('l')+stick.x;const n=Math.max(1,Math.hypot(fw,rt));fw/=n;rt/=n;
  const low=keys.has('c'),run=keys.has('run')&&fw>.1&&!low,sp=low?1:run?3.3:1.9,s=Math.sin(st.yaw),c=Math.cos(st.yaw);
  const ground=phy.y===0,go=Math.hypot(fw,rt)>.05,k=1-Math.exp(-dt*(ground?(go?14:11):2.5));   // 起步快、松手有一点惯性，空中难转向
  phy.vx+=((s*fw+c*rt)*sp-phy.vx)*k;phy.vz+=((c*fw-s*rt)*sp-phy.vz)*k;
  let mx=0,mz=0;if(Math.hypot(phy.vx,phy.vz)>.01){[mx,mz]=step(phy.vx*dt,phy.vz*dt);if(dt>0&&Math.hypot(mx,mz)<.3*Math.hypot(phy.vx,phy.vz)*dt){phy.vx=mx/dt;phy.vz=mz/dt}}
  if(keys.has('jump')&&ground&&!low)phy.vy=3.1;
  if(phy.vy||phy.y>0){phy.y+=phy.vy*dt;phy.vy-=9.8*dt;if(phy.y<=0){phy.dip=Math.min(.07,-phy.vy*.02);phy.y=0;phy.vy=0}}
  const e=(a,b,r)=>a+(b-a)*(1-Math.exp(-dt*r)),v=dt>0?Math.hypot(mx,mz)/dt:0;
  phy.crouch=e(phy.crouch,low?.6:0,12);phy.dip=e(phy.dip,0,9);phy.fov=e(phy.fov,run&&v>2?6:0,8);
  phy.bob+=Math.hypot(mx,mz)*4.6;phy.amp=e(phy.amp,still||phy.y>0?0:Math.min(v/1.9,1.4),9);
  place(st.x+c*Math.sin(phy.bob)*.009*phy.amp,1.6-phy.crouch+phy.y-phy.dip+Math.sin(phy.bob*2)*.014*phy.amp,st.z-s*Math.sin(phy.bob)*.009*phy.amp,st.yaw,st.pitch,FOV1+phy.fov);
}
let last=0;
function frame(now){const dt=Math.min((now-last)/1000,.05);last=now;if(onScreen){tick(dt);checkAim();renderer.render(scene,cam)}requestAnimationFrame(frame)}
let onScreen=true;new IntersectionObserver(e=>onScreen=e[e.length-1].isIntersecting).observe(cv);   // 嵌在文章里、滚出视口时不渲染
let tick=function(dt){
  if(st.mode==='gallery')place(...path(0));
  else if(st.mode==='in'){st.t+=dt/(still?.6:TIN);const p=path(glide(cl(st.t)));p[3]+=st.yaw;p[4]+=st.pitch;place(...p);
    if(st.t>=1){const v=VEND/TIN;[st.x,,st.z,st.yaw,st.pitch]=p;                  // 带着当前速度直接进入行走
      Object.assign(phy,{vx:(X1-PX)*v,vz:(Z1-1+back)*v,y:0,vy:0,crouch:0,bob:0,amp:0,dip:0,fov:0});st.mode='walk';resume()}}
  else if(st.mode==='out'){st.t+=dt/(still?.6:4);const k=cl(st.t/.35),e=ease(k);
    if(k<1){const p=path(1);place(...['x','y','z','yaw','pitch','fov'].map((n,i)=>mix(from[n],p[i],e)))}
    else place(...path(1-ease(cl((st.t-.35)/.65))));
    if(st.t>=1){st.mode='gallery';show('cap',true)}}
  else if(!paused)walk(dt);
};
// 开场前把所有贴图和 shader 都送进显卡，之后就不会在半路卡住
for(const n in T)renderer.initTexture(T[n]);
path(1);place(X1,Y1,Z1,0,0);renderer.render(scene,cam);place(...path(0));await renderer.compileAsync(scene,cam);renderer.render(scene,cam);
msg.hidden=true;
window.__room={st,phy,free,cam,at(s){st.mode='test';tick=()=>place(...path(s))},view(...a){st.mode='test';outside(false);tick=()=>place(...a)}};
requestAnimationFrame(frame);
