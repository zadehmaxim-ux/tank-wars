/* Tank Valor Arena: the battlefield. Land, natural border, shelters, tanks, smoke and light. No game rules here. */
{
const T=THREE;T.ColorManagement.legacyMode=false;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},mixn=(a,b,t)=>a+(b-a)*t;
const mulberry=s=>()=>{let t=s=(s+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};

/* ===== the field: x is left/right, z is depth. Side 0 lives at +z, side 1 at -z, the natural border runs along z=0 ===== */
const ZONE={x:44,z0:15,z1:70};
/* cover: which shelters can appear. water: null means a dry canyon */
const MAPS=[
 {k:'Frontline',border:'Muddy river',g:9.8,sky:['#5f7480','#e9c994'],sun:'#ffe2b0',sunp:[-60,42,-50],hemi:['#c9d2cf','#5a4a34',.75],fog:[70,330],land:['#75683f','#5b4a2f','#8d7d4e'],rock:'#6b5a43',amp:1.1,edge:20,water:'#5d5a3c',depth:3.4,cover:['trench','trench','bags','mound','pit','hogs','ruin','wall','bags'],brick:['#8f5a41','#7d4b36','#a0705a'],deco:'stump'},
 {k:'Ruined City',border:'Broken canal',g:9.8,sky:['#50658a','#f0ae88'],sun:'#ffd2a6',sunp:[70,38,-40],hemi:['#bfc8dd','#55525a',.8],fog:[60,300],land:['#77757a','#5d5b61','#8b888a'],rock:'#66636a',amp:.5,edge:13,water:'#35566a',depth:4,cover:['ruin','ruin','ruin','wall','slab','cars','pit','slab','mound'],brick:['#94949a','#7e7d84','#a9a5a3'],deco:'tower'},
 {k:'Desert',border:'Dry canyon',g:9.8,sky:['#3f8fc9','#ffe0a6'],sun:'#fff0c8',sunp:[50,58,-60],hemi:['#cfe4f5','#b9834e',.8],fog:[90,380],land:['#dca461','#c98a4a','#ecc083'],rock:'#b4683b',amp:1.7,edge:24,water:null,depth:13,cover:['mound','mound','rocks','rocks','ruin','pit','bags','trench','wall'],brick:['#cf9a63','#b98350','#dfb17c'],deco:'cactus'},
 {k:'Snow Peak',border:'Icy river',g:9.8,sky:['#3d86c4','#e2f1fa'],sun:'#fff6e6',sunp:[-55,40,-60],hemi:['#d8ecff','#8fa8bf',.85],fog:[70,320],land:['#eef5fb','#cfdfec','#ffffff'],rock:'#6e7f90',amp:1.5,edge:34,water:'#2f7796',depth:3.6,cover:['ice','ice','mound','mound','logs','trees','rocks','pit','ruin'],brick:['#7d8791','#8e979f','#69737d'],deco:'pine'},
 {k:'Green Valley',border:'River',g:9.8,sky:['#3e9fd8','#f3f1cf'],sun:'#fff3cf',sunp:[60,55,-45],hemi:['#d3ecff','#5f7a3a',.8],fog:[80,360],land:['#6da544','#55893a','#86b954'],rock:'#80715a',amp:1.4,edge:24,water:'#2d86a8',depth:3.2,cover:['trees','trees','hay','logs','mound','ruin','wall','pit','rocks'],brick:['#a89a84','#8f8370','#bdb09a'],deco:'tree'},
 {k:'Moon',border:'Deep rift',g:4.2,sky:['#04060f','#10142a'],sun:'#ffffff',sunp:[-60,34,-55],hemi:['#8d9bd0','#3a3b48',.42],fog:[140,520],land:['#9b9da8','#81838f','#b2b4bd'],rock:'#777986',amp:1.3,edge:22,water:null,depth:16,cover:['pit','pit','rocks','rocks','mound','module','pit','module','slab'],brick:['#c9ccd6','#aeb2bf','#dcdfe6'],deco:'rock'}];
/* how strong each material is, and how much each shell (Swift, Triple, Fire, Heavy) hurts it */
const MAT={sand:{hp:45,m:[.5,.8,.6,1.5]},brick:{hp:42,m:[1.1,.9,.7,1.6]},concrete:{hp:62,m:[.7,.6,.4,1.3]},rock:{hp:115,m:[.4,.5,.3,1.1]},wood:{hp:26,m:[1.5,1.2,3,2]},ice:{hp:36,m:[1.2,1,3,2]},metal:{hp:70,m:[1.1,.6,.5,1.1]},earth:{hp:100,m:[.35,.5,.4,1.3]}};

/* ===== one mesh from many coloured pieces ===== */
const _c=new T.Color(),_m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_s=new T.Vector3(),_n=new T.Matrix3();
class Build{constructor(){this.p=[];this.n=[];this.c=[];this.i=[]}
 add(g,col,o={}){const{at=[0,0,0],rot=[0,0,0],s=[1,1,1],bend}=o,b=this.p.length/3,P=g.attributes.position,N=g.attributes.normal;
  _m.compose(_v.set(...at),_q.setFromEuler(_e.set(...rot)),_s.set(...s));_n.getNormalMatrix(_m);_c.set(col);const cr=_c.r,cg=_c.g,cb=_c.b;
  for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);if(bend)bend(_v);_v.applyMatrix4(_m);this.p.push(_v.x,_v.y,_v.z);_v.fromBufferAttribute(N,i).applyMatrix3(_n).normalize();this.n.push(_v.x,_v.y,_v.z);this.c.push(cr,cg,cb)}
  if(g.index)for(const k of g.index.array)this.i.push(b+k);else for(let k=0;k<P.count;k++)this.i.push(b+k);return this}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return g}}
const BOX=new T.BoxGeometry(1,1,1),BALL=new T.SphereGeometry(.5,9,6),CYL=new T.CylinderGeometry(.5,.5,1,12),CONE=new T.ConeGeometry(.5,1,9);
const ICO=(()=>{const g=new T.IcosahedronGeometry(.5,2);return g})();
const shade=(hex,k)=>{_c.set(hex);_c.multiplyScalar(k);return'#'+_c.getHexString()};
function boulder(b,r,col,at,s,seed){const g=ICO.clone(),P=g.attributes.position;for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);const k=1+.16*Math.sin(_v.x*9+seed)+.14*Math.sin(_v.y*11+seed*2)+.12*Math.sin(_v.z*8+seed*3);P.setXYZ(i,_v.x*k,_v.y*k,_v.z*k)}g.computeVertexNormals();b.add(g,col,{at,s,rot:[0,seed,0]})}
/* each shelter block draws itself; f is how much of it is left (1 = whole) */
const LOOK={
 bags(b,w,h,d,f,r,M){const rows=Math.max(1,Math.round(h/.36)),up=Math.ceil(rows*(.45+.55*f));for(let y=0;y<up;y++){const n=3,o=y%2?.5:0;for(let j=0;j<n+(y%2?0:1);j++){if(f<.7&&y===up-1&&r()<.5)continue;b.add(BALL,['#b79f6d','#a68d5c','#c5ae7e','#9a8354'][r()*4|0],{at:[(j-(n-(y%2?1:0))/2)*w/n,.17+y*.33,(r()-.5)*.1],s:[w/n*1.14,.46,d*(1-y/rows*.25)],rot:[0,(r()-.5)*.15,(r()-.5)*.1]})}}},
 brick(b,w,h,d,f,r,M){const rh=.3,rows=Math.round(h/rh);for(let y=0;y<rows;y++){const n=4,o=y%2?.5:0;for(let j=0;j<n+(y%2?1:0);j++){const top=y/rows;if(r()>f+.62-top*.7)continue;if(top>.82&&r()<.45)continue;const half=y%2&&(j===0||j===n),bw=w/n*(half?.5:1),x=y%2?(j===0?-w/2+bw/2:j===n?w/2-bw/2:(j-n/2)*w/n):(j-(n-1)/2)*w/n;
   b.add(BOX,shade(M.brick[r()*3|0],.85+r()*.3),{at:[x,(y+.5)*rh,(r()-.5)*.05],s:[bw-.035,rh-.035,d]})}}b.add(BOX,shade(M.brick[1],.55),{at:[0,h*.3*f,0],s:[w,h*.6*f,d*.8]})},
 slab(b,w,h,d,f,r){const H=h*(.35+.65*f);b.add(BOX,'#8f8f92',{at:[0,H*.12,0],s:[w,H*.24,d*1.5]});b.add(BOX,'#a3a3a5',{at:[0,H*.55,0],s:[w*.97,H*.9,d*.7],rot:[0,0,f<.7?.08:0]});b.add(BOX,'#d8a92e',{at:[0,H*.84,0],s:[w*.98,H*.1,d*.72],rot:[0,0,f<.7?.08:0]});if(f<.7)for(let i=0;i<4;i++)b.add(CYL,'#5a3c2c',{at:[(i-1.5)*w*.22,H+.2,0],s:[.04,.5,.04],rot:[r()-.5,0,r()-.5]})},
 rock(b,w,h,d,f,r,M){const k=.45+.55*f,s=r()*9;boulder(b,1,M.rock,[0,h*.42*k,0],[w*1.12*k,h*1.1*k,d*1.12*k],s);boulder(b,1,shade(M.rock,1.2),[w*.42,h*.14,d*.3],[w*.5,h*.45,d*.5],s+2);boulder(b,1,shade(M.rock,.85),[-w*.45,h*.1,-d*.2],[w*.4,h*.35,d*.45],s+4);if(M.k==='Snow Peak')b.add(BALL,'#ffffff',{at:[0,h*.86*k,0],s:[w*.8*k,h*.3,d*.8*k]})},
 ice(b,w,h,d,f,r){const n=f>.6?4:2;for(let i=0;i<n;i++)b.add(BOX,['#bfe6f5','#9fd4ec','#d9f3fb'][r()*3|0],{at:[(i%2-.5)*w*.5,h*(i<2?.25:.75),0],s:[w*.49,h*.49,d],rot:[0,(r()-.5)*.08,(r()-.5)*.05]});b.add(BALL,'#ffffff',{at:[0,h*(f>.6?1:.5),0],s:[w,.28,d*1.05]})},
 logs(b,w,h,d,f,r,M){const n=Math.ceil(Math.round(h/.42)*f);for(let i=0;i<n;i++)b.add(CYL,['#7a5533','#6a4829','#8a6340'][r()*3|0],{at:[0,.21+i*.4,(r()-.5)*.08],s:[.44,w*1.04,.44],rot:[0,0,Math.PI/2]});for(const x of[-1,1])b.add(CYL,'#523720',{at:[x*w*.38,h*.5*Math.max(.5,f),d*.3],s:[.18,h*Math.max(.5,f),.18]});if(M.k==='Snow Peak')b.add(BOX,'#fff',{at:[0,n*.4+.08,0],s:[w,.12,.4]})},
 hay(b,w,h,d,f,r){const n=f>.55?2:1;for(let i=0;i<n;i++){b.add(CYL,i?'#d9b552':'#cba644',{at:[0,h*.26+i*h*.47,0],s:[h*.52,w*.96,h*.52*d/1.2],rot:[0,0,Math.PI/2]});for(const x of[-1,1])b.add(CYL,'#a88530',{at:[x*w*.485,h*.26+i*h*.47,0],s:[h*.36,.05,h*.36],rot:[0,0,Math.PI/2]})}},
 tree(b,w,h,d,f,r,M){const k=.9+r()*.25;b.add(CYL,'#5f4328',{at:[0,h*.2,0],s:[.5,h*.45,.5]});if(M.deco==='pine'){for(let i=0;i<4;i++){b.add(CONE,i%2?'#2f5b46':'#376a50',{at:[0,h*(.36+i*.2),0],s:[(3-i*.6)*k,h*.36,(3-i*.6)*k]});b.add(CONE,'#f2f8fc',{at:[0,h*(.41+i*.2),0],s:[(2.3-i*.5)*k,h*.27,(2.3-i*.5)*k]})}}else for(const[x,y,z,s]of[[0,.72,0,3],[.9,.58,.3,2.1],[-.9,.6,-.2,2.2],[.1,.56,-.9,2],[-.1,.94,.1,1.9]])b.add(ICO,['#4d8a35','#5d9c3f','#437a2f'][r()*3|0],{at:[x*k,h*y,z*k],s:[s*k,s*.82*k,s*k]})},
 car(b,w,h,d,f,r){const c=['#8c4436','#4a6476','#8a7a4b'][r()*3|0];b.add(BOX,shade(c,.8),{at:[0,.62,0],s:[w*.98,.62,d]});b.add(BOX,shade(c,.62),{at:[-w*.05,1.15*(.6+.4*f),0],s:[w*.55,.6,d*.86],rot:[0,0,f<.7?.12:0]});b.add(BOX,'#1c2126',{at:[-w*.05,1.17*(.6+.4*f),0],s:[w*.48,.36,d*.89]});for(const x of[-1,1])for(const z of[-1,1])b.add(CYL,'#1d1c1b',{at:[x*w*.3,.34,z*d*.45],s:[.68,.25,.68],rot:[Math.PI/2,0,0]})},
 hog(b,w,h,d,f){for(const R of[[.6,.4,0],[-.6,1.5,.5],[0,.7,.95]])b.add(BOX,'#5a4c42',{at:[0,h*.48,0],s:[.2,h*1.35,.2],rot:R})},
 module(b,w,h,d,f,r){b.add(CYL,'#d5d9e2',{at:[0,h*.48,0],s:[h,w*.99,d*1.05],rot:[0,0,Math.PI/2]});for(const x of[-.44,0,.44])b.add(CYL,'#8f96a6',{at:[x*w,h*.48,0],s:[h*1.05,.14,d*1.1],rot:[0,0,Math.PI/2]});b.add(BOX,'#e07b2c',{at:[w*.22,h*.5,d*.53],s:[w*.24,h*.26,.06]});if(f<.7){b.add(BOX,'#22242c',{at:[-w*.2,h*.6,d*.5],s:[w*.35,h*.4,.12],rot:[0,0,.4]});b.add(BOX,'#22242c',{at:[-w*.2,h*.6,-d*.5],s:[w*.35,h*.4,.12],rot:[0,0,.4]})}}};
const MATOF={bags:'sand',brick:'brick',slab:'concrete',rock:'rock',ice:'ice',logs:'wood',hay:'wood',tree:'wood',car:'metal',hog:'metal',module:'metal'};
const NAME={sand:'sandbags',brick:'wall',concrete:'concrete',rock:'rock',wood:'wood',ice:'ice',metal:'metal',earth:'ground'};

function makeWorld(canvas){
 const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.12,1200);cam.rotation.order='YXZ';scene.fog=new T.Fog('#fff',80,300);
 const hemi=new T.HemisphereLight('#fff','#555',.8),sun=new T.DirectionalLight('#fff',2.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-78,right:78,top:82,bottom:-82,near:10,far:260});sun.shadow.bias=-.0006;sun.shadow.normalBias=.12;scene.add(hemi,sun,sun.target);
 const flash=new T.PointLight('#ffb35a',0,45,2);scene.add(flash);let flashL=0;
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:.02});
 const W={MAPS,ZONE,MAT,NAME,cam,scene,R,blocks:[],bumps:[],holes:[],map:0};let M=MAPS[0],land=null,wmesh=null,root=new T.Group(),px=[],pz=[],seed=1;scene.add(root);

 /* ===== shape of the ground ===== */
 const perm=new Float32Array(1024);const hash=(i,j)=>perm[((i*73+j*179)%1024+1024)%1024];
 const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mixn(mixn(hash(i,j),hash(i+1,j),a),mixn(hash(i,j+1),hash(i+1,j+1),a),b)*2-1};
 let ph=0;const mid=x=>Math.sin(x*.045+ph)*2.6+Math.sin(x*.11+ph*2)*.7;
 const HW=()=>M.water?9:9.5;
 function H(x,z){
  let y=noise(x*.05,z*.05)*M.amp+noise(x*.13,z*.13)*M.amp*.28;
  const ex=Math.max(0,Math.abs(x)-47),ez=Math.max(0,Math.abs(z)-73),e=Math.hypot(ex,ez);
  if(e>0)y+=(1-Math.exp(-e/26))*M.edge*(1+.55*noise(x*.03+9,z*.03)+.3*noise(x*.08,z*.08+4))+Math.min(1,e/10)*noise(x*.16,z*.16)*2.2;
  const d=Math.abs(z-mid(x))/HW();if(d<1.25){const k=1-ss(M.water?.42:.55,1.12,d);y=mixn(y,-M.depth+(M.water?0:noise(x*.2,z*.2)*1.5),k);if(d<1&&e>0)y-=0}
  for(const b of W.bumps){const r2=((x-b.x)**2+(z-b.z)**2)/(b.r*b.r);if(r2<5)y+=b.h*Math.exp(-r2*1.35)}
  for(const b of W.holes){const r=Math.sqrt((x-b.x)**2+(z-b.z)**2)/b.r;if(r<1.6)y+=r<1?-b.d*(1-ss(.35,1,r))+b.rim*ss(.6,1,r):b.rim*(1-ss(1,1.6,r))}
  return y}
 W.H=H;W.mid=mid;W.half=HW;
 const axis=(inn,out,st)=>{const a=[];for(let v=-inn;v<=inn+.01;v+=st)a.push(v);let v=inn,s=st;while(v<out){s*=1.24;v+=s;a.push(v);a.unshift(-v)}return a};
 const noiseTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),r=mulberry(7);x.fillStyle='#d6d6d6';x.fillRect(0,0,256,256);for(let i=0;i<5200;i++){const g=150+r()*105|0;x.fillStyle=`rgba(${g},${g},${g},.4)`;const s=1+r()*3.5;x.fillRect(r()*256,r()*256,s,s)}for(let i=0;i<150;i++){x.fillStyle='rgba(80,80,80,.35)';x.beginPath();x.ellipse(r()*256,r()*256,1+r()*2.5,1+r()*1.5,r()*3,0,7);x.fill()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;t.anisotropy=4;return t})();
 const landMat=new T.MeshStandardMaterial({vertexColors:true,map:noiseTex,roughness:.97,metalness:0});
 const cA=new T.Color(),cB=new T.Color(),cC=new T.Color(),cR=new T.Color();
 function paint(ix0,ix1,iz0,iz1,first){const nx=px.length,P=land.geometry.attributes.position,N=land.geometry.attributes.normal,C=land.geometry.attributes.color;
  for(let j=iz0;j<=iz1;j++)for(let i=ix0;i<=ix1;i++)P.setY(j*nx+i,H(px[i],pz[j]));
  for(let j=iz0;j<=iz1;j++)for(let i=ix0;i<=ix1;i++){const k=j*nx+i,a=Math.max(0,i-1),b=Math.min(nx-1,i+1),c=Math.max(0,j-1),d=Math.min(pz.length-1,j+1),gx=(P.getY(j*nx+b)-P.getY(j*nx+a))/(px[b]-px[a]),gz=(P.getY(d*nx+i)-P.getY(c*nx+i))/(pz[d]-pz[c]),l=1/Math.hypot(gx,1,gz);N.setXYZ(k,-gx*l,l,-gz*l);
   const x=px[i],z=pz[j],n=noise(x*.09+3,z*.09)*.5+.5,n2=noise(x*.4,z*.4)*.5+.5;_c.copy(cA).lerp(cB,n).lerp(cC,n2*.45);_c.lerp(cR,ss(.9,.72,l));if(M.water&&P.getY(k)<-1)_c.lerp(cR,.6);
   for(const q of W.holes)if(q.burn){const r=Math.hypot(x-q.x,z-q.z)/q.r;if(r<1.7)_c.multiplyScalar(mixn(.42,1,ss(.5,1.7,r)))}C.setXYZ(k,_c.r,_c.g,_c.b)}
  P.needsUpdate=N.needsUpdate=C.needsUpdate=true}
 function touch(x,z,r){let a=px.findIndex(v=>v>=x-r),b=px.findIndex(v=>v>=x+r),c=pz.findIndex(v=>v>=z-r),d=pz.findIndex(v=>v>=z+r);if(a<0||c<0)return;paint(Math.max(0,a-1),b<0?px.length-1:b+1,Math.max(0,c-1),d<0?pz.length-1:d+1)}

 /* ===== shelters ===== */
 function block(kind,x,z,ry,w,h,d,o={}){const mat=MATOF[kind],b={kind,mat,x,z,ry,w,h,d,hp:MAT[mat].hp*(o.k||1),y:(o.up||0)+Math.min(H(x,z),H(x+Math.cos(ry)*w*.4,z-Math.sin(ry)*w*.4),H(x-Math.cos(ry)*w*.4,z+Math.sin(ry)*w*.4))-.08,s:Math.random()*1e9|0,on:o.on||null};b.m=b.hp;b.id=W.blocks.length;b.C=Math.cos(ry);b.S=Math.sin(ry);b.mesh=new T.Mesh(new T.BufferGeometry(),solid);b.mesh.castShadow=b.mesh.receiveShadow=true;W.blocks.push(b);root.add(b.mesh);dress(b);return b}
 function dress(b){const B=new Build();LOOK[b.kind](B,b.w,b.h,b.d,clamp(b.hp/b.m,0,1)>.62?1:.5,mulberry(b.s),M);b.mesh.geometry.dispose();b.mesh.geometry=B.geo();b.mesh.position.set(b.x,b.y,b.z);b.mesh.rotation.y=b.ry}
 const FEATURE={
  mound(x,z,f,r){W.bumps.push({x,z,r:5+r()*2,h:2.5+r()*1.1,hp:1})},
  hill(x,z,f,r){W.bumps.push({x,z,r:8+r()*1.5,h:4.2+r()*.9,hp:1})},
  pit(x,z,f,r){W.holes.push({x,z,r:5.4+r(),d:1.7+r()*.4,rim:.45})},
  bags(x,z,f,r){for(let i=-2;i<=2;i++){const a=i*.3;later.push(()=>block('bags',x+Math.sin(a)*6.200,z+f*(6-Math.cos(a)*6),f*a,1.95,1.5,.85))}},
  trench(x,z,f,r){W.holes.push({x,z,r:4.900,d:1.45,rim:.15});for(let i=-2;i<=2;i++){const a=i*.36;later.push(()=>block('bags',x+Math.sin(a)*5.6,z-f*Math.cos(a)*5.6,f*a,2,1.1,.9))}},
  wall(x,z,f,r){const t=(r()-.5)*.5;for(let i=-2;i<=2;i++)later.push(()=>block('brick',x+Math.cos(t)*i*2,z-Math.sin(t)*i*2,t,2,1.7+r()*.9,.55))},
  slab(x,z,f,r){const t=(r()-.5)*.3;for(let i=-1;i<=1;i++)later.push(()=>block('slab',x+Math.cos(t)*i*2.700,z-Math.sin(t)*i*2.700,t,2.5,1.9,.8))},
  ruin(x,z,f,r){const s=r()<.5?-1:1,col=(X,Z,ry,up)=>later.push(()=>{const lo=block('brick',X,Z,ry,2.02,2.7,.6);if(up)block('brick',X,Z,ry,2.02,up,.6,{on:lo,up:2.7,k:.7})});
   for(let i=-2;i<=2;i++)if(i!==s)col(x+i*2,z-f*2.5,0,i===-s*2?2.7:r()<.6?1.5:0);for(let i=0;i<3;i++)col(x-s*4.900,z-f*1.2+f*i*2,Math.PI/2,i<2?1.8:0)},
  rocks(x,z,f,r){for(const[a,b,s]of[[0,0,1],[4.200,1.2*f,.72],[-3.6,1.6*f,.62]])later.push(()=>block('rock',x+a+r()-.5,z+b,r()*3,4*s,3*s,3*s,{k:s}))},
  ice(x,z,f,r){const t=(r()-.5)*.4;for(let i=-2;i<=2;i++)later.push(()=>block('ice',x+Math.cos(t)*i*2,z-Math.sin(t)*i*2+f*Math.abs(i)*.4,t,2,i%2?2.300:1.7,1.1))},
  logs(x,z,f,r){const t=(r()-.5)*.4;for(let i=-1;i<=1;i++)later.push(()=>block('logs',x+Math.cos(t)*i*2.6,z-Math.sin(t)*i*2.6,t,2.6,1.75,.7))},
  hay(x,z,f,r){for(let i=-1;i<=1;i++)later.push(()=>block('hay',x+i*2.3,z+f*Math.abs(i)*.7,(r()-.5)*.3,2.2,2.3,1.300))},
  trees(x,z,f,r){for(const[a,b]of[[-3.5,0],[0,-1.6],[3.4,.4],[1.6,3]])later.push(()=>block('tree',x+a+r(),z+b*f,r()*6,1,5.5+r()*1.5,1))},
  cars(x,z,f,r){for(const[a,b,t]of[[-2.6,0,.2],[2.5,.6,-.35]])later.push(()=>block('car',x+a,z+b*f,t+(r()-.5)*.4,4.400,1.7,2))},
  hogs(x,z,f,r){for(let i=-2;i<=2;i++)later.push(()=>block('hog',x+i*2.500,z+(i%2)*1.5*f,r()*3,1.6,1.6,1.6,{k:.6}));for(let i=-1;i<=1;i++)later.push(()=>block('bags',x+i*2,z+f*3.6,0,2,1.5,.85))},
  module(x,z,f,r){const t=(r()-.5)*.6;for(let i=-1;i<=1;i++)later.push(()=>block('module',x+Math.cos(t)*i*2.700,z-Math.sin(t)*i*2.700,t,2.7,2.7,2.5))}};
 let later=[];
 function deco(r){const B=new Build(),k=M.deco,n=k==='tower'?70:150;
  for(let i=0;i<n;i++){const back=r()<.3,s=r()<.5?-1:1;let x=back?(r()-.5)*150:s*(52+r()*75),z=back?(r()<.5?-1:1)*(79+r()*50):(r()-.5)*200;if(Math.abs(z-mid(x))<HW()*1.5)continue;const y=H(x,z)-.2,q=.8+r()*.8;
   if(k==='pine'){for(let j=0;j<3;j++){B.add(CONE,j%2?'#2f5b46':'#3a6d53',{at:[x,y+(2+j*1.7)*q,z],s:[(3.6-j*.9)*q,2.8*q,(3.6-j*.9)*q]});B.add(CONE,'#eef6fb',{at:[x,y+(2.5+j*1.7)*q,z],s:[(2.6-j*.7)*q,2*q,(2.6-j*.7)*q]})}}
   else if(k==='tree'){B.add(CYL,'#5f4328',{at:[x,y+1.3*q,z],s:[.5*q,2.8*q,.5*q]});B.add(ICO,['#4d8a35','#5d9c3f','#3f7430'][r()*3|0],{at:[x,y+4*q,z],s:[4.2*q,3.8*q,4.2*q]});B.add(ICO,'#6aa846',{at:[x+1.1*q,y+4.9*q,z+.6*q],s:[2.7*q,2.4*q,2.7*q]})}
   else if(k==='cactus'){if(r()<.5){B.add(CYL,'#4f7d49',{at:[x,y+1.8*q,z],s:[.7*q,3.8*q,.7*q]});for(const e of[-1,1]){B.add(CYL,'#4f7d49',{at:[x+e*.7*q,y+(1.7+e*.3)*q,z],s:[.45*q,1.3*q,.45*q],rot:[0,0,Math.PI/2]});B.add(CYL,'#5a8a53',{at:[x+e*1.2*q,y+(2.300+e*.3)*q,z],s:[.45*q,1.5*q,.45*q]})}}else boulder(B,1,shade(M.rock,.9+r()*.3),[x,y+.6*q,z],[4*q,3*q,3.4*q],r()*9)}
   else if(k==='tower'){const h=9+r()*26,w=7+r()*6,c=['#6d6b74','#7b7278','#5f606b'][r()*3|0];if(Math.abs(x)<60&&!back)x+=s*8;B.add(BOX,c,{at:[x,y+h/2-1,z],s:[w,h,w]});B.add(BOX,shade(c,.8),{at:[x+w*.2,y+h+1,z],s:[w*.45,5,w*.7],rot:[0,0,.1]});for(let a=0;a<h/3-1;a++)for(let e=0;e<3;e++)for(const[dx,dz,sx,sz]of[[0,1,.18,.02],[0,-1,.18,.02],[1,0,.02,.18],[-1,0,.02,.18]])if(r()<.75){const u=(e-1)*w*.3;B.add(BOX,r()<.06?'#ffc67a':'#2c2f3a',{at:[x+(dx?dx*w/2:u),y+2+a*3,z+(dz?dz*w/2:u)],s:[sx*w+.02,1.5,sz*w+.02]})}}
   else if(k==='stump'){B.add(CYL,'#4a3c2d',{at:[x,y+2*q,z],s:[.5*q,4.5*q,.5*q],rot:[(r()-.5)*.3,0,(r()-.5)*.3]});for(let j=0;j<2;j++)B.add(CYL,'#4a3c2d',{at:[x+(j-.5)*q,y+3.2*q,z],s:[.2*q,1.9*q,.2*q],rot:[0,r()*3,(j?-1:1)*.9]})}
   else boulder(B,1,shade(M.rock,.8+r()*.5),[x,y+.5*q,z],[3.4*q,2.4*q,3*q],r()*9)}
  /* small stones and tufts inside the zones, only for the eye */
  for(let i=0;i<150;i++){const x=(r()-.5)*96,z=(r()<.5?-1:1)*(13+r()*60),y=H(x,z),q=.15+r()*.35;if(M.deco==='tree'&&r()<.7)for(let j=0;j<3;j++)B.add(CONE,['#7cb84a','#5f9a3c','#93c95c'][j],{at:[x+(j-1)*.12,y+.18,z],s:[.12,.6,.12],rot:[0,0,(j-1)*.4]});else boulder(B,1,shade(M.rock,.8+r()*.5),[x,y+q*.2,z],[q*1.6,q,q*1.4],r()*9)}
  const m=new T.Mesh(B.geo(),solid);m.castShadow=false;m.receiveShadow=true;root.add(m)}

 /* ===== sky ===== */
 const skyU={a:{value:new T.Color()},b:{value:new T.Color()},s:{value:new T.Vector3()},c:{value:new T.Color()},star:{value:0},t:{value:0}};
 const dome=new T.Mesh(new T.SphereGeometry(900,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 a,b,s,c;uniform float star,t;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(vec3(i,1.)),h(vec3(i+vec2(1,0),1.)),f.x),mix(h(vec3(i+vec2(0,1),1.)),h(vec3(i+vec2(1,1),1.)),f.x),f.y);}
  void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 q=mix(b,a,pow(y,.55));float u=max(dot(n,s),0.);q+=c*(pow(u,900.)*4.+pow(u,28.)*.35*(1.-star)+pow(u,5.)*.16*(1.-star));
  if(star>.5){vec3 g=floor(n*170.);float k=h(g);q+=step(.9965,k)*vec3(.9)*h(g+3.);}else if(n.y>.03){vec2 w=n.xz/(n.y+.12)*1.5+t*.006;float f=n2(w)*.55+n2(w*2.1)*.28+n2(w*4.3)*.17;q=mix(q,mix(b,vec3(1.),.65),smoothstep(.52,.8,f)*smoothstep(.03,.2,n.y)*.75);}
  gl_FragColor=vec4(q,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}`}));dome.renderOrder=-9;scene.add(dome);
 const earth=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.beginPath();x.arc(128,128,120,0,7);x.clip();const g=x.createRadialGradient(95,90,10,128,128,130);g.addColorStop(0,'#7cc4f5');g.addColorStop(1,'#15457f');x.fillStyle=g;x.fillRect(0,0,256,256);x.fillStyle='#4f9e5b';for(const[a,b,w,h]of[[80,80,45,30],[105,140,24,44],[175,105,34,50],[190,175,28,16]]){x.beginPath();x.ellipse(a,b,w,h,.5,0,7);x.fill()}x.fillStyle='#ffffffb0';for(const[a,b,w]of[[120,55,60],[70,120,38],[160,150,50],[110,200,46]]){x.beginPath();x.ellipse(a,b,w,8,-.2,0,7);x.fill()}x.fillStyle='#02040cd0';x.beginPath();x.arc(182,158,128,0,7);x.rect(256,0,-256,256);x.fill('evenodd');const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;const m=new T.Mesh(new T.PlaneGeometry(95,95),new T.MeshBasicMaterial({map:t,transparent:true,fog:false,depthWrite:false}));m.position.set(190,210,-560);m.renderOrder=-8;m.lookAt(0,0,0);m.visible=false;scene.add(m);return m})();

 /* ===== build a whole field ===== */
 W.build=(map,sd)=>{W.map=map;M=MAPS[map];seed=sd;const r=mulberry(sd);for(let i=0;i<1024;i++)perm[i]=r();ph=r()*9;W.blocks=[];W.bumps=[];W.holes=[];W.spots=[];later=[];
  root.traverse(o=>{if(o.geometry)o.geometry.dispose()});scene.remove(root);root=new T.Group();scene.add(root);
  for(const f of[1,-1]){const cells=[];for(const x of[-29,0,29])for(const z of[23,41,59])if(!(x===0&&z===59))cells.push([x,z]);const mix=l=>l.map(q=>[r(),q]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]),rest=[...M.cover];rest.splice(rest.indexOf('pit'),1);const list=mix(['hill','pit',...mix(rest).slice(0,6)]); /* every side always has a hill to look from and a pit to hide in */
   cells.forEach(([x,z],i)=>{const k=list[i%list.length],X=x+(r()-.5)*9,Z=f*(z+(r()-.5)*5);W.spots.push({k,x:X,z:Z,f});FEATURE[k](X,Z,f,r)})}
  px=axis(54,300,1.1);pz=axis(80,330,1.1);const g=new T.PlaneGeometry(1,1,px.length-1,pz.length-1),P=g.attributes.position,U=g.attributes.uv;g.setAttribute('color',new T.BufferAttribute(new Float32Array(P.count*3),3));
  for(let j=0;j<pz.length;j++)for(let i=0;i<px.length;i++){const k=j*px.length+i;P.setXYZ(k,px[i],0,pz[j]);U.setXY(k,px[i]/7,pz[j]/7)}
  cA.set(M.land[0]);cB.set(M.land[1]);cC.set(M.land[2]);cR.set(M.rock);land=new T.Mesh(g,landMat);land.receiveShadow=true;land.frustumCulled=false;root.add(land);paint(0,px.length-1,0,pz.length-1);
  later.forEach(f=>f());deco(r);
  wmesh=null;if(M.water){const w=new T.PlaneGeometry(600,40,150,10);w.rotateX(-Math.PI/2);wmesh=new T.Mesh(w,new T.MeshStandardMaterial({color:M.water,roughness:.16,metalness:.25,transparent:true,opacity:.9,flatShading:true}));wmesh.position.y=-1.35;wmesh.receiveShadow=true;root.add(wmesh);
   if(M.k==='Snow Peak'){const B=new Build();for(let i=0;i<44;i++){const x=(r()-.5)*150;B.add(CYL,'#eef8fd',{at:[x,-1.25,mid(x)+(r()-.5)*11],s:[2+r()*4,.3,1.5+r()*3],rot:[0,r()*3,0]})}root.add(new T.Mesh(B.geo(),solid))}}
  skyU.a.value.set(M.sky[0]);skyU.b.value.set(M.sky[1]);skyU.c.value.set(M.sun);skyU.s.value.set(...M.sunp).normalize();const moon=map===5;skyU.star.value=moon?1:0;earth.visible=moon;scene.fog.color.set(M.sky[1]);scene.fog.near=M.fog[0];scene.fog.far=M.fog[1];
  sun.color.set(M.sun);sun.position.set(...M.sunp).setLength(140);sun.intensity=moon?3.1:2.4;hemi.color.set(M.hemi[0]);hemi.groundColor.set(M.hemi[1]);hemi.intensity=M.hemi[2];
  for(const q of W.tanks){q.dead=false;q.paint.color.set('#fff')}for(const p of parts)p.l=0;for(const d of debris)d.l=0};

 /* damage to the field. Returns what was hit so the game can say it */
 W.bump=(b,h)=>{if(Math.abs(b.h-h)>.01){b.h=h;touch(b.x,b.z,b.r*2.3)}};
 W.crater=(x,z,r,d)=>{W.holes.push({x,z,r,d,rim:d*.22,burn:1});for(const b of W.blocks)if(b.hp>0&&!b.on&&Math.hypot(b.x-x,b.z-z)<r+2){const y=H(b.x,b.z)-.08;if(y<b.y){b.y=y;b.mesh.position.y=y}}touch(x,z,r*1.8+1)};
 W.dig=(x,z,r,dmg)=>{for(const b of W.bumps){const d=Math.hypot(b.x-x,b.z-z);if(b.h>.4&&d<b.r+r*.5){b.h=Math.max(.3,b.h-3.2*dmg/MAT.earth.hp);touch(b.x,b.z,b.r*2.3)}}};
 W.harm=(b,d,small)=>{if(b.hp<=0)return false;const was=b.hp/b.m>.62;b.hp-=d;if(b.hp<=0){b.mesh.visible=false;chunks(b,16);for(const u of W.blocks)if(u.on===b)W.harm(u,1e4);return true}chunks(b,small?1:5);if(was&&b.hp/b.m<=.62)dress(b);return false};
 const CH={sand:'#b79f6d',brick:'',concrete:'#96969a',rock:'',wood:'#7a5533',ice:'#c9ebf7',metal:'#6c6f78'};
 function chunks(b,n){const c=CH[b.mat]||(b.mat==='brick'?M.brick[0]:M.rock);for(let i=0;i<n;i++)debrisAt(b.x+(Math.random()-.5)*b.w,b.y+Math.random()*b.h,b.z+(Math.random()-.5)*b.w*.6,7,c,.2+Math.random()*.35);for(let i=0;i<n*.7;i++)W.puff(b.x+(Math.random()-.5)*b.w,b.y+Math.random()*b.h,b.z,(Math.random()-.5)*4,Math.random()*3,(Math.random()-.5)*4,1.6+Math.random()*1.6,c,.55,1.5)}
 /* inside a block? */
 W.hitBlock=(x,y,z,pad=0)=>{for(const b of W.blocks){if(b.hp<=0||y<b.y-1||y>b.y+b.h+pad)continue;const dx=x-b.x,dz=z-b.z;if(Math.abs(dx)>4&&Math.abs(dz)>4)continue;const u=dx*b.C-dz*b.S,v=dx*b.S+dz*b.C;if(Math.abs(u)<b.w/2+pad&&Math.abs(v)<b.d/2+pad)return b}return null};
 /* push a tank (circle) out of blocks */
 W.push=(p,r)=>{let bumped=null;for(const b of W.blocks){if(b.hp<=0||b.on)continue;const dx=p.x-b.x,dz=p.z-b.z;if(dx*dx+dz*dz>40)continue;const u=dx*b.C-dz*b.S,v=dx*b.S+dz*b.C,cu=clamp(u,-b.w/2,b.w/2),cv=clamp(v,-b.d/2,b.d/2);let eu=u-cu,ev=v-cv,l=Math.hypot(eu,ev);if(l>=r)continue;if(l<.001){ev=v>=0?1:-1;eu=0;l=1;}const k=(r-Math.hypot(u-cu,v-cv))/l;const mu=eu*k,mv=ev*k;p.x+=mu*b.C+mv*b.S;p.z+=-mu*b.S+mv*b.C;bumped=b}return bumped};

 /* ===== tanks: forward is -z ===== */
 function tankModel(i){
  const g=new T.Group(),tur=new T.Group(),gun=new T.Group(),col=i?['#a4512f','#6d3320','#ff8a4d']:['#5f7a4b','#39502f','#5fe0c4'];
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.18});const uc=new T.Color(col[1]);paint.onBeforeCompile=s=>{s.uniforms.uC={value:uc};s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');s.fragmentShader='varying vec3 vP;uniform vec3 uC;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat q=sin(vP.x*2.3+sin(vP.z*1.6)*1.7)+sin(vP.z*1.9+vP.y*2.6+sin(vP.x*1.9));diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*uC,smoothstep(.45,.6,q));')};
  const prof=(pts,w)=>{const s=new T.Shape();pts.forEach((p,k)=>k?s.lineTo(...p):s.moveTo(...p));const e=new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:1});e.translate(0,0,-w/2);e.rotateY(Math.PI/2);return e}; /* shape x runs along -z after the turn */
  const hull=new Build(),dark=new Build(),C=col[0];
  hull.add(prof([[2.55,.95],[1.75,1.5],[-2.35,1.55],[-2.6,1],[-2.2,.45],[2.05,.45]],2.1),C);
  for(const s of[-1,1]){hull.add(BOX,C,{at:[s*1.42,1.27,.05],s:[.74,.09,5.1]});hull.add(BOX,C,{at:[s*1.42,1.1,-2.62],s:[.74,.09,.5],rot:[.75,0,0]});hull.add(BOX,shade(C,1.15),{at:[s*1.42,1.44,1.3],s:[.5,.26,1.3]});hull.add(BOX,shade(C,.9),{at:[s*1.44,1.4,-.7],s:[.42,.18,.9]});hull.add(BOX,shade(C,.95),{at:[s*1.8,.98,.1],s:[.05,.46,4.2]})
   dark.add(prof([[2.45,.62],[2.05,1.02],[-2.1,1.02],[-2.5,.62],[-2.05,.08],[1.95,.08]],.56),'#23231f',{at:[s*1.44,0,0]});for(let k=0;k<26;k++){dark.add(BOX,'#3a3933',{at:[s*1.44,.055,-1.95+k*.156],s:[.62,.07,.09]})}
   for(let k=0;k<5;k++){dark.add(CYL,'#4a4a40',{at:[s*1.73,.42,-1.6+k*.8],s:[.68,.12,.68],rot:[0,0,Math.PI/2]});dark.add(CYL,'#7b7a68',{at:[s*1.8,.42,-1.6+k*.8],s:[.26,.08,.26],rot:[0,0,Math.PI/2]})}for(const z of[-2.2,2.2])dark.add(CYL,'#55554a',{at:[s*1.73,.66,z],s:[.56,.13,.56],rot:[0,0,Math.PI/2]});
   dark.add(CYL,'#fff2c4',{at:[s*.85,1.42,-2.03],s:[.24,.12,.24],rot:[Math.PI/2+.6,0,0]});dark.add(CYL,'#3b3a35',{at:[s*.7,1.62,2.3],s:[.2,.7,.2],rot:[Math.PI/2,0,0]})}
  for(let k=0;k<5;k++)dark.add(BOX,'#2c2d28',{at:[0,1.6,1.2+k*.22],s:[1.3,.05,.12]});
  const body=new Build(),met=new Build();
  const cup=new T.CylinderGeometry(.92,1.28,.72,12);body.add(cup,C,{at:[0,.36,.08],s:[1,1,1.22]});body.add(BOX,shade(C,.95),{at:[0,.4,1.55],s:[1.35,.5,.6]});body.add(CYL,shade(C,1.1),{at:[.38,.82,.35],s:[.72,.26,.72]});body.add(CYL,shade(C,1.2),{at:[.38,.98,.35],s:[.6,.07,.6]});
  body.add(CYL,col[2],{at:[0,.16,.08],s:[2.47,.1,3.02]});met.add(CYL,'#22231f',{at:[-.62,1.5,.9],s:[.025,2.1,.025]});met.add(BOX,'#2a2b27',{at:[.38,1.13,-.1],s:[.1,.14,.7]});met.add(CYL,'#2a2b27',{at:[.38,1.14,-.7],s:[.06,.7,.06],rot:[Math.PI/2,0,0]});for(const s of[-1,1])for(let k=0;k<3;k++)met.add(CYL,'#3d4136',{at:[s*1.12,.5,-.35+k*.2],s:[.15,.3,.15],rot:[.5,0,s*-.7]});
  const bar=new Build();bar.add(BOX,shade(C,.9),{at:[0,0,-1.18],s:[.72,.5,.42]});bar.add(CYL,shade(C,.95),{at:[0,0,-1.75],s:[.36,1,.36],rot:[Math.PI/2,0,0]});bar.add(CYL,C,{at:[0,0,-3],s:[.25,2.4,.25],rot:[Math.PI/2,0,0]});bar.add(CYL,shade(C,.8),{at:[0,0,-2.75],s:[.34,.5,.34],rot:[Math.PI/2,0,0]});bar.add(CYL,'#2b2c28',{at:[0,0,-4.35],s:[.36,.5,.36],rot:[Math.PI/2,0,0]});bar.add(CYL,'#0c0c0b',{at:[0,0,-4.61],s:[.2,.02,.2],rot:[Math.PI/2,0,0]});
  const mk=(b,m,p)=>{const x=new T.Mesh(b.geo(),m);x.castShadow=x.receiveShadow=true;p.add(x);return x};mk(hull,paint,g);mk(dark,solid.clone(),g);const shell=[mk(body,paint,tur),mk(met,solid,tur)];mk(bar,paint,gun);tur.add(gun);gun.position.set(0,.4,0);scene.add(g,tur);
  return{g,tur,gun,shell,paint,rec:0,dead:false}}
 const up=new T.Vector3(),UP=new T.Vector3(0,1,0),qt=new T.Quaternion();
 W.tanks=[tankModel(0),tankModel(1)];
 W.place=(i,t,own,dt)=>{const q=W.tanks[i],e=1.6;up.set(H(t.x-e,t.z)-H(t.x+e,t.z),2*e,H(t.x,t.z-e)-H(t.x,t.z+e)).normalize();qt.setFromUnitVectors(UP,up);q.g.position.set(t.x,t.y,t.z);_q.setFromAxisAngle(UP,t.hull);qt.multiply(_q);q.g.quaternion.slerp(qt,Math.min(1,dt*9));
  q.rec=Math.max(0,q.rec-dt*2.6);q.tur.position.set(t.x,t.y+1.56,t.z);q.tur.rotation.set(t.hp<=0?.12:0,t.yaw,t.hp<=0?.2:0,'YXZ');q.gun.rotation.x=t.hp<=0?-.25:own==='mg'?.0:t.pit;q.gun.position.z=q.rec*.55;for(const s of q.shell)s.visible=!own;q.g.visible=q.tur.visible=own!=='look';
  if(t.hp<=0&&!q.dead){q.dead=true;q.paint.color.set('#3a332d')}};

 /* ===== targets of the practice field ===== */
 const rings=(b,r,at,rot)=>{const e=new T.Euler(...rot),u=new T.Vector3(0,1,0).applyEuler(e);[['#e2362b',1],['#ffffff',.76],['#e2362b',.52],['#ffd23f',.26]].forEach(([c,k],i)=>b.add(CYL,c,{at:[at[0]+u.x*i*.05,at[1]+u.y*i*.05,at[2]+u.z*i*.05],s:[r*2*k,.16,r*2*k],rot}))};
 const AIM={board(b){b.add(CYL,'#6b4a2c',{at:[0,-1,0],s:[.22,2,.22]});rings(b,2,[0,0,0],[.75,0,0])},disc(b){rings(b,2,[0,0,0],[.3,0,0]);for(const x of[-1.2,1.2])b.add(CYL,'#6b4a2c',{at:[x,-.5,0],s:[.18,1,.18]})},rim(b){b.add(CYL,'#6b4a2c',{at:[0,-1,0],s:[.22,2,.22]});rings(b,1.8,[0,0,0],[.6,0,-.45])},
  dummy(b){b.add(BOX,'#a9804f',{at:[0,-.4,0],s:[3,1,4.4]});b.add(BOX,'#c09661',{at:[0,.5,.2],s:[2,.8,2.2]});b.add(CYL,'#8b663b',{at:[0,.55,2.2],s:[.26,2.6,.26],rot:[Math.PI/2,0,0]});for(const x of[-1.5,1.5])b.add(BOX,'#6b4a2c',{at:[x,-.8,0],s:[.5,.8,4.6]});rings(b,.9,[0,1,.2],[.2,0,0])},
  barrel(b){for(const[x,z]of[[-.8,.2],[.75,.4],[0,-.8]]){b.add(CYL,'#c8321f',{at:[x,0,z],s:[1.25,1.9,1.25]});for(const y of[-.5,.5])b.add(CYL,'#f0c23a',{at:[x,y,z],s:[1.3,.16,1.3]})}},
  balloon(b){b.add(BALL,'#e2362b',{at:[0,.4,0],s:[4.6,5,4.6]});b.add(CYL,'#fff',{at:[0,.4,0],s:[4.65,.7,4.65]});b.add(BOX,'#8b663b',{at:[0,-3.4,0],s:[.9,.7,.9]});for(const x of[-.4,.4])b.add(CYL,'#ddd',{at:[x,-2.5,0],s:[.05,1.6,.05]})},
  cart(b){b.add(BOX,'#8b663b',{at:[0,-1.3,0],s:[3.2,.4,1.6]});for(const x of[-1.1,1.1])for(const z of[-.8,.8])b.add(CYL,'#2a2622',{at:[x,-1.6,z],s:[.9,.2,.9],rot:[Math.PI/2,0,0]});rings(b,1.9,[0,.1,0],[.75,0,0])}};
 AIM.hilltop=AIM.behind=AIM.far=AIM.board;const mroot=new T.Group(),ptr=new T.Mesh(new T.ConeGeometry(.8,1.9,4),new T.MeshBasicMaterial({color:'#ffe23f',depthTest:false,transparent:true,opacity:.95,fog:false}));ptr.rotation.x=Math.PI;ptr.renderOrder=8;ptr.visible=false;scene.add(mroot,ptr);
 W.setMarks=Q=>{for(const m of mroot.children)m.geometry.dispose();mroot.clear();ptr.visible=false;for(const q of Q||[]){const b=new Build();AIM[q.k](b);const m=new T.Mesh(b.geo(),solid);m.castShadow=m.receiveShadow=true;m.q=q;mroot.add(m)}};
 W.showMarks=(pos,sel,c)=>{for(const m of mroot.children){m.visible=!m.q.hit;const p=pos(m.q);m.position.set(p.x,p.y+(m.q.k==='balloon'?Math.sin(c*1.3)*.25:0),p.z)}ptr.visible=!!sel;if(sel){const d=Math.hypot(sel.x-cam.position.x,sel.z-cam.position.z)/60;ptr.scale.setScalar(Math.max(.8,d));ptr.position.set(sel.x,sel.y+sel.r+1.6*Math.max(.8,d)+Math.sin(c*4)*.35,sel.z);ptr.rotation.y=c*1.5}};

 /* ===== smoke, fire, dust: one cloud of soft points ===== */
 const NP=900,parts=Array.from({length:NP},()=>({l:0})),pg=new T.BufferGeometry(),pp=new Float32Array(NP*3),pc=new Float32Array(NP*4),ps=new Float32Array(NP);pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('col',new T.BufferAttribute(pc,4));pg.setAttribute('sz',new T.BufferAttribute(ps,1));
 const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:500}},vertexShader:'attribute vec4 col;attribute float sz;uniform float k;varying vec4 c;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(sz*k/max(.6,-p.z),420.);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec4 c;void main(){vec2 u=gl_PointCoord-.5;float r=length(u)*2.;float a=smoothstep(1.,.25,r);if(a*c.a<.01)discard;gl_FragColor=vec4(c.rgb*(1.12-.5*(u.y+.5)),a*c.a);\n#include <encodings_fragment>\n}'});
 const cloud=new T.Points(pg,pm);cloud.frustumCulled=false;cloud.renderOrder=5;scene.add(cloud);let pi=0;
 W.puff=(x,y,z,vx,vy,vz,s,c,a=.6,l=1,o={})=>{const p=parts[pi=(pi+1)%NP];_c.set(c);Object.assign(p,{x,y,z,vx,vy,vz,s,a,l,m:l,r:_c.r,g:_c.g,b:_c.b,gr:o.gr||0,grow:o.grow??1.2,drag:o.drag??1.6})};
 const ND=130,debris=Array.from({length:ND},()=>({l:0})),dm=new T.InstancedMesh(new T.DodecahedronGeometry(.5,0),new T.MeshStandardMaterial({roughness:.9}),ND);dm.castShadow=true;dm.frustumCulled=false;scene.add(dm);for(let i=0;i<ND;i++)dm.setColorAt(i,_c.set('#888'));let di=0;
 function debrisAt(x,y,z,v,c,s){di=(di+1)%ND;const a=Math.random()*6.3;debris[di]={x,y,z,vx:Math.cos(a)*v*Math.random(),vy:3+Math.random()*v,vz:Math.sin(a)*v*Math.random(),s,l:2.4,rx:Math.random()*6,w:(Math.random()-.5)*16};dm.setColorAt(di,_c.set(c));dm.instanceColor.needsUpdate=true}
 const rnd=(a,b)=>a+Math.random()*(b-a);
 W.boom=(x,y,z,r,o={})=>{flash.position.set(x,y+2,z);flashL=1;const n=Math.round(12+r*7);for(let i=0;i<n;i++){const a=rnd(0,6.3),u=rnd(.2,1),v=r*rnd(1,3.2);W.puff(x,y+.3,z,Math.cos(a)*v*u,rnd(.4,2.6)*r,Math.sin(a)*v*u,r*rnd(.4,.85),['#fff3c4','#ffc14a','#ff8a2a','#f2571c'][Math.random()*4|0],.95,rnd(.25,.6),{drag:4,grow:2.2})}
  for(let i=0;i<n;i++){const a=rnd(0,6.3),v=r*rnd(.3,1.3);W.puff(x+rnd(-.4,.4)*r,y+rnd(0,.7)*r,z+rnd(-.4,.4)*r,Math.cos(a)*v,rnd(.4,1.5)*r*.8,Math.sin(a)*v,r*rnd(.5,1),o.air?'#5b5a5c':['#4b443d','#6b6157','#8a7f70'][Math.random()*3|0],.62,rnd(1.1,2.6),{drag:2.2,grow:.9})}
  if(!o.air)for(let i=0;i<6+r*3;i++)debrisAt(x,y+.3,z,5+r*1.6,Math.random()<.5?M.land[1]:M.rock,rnd(.12,.42))};
 W.muzzle=(p,d,r)=>{flash.position.set(p.x,p.y,p.z);flashL=.9;for(let i=0;i<16;i++){const v=rnd(3,20);W.puff(p.x,p.y,p.z,d.x*v+rnd(-2,2),d.y*v+rnd(-1,2),d.z*v+rnd(-2,2),rnd(.4,1.1)*r,['#fff3c4','#ffc14a','#d9d2c6'][i%3],.85,rnd(.15,.7),{drag:5,grow:2.4})}};
 W.debris=debrisAt;

 /* ===== shells, tracers, aiming marks ===== */
 const sg=(()=>{const b=new Build();b.add(CYL,'#d9b04c',{at:[0,0,.35],s:[.34,.8,.34],rot:[Math.PI/2,0,0]});b.add(CONE,'#c23a22',{at:[0,0,-.35],s:[.34,.7,.34],rot:[-Math.PI/2,0,0]});return b.geo()})(),shellM=[0,1,2].map(()=>{const m=new T.Mesh(sg,new T.MeshBasicMaterial({vertexColors:true,fog:false}));m.visible=false;scene.add(m);return m});
 const NT=36,trc=new T.InstancedMesh(new T.BoxGeometry(.07,.07,2.6),new T.MeshBasicMaterial({color:'#ffe27a',fog:false}),NT),tr=Array.from({length:NT},()=>({l:0}));trc.frustumCulled=false;scene.add(trc);let ti=0;
 W.tracer=(p,d,far)=>{ti=(ti+1)%NT;tr[ti]={x:p.x,y:p.y,z:p.z,d:{...d},l:Math.min(far,170)/170,q:new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,-1),new T.Vector3(d.x,d.y,d.z))}};
 W.showShells=list=>{shellM.forEach((m,i)=>{const s=list[i];m.visible=!!s;if(!s)return;m.position.set(s.x,s.y,s.z);_v.set(s.vx,s.vy,s.vz).normalize();m.quaternion.setFromUnitVectors(new T.Vector3(0,0,-1),_v);const d=m.position.distanceTo(cam.position);m.scale.setScalar(s.size*clamp(d/26,1,3.2))})};
 /* what the point looks like on the screen: x,y in -1..1, and whether it is in front */
 W.project=(x,y,z)=>{_v.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);const f=_v.z<0;_v.applyMatrix4(cam.projectionMatrix);return{x:_v.x,y:_v.y,front:f}};

 let w0=1,h0=1;W.resize=(w,h)=>{if(w<2||h<2)return;w0=w;h0=h;R.setPixelRatio(Math.min(devicePixelRatio||1,W.low?1:1.75));R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
 let slow=0,frames=0;
 W.render=(dt,clock)=>{
  /* a slow phone gets fewer pixels and smaller shadows */
  if(frames++>40&&!W.low){slow=slow*.97+(dt>.038?.03:0);if(slow>.6){W.low=true;sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}W.resize(w0,h0)}}
  pm.uniforms.k.value=h0*R.getPixelRatio()/(2*Math.tan(cam.fov*Math.PI/360));skyU.t.value=clock;dome.position.copy(cam.position);
  flashL=Math.max(0,flashL-dt*5);flash.intensity=flashL*9;
  if(wmesh&&(frames&1)){const P=wmesh.geometry.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i);P.setY(i,Math.sin(x*.8+clock*1.5+z)*.07+Math.sin(z*1.3-clock*1.1+x*.3)*.06)}P.needsUpdate=true}
  parts.forEach((p,i)=>{if(p.l>0){p.l-=dt;const k=Math.max(0,1-p.drag*dt);p.vx*=k;p.vy=p.vy*k-p.gr*dt;p.vz*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.s+=p.grow*dt;const f=clamp(p.l/p.m*1.6,0,1);pp[i*3]=p.x;pp[i*3+1]=p.y;pp[i*3+2]=p.z;pc[i*4]=p.r;pc[i*4+1]=p.g;pc[i*4+2]=p.b;pc[i*4+3]=p.a*f;ps[i]=p.s}else{ps[i]=0;pc[i*4+3]=0}});pg.attributes.position.needsUpdate=pg.attributes.col.needsUpdate=pg.attributes.sz.needsUpdate=true;
  debris.forEach((d,i)=>{if(d.l>0){d.l-=dt;d.vy-=M.g*1.3*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;const g=H(d.x,d.z);if(d.y<g+.05){d.y=g+.05;d.vy*=-.3;d.vx*=.6;d.vz*=.6;d.w*=.5}d.rx+=d.w*dt;const s=d.s*Math.min(1,d.l*2);_m.compose(_v.set(d.x,d.y,d.z),_q.setFromEuler(_e.set(d.rx,d.rx*.7,0)),_s.set(s,s,s))}else _m.makeScale(0,0,0);dm.setMatrixAt(i,_m)});dm.instanceMatrix.needsUpdate=true;
  tr.forEach((q,i)=>{if(q.l>0){q.l-=dt;q.x+=q.d.x*170*dt;q.y+=q.d.y*170*dt;q.z+=q.d.z*170*dt;_m.compose(_v.set(q.x,q.y,q.z),q.q,_s.set(1,1,1))}else _m.makeScale(0,0,0);trc.setMatrixAt(i,_m)});trc.instanceMatrix.needsUpdate=true;
  cam.updateMatrixWorld();R.render(scene,cam)};
 return W}
window.TW={makeWorld,MAPS,ZONE,MAT,clamp,mulberry};
}
