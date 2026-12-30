/* Tanks War 2: the rules, the computer enemy, the inside of the tank. */
{
const $=i=>document.getElementById(i),{MAPS,ZONE,MAT,clamp}=TW,rnd=(a,b)=>a+Math.random()*(b-a),PI=Math.PI,DEG=PI/180;
const{tr:_t,digits:_d}=LANG;
const angd=(a,b)=>{let d=(a-b)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;return d};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ===== numbers you can tune ===== */
const TIME=[30,20],SHOT=[15,10],READY=3,FASTER=15,CHARGE=3.2; // TIME: seconds in which both tanks may drive, at first and in the second half (after 15 shots, or once a tank is down to half its health). SHOT: seconds to aim and fire after that. READY: what the other tank still gets when the shooter ends the time early. CHARGE: seconds to fill the gun
// d: damage of a direct hit, range: reach in metres at full power and 45 degrees, r: blast radius, wall: damage to shelters, cr: crater [radius, depth], mg: machine-gun hits that destroy the shell, always the same number.
// The enemy field reaches from 15 to 70 m behind the border. On flat ground a shell flies range x power x sin(2 x barrel angle), on every battlefield and for both players.
// Swift and Triple reach the far end from anywhere, Flame from the middle of the own field, Heavy only from close to the border
const GUNS=[
 {k:'Swift',d:16,range:190,r:2.6,wall:42,cr:[1.2,.35],mg:0,n:99,size:.75,c:'#7fd6ff',boom:1.5,t:'reaches the whole field, cannot be shot down'},
 {k:'Triple',d:11,count:3,range:152,r:4,wall:30,cr:[1.7,.5],mg:12,n:6,size:.8,c:'#ffd23f',boom:2,t:'three shells, one after another'},
 {k:'Flame',d:14,burn:1,range:120,r:6,wall:36,cr:[1.6,.3],mg:12,n:4,size:1.1,c:'#ff8a2a',boom:3,t:'sets the ground on fire'},
 {k:'Heavy',d:42,range:92,r:8,wall:64,cr:[3.8,1.25],mg:8,n:4,size:1.5,c:'#ff5a48',boom:4.4,t:'most damage, drive close to the border to reach the far end'}];
for(const g of GUNS)g.v=Math.sqrt(g.range*9.8);
const FIRE={r:5.2,turns:4,dps:2.6}; // burning ground: size, how many shots it lasts, damage per second while a tank stands in it
const SPEED=6.6,PIT=[-7,80],MGP=[-4,68],BELT=60,GAP=.42;
const MODES=[['Easy',.2],['Medium',.11],['Hard',.045],['2 Players',0]];
/* ===== state ===== */
let W=null;const S={prac:false,tr:null,Q:null,qi:0,pt:0,trh:true,glass:15,radar:true,nradar:true,help:false,nhelp:false,phase:'menu',mode:0,map:0,clk:true,n:0,turn:0,first:0,tl:30,rush:false,wins:[0,0],T:[],me:0,hero:0,ch:[0,1]};
try{const o=JSON.parse(localStorage.getItem('tw2')||'{}');S.mode=clamp(o.mode|0,0,3);S.map=clamp(o.map|0,0,5);S.clk=o.clk??S.mode!==3;S.radar=o.radar!==false;S.nradar=o.nradar!==false;S.help=!!o.help;S.nhelp=!!o.nhelp;S.trh=o.trh!==false;S.seen=!!o.seen;S.glass=clamp(+(o.glass??15)||0,0,100);S.hero=clamp(o.hero|0,0,4)}catch{}
let keepClk=S.clk;
const save=()=>{try{localStorage.setItem('tw2',JSON.stringify({mode:S.tr?S.tr.was.mode:S.mode,map:S.tr?S.tr.was.map:S.map,clk:S.prac||net?keepClk:S.clk,glass:S.glass,radar:S.radar,nradar:S.nradar,help:S.help,nhelp:S.nhelp,trh:S.trh,seen:S.seen,hero:S.hero}))}catch{}};
let sh=null,shells=[],left=0,gapT=0,vol=[0,0],roam=null,clock=0,wait=0,rushT=0,lastSec=0,msgT=0,shake=0,paused=false,ai=null,mgOn=false,mgT=0,belt=BELT,scope=false,hurtA=0,fov=50,vp=0,pw=0,charging=false,nextStep=null,stat=null,orbit=0,swing=0,assist=0,acc=0,eye=0;
let net=null,room=null;const two=()=>S.mode===3&&!net,bots=()=>S.mode!==3&&!net&&!S.tr,half=()=>S.n>=FASTER||S.T.some(t=>t.hp<=50),secs=()=>S.ready?READY:(S.phase==='aim'||S.phase==='ai'?SHOT:TIME)[half()?1:0],g0=()=>MAPS[S.map].g,vk=()=>Math.sqrt(g0()/9.8);
const name=i=>net&&net.watch?net.nms[i]:net&&i!==net.me&&net.nm?net.nm:_t(net?(i===net.me?'You':'Friend'):two()?'Player {0}':i?'Enemy':'You',i+1),human=i=>net?i===(net.watch?S.me:net.me):two()||i===0,mine=()=>(S.phase==='aim'||S.phase==='move'&&S.turn===S.me)&&!paused&&!(net&&net.watch);
const dirOf=(yaw,pit)=>({x:-Math.sin(yaw)*Math.cos(pit),y:Math.sin(pit),z:-Math.cos(yaw)*Math.cos(pit)});
const canGuard=()=>!paused&&human(S.me)&&S.turn!==S.me&&(S.phase==='ai'||S.phase==='fly');

const {CH,face,ACT,BIO}=HEROES,moods=['',''],moodT=[0,0];
function newField(seed){W.build(S.map,seed||Math.random()*1e9|0);S.T=[0,1].map(i=>({x:0,z:(i?-1:1)*60,y:0,hull:i?PI:0,yaw:i?PI:0,pit:25*DEG,mg:0,hp:100,gun:0,ammo:GUNS.map(g=>g.n),fired:0,sp:0,heat:0,chip:0,marks:[],last:GUNS.map(()=>null)}));for(const t of S.T)t.y=W.H(t.x,t.z);S.T.forEach((t,i)=>W.place(i,t,false,1));S.F=[];S.h0=W.holes.length;shells=[];left=0;roam=null;sh=null;W.showShells([])}
function begin(seed){newField(seed);if(net)net.seed=seed;S.ch=net?S.ch:[S.hero,(S.hero+1+(Math.random()*4|0))%5];S.n=0;S.rush=false;rushT=0;S.turn=S.first;S.first=1-S.first;S.me=net?net.watch?S.me:net.me:two()?S.turn:0;scope=false;stat=[{h:0,s:0},{h:0,s:0}];$('rush').hidden=true;paused=pm=false;cracks();moodT[0]=moodT[1]=0;if(two())hand(S.turn,_t('Your turn. Drive, then aim and fire.'),turn);else turn()}
/* two players share the phone: nobody sees the other side's view */
function hand(i,t,fn){S.phase='hand';nextStep=()=>{S.me=i;fn()};$('hn').textContent=name(i);$('ht').textContent=t;view()}
let msgKeep=0;function say(a,t=1.5,b=''){const e=$('msg');e.textContent=a;if(b){const s=document.createElement('small');s.textContent=b;e.append(s)}msgT=t}
/* a turn: first both tanks may drive, then both stand still and one of them fires */
function turn(){const t=S.T[S.turn];S.F=S.F.filter(f=>f.n>S.n);roam=null;ai=null;wait=.7;S.phase='move';S.ready=false;S.tl=secs();lastSec=0;pw=0;charging=false;if(t.ammo[t.gun]<1)t.gun=0;
 if(S.clk&&half()&&!S.rush){S.rush=true;rushT=2.2;$('rush').hidden=false;SND.rush()}
 if(net){net.held=net.stopped=false;net.wait=0;net.shot=null;net.ev=[];net.prog={}}if(human(S.turn))S.me=S.turn;const md=$('mode');md.classList.remove('new');void md.offsetWidth;md.classList.add('new');SND.turn2(S.turn===S.me);if(net&&!S.n)say('',3,_t(radarOn()?'With radar':'Without radar')+' · '+_t(helpOn()?'With aiming help':'Without aiming help'));else say('',0);
 mgOn=false;belt=BELT;scope=false;view()}
/* the shooter needs no more time: it stands still, the other tank gets three more seconds */
function ready(far){if(S.phase!=='move'||S.ready)return;if(two()||S.prac){shoot();return}if(!far&&S.clk&&S.tl<=READY)return;S.ready=true;S.tl=READY;lastSec=0;rushT=0;$('rush').hidden=true;SND.alarm();if(S.turn===S.me){say(_t('You stopped'),1.4,_t(net?'Your friend has 3 seconds':'The enemy has 3 seconds'));if(net)send({ev:{id:net.id,n:S.n,k:'ready'}})}else say(_t(net?'Your friend is about to fire!':'The enemy is about to fire!'),1.8,_t('3 seconds to take cover'));if(bots()&&roam&&!roam.p&&Math.random()<[.4,.8,1][S.mode]&&sees(S.T[0],S.T[1])){roam.w=.2;roam.n=1}view()}
/* everybody stands still, now the shot */
function shoot(){if(net&&net.me===S.turn&&!net.stopped){net.stopped=true;send({ev:{id:net.id,n:S.n,k:'stop'}})}S.ready=false;for(const t of S.T)t.sp=0;S.phase=human(S.turn)?'aim':'ai';S.tl=secs();lastSec=0;pw=0;charging=false;if(S.phase==='ai'){ai=null;wait=.5;say(_t(net?'Your friend is aiming':'The enemy is aiming'),1.4,_t('Your machine gun is ready'))}else say(_t('Fire when ready'),1.5,_t('Hold to fill the power, let go to fire'));view()}
/* out of time before the shot: the turn is lost */
function skip(){if(net&&S.turn===net.me)send({shot:{id:net.id,n:S.n,skip:1}});SND.late();S.T[S.turn].fired++;say(_t(S.turn===S.me?'Time is up!':'No shot'),1.2,_t(S.turn===S.me?'No shot this turn':'Out of time'));S.phase='settle';wait=1.3;view()}

/* ===== shells: the same steps for the real shot, the aiming marks and the computer's thinking ===== */
const muzzle=(t,yaw=t.yaw,pit=t.pit)=>{const d=dirOf(yaw,pit);return{d,x:t.x+d.x*1.6,y:t.y+1.96+d.y*1.6,z:t.z+d.z*1.6}};
function launch(i,gi,yaw,pit,at,p=1){const m=muzzle(at||S.T[i],yaw,pit),v=GUNS[gi].v*vk()*Math.sqrt(p); // half the power flies half as far
 return launch2(i,gi,m,v)}
function launch2(i,gi,m,v){return{x:m.x,y:m.y,z:m.z,vx:m.d.x*v,vy:m.d.y*v,vz:m.d.z*v,g:gi,by:i,go:0,x0:m.x,z0:m.z,size:GUNS[gi].size,t:0,pt:S.pt}}
const inTank=(s,t)=>{const dy=s.y-t.y;if(dy<-.2||dy>2.65)return false;const dx=s.x-t.x,dz=s.z-t.z;if(dx*dx+dz*dz>12)return false;const c=Math.cos(t.hull),n=Math.sin(t.hull),u=dx*c-dz*n,v=dx*n+dz*c;return Math.abs(u)<1.85&&Math.abs(v)<2.75};
function advance(s){const v=Math.hypot(s.vx,s.vy,s.vz),dt=.4/v;s.t+=dt;s.vy-=g0()*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.go+=.4;s.dt=dt;
 if(S.Q&&!s.by){const i=markAt(s);if(i>=0){s.mk=i;return'mark'}}
 if(inTank(s,S.T[1-s.by]))return'tank';
 const b=W.hitBlock(s.x,s.y,s.z);if(b){s.b=b;return'block'}
 if(s.y<40&&s.y<=W.H(s.x,s.z))return'ground';
 if(s.go>600)return'out';return''}
function trace(i,gi,yaw,pit,at,p){const s=launch(i,gi,yaw,pit,at,p);let r;while(!(r=advance(s)));s.r=r;return s}
const flash=(i,k)=>{const t=S.T[i],d=dirOf(t.yaw,t.pit);W.tanks[i].rec=1;W.muzzle({x:t.x+d.x*4.7,y:t.y+1.96+d.y*4.7,z:t.z+d.z*4.7},d,.7+k*.25)};
/* the shot stops the clock: both tanks stay exactly where they are until the shells have landed */
function spawn(){const i=S.turn,t=S.T[i],c=GUNS[t.gun].count||1,j=c-left,e=c>1?[0,.011,-.011][j]:0,y=t.yaw+e,p=t.pit+(c>1?[0,.012,-.012][j]:0);left--;gapT=GAP;const s=launch(i,t.gun,y,p,null,pw);s.pw=pw;s.yaw=y;s.pit=p;s.acc=0;s.j=j;if(bots()&&!human(1-i))s.bot=planBot(s);shells.push(s);flash(i,t.gun);SND.fire(t.gun,i!==S.me);if(i===S.me&&!calm)shake=.6+t.gun*.3}
function fire(){const i=S.turn,t=S.T[i],g=GUNS[t.gun];charging=false;pw=clamp(pw,.03,1);if(helping()&&!(net&&net.watch)){for(const k of['x','z','hull','yaw','pit'])t[k]=+t[k].toFixed(4);t.y=W.H(t.x,t.z);const z=aimHelp(true);if(z&&z.k==='hit'&&pw>=z.lo&&pw<=z.hi){pw=z.p;t.yaw=+z.yaw.toFixed(4)}}t.last[t.gun]=pw;if(net&&i===net.me){for(const k of['x','z','hull','yaw','pit'])t[k]=+t[k].toFixed(4);pw=+pw.toFixed(4);t.y=W.H(t.x,t.z);send({shot:{id:net.id,n:S.n,g:t.gun,pw,x:t.x,z:t.z,hull:t.hull,yaw:t.yaw,pit:t.pit}})}for(const q of S.T)q.sp=0;t.marks=[...t.marks.slice(-2),Object.assign([],{pw,pit:t.pit,g:t.gun})];t.fired++;if(t.ammo[t.gun]<99)t.ammo[t.gun]--;stat[i].s++;scope=false;vol=[0,0];left=g.count||1;gapT=0;
 for(let k=0;k<10;k++){const a=k*.63;W.puff(t.x+Math.cos(a)*2.4,t.y+.4,t.z+Math.sin(a)*2.4,Math.cos(a)*4,.6,Math.sin(a)*4,.8,MAPS[S.map].land[2],.4,1)}
 const fly=()=>{S.phase='fly';if(two())belt=BELT;mgOn=false;swing=0;if(S.me!==i){SND.alarm();say(_t('{0} incoming!',_t(g.k)),1.8,_t(g.mg?'Aim at it and hold the machine gun':'Too fast to shoot down'))}spawn();view()};
 if(two())hand(1-i,_t('Player {0} fired {1} at you. '+(g.mg?'Stop it with the machine gun, then it is your turn.':'It is too fast to stop. After it, it is your turn.'),i+1,_t(g.k)),fly);else fly()}
/* the computer uses its machine gun too */
function planBot(s){const c=[.12,.24,.38][S.mode]*[0,.7,1,1.4][s.g],p=trace(s.by,s.g,s.yaw,s.pit,null,s.pw);return{at:p.go*rnd(.55,.85),from:p.go*.35,hit:Math.random()<c,n:0,on:s.g>0&&(p.r==='tank'||Math.hypot(p.x-S.T[1].x,p.z-S.T[1].z)<16)}}
function stepShells(dt){const enemy=S.turn!==S.me,seeing=!!(net&&net.watch),far=net&&(!enemy||seeing),sl=dt*(enemy||far?GUNS[S.T[S.turn].gun].mg?.55:1:1.1);if(left>0&&(gapT-=sl)<=0)spawn();
 for(const s of[...shells]){s.acc+=sl;let r='';if(far){/* my shell at my friend: their phone decides what happens to it, this one only follows */const e=net.ev.find(q=>q.j===s.j);if(e&&s.go>=e.go-.5){s.x=e.x;s.y=e.y;s.z=e.z;if(e.k==='down'){down(1-s.by,s);continue}if(e.k==='block')s.b=W.blocks[e.b]||null;r=e.k}else{const lim=e?e.go:(net.prog[s.j]||0)+6;while(s.acc>0&&s.go<lim){const c={...s},q=advance(c);if(q&&!e){s.acc=0;break}Object.assign(s,c);s.acc-=s.dt}s.acc=Math.min(s.acc,.1)}}else while(s.acc>0&&!r){r=advance(s);s.acc-=s.dt}const g=GUNS[s.g],bot=s.bot;
  if(g.burn)W.puff(s.x,s.y,s.z,0,.3,0,.7,Math.random()<.5?'#ff8a2a':'#ffc14a',.8,.5,{grow:.6});W.puff(s.x,s.y,s.z,0,.3,0,.3*g.size,'#e9e4da',.5,.9,{grow:.8});if(enemy)W.puff(s.x,s.y,s.z,0,0,0,.55*g.size,g.c,.9,.12,{grow:0});
  if(!r&&bot&&bot.on&&s.go>bot.from&&(bot.n-=dt)<=0){bot.n=.09;const t=S.T[1-s.by],e=1.5,d={x:s.x-t.x+rnd(-e,e),y:s.y-t.y-2.7+rnd(-e,e),z:s.z-t.z+rnd(-e,e)},l=Math.hypot(d.x,d.y,d.z);W.tracer({x:t.x,y:t.y+2.7,z:t.z},{x:d.x/l,y:d.y/l,z:d.z/l},l);if(s.go>bot.at&&bot.hit){down(1-s.by,s);continue}}
  if(r){if(net&&enemy&&!seeing)tell2(s,r);land(s,r)}}
 if(net&&enemy&&!seeing)progress();
 sh=shells[0]||null;if(!shells.length&&left<=0)settle()}
const drop=s=>{shells=shells.filter(q=>q!==s);sh=shells[0]||null};
function down(i,s){if(S.tr)S.tr.down=1;if(net&&i===net.me)tell2(s,'down');W.boom(s.x,s.y,s.z,1.8,{air:1});SND.boom(2,.7);say(_t('Shell destroyed!'),1.8,_t(i===S.me?'Great shooting':net?'Your friend shot it down':'The enemy shot it down'));react(i,true);drop(s)}
function settle(){S.phase='settle';wait=1.9;mgOn=false;view()}
function land(s,r){const g=GUNS[s.g],me=S.me;drop(s);let note='';
 if(S.tr&&r==='out')s.y=-99;if(r==='out'){say(_t('Missed'),1.4);if(S.tr&&!s.by)trainBlast(s,r);return}
 S.T[s.by].marks[S.T[s.by].marks.length-1].push([s.x,s.z]);if(s.by===S.me)eye=Math.atan2(s.y-S.T[S.me].y-3,Math.hypot(s.x-S.T[S.me].x,s.z-S.T[S.me].z));W.boom(s.x,s.y,s.z,g.boom);const far=Math.hypot(s.x-S.T[me].x,s.z-S.T[me].z);SND.boom(g.boom*1.6,clamp(1.2-far/130,.3,1));if(!calm)shake=Math.max(shake,clamp(g.boom*3/(far+4),0,1.6));
 {let broke=0,mat='';for(const b of W.blocks){if(b.hp<=0)continue;const d=Math.max(0,Math.hypot(s.x-b.x,s.z-b.z,(s.y-b.y-b.h/2)*.6)-b.w*.45),k=s.b===b?1.15:d<g.r*.75?.75*(1-d/(g.r*.75)):0;if(k){if(W.harm(b,g.wall*k*MAT[b.mat].m[s.g]))broke++;if(s.b===b)mat=W.NAME[b.mat]}}
  if(mat){SND.brick();note=broke?'The cover is broken':'The cover held'}W.dig(s.x,s.z,g.r,g.wall*MAT.earth.m[s.g]);
  if(r==='ground'||s.y<W.H(s.x,s.z)+1.2)W.crater(s.x,s.z,g.cr[0],g.cr[1]*(r==='tank'?.4:1));
  if(g.burn){S.F.push({x:s.x,z:s.z,r:FIRE.r,n:S.n+FIRE.turns+1});note='The ground is on fire'}}
 let any=0;S.T.forEach((t,i)=>{if(t.hp<=0)return;const direct=r==='tank'&&i!==s.by,d=Math.max(0,Math.hypot(s.x-t.x,s.y-t.y-1.2,s.z-t.z)-2);let q=direct?g.d:d<g.r?g.d*.6*(1-d/g.r):0;if(q&&!direct&&covered(s,t)){q*=.3;if(q>=.5)note='Cover saved most of it'}q=Math.round(q);if(!q)return;any=1;if(i!==s.by&&!vol[i])stat[s.by].h++;vol[i]+=q;hurt(i,q);say(_t(i===me&&!two()?'You are hit':i!==s.by?(direct?'Direct hit':'Near hit'):'Too close')+' \u2066−'+_d(vol[i])+'\u2069',2,_t(note))});
 if(!any&&!vol[0]&&!vol[1])say(_t(r==='block'?'Hit the cover':'Missed'),1.6,_t(note));
 hud();if(S.tr&&!s.by)trainBlast(s,r)}
const covered=(s,t)=>{for(let k=.12;k<.8;k+=.06)if(W.hitBlock(s.x+(t.x-s.x)*k,Math.max(s.y,t.y+.5)+(t.y+1-s.y)*k*.5,s.z+(t.z-s.z)*k))return true;return false};
function hurt(i,q,soft){const t=S.T[i];if(t.hp<=0)return;if(S.tr)q=Math.min(q,t.hp-1);if(!soft){react(i,false);react(1-i,true)}q=Math.min(q,t.hp);t.hp-=q;if(soft){if(i===S.me)hurtA=Math.max(hurtA,.5);hud();cracks()}else if(i===S.me){hurtA=1;SND.hit();cracks();if(!calm)shake=2.2}else for(let k=0;k<12;k++)W.debris(t.x,t.y+1.5,t.z,8,'#ffb84a',.12);
 if(t.hp<=0){W.boom(t.x,t.y+1,t.z,5.5);SND.boom(8);for(let k=0;k<22;k++)W.debris(t.x,t.y+1.5,t.z,12,i?'#a4512f':'#5f7a4b',.5);if(S.phase==='move'){say(_t(i===S.me?'You burned out':'The other tank burned out'),2);settle()}}}
/* standing in fire hurts while the tanks can move */
function burn(dt){for(const[i,t]of S.T.entries()){if(net&&i!==net.me)continue;if(!S.F.some(f=>Math.hypot(f.x-t.x,f.z-t.z)<f.r+1))continue;t.heat+=dt*FIRE.dps;if(t.heat>=1){const q=Math.floor(t.heat);t.heat-=q;hurt(i,q,true);if(i===S.me&&t.hp>0)say(_t('You are burning!'),.8,_t('Drive out of the fire'))}}}
function finish(){if(net){if(net.watch||net.me===S.turn){S.phase='sync';return}net.sum={id:net.id,n:S.n,hp:S.T.map(t=>t.hp),b:W.blocks.filter(b=>b.hp<b.m).map(b=>[b.id,Math.round(b.hp*10)/10]),f:S.F.map(f=>[+f.x.toFixed(1),+f.z.toFixed(1),f.n]),h:W.bumps.map(b=>+b.h.toFixed(2))};send({sum:net.sum})}close()}
function close(){if(S.tr){trainNext();return}const d=S.T.map(t=>t.hp<=0);if(d[0]||d[1]){over(d[0]&&d[1]?-1:d[0]?1:0);return}if(S.prac)S.T[0].ammo=GUNS.map(q=>q.n);else S.turn=1-S.turn;S.n++;if(two()&&S.me!==S.turn)hand(S.turn,_t('Your turn. Drive, then aim and fire.'),turn);else turn()}
function over(w){if(w>=0)S.wins[w]++;S.phase='over';orbit=0;pm=false;const f=S.T[w<0?0:1-w],good=net?w===S.me:two()||w===0;S.focus=f;$('res').textContent=_t(w<0?'Both tanks destroyed':two()?'Player {0} wins!':good?'Victory!':'You lost',w+1);
 if(net&&net.watch){$('res').textContent=w<0?_t('Both tanks destroyed'):put('{0} wins!',name(w));$('tally').textContent=name(0)+' '+_d(S.wins[0])+' : '+_d(S.wins[1])+' '+name(1)+'. '+_t('You are watching. The next battle starts soon')}else $('tally').textContent=(net?_t('You {0}, Friend {1}.',S.wins[net.me],S.wins[1-net.me]):_t(two()?'Player 1: {0}, Player 2: {1}.':'You {0}, Enemy {1}.',...S.wins))+' '+(two()?'':_t('You hit with {0} of {1} shots.',stat[S.me].h,stat[S.me].s));
 $('faces').innerHTML=w<0?S.ch.map(c=>`<i>${face(c,'ko')}</i>`).join(''):`<i class="w">${face(S.ch[w],'star')}</i><q>${_t(ACT[S.ch[w]].win)}</q><i>${face(S.ch[1-w],'cry')}</i>`;$('next').disabled=false;$('next').textContent=_t('Play again');SND.sting(w>=0&&good?'win':'lose');say('',0);view()}
/* the heroes in the top corners react to what happens */
function react(i,joy){const a=ACT[S.ch[i]],[m,t]=(joy?a.joy:a.bad)[Math.random()*3|0];moods[i]=m;moodT[i]=2.6;hud();const b=$('say'+(i===S.me?0:1));b.textContent=_t(t);b.hidden=false;clearTimeout(b.t);b.t=setTimeout(()=>b.hidden=true,2400)}

/* ===== driving: hold a direction, the tank turns its tracks that way and goes ===== */
function drive(t,wx,wz,dt,f){const l=Math.hypot(wx,wz);if(l<.1){t.sp*=Math.max(0,1-dt*6);}
 else{wx/=l;wz/=l;let want=Math.atan2(-wx,-wz),rev=false;if(Math.abs(angd(want,t.hull))>PI/2+.05){want+=PI;rev=true}const d=angd(want,t.hull),tr=clamp(d,-2.4*dt,2.4*dt);t.hull+=tr;const go=Math.max(0,Math.cos(d))**3*SPEED*(rev?.85:1);t.sp+=(go*(rev?-1:1)-t.sp)*Math.min(1,dt*4)}
 let hitE=false;if(Math.abs(t.sp)>.05){const fx=-Math.sin(t.hull),fz=-Math.cos(t.hull),slope=(W.H(t.x+fx*Math.sign(t.sp),t.z+fz*Math.sign(t.sp))-t.y),k=clamp(1-slope*.6,.45,1.15);const p={x:t.x+fx*t.sp*k*dt,z:t.z+fz*t.sp*k*dt};if(W.push(p,1.95))hitE=true;
  const nx=clamp(p.x,-ZONE.x,ZONE.x),az=clamp(p.z*f,ZONE.z0,ZONE.z1);if(nx!==p.x||az!==p.z*f)hitE='edge';t.x=nx;t.z=az*f;if(Math.random()<dt*24)W.puff(t.x-fx*Math.sign(t.sp)*2.6+rnd(-1.4,1.4),t.y+.3,t.z-fz*Math.sign(t.sp)*2.6,rnd(-1,1),rnd(.6,1.6),rnd(-1,1),.7,MAPS[S.map].land[2],.38,1.4)}
 const y=W.H(t.x,t.z);t.y+=(y-t.y)*Math.min(1,dt*12);return hitE}
const sees=(a,b)=>{const y0=a.y+2.8,y1=b.y+2.2,n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/1.1);for(let i=2;i<n-1;i++){const k=i/n,x=a.x+(b.x-a.x)*k,y=y0+(y1-y0)*k,z=a.z+(b.z-a.z)*k;if(y<W.H(x,z)||W.hitBlock(x,y,z))return false}return true};

/* ===== the computer: looks for a place that is covered and still gives a clear shot, drives there, aims with some error ===== */
/* the power that carries a shell from one tank to the other at a given barrel angle, or 0 */
function power(gi,a,from,to){const v=GUNS[gi].v*vk(),R=Math.hypot(to.x-from.x,to.z-from.z)-1.6*Math.cos(a),h=to.y+1.2-from.y-1.96-1.6*Math.sin(a),c=Math.cos(a),q=2*c*c*(R*Math.tan(a)-h);if(q<=0)return 0;const p=g0()*R*R/q/(v*v);return p>.03&&p<=1?p:0}
const ANG=[[10,16,24,36],[16,26,40],[18,28,42],[24,34,44]];
function shots(gi,from,to){return ANG[gi].map(d=>({a:d*DEG,p:power(gi,d*DEG,from,to)})).filter(q=>q.p)}
/* aiming help (a choice): with the barrel as it stands now, the power that carries this shell into the enemy tank. It is tried out with the same steps as the real shot.
   k: hit = let go in the green and it hits, turn / cover / up / down / far = why there is no green yet. lo..hi is the zone on the gauge */
const HELPW=.04,HELPY=1.2*DEG;let hp0=null,hpk='',hpt=0;
function aimHelp(now){const t=S.T[S.me],f=foe(),key=[t.x,t.z,t.yaw,t.pit,f.x,f.z].map(v=>v.toFixed(4)).join()+t.gun+S.n+S.qi;if(key===hpk||!now&&clock-hpt<.1)return hp0;hpk=key;hpt=clock;
 const Y=Math.atan2(-(f.x-t.x),-(f.z-t.z)),e=angd(Y,t.yaw),c=power(t.gun,t.pit,t,f);if(!c){const up=power(t.gun,44*DEG,t,f);return hp0={k:!up?'far':t.pit<44*DEG?'up':'down'}}
 const z={k:'turn',e,p:c,yaw:t.yaw,lo:Math.max(0,c-HELPW),hi:Math.min(1,c+HELPW)};if(Math.abs(e)<HELPY+Math.atan2(1.5,Math.hypot(f.x-t.x,f.z-t.z))){z.k='cover';out:for(const yaw of Math.abs(e)<HELPY?[t.yaw,Y]:[t.yaw])for(const d of[0,.006,-.006,.012,-.012,.02,-.02,.03,-.03]){const p=+(c+d).toFixed(4);if(p<.03||p>1)continue;const u=trace(S.me,t.gun,yaw,t.pit,null,p);if(S.Q?u.r==='mark'&&u.mk===S.qi:u.r==='tank'){Object.assign(z,{k:'hit',p,yaw});break out}}}
 return hp0=z}
const helping=()=>(S.tr?S.tr.help&&!!S.Q.length&&!S.Q.every(q=>q.hit):helpOn())&&S.turn===S.me&&(S.phase==='aim'||S.phase==='move');
const clear=(a,b)=>{const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z));for(let i=1;i<=n;i++){const p={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n};if(W.push(p,2.1))return false}return true};
const hot=p=>S.F.some(f=>Math.hypot(f.x-p.x,f.z-p.z)<f.r+2.5);
function spotsFor(me,n,reach){const l=[];for(let i=0;i<n;i++)l.push({x:clamp(me.x+rnd(-reach,reach),-ZONE.x,ZONE.x),z:-clamp(-me.z+rnd(-reach,reach),ZONE.z0,ZONE.z1)});for(const b of W.blocks)if(b.hp>0&&!b.on&&b.z<0&&Math.random()<.35)l.push({x:clamp(b.x+rnd(-1,1),-ZONE.x,ZONE.x),z:-clamp(-b.z+4,ZONE.z0,ZONE.z1)});for(const h of W.holes)if(h.z<0&&h.d>1.2)l.push({x:h.x,z:-clamp(-h.z,ZONE.z0,ZONE.z1)});
 return l.filter(p=>{const d=Math.hypot(p.x-me.x,p.z-me.z);p.far=d;if(d<1||d>reach*1.4||hot(p)||!clear(me,p))return false;p.y=W.H(p.x,p.z);return true})}
function rate(p,gi){const foe=S.T[0],me=S.T[1],yaw=Math.atan2(-(foe.x-p.x),-(foe.z-p.z)),g=GUNS[gi];let b=null;if(me.ammo[gi]<1)return b;for(const q of shots(gi,p,foe)){const s=trace(1,gi,yaw,q.a,p,q.p),d=Math.hypot(s.x-foe.x,s.z-foe.z),v=(s.r==='tank'?g.d*(g.count?2.2:1)+(g.burn?9:0):s.r==='block'&&d<14?4+g.wall*(g.count||1)*MAT[s.b.mat].m[gi]*.08:d<g.r+1?g.d*.4+(g.burn?8:0):-8-d*.05)+rnd(-3,3)-(gi===me.prev?5:0);if(!b||v>b.v)b={v,gi,yaw,...q}}return b}
const bestShot=p=>[0,1,2,3].map(i=>rate(p,i)).filter(Boolean).sort((a,b)=>b.v-a.v)[0];
/* the enemy's own turn: drive to a place with a clear shot that is hard to see, then say it is ready */
function aiMove(dt){const t=S.T[1];if(wait>0){t.sp=0;if((wait-=dt)<=0){const l=spotsFor(t,14,24);if(!hot(t))l.push({x:t.x,z:t.z,y:t.y,far:0});let b=null;for(const p of l){const q=bestShot(p);if(!q)continue;const s=q.v-(sees(S.T[0],p)?[3,6,9][S.mode]:0)-p.far*.12+rnd(0,[10,5,1][S.mode]);if(!b||s>b.s)b={s,p}}ai={p:b?b.p:{x:t.x,z:t.z},t:0,min:rnd(3.5,8)}}return}
 if(!ai)return;ai.t+=dt;const dx=ai.p.x-t.x,dz=ai.p.z-t.z,d=Math.hypot(dx,dz);if(d>.7&&ai.t<11&&!S.ready)drive(t,dx,dz,dt,-1);else{drive(t,0,0,dt,-1);if(ai.t>ai.min)ready()}lookAt(t,dt)}
const lookAt=(t,dt)=>{const f=S.T[0],d=angd(Math.atan2(-(f.x-t.x),-(f.z-t.z)),t.yaw);t.yaw+=clamp(d,-dt*.5,dt*.5)};
/* then it aims, fills the power and fires, with an error that shrinks as it gets to know its gun */
function aiShoot(dt){const t=S.T[1],f=S.T[0];if(wait>0){if((wait-=dt)<=0){const q=bestShot(t)||{gi:0,a:8*DEG,p:.4,yaw:Math.atan2(-(f.x-t.x),-(f.z-t.z))},k=MODES[S.mode][1]*.88**t.fired,n=()=>rnd(-1,1)+rnd(-1,1);t.gun=t.prev=q.gi;ai={yaw:q.yaw+n()*k*.4,a:clamp(q.a+n()*k*.06,PIT[0]*DEG,PIT[1]*DEG),pw:clamp(q.p*(1+n()*k*.95),.04,1),w:rnd(.5,1.3)}}return}
 if(!ai)return;const dy=angd(ai.yaw,t.yaw),da=ai.a-t.pit;t.yaw+=clamp(dy,-dt*.75,dt*.75);t.pit+=clamp(da,-dt*.45,dt*.45);if(Math.abs(dy)<.003&&Math.abs(da)<.003&&(ai.w-=dt)<0||S.clk&&S.tl<3.200){pw+=dt/CHARGE;if(pw>=ai.pw||S.clk&&S.tl<.2){ai=null;fire()}}}
/* your turn: the enemy looks for shelter at the same time */
function aiRoam(dt){const t=S.T[1],f=S.T[0];if(!roam)roam={w:rnd(.6,3),n:[1,2,3][S.mode]};if(hot(t)&&!roam.p)roam.w=0,roam.n=Math.max(1,roam.n);
 if(roam.p){const dx=roam.p.x-t.x,dz=roam.p.z-t.z;roam.t+=dt;if(Math.hypot(dx,dz)>.7&&roam.t<10)drive(t,dx,dz,dt,-1);else{roam.p=null;roam.w=rnd(3,8)}}else{drive(t,0,0,dt,-1);if((roam.w-=dt)<=0&&roam.n>0){roam.n--;let b=null;for(const p of spotsFor(t,12,20)){const s=(sees(f,p)?0:[4,9,14][S.mode])-p.far*.15+rnd(0,6);if(!b||s>b.s)b={s,p}}if(b){roam.p=b.p;roam.t=0}else roam.w=2}}
 lookAt(t,dt)}

/* ===== the machine gun: aim at the shell in the air. Each hit may destroy it, that depends on the shell ===== */
const HELP=()=>bots()?[2.2,1.5,1][S.mode]:1.9;
function mgAngle(){if(!sh||!GUNS[sh.g].mg)return 99;const t=S.T[S.me],d=dirOf(t.yaw,t.mg),x=sh.x-t.x,y=sh.y-t.y-2.95,z=sh.z-t.z,l=Math.hypot(x,y,z);return Math.acos(clamp((d.x*x+d.y*y+d.z*z)/l,-1,1))/DEG-Math.atan(.9*GUNS[sh.g].size/l)/DEG}
function mgStep(dt){if(!mgOn||!canGuard()||belt<=0)return;mgT-=dt;if(mgT>0)return;mgT=.085;belt--;const t=S.T[S.me],s=S.phase==='ai'?0:.012,d=dirOf(t.yaw+rnd(-s,s),t.mg+rnd(-s,s)),r=dirOf(t.yaw-PI/2,0);W.tracer({x:t.x+r.x*.4+d.x*2,y:t.y+2.5+d.y*2,z:t.z+r.z*.4+d.z*2},d,150);SND.mg();if(!calm)shake=Math.max(shake,.12);
 if(S.phase==='ai')strafe(t,d);else if(mgAngle()<HELP()){SND.ting();W.puff(sh.x,sh.y,sh.z,rnd(-6,6),rnd(-4,6),rnd(-6,6),.35,'#fff3b0',1,.25);if((sh.dents=(sh.dents||0)+1)>=GUNS[sh.g].mg){stat[S.me].d=(stat[S.me].d||0)+1;down(S.me,sh)}}fireBtn()}
/* before the enemy fires, the same gun can chip away its shelter and, a little, its armour */
function strafe(t,d){let x=t.x+d.x*2,y=t.y+2.7,z=t.z+d.z*2;const o=S.T[1-S.me];for(let i=0;i<300;i++){x+=d.x*.45;y+=d.y*.45;z+=d.z*.45;const b=W.hitBlock(x,y,z);if(b){W.harm(b,2.4*(b.mat==='rock'||b.mat==='concrete'?.5:1),true);return}if(inTank({x,y,z},o)){SND.ting();W.puff(x,y,z,rnd(-3,3),3,rnd(-3,3),.4,'#fff3b0',1,.25);if((o.chip+=.14)>=1&&o.hp>1){o.chip--;hurt(1-S.me,1,true)}return}if(y<W.H(x,z)){W.puff(x,y+.2,z,0,2,0,.6,MAPS[S.map].land[2],.6,.7);return}}}

/* ===== practice: the same fields, but targets instead of an enemy. S.Q: the targets, S.qi: the chosen one, S.tr: the exercise =====
   The range: 15 shells for ten targets behind and on the shelters. The lessons: one button and one shell after another */
const MK={board:{n:'Round target',p:10,r:2.1,h:1.9},disc:{n:'Target in the pit',p:25,r:2.1,h:.8},hilltop:{n:'Target on the hill',p:10,r:2.1,h:1.9},rim:{n:'Target on the edge of the pit',p:15,r:1.9,h:1.8},behind:{n:'Target behind the hill',p:25,r:2.2,h:1.6},dummy:{n:'Wooden tank behind cover',p:20,r:2.7,h:1.3},barrel:{n:'Fuel barrels',p:15,r:1.9,h:1},balloon:{n:'Balloon',p:30,r:2.6,h:13},cart:{n:'Moving cart',p:35,r:2.200,h:2,dx:7,sp:.45},far:{n:'Far target',p:20,r:2.300,h:2}},TSHOTS=15,SPARE=10;
let rec=0,trnOpen=false;try{rec=Math.max(0,localStorage.getItem('tw2train')|0)}catch{}
const markPos=(q,t=S.pt)=>{const m=MK[q.k],x=q.x+(m.dx?Math.sin(t*m.sp+q.ph)*m.dx:0);return{x,z:q.z,y:W.H(x,q.z)+m.h}},marksLeft=()=>S.Q.filter(q=>!q.hit),
 markAt=s=>{for(let i=0;i<S.Q.length;i++){const q=S.Q[i],m=MK[q.k];if(q.hit||Math.abs(s.z-q.z)>m.r)continue;const p=markPos(q,(s.pt||0)+s.t),d=(s.x-p.x)**2+(s.y-p.y)**2+(s.z-p.z)**2;if(d<(m.r+.25)**2)return i}return-1};
/* what the aiming help aims at: the enemy, or the chosen target */
const foe=()=>{if(!S.Q)return S.T[1-S.me];const q=S.Q[S.qi];if(!q)return{x:0,y:0,z:-999};const p=markPos(q);return{x:p.x,y:p.y-1.2,z:p.z}};
const freeAt=(x,z,r)=>{for(let a=0;a<8;a++)if(W.hitBlock(x+Math.cos(a*.785)*r,W.H(x,z)+1,z+Math.sin(a*.785)*r))return false;return!W.hitBlock(x,W.H(x,z)+1,z)};
/* can this place be hit at all from somewhere in the own field? */
const reach=(q,guns=[0,1,2,3],from=[60,40,20])=>{const l=S.Q,i=S.qi;S.Q=[q];S.qi=0;let ok=false;out:for(const z of from)for(const x of[clamp(q.x,-40,40),clamp(q.x+14,-40,40),clamp(q.x-14,-40,40)])for(const g of guns)for(const a of[30,45,60,70]){const t={x,z,y:W.H(x,z)},f=foe(),p=power(g,a*DEG,t,f);if(p&&trace(0,g,Math.atan2(-(f.x-x),-(f.z-z)),a*DEG,t,p).r==='mark'){ok=true;break out}}S.Q=l;S.qi=i;return ok};
function mark(k,x,z,o={}){const q={k,x:clamp(x,-40+(MK[k].dx||0),40-(MK[k].dx||0)),z:clamp(z,-69,-15),ph:rnd(0,6),hit:0};for(let i=0;i<14;i++){const c={...q,x:clamp(q.x+(i?rnd(-1,1)*i*.5:0),-40,40),z:clamp(q.z-(i?rnd(0,.5)*i:0),-69,-15)};if(k!=='balloon'&&!freeAt(c.x,c.z,MK[k].r*.8)||S.Q.some(u=>Math.hypot(u.x-c.x,u.z-c.z)<4.5)||!reach(c,o.guns,o.from))continue;return c}return null}
function trainStop(){if(!S.tr)return;S.mode=S.tr.was.mode;S.clk=keepClk;S.map=S.tr.was.map;S.prac=false;S.tr=null;S.Q=null;W.setMarks(null);$('app').classList.remove('tr');show('tut',false)}
function trainStart(kind,step=0){const was=S.tr?S.tr.was:{mode:S.mode,map:S.map};if(!S.tr)keepClk=S.clk;trnOpen=false;S.prac=true;S.clk=false;S.mode=0;S.wins=[0,0];S.first=0;S.pt=0;S.Q=[];S.qi=0;S.tr={kind,step,was,left:TSHOTS,pts:0,hits:0,combo:0,help:kind==='range'?S.trh:true,all:0};$('app').classList.add('tr');begin();S.T[1].x=0;S.T[1].z=-900;S.T[0].ammo=GUNS.map(()=>99);
 if(kind==='range'){rangeMarks();S.tr.all=S.Q.length;say(_t('Hit all targets'),2.4,_t('{0} shells, any kind',TSHOTS))}else lesson(step);W.setMarks(S.Q);view()}
function rangeMarks(){const at=k=>W.spots.filter(s=>s.f<0&&s.k===k),add=(k,x,z,o)=>{const q=mark(k,x,z,o);if(q)S.Q.push(q)},cov=W.spots.filter(s=>s.f<0&&!['hill','pit','mound','trench','trees'].includes(s.k)),hill=at('hill')[0],pit=at('pit')[0],md=at('mound')[0]||at('trench')[0]||cov[3]||hill;
 if(hill){add('behind',hill.x,hill.z-9.5);add('hilltop',hill.x,hill.z)}if(pit){add('disc',pit.x,pit.z);add('rim',pit.x+6.8,pit.z)}
 if(cov[0])add('dummy',cov[0].x,cov[0].z-5.5);if(cov[1])add('barrel',cov[1].x,cov[1].z-4.5);if(md){add('barrel',md.x+2,md.z-8);add('balloon',md.x-9,md.z)}for(let i=0;i<6&&!S.Q.some(q=>q.k==='cart');i++)add('cart',rnd(-26,26),rnd(-50,-22));add('far',rnd(-30,30),-68,{guns:[0,1]});for(let i=0;i<20&&S.Q.length<10;i++)add('board',rnd(-36,36),rnd(-64,-20))}
/* a shell has gone off: which targets does it take along? */
function trainBlast(s,r){const T=S.tr,R=GUNS[s.g].r,todo=[];S.Q.forEach((q,i)=>{if(q.hit)return;const p=markPos(q),full=r==='mark'&&s.mk===i;if(full||Math.hypot(s.x-p.x,s.y-p.y,s.z-p.z)<R*.75+MK[q.k].r*.6)todo.push([q,p,full?1:.5,full?'Bullseye!':'Near hit'])});let sum=0,why='';
 while(todo.length){const[q,p,part,w]=todo.shift();if(q.hit)continue;q.hit=1;T.combo++;T.hits++;T.good=Math.max(T.good,part);const pts=Math.round(MK[q.k].p*part)*(T.help?1:2)+5*(T.combo-1);sum+=pts;T.pts+=pts;why=T.combo>1?'Combo':w;for(let k=0;k<16;k++)W.debris(p.x,p.y,p.z,9,['#e2362b','#ffffff','#ffd23f'][k%3],.3);
  if(q.k==='barrel'){W.boom(p.x,p.y,p.z,4.5);SND.boom(6);S.F.push({x:p.x,z:p.z,r:3,n:S.n+3});S.Q.forEach(o=>{const n=markPos(o);if(!o.hit&&Math.hypot(n.x-p.x,n.z-p.z)<9)todo.push([o,n,1,'Bullseye!'])})}}
 T.shot={d:Math.hypot(s.x-s.x0,s.z-s.z0),g:s.g,pit:s.pit};const f=S.Q[S.qi]&&!sum?foe():null,t=S.T[0],far=f?Math.hypot(f.x-t.x,f.z-t.z):0;if(sum){SND.ting();say(_t(why)+(why==='Combo'?' ×'+_d(T.combo):'')+(T.kind==='range'?' +'+_d(sum):''),2.2,_t('The shell flew {0} m',Math.round(T.shot.d)))}else say(_t('Missed'),2.4,_t('The shell flew {0} m, the target is {1} m away',Math.round(T.shot.d),Math.round(far)));T.near=sum?0:Math.abs(far-T.shot.d);trainCard()}
function trainNext(){const T=S.tr,t=S.T[0];t.hp=100;t.ammo=GUNS.map(()=>99);T.left--;T.combo=0;S.n++;const sel=S.Q[S.qi];if(T.kind==='range'){if(T.left<=0||!marksLeft().length){trainOver();return}if(!sel||sel.hit)pickMark(1);S.turn=0;turn();say(_t('Shells left: {0}',T.left),1.4);trainCard();return}
 const L=LESSONS[T.step];if(L.shot&&L.shot(T)){lessonDone();return}S.turn=0;if(L.foe){lesson(T.step);return}if(S.Q.length&&!marksLeft().length){for(const q of S.Q)q.hit=0;W.setMarks(S.Q)}if(sel&&sel.hit)pickMark(1);turn();say(_t('Try again'),1.6);tutView()}
function pickMark(d){for(let i=0;i<S.Q.length;i++){S.qi=(S.qi+d+S.Q.length)%S.Q.length;if(!S.Q[S.qi].hit)break}hpk='';trainCard()}
function trainOver(){const T=S.tr,all=!marksLeft().length;if(all)T.pts+=SPARE*T.left;const best=T.pts>rec;if(best){rec=T.pts;try{localStorage.setItem('tw2train',rec)}catch{}}S.phase='over';orbit=0;S.focus=S.T[0];$('res').textContent=_t('Score: {0}',T.pts);$('tally').textContent=(all?_t('All targets hit!')+' ':'')+_t('Targets hit: {0} of {1}.',T.hits,T.all)+' '+(best?_t('New record!'):_t('Record: {0}',rec));$('faces').innerHTML=`<i class="w">${face(S.ch[0],all||best?'star':'happy')}</i>`;$('next').disabled=false;$('next').textContent=_t('Play again');SND.sting('win');say('',0);view()}
/* the card at the top right, where the enemy would be */
function trainCard(){const T=S.tr;if(!T)return;const q=S.Q[S.qi],f=q&&!q.hit?foe():null,t=S.T[0],d=f?Math.round(Math.hypot(f.x-t.x,f.z-t.z)):0,s=(T.kind==='range'?`<span>${_t('Points')} <b>${_d(T.pts)}</b></span><span>${_t('Targets')} <b>${_d(marksLeft().length)}</b></span><span>${_t('Shells left')} <b>${_d(T.left)}</b></span>`:`<span>${_t('Lesson {0} of {1}',T.step+1,LESSONS.length)}</span>`)+(f?`<button id="tnext">${_t(MK[q.k].n)} · ${_t('{0} m',d)}${marksLeft().length>1?' ▸':''}</button>`:'');if($('trs').k!==s){$('trs').k=s;$('trs').innerHTML=s}}
/* ----- the lessons. go: prepares the field, tick: true once it is done, shot: the same, asked after every shell ----- */
const put3=(k,z,o={})=>{const t=S.T[0];S.Q=[];for(const x of[0,8,-8,16,-16,24,-24,32,-32]){const q=mark(k,x,z,o);if(q){S.Q=[q];break}}S.qi=0;hpk=''},gunIs=g=>{S.T[0].gun=g},hitBy=g=>T=>T.good>0&&T.shot&&T.shot.g===g;
const LESSONS=[
 {t:'Drive',d:'Use the arrows on the left. Two arrows together go diagonally. Drive 15 metres.',go(T){T.a=[S.T[0].x,S.T[0].z];T.b=0},tick(T){const t=S.T[0];T.b+=Math.hypot(t.x-T.a[0],t.z-T.a[1]);T.a=[t.x,t.z];return T.b>15}},
 {t:'Turn the barrel',d:'Use the arrows on the right, left and right. The compass at the bottom left shows the direction. Turn 40 degrees.',go(T){T.a=S.T[0].yaw},tick:T=>Math.abs(angd(S.T[0].yaw,T.a))>40*DEG},
 {t:'Raise the barrel',d:'Arrow up raises the barrel, the number beside the compass is the angle. Near 45 degrees a shell flies farthest. Raise it to 45.',go(){S.T[0].pit=10*DEG},tick:()=>Math.abs(S.T[0].pit-45*DEG)<2*DEG},
 {t:'Look closer',d:'Tap the magnifier to search the field. Tap it again to go back.',go(){scope=false},tick(T){if(scope)T.a=1;return T.a===1&&!scope}},
 {t:'The first shot',d:'Press Stop and fire. Then aim, hold Fire to fill the power and let go in the green.',go(T){T.help=true;gunIs(0);S.T[0].yaw=0;S.T[0].pit=35*DEG;put3('board',-25)},shot:T=>T.good>0},
 {t:'Without the green',d:'Now by feel. After each shot the map shows where it landed, with your power and angle. Too short: more power. Hit it, or land closer than 6 metres.',go(T){T.help=false;gunIs(0);put3('board',-35)},shot:T=>T.good>0||T.near<6},
 {t:'Swift: 190 metres',d:'It reaches every place in the enemy field and nobody can shoot it down, but it does little damage. Hit the target at the far end.',go(T){T.help=true;gunIs(0);put3('far',-68,{guns:[0]})},gun:0,shot:hitBy(0)},
 {t:'Triple: 152 metres',d:'Three shells one after another, good against several targets. Choose Triple and hit the barrels.',go(T){T.help=true;gunIs(1);put3('barrel',-45,{guns:[1]})},gun:1,shot:hitBy(1)},
 {t:'Flame: 120 metres',d:'The ground burns for four shots and hurts everyone who stands in it. For the far end drive to the middle of your field.',go(T){T.help=true;gunIs(2);put3('dummy',-50,{guns:[2],from:[50,35]})},gun:2,shot:hitBy(2)},
 {t:'Heavy: 92 metres',d:'The most damage, but the shortest reach. This target is far away: drive close to the border first, then fire.',go(T){T.help=true;gunIs(3);put3('dummy',-60,{guns:[3],from:[18]})},gun:3,shot:hitBy(3)},
 {t:'Over the hill',d:'A high arc falls behind hills and walls. Raise the barrel above 55 degrees and hit the target behind the hill.',go(T){T.help=true;gunIs(1);const h=W.spots.find(s=>s.f<0&&s.k==='hill');S.Q=[];const q=h&&mark('behind',h.x,h.z-9.5,{guns:[0,1]});if(q){S.Q=[q];S.qi=0}else put3('behind',-45);hpk=''},shot:T=>T.good>0&&T.shot.pit>55*DEG},
 {t:'Machine gun',d:'An enemy shell is coming. Aim at it with the right arrows, hold Machine gun and destroy it in the air.',foe:1,go(T){S.Q=[];T.wait=3.5;T.down=0;S.T[0].yaw=0},tick(T,dt){if(T.wait>0&&(T.wait-=dt)<=0)raid()},shot:T=>T.down>0}];
/* the practice enemy: one heavy shell from the other side, aimed at the player */
function raid(){const e=S.T[1],t=S.T[0];e.x=clamp(t.x+rnd(-8,8),-40,40);e.z=-30;e.y=W.H(e.x,e.z);e.hp=100;e.gun=3;e.ammo=GUNS.map(()=>99);const a=52*DEG;let q=null;for(const z of[-30,-25,-20,-15]){e.z=z;e.y=W.H(e.x,z);const p=power(3,a,e,t);if(p){q=p;break}}if(!q){t.z=Math.min(t.z,40);t.y=W.H(t.x,t.z);e.z=-15;e.y=W.H(e.x,-15);q=power(3,a,e,t)||.9}e.yaw=Math.atan2(-(t.x-e.x),-(t.z-e.z));e.hull=e.yaw;e.pit=a;S.turn=1;S.phase='ai';belt=BELT;scope=false;pw=q;fire()}
function lesson(i){const T=S.tr;T.step=i;T.good=0;T.near=99;T.shot=null;T.a=T.b=0;T.done=0;S.turn=0;S.T[0].hp=100;S.T[1].x=0;S.T[1].z=-900;shells=[];sh=null;left=0;LESSONS[i].go(T);W.setMarks(S.Q);cracks();turn();say('',0);tutView();trainCard()}
function lessonDone(){show('tut',false);const T=S.tr;T.done=1.6;S.phase='settle';wait=9e9;say(_t('Well done!'),1.6);SND.load()}
function lessonGo(d){const T=S.tr,i=T.step+d;if(i>=LESSONS.length){S.phase='over';orbit=0;S.focus=S.T[0];$('res').textContent=_t('Lessons finished!');$('tally').textContent=_t('Now try the target range, or start a battle.');$('faces').innerHTML=`<i class="w">${face(S.ch[0],'star')}</i>`;$('next').disabled=false;$('next').textContent=_t('Target range');SND.sting('win');say('',0);view();return}lesson(Math.max(0,i))}
function tutView(){const T=S.tr,on=!!T&&T.kind==='lesson'&&!['menu','lobby','over'].includes(S.phase)&&!pm&&!howOpen&&!['ai','fly','settle'].includes(S.phase)&&!(S.phase==='aim'&&innerHeight<700&&innerHeight>innerWidth);show('tut',on);if(on){const L=LESSONS[T.step];$('tutt').textContent=_t(L.t);$('tutd').textContent=_t(L.d)}}
function trainTick(dt){const T=S.tr;if(S.phase==='over')return;S.pt+=dt*(S.phase==='fly'&&S.turn===0?1.1:1);if((T.ct=(T.ct||0)-dt)<=0){T.ct=.25;trainCard()}if(T.kind!=='lesson')return;if(T.done>0){if((T.done-=dt)<=0)lessonGo(1);return}const L=LESSONS[T.step];if(L.tick&&S.phase==='move'&&L.tick(T,dt))lessonDone()}
const trnView=()=>{$('tmn').textContent=_t(MAPS[S.map].k);$('trh').textContent=_t(S.trh?'Aiming help: on':'Aiming help: off');$('trh').setAttribute('aria-pressed',S.trh);$('trec').textContent=rec?_t('Record: {0}',rec):'';$('trr').innerHTML=GUNS.map((g,i)=>`<li>${icon(g,i)}<span><b>${_t(g.k)}</b> ${_t('{0} m',g.range)}<i><u style="width:${g.range/1.9}%;background:${g.c}"></u></i></span></li>`).join('')};
$('train').onclick=()=>{trnOpen=true;view()};$('trnback').onclick=()=>{trnOpen=false;view()};$('trnles').onclick=()=>trainStart('lesson');$('trngo').onclick=()=>trainStart('range');$('trh').onclick=()=>{S.trh=!S.trh;save();view()};$('tmp').onclick=()=>{S.map=(S.map+5)%6;save();newField();view()};$('tmx').onclick=()=>{S.map=(S.map+1)%6;save();newField();view()};
$('trs').onclick=e=>{if(e.target.closest('button')&&S.tr&&['move','aim'].includes(S.phase)){pickMark(1);SND.click()}};$('tutn').onclick=()=>{if(S.tr&&S.phase!=='over'){S.tr.done=0;lessonGo(1)}};$('tutb').onclick=()=>{if(S.tr&&S.phase!=='over'){S.tr.done=0;lessonGo(-1)}};

/* ===== one frame ===== */
const pad={drv:[0,0],gunp:[0,0]},keys={};let holdT=0,drag=null;
function tick(dt){clock+=dt;if(net)netTick(dt);for(const i of[0,1])if(moodT[i]>0&&(moodT[i]-=dt)<=0&&S.T[i]&&!['menu','lobby'].includes(S.phase))hud();if(paused||S.phase==='hand'){quiet();return}if(msgT>0&&(msgT-=dt)<=0)$('msg').textContent='';shake=Math.max(0,shake-dt*(shake>1?4:2.2));hurtA=Math.max(0,hurtA-dt*1.2);
 if(S.tr)trainTick(dt);if(S.phase==='menu'||S.phase==='lobby'){orbit+=dt*.07;return}if(S.phase==='sync'){quiet();return}
 if(S.phase==='over'){orbit+=dt*.25;for(const t of S.T)smoke(t,dt);quiet();return}
 const t=S.T[S.me],k=(a,b)=>(keys[a]?1:0)-(keys[b]?1:0);let dx=clamp(pad.drv[0]+k('KeyD','KeyA'),-1,1),dy=clamp(pad.drv[1]+k('KeyW','KeyS'),-1,1),gx=clamp(pad.gunp[0]+k('ArrowRight','ArrowLeft'),-1,1),gy=clamp(pad.gunp[1]+k('ArrowUp','ArrowDown'),-1,1);
 if(net&&net.watch)dx=dy=gx=gy=0;const guard=canGuard();for(const q of S.T)smoke(q,dt);
 if(S.phase==='move'||S.phase==='aim'||S.phase==='ai'){
  if(rushT>0){if((rushT-=dt)<=0)$('rush').hidden=true}
  else if(S.clk||S.ready){S.tl=Math.max(0,S.tl-dt);if(!S.tl&&!(net&&net.watch)){if(S.phase==='move'){if(net&&S.turn!==net.me)hold();else shoot();return}if(S.phase==='aim'){if(charging)fire();else skip();return}}}}
 if(S.phase==='move'&&!(net&&net.watch)){const go=!(S.ready&&S.turn===S.me)&&!(net&&net.held);if(!go)dx=dy=0;
  const c=Math.cos(t.yaw),s=Math.sin(t.yaw),h=drive(t,dx*c-dy*s,-dx*s-dy*c,dt,S.me?-1:1);if(h==='edge'&&(dx||dy)&&!msgT)say(_t('End of your field'),.6);if(bots()){if(S.turn===1)aiMove(dt);else aiRoam(dt)}burn(dt);if(S.phase!=='move')return}
 else for(const q of S.T){if(net&&net.watch)break;q.sp=0;if(net&&q!==S.T[net.me])continue;drive(q,0,0,dt,q===S.T[1]?-1:1)}
 if(charging&&S.phase==='aim'&&!(net&&net.watch))pw=Math.min(1,pw+dt/CHARGE);
 for(const f of S.F)for(let k=0;k<2;k++)if(Math.random()<dt*34){const a=rnd(0,6.3),r=Math.sqrt(Math.random())*f.r,x=f.x+Math.cos(a)*r,z=f.z+Math.sin(a)*r;W.puff(x,W.H(x,z)+.3,z,rnd(-.4,.4),rnd(1.5,4),rnd(-.4,.4),rnd(.6,1.3),['#ffd23f','#ff8a2a','#f2571c','#4b443d'][Math.random()*4|0],.8,rnd(.4,.9),{grow:.3})}
 const turret=S.phase==='aim'||S.phase==='move'||guard;if(turret){if(gx||gy){holdT+=dt;const v=(guard?26+Math.min(40,holdT*70):2.5+Math.min(30,holdT*holdT*26))*(scope?.4:1)*DEG;turnGun(t,-gx*v*dt,gy*v*dt,guard);swing=9}else holdT=0}
 if(S.phase==='ai'&&bots())aiShoot(dt);
 if(S.phase==='ai'||S.phase==='fly')mgStep(dt);
 if(S.phase==='fly'){
  if(guard&&sh&&!(net&&net.watch)){const x=sh.x-t.x,y=sh.y-t.y-2.95,z=sh.z-t.z,Y=Math.atan2(-x,-z),P=Math.atan2(y,Math.hypot(x,z)),ey=angd(Y,t.yaw),ep=P-t.mg,off=Math.hypot(ey,ep)/DEG;
   /* the turret first swings roughly toward the shell, the rest is up to the player; close to it, it helps a little */
   if(swing<.9){swing+=dt;t.yaw+=clamp(ey,-1.7*dt,1.7*dt)*(off>9?1:0);t.mg+=clamp(ep,-1*dt,1*dt)*(off>9?1:0)}const pull=bots()?[2.2,1.1,0][S.mode]:1.6;if(off<8&&!drag){t.yaw+=ey*Math.min(1,pull*dt);t.mg+=ep*Math.min(1,pull*dt)}}
  if(S.phase==='fly')stepShells(dt)}
 else if(S.phase==='settle'&&(wait-=dt)<=0){finish();return}
 clockView();const mv=Math.abs(S.T[S.me].sp);SND.hold('eng',true,38+mv*7,.13+mv*.022,'sawtooth',210+mv*22);SND.hold('tur',turret&&(gx||gy),gy?150:120,.05,'square',500);SND.hold('chg',charging||S.phase==='ai'&&pw>0,110+pw*380,charging?.07:.02,'sawtooth',900);SND.hold('whi',S.phase==='fly'&&sh,sh?clamp(900+sh.vy*18,300,1700):900,.05,'sine',4000)}
const quiet=()=>{for(const q of['eng','tur','whi','chg'])SND.hold(q,false)};
function turnGun(t,a,b,g){t.yaw+=a;if(g)t.mg=clamp(t.mg+b,MGP[0]*DEG,MGP[1]*DEG);else t.pit=clamp(t.pit+b,PIT[0]*DEG,PIT[1]*DEG)}
function smoke(t,dt){if(t.hp<=0){if(Math.random()<dt*26)W.puff(t.x+rnd(-1,1),t.y+2,t.z+rnd(-1,1),rnd(-.5,.5),rnd(2,4),rnd(-.5,.5),1.2,Math.random()<.35?'#ff8a2a':'#2b2826',.7,1.8)}else if(t.hp<40&&t!==S.T[S.me]&&Math.random()<dt*8)W.puff(t.x+rnd(-.5,.5),t.y+2.2,t.z+1,rnd(-.4,.4),rnd(1,2),0,.7,'#55504b',.5,1.8)}

/* ===== the picture ===== */
/* after an own shot the view goes up a little and follows the shell down to the hit; the own barrel is out of the way */
const watchHit=()=>S.turn===S.me&&!canGuard()&&(S.phase==='fly'&&!!sh&&sh.go>25||S.phase==='settle');let rise=0;
function camera(dt){const c=W.cam;let f=50;
 if(S.phase==='menu'||S.phase==='lobby'||S.phase==='over'){const M=S.phase!=='over',t=M?S.T[0]:S.focus,o=M?.55+Math.sin(orbit)*.4:orbit+.6,r=M?10.5:13,x=t.x+Math.sin(o)*r,z=t.z+Math.cos(o)*r,y=Math.max(W.H(x,z)+1.6,t.y+(M?3:6));c.position.set(x,y,z);c.lookAt(t.x,t.y+(M?(innerHeight>innerWidth?-.9:1.2):-.6),t.z);f=M?52:50}
 else{const t=S.T[S.me],g=canGuard()||S.phase==='settle'&&S.turn!==S.me,own=S.turn===S.me&&!g,fl=own&&S.phase==='fly'&&sh,want=g?t.mg:fl?Math.atan2(sh.y-t.y-3,Math.hypot(sh.x-t.x,sh.z-t.z)):own&&S.phase==='settle'?eye:scope?t.pit*.08-.02:Math.min(t.pit,.9)*.45-.035;vp+=(want-vp)*Math.min(1,dt*(g?14:9));rise+=((watchHit()?2:0)-rise)*Math.min(1,dt*4);const s=shake*shake*.02+(calm?0:Math.min(Math.abs(t.sp),7)*.0006),b=dirOf(t.yaw,0);c.position.set(t.x-b.x*.25,t.y+3.02+rise+(calm?0:Math.sin(clock*13)*Math.abs(t.sp)*.0035),t.z-b.z*.25);c.rotation.set(vp+rnd(-s,s),t.yaw+rnd(-s,s),rnd(-s,s)*.5);
  f=scope?17:S.phase==='fly'&&sh&&sh.by===S.me?clamp(50-sh.go*.3,27,50):S.phase==='settle'&&S.turn===S.me?30:50}
 if(c.aspect<.62)f*=1.12;fov+=(f-fov)*Math.min(1,dt*7);if(Math.abs(c.fov-fov)>.01){c.fov=fov;c.updateProjectionMatrix()}c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert()}
/* instruments that glow on the glass: compass and barrel angle at the lower left, gun power at the very bottom */
const hc=$('dials'),hx=hc.getContext('2d'),GLOW='#9dffc4';
const heading=y=>((-y/DEG)%360+360)%360;
function dials(){const w=hc.clientWidth,h=hc.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!w)return;if(hc.width!==(w*d|0)||hc.height!==(h*d|0)){hc.width=w*d;hc.height=h*d}const c=hx,t=S.T[S.me],g=canGuard(),pit=g?t.mg:t.pit,head=heading(t.yaw);c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);c.lineCap='round';c.lineJoin='round';c.shadowColor='#04110a';c.shadowBlur=5;
 const F=(s,x,y,z,a='left',col=GLOW)=>{c.font=`700 ${z}px "Saira Condensed","Vazirmatn","Roboto Condensed","Arial Narrow",sans-serif`;c.textAlign=a;c.fillStyle=col;c.fillText(s,x,y);c.fillText(s,x,y)};
 /* compass: the ring turns with the barrel, the small tank shows how the tracks stand under it */
 const slim=w<255,R=slim?36:Math.min(46,(h-36)/2),X=R+4,Y=R+8;c.save();c.translate(X,Y);c.strokeStyle=c.fillStyle=GLOW;c.lineWidth=1.500;c.globalAlpha=.9;c.beginPath();c.arc(0,0,R,0,7);c.stroke();
 for(let i=0;i<36;i++){const a=(i*10-head)*DEG-PI/2,l=i%9?i%3?4:7:9;c.beginPath();c.moveTo(Math.cos(a)*R,Math.sin(a)*R);c.lineTo(Math.cos(a)*(R-l),Math.sin(a)*(R-l));c.stroke()}
 for(const[i,s]of['N','E','S','W'].entries()){const a=(i*90-head)*DEG-PI/2;F(s,Math.cos(a)*(R-17),Math.sin(a)*(R-17)+5,15,'center',i?GLOW:'#ff8f6a')}
 c.fillStyle='#ffe08a';c.beginPath();c.moveTo(0,-R+3);c.lineTo(-5,-R-6);c.lineTo(5,-R-6);c.fill();c.save();c.rotate(angd(t.yaw,t.hull));c.strokeStyle=GLOW;c.lineWidth=1.500;c.strokeRect(-6,-9,12,18);c.beginPath();c.moveTo(-3,-6);c.lineTo(0,-10);c.lineTo(3,-6);c.stroke();c.restore();c.lineWidth=2.500;c.strokeStyle='#ffe08a';c.beginPath();c.moveTo(0,0);c.lineTo(0,-R*.5);c.stroke();c.restore();
 F(head.toFixed(1).padStart(5,'0')+'°',X,Y+R+18,17,'center');
 /* barrel height, on an arc beside the compass */
 const ex=X+R+20,ey=Y+R-6,er=R*1.25,[lo,hi]=g?MGP:PIT;c.strokeStyle=GLOW;c.lineWidth=1.500;c.beginPath();c.arc(ex,ey,er,-hi*DEG,-lo*DEG);c.stroke();for(let a=0;a<=hi;a+=5){const q=-a*DEG,l=a%15?4:8;c.beginPath();c.moveTo(ex+Math.cos(q)*er,ey+Math.sin(q)*er);c.lineTo(ex+Math.cos(q)*(er-l),ey+Math.sin(q)*(er-l));c.stroke()}
 c.strokeStyle='#ffe08a';c.lineWidth=3;c.beginPath();c.moveTo(ex,ey);c.lineTo(ex+Math.cos(pit)*er,ey-Math.sin(pit)*er);c.stroke();F((pit/DEG).toFixed(1)+'°',ex+er*.55,Y+R+18,17,'center');
 /* power: fills while you hold the button. The small mark is your own last shot with this shell */
 const px=slim?2:ex+er+16,pwd=w-px-3,py=slim?h-14:Y+R-11,n=Math.max(8,Math.floor(pwd/7)),on=S.phase==='aim'||S.turn===S.me&&S.phase!=='settle',v=on?pw:0,k=pwd/n;for(let i=0;i<n;i++){const f=(i+1)/n<=v+.001;c.globalAlpha=f?1:.33;c.fillStyle=f?i/n>.8?'#ff7a4d':i/n>.5?'#ffd23f':GLOW:GLOW;const q=slim?9:10+i/n*16;c.fillRect(px+i*k,py+12-q,k-2.500,q)}c.globalAlpha=1;
 if(helping()){const z=aimHelp(),ok=z.k==='hit',s={hit:pw>=z.lo&&pw<=z.hi&&on&&pw?'Let go now!':'Let go in the green',turn:z.e>0?'◀ Turn left':'Turn right ▶',cover:'Cover in the way',up:'Raise the barrel',down:'Lower the barrel',far:'Too far, drive closer'}[z.k];
  if(z.p){const a=px+z.lo*pwd,b=Math.max(8,(z.hi-z.lo)*pwd),q=slim?15:28;c.globalAlpha=ok?.55:.18;c.fillStyle=ok?'#2bff6a':'#fff';c.fillRect(a,py+13-q,b,q);c.globalAlpha=1;c.lineWidth=2;c.strokeStyle=ok?'#8dffb0':'#ffffffa0';c.setLineDash(ok?[]:[4,3]);c.strokeRect(a,py+13-q,b,q);c.setLineDash([])}
  F(_t(s),w-3,slim?h-31:py-48,15,'right',ok?'#6dff9a':'#ffd98a')}
 const L=t.last[t.gun];if(L&&!g){const q=px+L*pwd;c.fillStyle='#fff';c.beginPath();c.moveTo(q,py+13);c.lineTo(q-5,py+21);c.lineTo(q+5,py+21);c.fill()}
 F(Math.round(v*100)+'%',w-3,slim?26:py-20,24,'right',v?'#ffe08a':GLOW);F(_t('Power'),slim?w-3:px,slim?44:py-20,16,slim?'right':'left')}
/* the map from above, own field at the bottom: shelters, my tank and where my last three shots landed. The enemy tank is the yellow arrow */
const mc=$('map'),mx=mc.getContext('2d'),MARK=['#8fa3b5','#4fd0ff','#ff3b2e'];
/* online it is chosen together with the battlefield, the same for both */
const helpOn=()=>net?!!net.set.help:S.help;
const radarOn=()=>S.tr?true:net?net.set.radar:S.radar;
function drawMap(){const on=radarOn();if(mc.hidden===on)mc.hidden=!on;if(!on)return;const w=mc.clientWidth,h=mc.clientHeight,d=Math.min(3,devicePixelRatio||1),c=mx;if(!w)return;if(mc.width!==(w*d|0)){mc.width=w*d;mc.height=h*d}c.setTransform(d,0,0,d,0,0);const me=S.me,f=me?-1:1,k=Math.min((w-6)/92,(h-6)/146),X=x=>w/2+x*k*f,Z=z=>h/2+z*k*f,disc=(x,z,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(X(x),Z(z),r,0,7);c.fill()};
 c.fillStyle='#0d1a13';c.fillRect(0,0,w,h);c.fillStyle='#4a2f20';c.fillRect(0,0,w,h/2);c.fillStyle='#1f4a37';c.fillRect(0,h/2,w,h/2);c.strokeStyle=MAPS[S.map].water?'#58b4d8':'#15100c';c.lineWidth=14*k;c.beginPath();for(let x=-60;x<=60;x+=4)c.lineTo(X(x),Z(W.mid(x)));c.stroke();
 for(const b of W.bumps)if(b.h>.8)disc(b.x,b.z,b.r*.8*k,'#ffffff2e');for(const b of W.holes)if(b.r>4&&b.d>1.1)disc(b.x,b.z,b.r*.7*k,'#00000059');for(const q of S.F)disc(q.x,q.z,q.r*k,'#ff8a2a90');
 c.fillStyle='#d9d2b4';for(const b of W.blocks)if(b.hp>0&&!b.on){c.save();c.translate(X(b.x),Z(b.z));c.rotate(-b.ry);c.fillRect(-b.w*k/2-.3,-b.d*k/2-.5,b.w*k+.6,b.d*k+1);c.restore()}
 const t=S.T[me];if(S.Q)S.Q.forEach((q,i)=>{if(q.hit)return;const p=markPos(q),u=X(p.x),y=Z(p.z),on=i===S.qi;c.strokeStyle='#0d1a13';c.fillStyle=on?'#ffd23c':'#ffffffb0';c.lineWidth=1.5;c.beginPath();c.arc(u,y,on?5:3.2,0,7);c.fill();c.stroke();if(on){c.fillStyle='#d63a1f';c.beginPath();c.arc(u,y,2,0,7);c.fill()}});for(const[q,col]of S.tr&&S.T[1].z<-100?[[t,'#fff']]:[[S.T[1-me],'#ffd23c'],[t,'#fff']]){c.save();c.translate(X(q.x),Z(q.z));c.rotate(-q.yaw+(me?PI:0));c.fillStyle=col;c.strokeStyle='#0d1a13';c.lineWidth=1.5;c.beginPath();c.moveTo(0,-7);c.lineTo(5,5);c.lineTo(-5,5);c.closePath();c.stroke();c.fill();c.restore()}
 /* oldest first; the newest shot is the biggest and red */
 const n=t.marks.length;t.marks.forEach((v,i)=>{const a=3-n+i,q=a===2?3.400:2.700;for(const[x,z]of v){const u=clamp(X(x),5,w-5),y=clamp(Z(z),5,h-5);for(const[col,lw]of[['#000',a===2?4:3.400],[MARK[a],a===2?2.200:1.700]]){c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';c.beginPath();c.moveTo(u-q,y-q);c.lineTo(u+q,y+q);c.moveTo(u+q,y-q);c.lineTo(u-q,y+q);c.stroke()}}})}
let lkey='';function shotList(){const on=radarOn(),t=S.T[S.me],m=on?t.marks:[],key=JSON.stringify([m.map(v=>[v.pw,v.pit,v.g]),on,LANG.now]),big=S.phase==='settle'&&S.turn===S.me;mc.classList.toggle('big',big&&!!m.length);$('last').hidden=!m.length||big||msgT>0||!!(S.tr&&S.tr.kind==='lesson');if(key===lkey)return;lkey=key;$('last').innerHTML=m.map((v,i)=>`<li><i style="background:${MARK[3-m.length+i]}"></i>${_t(GUNS[v.g].k)} <b>${_d(Math.round(v.pw*100))}%</b> <b>${_d((v.pit/DEG).toFixed(0))}°</b></li>`).reverse().join('')}
function overlay(){drawMap();shotList();const g=!!(S.phase==='fly'&&sh&&canGuard());$('mgx').toggleAttribute('hidden',!canGuard());$('scopev').hidden=!scope;$('alarm').classList.toggle('on',g);$('hurt').style.opacity=hurtA;dials()}
function clockView(){const e=$('clk'),on=(S.clk||S.ready)&&(S.phase==='move'||S.phase==='aim'||S.phase==='ai');const n=Math.ceil(S.tl);e.style.opacity=on?1:.55;if(!on){e.querySelector('b').textContent=S.clk||['fly','settle'].includes(S.phase)?'':'∞';e.classList.remove('low');e.style.setProperty('--a','0deg');return}e.style.setProperty('--a',S.tl/secs()*360+'deg');e.style.setProperty('--c',n<=3?'#d63a1f':S.rush?'#d9801f':'#2f8f5b');if(n!==lastSec){fireBtn();lastSec=n;e.querySelector('b').textContent=_d(n);e.classList.toggle('low',n<=3);if(n<=3&&n)SND.tick()}}
function cracks(){const t=S.T[S.me],n=t?t.hp<=25?3:t.hp<=50?2:t.hp<=75?1:0:0,r=TW.mulberry(5);let d='';for(const[x,y]of[[330,90],[60,400],[90,70]].slice(0,n))for(let i=0;i<9;i++){let a=i*.7+r()*.4,X=x,Y=y;d+=`M${x} ${y}`;for(let j=0;j<4;j++){a+=(r()-.5)*.7;const l=10+r()*26;X+=Math.cos(a)*l;Y+=Math.sin(a)*l;d+=`L${X|0} ${Y|0}`}}$('crack').innerHTML=d?`<path d="${d}"/>`:''}
function hud(){[S.me,1-S.me].forEach((i,j)=>{const e=$('h'+j),t=S.T[i],b=e.querySelectorAll('b span'),m=t.hp<=0?'ko':moodT[i]>0?moods[i]:t.hp<30?'worried':'normal',k=S.ch[i]+m,a=e.querySelector('.av');if(a.k!==k){a.k=k;a.innerHTML=face(S.ch[i],m)}b[0].textContent=name(i);b[1].textContent=_d(t.hp);const u=e.querySelector('u');u.style.width=t.hp+'%';u.style.background=i?'var(--p1)':'var(--p0)';e.classList.toggle('on',S.turn===i)})}
const icon=(g,i)=>`<svg viewBox="0 0 20 44" aria-hidden="true"><path d="M${10-3.5-i*1.2} 42V${26-i*2}Q${10-3.5-i*1.2} ${12-i*2} 10 ${10-i*2}Q${10+3.5+i*1.2} ${12-i*2} ${10+3.5+i*1.2} ${26-i*2}V42Z" fill="${g.c}" stroke="#1a1408" stroke-width="1.500"/><path d="M${10-3.5-i*1.2} 34H${10+3.5+i*1.2}" stroke="#1a1408" stroke-width="2"/></svg>`;
function shellsView(){const t=S.T[S.me];$('shells').innerHTML=GUNS.map((g,i)=>`<button data-i="${i}" aria-pressed="${t.gun===i}" ${mine()&&t.ammo[i]>0?'':'disabled'}>${icon(g,i)}<span>${_t(g.k)}<em>${t.ammo[i]>=99?'∞':'×'+_d(t.ammo[i])}</em></span></button>`).join('')}
/* while driving on your turn, the big button ends the driving time; after that it fires */
const canStop=()=>S.phase==='move'&&S.turn===S.me&&!S.ready&&!paused&&(!S.clk||S.tl>READY||two());
function fireBtn(){const b=$('mg'),f=$('fire'),g=canGuard(),st=canStop(),own=S.turn===S.me&&(S.phase==='move'||S.phase==='aim');f.disabled=!(st||S.phase==='aim');f.classList.toggle('stop',st);b.disabled=!g||belt<=0;const fh=st?_t('Stop and fire')+'<small>'+_t(two()||S.prac?'Ends the driving time':'Enemy gets just 3 s')+'</small>':_t('Fire')+'<small>'+_t(S.phase==='aim'?'Hold, then let go':own?'Get ready':'Not your shot')+'</small>';if(f.last!==fh)f.innerHTML=f.last=fh;const h=_t('Machine gun')+'<small>'+(g?_t('{0} rounds, hold',belt):_t('When the enemy shoots'))+'</small>';if(b.last!==h)b.innerHTML=b.last=h}
let setOpen=false,howOpen=false,howThen=null,tab='battle',pm=false,asking='';
const show=(id,v)=>$(id).hidden=!v;
function view(){const m=S.phase==='menu',o=S.phase==='over',l=S.phase==='lobby',out=m||o||l;$('app').classList.toggle('menu',out);const ppl=peopleOpen()&&!setOpen;show('trn',m&&trnOpen&&!howOpen);if(m&&trnOpen)trnView();tutView();if(S.tr)trainCard();show('menu',(m&&!trnOpen||setOpen||ppl)&&!howOpen);show('over',o&&!howOpen);show('lobby',l&&!ppl);show('pause',pm&&!howOpen&&!setOpen);show('how',howOpen);show('hand',S.phase==='hand');show('pz',!out&&!pm);show('zoom',!out&&mine()&&!pm);
 $('app').classList.toggle('halt',pm||setOpen||howOpen);const att=S.turn===S.me;show('mode',['move','aim','ai','fly'].includes(S.phase)&&!pm);{const md=$('mode'),s='<b>'+_t(att?'Attack':'Defend')+'</b><small>'+_t(att?S.phase==='move'?'Find a place to fire':S.phase==='aim'?'Aim and fire':'Shell in the air':S.phase==='move'?'Take cover':S.phase==='ai'?'Machine gun ready':GUNS[S.T[S.turn].gun].mg?'Shoot it down!':'Too fast to stop')+'</small>';md.classList.toggle('att',att);$('port').classList.toggle('att',att);$('port').classList.toggle('dfn',!att&&!out);if(md.k!==s)md.innerHTML=md.k=s}$('zoom').setAttribute('aria-pressed',scope);
 $('drv').classList.toggle('off',S.phase!=='move'||S.ready&&S.turn===S.me||!!(net&&net.held));$('gunp').classList.toggle('off',S.phase!=='aim'&&S.phase!=='move'&&!canGuard());
 if(l){lobbyKey='';lobbyView()}if(m||setOpen||ppl)menuView();if(m);else if(!l){hud();shellsView();fireBtn();clockView()}if(out)$('rush').hidden=true;show('room',o&&!!net&&!net.watch);show('next',!(net&&net.watch));const wt=!!(net&&net.watch);show('wbar',wt&&!out);if(wt){show('pz',false);$('wnm').textContent=name(S.me);$('wsw').textContent=put('View of {0}',name(1-S.me))}$('desk').classList.toggle('see',wt);if(pm){for(const e of['resume','pgrid'])show(e,!asking);show('again',!net);show('gup',!S.tr);show('ask2',!!asking);$('yes').textContent=_t(asking==='quit'?'Give up':'Leave');$('pt').textContent=_t(asking==='quit'?'Give up?':asking?S.tr?'Finish practice?':'Leave the battle?':net?'Menu':'Paused');$('pn').textContent=_t(asking?net?'Your friend wins this battle.':asking==='quit'?'The enemy wins this battle.':S.tr?'You can start again at any time.':'This battle will not be saved.':net?'The battle keeps running online.':'');show('pn',!!$('pn').textContent)}hallView();
 if(!o)SND.music(m||l?'menu':S.rush?'rush':'battle')}
const border=()=>_t('Border: {0}',LANG.now==='en'?MAPS[S.map].border.toLowerCase():_t(MAPS[S.map].border));
const volView=()=>{for(const k in SND.V){const e=$('v_'+k),v=Math.round(SND.V[k]*100),on=SND.on[k];e.value=v;e.style.setProperty('--v',v+'%');e.nextElementSibling.textContent=on?_d(v):_t('off');e.parentElement.querySelector('button').setAttribute('aria-pressed',on)}$('v_glass').value=S.glass;$('v_glass').style.setProperty('--v',S.glass+'%');document.documentElement.style.setProperty('--sol',S.glass/100);$('mute').textContent=_t(Object.values(SND.on).some(Boolean)?'Mute all':'Turn all on')};
function menuView(){const m=S.phase==='menu',tb=setOpen?'settings':m?tab:'friends';show('nav',m&&!setOpen);show('sback',setOpen);show('rules',!setOpen);show('ver',!setOpen);$('ver').textContent=_t('Version {0}',window.tankV);$('nav').innerHTML=[['battle','Battle','<path d="M3 24h32l-4 8H7zM9 16h16l4 7H5zM23 17h14v3H24z"/>'],['shells','Shells','<path d="M7 34V18q0-8 4-12 4 4 4 12v16zM17 34V18q0-8 4-12 4 4 4 12v16zM27 34V18q0-8 4-12 4 4 4 12v16z"/>'],['heroes','Heroes',''],['friends','Friends','<circle cx="27" cy="14" r="6"/><path d="M17 34q0-12 10-12t11 12z"/><circle cx="14" cy="12" r="7.500" fill="#ffd23f"/><path d="M2 35q0-14 12-14t12 14z" fill="#ffd23f"/>'],['settings','Settings','<path fill-rule="evenodd" d="M17 3h6l1 5 3 1.300 4.300-2.800 4.200 4.200L32.700 15l1.300 3 5 1v6l-5 1-1.300 3 2.800 4.300-4.200 4.200L27 34.700 24 36l-1 4h-6l-1-4-3-1.300-4.300 2.800-4.200-4.200L7.300 29 6 26l-5-1v-6l5-1 1.300-3-2.800-4.300 4.200-4.200L13 9.300 16 8zM20 15a7 7 0 1 0 .1 0z"/>']].map(([k,n,s])=>`<button data-t="${k}" aria-pressed="${tb===k}"><span>${s?`<svg viewBox="0 0 40 40">${s}</svg>`:face(S.hero,'happy')}</span>${_t(n)}${k==='friends'?'<em hidden></em>':''}</button>`).join('');
 for(const t of['battle','shells','heroes','friends','settings'])show('t_'+t,tb===t);show('logo',m&&tb==='battle');volView();
 $('mn').textContent=_t(MAPS[S.map].k);$('mb').textContent=border();$('langs').innerHTML=LANG.LANGS.map(([k,n])=>`<button data-l="${k}" lang="${k}" aria-pressed="${LANG.now===k}">${n}</button>`).join('');$('modes').innerHTML=MODES.map((q,i)=>`<button data-i="${i}" aria-pressed="${S.mode===i}">${_t(q[0])}</button>`).join('');$('tclk').textContent=_t(S.clk?'Shot timer: on':'Shot timer: off');$('tclk').setAttribute('aria-pressed',S.clk);$('tmap').textContent=_t(S.radar?'Radar: on':'Radar: off');$('tmap').setAttribute('aria-pressed',S.radar);$('thelp').textContent=_t(S.help?'Aiming help: on':'Aiming help: off');$('thelp').setAttribute('aria-pressed',S.help);
 if(tab==='shells')$('slist').innerHTML=GUNS.map((g,i)=>`<div class="sh">${icon(g,i)}<div><b>${_t(g.k)}<em>${g.n>=99?_t('endless'):_t('{0} per battle',g.n)}</em></b><p>${_t(g.t.replace(/^./,c=>c.toUpperCase())+'.')}</p>${[[_t(g.count?'Damage {0} × 3':'Damage {0}',g.d),g.d*(g.count||1)/42],[_t('Reach'),Math.min(1,g.range/190)],[_t('Easy to shoot down'),g.mg?8/g.mg:0]].map(([a,v])=>`<label>${a}<i><u style="width:${v*100}%"></u></i></label>`).join('')}</div></div>`).join('');
 if(tab==='heroes'){$('hname').textContent=_t(CH[S.hero].n);$('hbio').textContent=_t(BIO[S.hero]);$('hpics').innerHTML=CH.map((c,i)=>`<button data-i="${i}" aria-pressed="${i===S.hero}">${face(i,i===S.hero?'happy':'normal')}${_t(c.n)}</button>`).join('')}}

/* ===== hands on the controls ===== */
const showHow=f=>{howOpen=true;howThen=f;view()};
/* in battle one thumb often holds a pad, and phones send no click then: act on touch itself */
const tap=(id,f)=>{$(id).addEventListener('pointerdown',e=>{e.preventDefault();f(e)});$(id).addEventListener('click',e=>{if(e.detail===0)f(e)})};
const pick=(id,f)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled)f(+b.dataset.i)});
addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('#fire,#mg,#shells'))SND.click()});
const swapMap=d=>{S.map=(S.map+d+6)%6;save();newField();view()};$('mp').onclick=()=>swapMap(-1);$('mx').onclick=()=>swapMap(1);
pick('modes',i=>{S.mode=i;S.clk=i!==3;save();view()});$('thelp').onclick=()=>{S.help=!S.help;save();view()};$('tmap').onclick=()=>{S.radar=!S.radar;save();view()};$('tclk').onclick=()=>{S.clk=!S.clk;save();view()};
$('nav').onclick=e=>{const b=e.target.closest('button');if(b){tab=b.dataset.t;view()}};$('langs').onclick=e=>{const b=e.target.closest('button');if(b){LANG.set(b.dataset.l);view()}};pick('hpics',i=>{S.hero=i;save();view()});$('invite').onclick=()=>{online();hello()};$('leave').onclick=()=>leave();
$('start').onclick=()=>{S.wins=[0,0];S.first=0;if(!S.seen)showHow(()=>{S.seen=true;save();begin()});else begin()};
$('howb').onclick=()=>showHow(null);$('howp').onclick=()=>showHow(null);$('howok').onclick=()=>{howOpen=false;const f=howThen;howThen=null;if(f)f();else view()};
const setPause=v=>{pm=v;paused=v&&!net;asking='';mgOn=false;release();view()};tap('pz',()=>setPause(true));$('resume').onclick=()=>setPause(false);$('again').onclick=()=>{if(S.tr){paused=pm=false;trainStart(S.tr.kind,S.tr.step);return}S.first=1-S.first;begin()};$('no').onclick=()=>setPause(false);$('yes').onclick=()=>{const q=asking;if(net&&net.id)send({quit:net.id});if(q==='quit'){pm=paused=false;asking='';const i=S.me;S.T[i].hp=0;shells=[];sh=null;left=0;W.boom(S.T[i].x,S.T[i].y+1,S.T[i].z,5.5);SND.boom(8);over(1-i);return}if(net){const n=net;setTimeout(()=>{if(net===n)leave()},400)}else toMenu()};$('psound').onclick=()=>{setOpen=true;view()};$('sback').onclick=()=>{setOpen=false;view()};$('gup').onclick=()=>{asking='quit';view()};
const toMenu=()=>{if(net){leave();return}paused=pm=setOpen=false;asking='';trainStop();S.phase='menu';orbit=0;newField();say('',0);quiet();view()};$('quit').onclick=()=>{asking='exit';view()};$('back').onclick=toMenu;
$('next').onclick=()=>{if(S.tr){trainStart('range');return}if(net){if(net.me){send({again:net.id});$('next').textContent=_t('Waiting…');$('next').disabled=true}else if(crew().length<2)toLobby();else{nextMap();match()}return}S.map=(S.map+1)%6;save();begin()};$('hgo').onclick=()=>{const f=nextStep;nextStep=null;if(f)f()};
tap('zoom',()=>{if(mine()){scope=!scope;view()}});tap('shells',e=>{const q=e.target.closest('button');if(!q||q.disabled)return;const i=+q.dataset.i,t=S.T[S.me];if(mine()&&t.ammo[i]>0){t.gun=i;SND.load();shellsView()}});
for(const k in SND.V){const e=$('v_'+k);e.oninput=()=>{SND.set(k,e.value/100);volView()};e.onchange=()=>{if(k==='fx')SND.boom(3)};e.parentElement.querySelector('button').onclick=()=>{SND.turn(k,!SND.on[k]);volView()}}$('mute').onclick=()=>{const v=!Object.values(SND.on).some(Boolean);for(const k in SND.V)SND.turn(k,v);volView()};$('v_glass').oninput=()=>{S.glass=+$('v_glass').value;save();volView()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!net&&['move','aim','ai','fly','settle'].includes(S.phase)&&!paused)setPause(true)});
function release(){for(const id in pad){pad[id]=[0,0];lit(id)}for(const k in keys)keys[k]=false;drag=null;if(charging){charging=false;pw=0}}
const lit=id=>{const[x,y]=pad[id],i=$(id).children;i[0].className=y>0?'on':'';i[1].className=x>0?'on':'';i[2].className=y<0?'on':'';i[3].className=x<0?'on':''};
for(const id in pad){const e=$(id),at=v=>{const b=e.getBoundingClientRect(),x=(v.clientX-b.left)/b.width*2-1,y=1-(v.clientY-b.top)/b.height*2,l=Math.hypot(x,y);if(l<.2)pad[id]=[0,0];else{const a=Math.round(Math.atan2(y,x)/(PI/4))*(PI/4);pad[id]=[Math.round(Math.cos(a)),Math.round(Math.sin(a))]}lit(id)};
 e.addEventListener('pointerdown',v=>{v.preventDefault();try{e.setPointerCapture(v.pointerId)}catch{}e.on=v.pointerId;at(v)});e.addEventListener('pointermove',v=>{if(e.on===v.pointerId)at(v)});for(const q of['pointerup','pointercancel','lostpointercapture'])e.addEventListener(q,v=>{if(e.on===v.pointerId){e.on=null;pad[id]=[0,0];lit(id)}})}
const cv=$('gl');cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch{}drag={id:e.pointerId,x:e.clientX,y:e.clientY}});cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;const g=canGuard();if(!(mine()||g||S.phase==='move'&&!paused))return;swing=9;const k=W.cam.fov*DEG/cv.clientHeight*(g?1.5:1.1);turnGun(S.T[S.me],-x*k,-y*k*(g?1:.8),g)});for(const q of['pointerup','pointercancel'])cv.addEventListener(q,()=>drag=null);
const F=$('fire'),press=()=>{if(canStop()){ready();return}if(S.phase==='aim'&&!paused&&!(net&&!net.ok)){charging=true;pw=0}},letGo=()=>{if(charging){charging=false;if(S.phase==='aim'&&!paused)fire()}},undo=()=>{charging=false;pw=0},burst=()=>{if(canGuard()){mgOn=true;mgT=0}};F.addEventListener('pointerdown',e=>{e.preventDefault();try{F.setPointerCapture(e.pointerId)}catch{}F.on=e.pointerId;press()});F.addEventListener('pointerup',e=>{if(F.on===e.pointerId)letGo()});F.addEventListener('pointercancel',undo);F.addEventListener('click',e=>{if(e.detail===0&&canStop())ready()});$('mg').addEventListener('pointerdown',e=>{e.preventDefault();try{$('mg').setPointerCapture(e.pointerId)}catch{}$('mg').on=e.pointerId;burst()});for(const q of['pointerup','pointercancel','lostpointercapture'])$('mg').addEventListener(q,e=>{if($('mg').on===e.pointerId)mgOn=false});addEventListener('blur',()=>mgOn=false);
addEventListener('blur',release);addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.code==='Escape'&&['move','aim','ai','fly','settle'].includes(S.phase)&&!howOpen){setPause(!pm);return}if($('app').classList.contains('menu')||pm||S.phase==='hand'||howOpen)return;if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();if(e.repeat)return;keys[e.code]=true;if(e.code==='Space'){if(canGuard())burst();else press()}if(e.code==='KeyR'){if(canStop())ready()};if(e.code==='KeyZ'&&mine())$('zoom').click();const n=['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code);if(n>=0)$('shells').children[n].click()});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Space'){e.preventDefault();mgOn=false;letGo()}});

/* ===== online: two phones, one battle. Each phone drives its own tank. The one being shot at decides what the shell hits ===== */
const SITE=!!window.mqtt,URL0=SITE?location.origin+location.pathname.replace(/index\.html$/,''):'https://claude.ai/artifact/W9gq5JeErmPjV7CZypwzjg',CODE=/^g-[a-z0-9]{3,12}$/,HID=/^[0-9a-f]{16}$/,num=(v,a,b)=>clamp(Number(v)||0,a,b),send=q=>{if(room&&!(net&&net.watch))room.presence(q)},of=p=>p&&p.presence||{},list=(a,n)=>Array.isArray(a)?a.slice(0,n):[];
const cleanName=s=>String(s??'').replace(/[<>&"'`\\\u0000-\u001f]/g,'').trim().slice(0,12)||'Player',put=(s,nm)=>_t(s,'\u0001').replace('\u0001',nm);
const EMPTY={st:null,pos:null,ev:null,shot:null,held:null,fl:null,sum:null,again:null,quit:null};
const setHash=h=>{try{history.replaceState(null,'',h||location.pathname+location.search)}catch{}};
/* everyone in this room, the one who opened it first. If that one leaves, the next in line takes over */
const folks=()=>room&&net?room.peers().filter(p=>of(p).g===net.code&&!of(p).w).sort((a,b)=>(of(b).h?1:0)-(of(a).h?1:0)||num(of(a).j,0,1e15)-num(of(b).j,0,1e15)||(a.peer<b.peer?-1:1)):[];
const leader=()=>{const f=folks();return f.length&&(net.seen||of(f[0]).h)?f[0]:null},leading=()=>{const l=leader();return!!l&&l.sameTab},crew=()=>folks().slice(0,2),viewers=()=>room&&net?room.peers().filter(p=>of(p).g===net.code&&of(p).w):[];
/* pub: the room is announced to everybody who has the game open */
function online(code,pub=!code,watch=false){let host=!code;if(code){try{host=localStorage.getItem('tw2host')===code}catch{}}if(watch)host=false;if(room)room.close();trainStop();trnOpen=false;
 if(!code){code='g-'+Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>'abcdefghijkmnpqrstuvwxyz23456789'[b%32]).join('');try{localStorage.setItem('tw2host',code)}catch{}setHash('#'+code)}
 net={code,watch,nms:['',''],see:'',ws:0,lag:0,met:new Set(),me:watch?-1:host?0:1,id:0,done:0,op:null,last2:null,seen:host,set:{map:S.map,radar:S.nradar,help:S.nhelp,pub},nm:'',pane:'',gone:0,t:0,last:'',ok:false,ev:[],prog:{}};S.wins=[0,0];S.first=0;S.phase='lobby';howOpen=pm=setOpen=false;
 const url=URL0+'#'+code;$('link').textContent=url;$('wa').href='https://wa.me/?text='+encodeURIComponent(_t("Let's play Tanks War 2! Open this link:")+'\n'+url);
 room=window.tankRoom(code);room.presence({...EMPTY,w:watch?1:null,snap:null,g:code,h:host?1:0,j:Date.now(),nm:cleanName(nick),ch:S.hero,hid:hall.id});lobbyKey='';view()}
let lobbyKey='';const nextMap=()=>{S.map=net.set.map=(S.map+1)%6};
function lobbyView(){if(!room||!net)return;const c=crew(),lead=leading(),n=c.length,l=leader(),self=c.some(p=>p.sameTab),ok=room.ok(),others=people().length,run=!lead&&l&&of(l).lob&&!of(l).lob.open;
 const s=!ok?_t('Connecting…'):net.watch?_t(net.last2?'You are watching. The next battle starts soon':'Opening the battle…'):!self?_t('This room is full'):run?_t('A battle is running. You join the next one'):lead?n>1?_t('Ready!'):!net.set.pub?_t('Waiting for the other player'):others?_t('Request sent to {0} players online. Waiting for a yes',others):_t('Nobody else is online yet. Your request stays open'):l?put('Waiting for {0} to start',cleanName(of(l).nm)):_t('Waiting for the host…');if($('net').textContent!==s)$('net').textContent=s;
 const key=JSON.stringify([c.map(p=>[p.peer,of(p).nm,of(p).ch]),lead,net.set,ok,LANG.now]);if(key===lobbyKey)return;lobbyKey=key;
 $('seats').innerHTML=[0,1].map(i=>{const p=c[i];return p?`<div class="seat t${i}"><span class="pf">${face(num(of(p).ch,0,4)|0,'normal')}</span><span class="who"><b>${cleanName(of(p).nm)}</b><small>${[p.sameTab?_t('You'):'',l&&p.peer===l.peer?_t('Host'):''].filter(Boolean).join(' · ')}</small></span></div>`:`<div class="seat free">${_t('Free place')}</div>`}).join('');
 $('mn2').textContent=_t(MAPS[net.set.map].k);$('mp2').disabled=$('mx2').disabled=!lead;$('rads').innerHTML=['With radar','Without radar'].map((q,i)=>`<button data-i="${i}" aria-pressed="${net.set.radar===!i}" ${lead?'':'disabled'}>${_t(q)}</button>`).join('');$('hlps').innerHTML=['With aiming help','Without aiming help'].map((q,i)=>`<button data-i="${i}" aria-pressed="${!!net.set.help===!i}" ${lead?'':'disabled'}>${_t(q)}</button>`).join('');
 $('lgo').disabled=!lead||n<2||!ok;$('lgo').textContent=_t(lead?'Start':'Host starts')}
/* the host's choices, for the friend to see */
function tellLobby(){if(leading())send({lob:{...net.set,open:S.phase==='lobby'}});lobbyKey='';if(S.phase==='lobby')lobbyView()}
function choose(q){if(!net||S.phase!=='lobby'||!leading())return;Object.assign(net.set,q);S.map=net.set.map;S.nradar=net.set.radar;S.nhelp=!!net.set.help;save();if('map'in q)newField();tellLobby()}
function toLobby(){if(!net)return;net.done=net.id;net.id=0;S.phase='lobby';pm=setOpen=false;say('',0);tellLobby();view()}
function match(){const op=crew().find(p=>!p.sameTab);if(!op||!leading())return;if(net.last2!==op.peer){S.wins=[0,0];S.first=0}else if(net.me)S.wins.reverse();net.last2=net.op=op.peer;net.me=0;net.nm=cleanName(of(op).nm);net.id=Math.floor(Math.random()*1e9)+1;const seed=Math.floor(Math.random()*1e9)+1;S.map=net.set.map;S.clk=true;S.ch=[S.hero,num(of(op).ch,0,4)|0];
 send({...EMPTY,st:{id:net.id,op:net.op,map:S.map,radar:net.set.radar,help:!!net.set.help,first:S.first,seed,wins:S.wins,ch:S.hero},lob:{...net.set,open:false}});fresh();begin(seed)}
const fresh=()=>{net.gone=0;net.last='';net.sum=null;net.lx=null;net.pane='';pm=setOpen=howOpen=false};
function leave(){if(room)room.close();room=null;net=null;setHash('');try{S.clk=JSON.parse(localStorage.getItem('tw2')||'{}').clk??S.mode!==3}catch{S.clk=true}toMenu()}
/* my time to drive is over: tell the shooter that my tank stands still */
function hold(){if(net.held)return;net.held=true;S.T[net.me].sp=0;send({held:{id:net.id,n:S.n}});view()}
function tell2(s,k){net.ev.push({j:s.j,k,go:+s.go.toFixed(1),x:+s.x.toFixed(2),y:+s.y.toFixed(2),z:+s.z.toFixed(2),b:s.b?s.b.id:-1});net.t=0;progress()}
function progress(){if(net.t>0)return;net.t=.1;send({fl:{id:net.id,n:S.n,p:shells.map(s=>[s.j,+s.go.toFixed(1)]),e:net.ev}})}
const heard=fl=>{net.ev=list(fl.e,3).map(e=>({j:num(e.j,0,2)|0,k:['down','tank','block','ground','out'].includes(e.k)?e.k:'ground',go:num(e.go,0,700),x:num(e.x,-400,400),y:num(e.y,-60,400),z:num(e.z,-400,400),b:num(e.b,-1,999)|0}));for(const q of list(fl.p,3))net.prog[num(q[0],0,2)|0]=num(q[1],0,700)};
const agree=s=>{S.T.forEach((q,i)=>q.hp=num(list(s.hp,2)[i],0,100));for(const[i,hp]of list(s.b,400)){const b=W.blocks[num(i,0,999)|0];if(b&&b.hp>0){const h=num(hp,-1e5,500);if(h<b.hp-.05)W.harm(b,b.hp-h,true)}}S.F=list(s.f,12).map(f=>({x:num(f[0],-300,300),z:num(f[1],-300,300),r:FIRE.r,n:num(f[2],0,1e4)}));hud()};
/* ===== watching: a third phone follows the battle from inside one of the two tanks. It never sends anything to the battle.
   The host puts a picture of the battle into the room at the start of every turn while somebody watches; in between the watcher plays the same messages the two players exchange ===== */
let eyesT=0;function audience(dt){if((eyesT-=dt)>0)return;eyesT=.3;const v=viewers(),n=net.id&&!['lobby'].includes(S.phase)?v.length:0,e=$('eyes');if(net.id)for(const p of v)if(!net.met.has(p.peer)){net.met.add(p.peer);toast('{0} is watching',cleanName(of(p).nm))}
 e.hidden=!n;if(n)e.lastChild.textContent=_d(n);if(net.me!==0)return;if(!v.length||S.phase==='lobby'){if(net.snapK){net.snapK='';send({snap:null})}return}
 if(!net.id||!['move','aim','ai'].includes(S.phase))return;const key=[net.id,S.n,v.map(p=>p.peer).join()].join('/');if(key===net.snapK)return;net.snapK=key;send({snap:picture()})}
const r1=v=>+(+v).toFixed(1),r2=v=>+(+v).toFixed(2);
function picture(){return{id:net.id,n:S.n,t:S.turn,sd:net.seed,map:S.map,ra:net.set.radar?1:0,he:net.set.help?1:0,ch:S.ch,wins:S.wins,tl:r1(S.tl),ru:S.rush?1:0,T:S.T.map(t=>({p:[r2(t.x),r2(t.z),r2(t.hull),r2(t.yaw),r2(t.pit)],hp:t.hp,g:t.gun,am:t.ammo,l:t.last.map(v=>v?r2(v):0),mk:t.marks.map(m=>[r2(m.pw),r2(m.pit),m.g,m.map(q=>[r1(q[0]),r1(q[1])])])})),
 b:W.blocks.filter(b=>b.hp<b.m).map(b=>[b.id,r1(b.hp)]),h:W.bumps.map(b=>r2(b.h)),c:W.holes.slice(S.h0).slice(-200).map(q=>[r1(q.x),r1(q.z),r1(q.r),r2(q.d)]),f:S.F.map(f=>[r1(f.x),r1(f.z),f.n])}}
/* everything in a picture comes from another phone, so every value is checked */
function paint(d,ps){const T=list(d.T,2),xy=(q,a)=>[num(list(q,2)[0],-300,300),num(list(q,2)[1],-300,300)];if(T.length<2)return false;net.id=d.id;net.last2=1;S.map=num(d.map,0,5)|0;S.clk=true;net.set={map:S.map,radar:!!d.ra,help:!!d.he,pub:false};S.ch=[0,1].map(i=>num(list(d.ch,2)[i],0,4)|0);S.wins=[0,1].map(i=>num(list(d.wins,2)[i],0,999)|0);net.seed=num(d.sd,1,1e9)|0;
 net.nms=[0,1].map(i=>ps[i]?cleanName(of(ps[i]).nm):_t('Player {0}',i+1));if(net.see){const i=ps.findIndex(p=>p&&of(p).hid===net.see);if(i>=0)S.me=i;net.see=''}else if(S.me!==1)S.me=0;
 newField(net.seed);stat=[{h:0,s:0},{h:0,s:0}];moodT[0]=moodT[1]=0;paused=pm=setOpen=howOpen=false;list(d.h,60).forEach((v,i)=>{if(W.bumps[i])W.bump(W.bumps[i],num(v,0,8))});for(const q of list(d.c,200))W.crater(num(list(q,4)[0],-300,300),num(list(q,4)[1],-300,300),num(q[2],.1,6),num(q[3],0,3));
 for(const q of list(d.b,400)){const b=W.blocks[num(list(q,2)[0],0,999)|0];if(b)W.harm(b,b.hp-num(q[1],-1e5,500),true)}S.F=list(d.f,12).map(f=>({x:num(list(f,3)[0],-300,300),z:num(f[1],-300,300),r:FIRE.r,n:num(f[2],0,1e4)}));
 S.T.forEach((t,i)=>{const o=T[i]||{},q=list(o.p,5);t.x=num(q[0],-ZONE.x,ZONE.x);t.z=num(q[1],-ZONE.z1,ZONE.z1);t.hull=num(q[2],-1e3,1e3);t.yaw=num(q[3],-1e3,1e3);t.pit=num(q[4],-1,1.4);t.y=W.H(t.x,t.z);t.hp=num(o.hp,1,100);t.gun=num(o.g,0,3)|0;t.ammo=GUNS.map((_,k)=>num(list(o.am,4)[k],0,99)|0);t.last=GUNS.map((_,k)=>num(list(o.l,4)[k],0,1)||null);t.marks=list(o.mk,3).map(m=>Object.assign(list(list(m,4)[3],3).map(q=>xy(q)),{pw:num(m[0],0,1),pit:num(m[1],-1,1.4),g:num(m[2],0,3)|0}));W.place(i,t,false,1)});
 S.n=num(d.n,0,1e4)|0;S.turn=d.t?1:0;S.rush=!!d.ru;const tl=num(d.tl,0,60);turn();if(tl)S.tl=tl;msgT=Math.min(msgT,1);net.lag=net.ws=net.gone=0;cracks();view();return true}
function watchTick(dt){const ps=folks(),l=leader(),st=l&&of(l).st,run=st&&of(l).lob&&!of(l).lob.open,P=net.pl=run?[l,ps.find(p=>p.peer===st.op)]:net.pl||[],d=l&&of(l).snap;
 if(S.phase==='lobby'&&(net.lv=(net.lv||0)-dt)<=0){net.lv=.3;lobbyView()}
 net.ws=run&&(net.id===st.id&&S.phase!=='sync'||S.phase==='over')?0:net.ws+dt;if(net.ws>(l?45:net.last2?10:15)){const f=net.last2;leave();toast(f?'The battle is over':'Could not open the battle');return}
 if(d&&typeof d==='object'&&run&&d.id===st.id){const n=num(d.n,0,1e4)|0,fresh=net.id!==d.id;if(fresh&&(S.phase!=='over'||S.T.length)||!fresh&&S.phase!=='over'&&(n>S.n+1||n===S.n+1&&(net.lag+=dt)>7)){if(!paint(d,P)){leave();toast('Could not open the battle')}return}
  if(n===S.n){net.lag=0;if(net.chk!==d.id+'/'+n&&S.phase==='move'){net.chk=d.id+'/'+n;if(Math.min(200,W.holes.length-S.h0)!==list(d.c,200).length){paint(d,P);return}S.T.forEach((t,i)=>{const o=list(d.T,2)[i]||{};t.ammo=GUNS.map((_,k)=>num(list(o.am,4)[k],0,99)|0)});view()}}}
 if(!net.id||S.phase==='lobby'||S.phase==='over')return;const o=[0,1].map(i=>of(ps.find(p=>P[i]&&p.peer===P[i].peer))),ok=q=>q&&q.id===net.id&&q.n===S.n;
 for(const i of[0,1])if(P[i]&&(room.gone(P[i].peer)||o[i].quit===net.id)){endBy(i);return}
 for(const i of[0,1]){const p=o[i].pos,t=S.T[i];if(!ok(p))continue;const k=Math.min(1,dt*9),x0=t.x,z0=t.z;if(['move','aim','ai'].includes(S.phase)){t.x+=(num(p.x,-ZONE.x,ZONE.x)-t.x)*k;t.z+=(num(p.z,-ZONE.z1,ZONE.z1)-t.z)*k;t.hull+=angd(num(p.h,-1e3,1e3),t.hull)*k;t.y+=(W.H(t.x,t.z)-t.y)*k;t.sp=clamp(Math.hypot(t.x-x0,t.z-z0)/Math.max(dt,.001),0,SPEED);if(t.sp<.3)t.sp=0;const g=num(p.g,0,3)|0;if(t.gun!==g&&t.ammo[g]>0){t.gun=g;if(i===S.me)shellsView()}}else t.sp=0;
  if(S.phase!=='fly'||i!==S.turn){t.yaw+=angd(num(p.y,-1e3,1e3),t.yaw)*k;t.pit+=(num(p.p,-1,1.4)-t.pit)*k;t.mg+=(num(p.m,-1,1.3)-t.mg)*k}
  if(i===S.me){const z=!!p.s&&(S.phase==='move'||S.phase==='aim');if(z!==scope){scope=z;view()}if(S.phase==='aim'){const c=num(p.c,0,1);charging=c>0;pw=c?Math.max(c,pw+(c-pw)*k):0}}
  if(p.f&&i!==S.turn&&(net.mt=(net.mt||0)-dt)<=0){net.mt=.085;const d=dirOf(t.yaw+rnd(-.012,.012),t.mg+rnd(-.012,.012)),r=i===S.me?dirOf(t.yaw-PI/2,0):{x:0,z:0};W.tracer({x:t.x+r.x*.4+d.x*2,y:t.y+2.5+d.y*2,z:t.z+r.z*.4+d.z*2},d,150);SND.mg()}
  if(S.phase==='move'){const hp=num(p.hp,0,100);if(hp<t.hp){t.hp=hp;hud();if(i===S.me)cracks();if(!hp){W.boom(t.x,t.y+1,t.z,5.5);SND.boom(8);settle();return}}}}
 const a=o[S.turn],b=o[1-S.turn];
 if(S.phase==='move'&&ok(a.ev)){if(a.ev.k==='ready'&&!S.ready)ready(true);if(a.ev.k==='stop')shoot()}
 if(ok(a.shot)&&['move','aim','ai'].includes(S.phase)){const q=a.shot,t=S.T[S.turn];if(S.phase==='move')shoot();if(q.skip){skip();return}t.x=num(q.x,-ZONE.x,ZONE.x);t.z=num(q.z,-ZONE.z1,ZONE.z1);t.hull=num(q.hull,-1e3,1e3);t.yaw=num(q.yaw,-1e3,1e3);t.pit=num(q.pit,-1,1.4);t.y=W.H(t.x,t.z);const k=num(q.g,0,3)|0;t.gun=t.ammo[k]>0?k:0;pw=num(q.pw,.03,1);fire()}
 if(S.phase==='fly'&&ok(b.fl))heard(b.fl);if(S.phase==='sync'&&ok(b.sum)){agree(b.sum);close()}}
/* look through the eyes of the other player */
$('wsw').onclick=()=>{if(!net||!net.watch)return;S.me=1-S.me;scope=false;if(S.phase==='aim'||S.phase==='ai')S.phase=S.turn===S.me?'aim':'ai';pw=0;charging=false;say('',0);cracks();view()};$('wout').onclick=()=>leave();
function netTick(dt){if(!room)return;if(net.watch){watchTick(dt);return}audience(dt);net.t-=dt;const ps=folks(),l=leader(),lead=!!l&&l.sameTab,self=ps.find(p=>p.sameTab),idle=S.phase==='lobby'||S.phase==='over';if(l&&of(l).h)net.seen=true;
 if(S.phase==='lobby')net.me=lead?0:1;
 if(lead){if(!of(l).lob)tellLobby();if(S.phase==='over'){const op=ps.find(p=>p.peer===net.op);if(op&&of(op).again===net.id){nextMap();match();return}}}
 else if(l&&idle){const b=of(l).lob;if(b&&typeof b==='object'){const m=num(b.map,0,5)|0;if(S.phase==='lobby'&&m!==S.map){S.map=m;newField()}net.set={map:m,radar:b.radar!==false,help:!!b.help,pub:!!b.pub};if(b.open&&S.phase==='over'){toLobby();return}}
  const st=of(l).st;if(st&&self&&st.op===self.peer&&st.id!==net.id&&st.id!==net.done){net.id=st.id;net.me=1;net.op=l.peer;net.nm=cleanName(of(l).nm);S.map=num(st.map,0,5)|0;S.clk=true;net.set.map=S.map;net.set.radar=st.radar!==false;net.set.help=!!st.help;S.first=st.first?1:0;S.wins=[0,1].map(i=>num(list(st.wins,2)[i],0,999)|0);S.ch=[num(st.ch,0,4)|0,S.hero];send(EMPTY);fresh();begin(num(st.seed,1,1e9)|0);return}}
 if((net.lv=(net.lv||0)-dt)<=0){net.lv=.3;if(S.phase==='lobby')lobbyView()}
 if(!net.id||idle)return;const op=ps.find(p=>p.peer===net.op);if(room.gone(net.op)){endBy(1-net.me);return}
 if(!op){if((net.gone+=dt)>3)say(_t('Friend disconnected'),.6,_t('Waiting…'));if(net.gone>25)endBy(1-net.me);return}net.gone=0;
 const o=of(op),me=S.T[net.me],t=S.T[1-net.me],mineNow=S.turn===net.me,ok=q=>q&&q.id===net.id&&q.n===S.n;if(o.quit===net.id){endBy(1-net.me);return}
 /* my tank to the friend, about ten times a second */
 if((net.pt=(net.pt||0)-dt)<=0){const q={id:net.id,n:S.n,x:+me.x.toFixed(2),z:+me.z.toFixed(2),h:+me.hull.toFixed(3),y:+me.yaw.toFixed(3),p:+me.pit.toFixed(3),m:+me.mg.toFixed(3),f:mgOn&&canGuard()?1:0,hp:me.hp,g:me.gun,c:charging&&S.phase==='aim'?+pw.toFixed(2):0,s:scope?1:0},s=JSON.stringify(q);if(s!==net.last){net.last=s;net.pt=.1;send({pos:q})}}
 const p=o.pos;if(p&&p.id===net.id&&!['fly','settle','sync'].includes(S.phase)||p&&p.id===net.id&&mineNow){const k=Math.min(1,dt*9),stay=['fly','settle','sync'].includes(S.phase);if(!stay){t.x+=(num(p.x,-ZONE.x,ZONE.x)-t.x)*k;t.z+=(num(p.z,-ZONE.z1,ZONE.z1)-t.z)*k;t.hull+=angd(num(p.h,-1e3,1e3),t.hull)*k;t.y+=(W.H(t.x,t.z)-t.y)*k}t.yaw+=angd(num(p.y,-1e3,1e3),t.yaw)*k;t.pit+=(num(p.p,-1,1.4)-t.pit)*k;
  if(p.n===S.n&&S.phase==='move'){const hp=num(p.hp,0,100);if(hp<t.hp){t.hp=hp;hud();if(!hp){hurt(1-net.me,0);t.hp=0;W.boom(t.x,t.y+1,t.z,5.5);SND.boom(8);settle();return}}}
  if(p.f&&mineNow&&(net.mt=(net.mt||0)-dt)<=0){net.mt=.09;const d=dirOf(num(p.y,-1e3,1e3)+rnd(-.012,.012),num(p.m,-1,1.3));W.tracer({x:t.x,y:t.y+2.7,z:t.z},d,140)}}
 if(mineNow){net.ok=S.phase!=='aim'||ok(o.held)||(net.wait+=dt)>4;if(S.phase==='fly'&&ok(o.fl)){heard(o.fl)}
  if(S.phase==='sync'&&ok(o.sum)){agree(o.sum);close()}}
 else{if(ok(o.ev)&&S.phase==='move'){if(o.ev.k==='ready'&&!S.ready&&!net.held)ready(true);if(o.ev.k==='stop'){if(!S.ready){hold();shoot()}else if(net.held)shoot()}}
  if(ok(o.shot)&&(S.phase==='ai'||S.phase==='move'&&net.held)){const q=o.shot;if(S.phase==='move')shoot();if(q.skip){skip();return}t.x=num(q.x,-ZONE.x,ZONE.x);t.z=num(q.z,-ZONE.z1,ZONE.z1);t.hull=num(q.hull,-1e3,1e3);t.yaw=num(q.yaw,-1e3,1e3);t.pit=num(q.pit,-1,1.4);t.y=W.H(t.x,t.z);const k=num(q.g,0,3)|0;t.gun=t.ammo[k]>0?k:0;pw=num(q.pw,.03,1);fire()}}}
/* somebody left or gave up */
function endBy(i){const t=S.T[i];t.hp=0;shells=[];sh=null;left=0;W.boom(t.x,t.y+1,t.z,5.5);SND.boom(8);over(1-i);$('tally').textContent=_t(net&&net.watch?'A player left the battle.':'Your friend left the battle.')+' '+$('tally').textContent}
$('copy').onclick=()=>{const done=()=>{$('copy').textContent=_t('Copied');setTimeout(()=>$('copy').textContent=_t('Copy link'),1500)},no=()=>status('Press and hold the link to copy it.');try{navigator.clipboard.writeText($('link').textContent).then(done,no)}catch{no()}};
const byHash=()=>{const h=location.hash.slice(1);if(W&&CODE.test(h)&&!(net&&net.code===h))online(h)};addEventListener('hashchange',byHash);

/* ===== everybody who has the game open: open requests, friends, direct challenges, the same as in Tank Wars =====
   Each phone keeps a random number as its name tag and tells the others every few seconds that it is there. Friends are saved on the phone itself. */
const GONE=17000,ASKT=25,hall={id:'',fr:{},out:{},inn:{},no:{},past:{},cut:{},all:true}; // GONE: ms without a sign of life until somebody counts as away. ASKT: seconds a request stays on the screen
let nick='';{const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch{return{}}},ids=q=>Object.fromEntries(Object.entries(q&&typeof q==='object'?q:{}).filter(([k])=>HID.test(k)).slice(0,100)),o=get('tw2hall'),t=get('tankhall'); // friends made in Tank Wars on this phone count here too
 hall.id=HID.test(o.id)?o.id:HID.test(t.id)?t.id:Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('');for(const k of['fr','out','inn','no','past','cut'])hall[k]=ids(o[k]);hall.all=o.all!==false;for(const[k,v]of Object.entries(ids(t.fr)))if(!hall.fr[k]&&!hall.cut[k])hall.fr[k]={nm:cleanName(v&&v.nm),ch:num(v&&v.ch,0,4)|0};
 try{nick=localStorage.getItem('tw2name')||localStorage.getItem('tankname')||''}catch{}if(!nick)nick='Player'+(100+parseInt(hall.id.slice(0,6),16)%900);nick=cleanName(nick)}
const keepHall=()=>{try{localStorage.setItem('tw2hall',JSON.stringify(hall))}catch{}};keepHall();
const seen=new Map(),asked={},shut=new Set(),met=new Set();let spy='',bans=[],ban=null,line=null,hallKey='',sure='',wish='',wishAt=0,myRoom='',born=Date.now(),toastT=0,lastState='',beatT=0;
const inBattle=()=>!!net&&!!net.id&&!net.watch&&!['lobby','over'].includes(S.phase),company=()=>!!net&&!net.watch&&crew().length>1,myState=()=>net&&net.watch?'watch':inBattle()?'battle':company()?'room':net||S.phase==='menu'?'free':'solo',openRoom=()=>net&&net.set.pub&&S.phase==='lobby'&&leading()&&crew().length<2?net.code:0;
const card=()=>({nm:cleanName(nick),ch:S.hero}),hello=()=>line&&line.hello({...card(),st:myState(),rq:openRoom()}),tell=(to,t,c)=>line&&line.tell(to,{...card(),t,c});
function toast(s,nm){$('toast').textContent=nm===undefined?_t(s):put(s,nm);$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,3200)}
const online2=id=>{const p=seen.get(id);return p&&Date.now()-p.at<GONE?p:null},people=()=>[...seen.keys()].filter(online2);
function onHello(id,m){const was=online2(id),p={nm:cleanName(m.nm),ch:num(m.ch,0,4)|0,st:['free','solo','room','battle','watch'].includes(m.st)?m.st:'free',rq:CODE.test(m.rq)?m.rq:0,old:m.v!==window.tankV,at:Date.now()};if(!seen.has(id)&&seen.size>300)return;seen.set(id,p);
 if(!was)setTimeout(hello,Math.random()*700);
 if(hall.fr[id]){if(hall.fr[id].nm!==p.nm||hall.fr[id].ch!==p.ch){hall.fr[id]={nm:p.nm,ch:p.ch};keepHall()}if(!was){if(Date.now()-born>8000&&!inBattle())toast('{0} is online',p.nm);if(!met.has(id)){met.add(id);tell(id,'same')}}}
 else if(hall.out[id]&&!met.has(id)){met.add(id);tell(id,'friend')}
 if(p.rq&&!p.old&&hall.all&&!shut.has(id+p.rq)&&!bans.some(b=>b.id===id&&b.k==='open')&&!(net&&net.code===p.rq))bans.push({k:'open',id,c:p.rq});
 bans=bans.filter(b=>b.k!=='open'||b.id!==id||b.c===p.rq);hallView()}
function befriend(id,m){hall.fr[id]={nm:cleanName(m.nm),ch:num(m.ch,0,4)|0};for(const k of['out','inn','no','cut'])delete hall[k][id];met.add(id);bans=bans.filter(b=>b.k!=='friend'||b.id!==id);keepHall();toast('{0} is your friend now',cleanName(m.nm))}
function onTell(id,m){const nm=cleanName(m.nm),who={nm,ch:num(m.ch,0,4)|0};if(!online2(id)&&seen.size<300)seen.set(id,{...who,st:'free',rq:0,old:false,at:Date.now()});
 const only=()=>{bans=bans.filter(b=>b.id!==id||b.k==='friend')};
 if(m.t==='friend'){if(hall.fr[id])tell(id,'friendyes');else if(hall.out[id]){befriend(id,m);tell(id,'friendyes')}else if(Date.now()-(hall.no[id]||0)<864e5)tell(id,'friendno');else if(Object.keys(hall.inn).length<30){const f=!hall.inn[id];hall.inn[id]=who;keepHall();if(f||!bans.some(b=>b.k==='friend'&&b.id===id))bans.push({k:'friend',id})}}
 else if(m.t==='friendyes'){if(hall.out[id]){befriend(id,m);SND.load()}}
 else if(m.t==='friendno'){if(hall.out[id]){delete hall.out[id];keepHall();toast('{0} did not accept',nm)}}
 else if(m.t==='same'){if(hall.out[id])befriend(id,m);else if(!hall.fr[id]&&hall.cut[id])tell(id,'unfriend')}
 else if(m.t==='unfriend'){if(hall.fr[id]){delete hall.fr[id];hall.cut[id]=1;keepHall()}}
 else if(m.t==='play'&&CODE.test(m.c)){if(net&&net.code===m.c)tell(id,'yes',m.c);else if(inBattle()||company()){if(!document.hidden)tell(id,'busy',m.c)}else{only();bans.unshift({k:'play',id,c:m.c,nm,ch:who.ch})}}
 else if(m.t==='want'){if(net&&S.phase==='lobby'&&crew().length<2){only();bans.unshift({k:'want',id,c:net.code,nm,ch:who.ch})}else if(!net||net.watch)tell(id,'alone');else if(!document.hidden)tell(id,'busy')}
 else if(m.t==='alone'){if(wish===id&&!company()){wish='';challenge(id)}}
 else if(m.t==='here'&&CODE.test(m.c)){if(wish===id&&!inBattle()&&!company()){wish='';joinRoom(id,m.c)}}
 else if(m.t==='look'){if(inBattle()&&(hall.fr[id]||hall.all))tell(id,'see',net.code);else if(!document.hidden)tell(id,'nosee')}
 else if(m.t==='see'&&CODE.test(m.c)){if(spy===id&&!inBattle()&&!company()){spy='';dropAsked();if(S.phase!=='menu'&&!net){S.phase='menu';paused=false}online(m.c,false,true);net.see=id;hello()}}
 else if(m.t==='nosee'){if(spy===id)toast('This battle cannot be watched right now');spy=''}
 else if(m.t==='off')bans=bans.filter(b=>b.id!==id||b.k!=='play'&&b.k!=='want');
 else if(m.t==='yes'){delete asked[id];if(net&&net.via===id&&m.c===myRoom&&net.code!==myRoom&&!inBattle()&&hall.id<id){online(myRoom);setHash('#'+myRoom);hello()}if(net&&net.code===m.c){toast('{0} accepted!',nm);SND.load()}}
 else if(m.t==='no'||m.t==='busy'){if(asked[id]||wish===id)toast(m.t==='no'?'{0} said no':'{0} is busy right now',nm);if(wish===id)wish='';delete asked[id]}
 hallView()}
function joinRoom(id,c){shut.add(id+c);bans=bans.filter(b=>b.k==='friend');tell(id,'yes',c);dropAsked();if(S.phase!=='menu'&&!net){S.phase='menu';paused=false}online(c);net.via=id;net.till=Date.now()+14000;setHash('#'+c);view();hello()}
function dropAsked(){for(const id in asked){tell(id,'off');delete asked[id]}}
function challenge(id){const p=online2(id);if(!p)return;if(net&&net.watch)leave();if(!net){if(S.phase!=='menu')return;online('',false)}asked[id]={c:net.code,at:Date.now()};tell(id,'play',net.code);net.pane='';view();toast('Asked {0}. Waiting for the answer',p.nm);hello()}
function spyOn(id){const p=online2(id);if(!p||company()||inBattle())return;spy=id;tell(id,'look');toast('Opening the battle…');setTimeout(()=>{if(spy===id){spy='';toast('No answer')}},9000)}
function wantIn(id){const p=online2(id);if(!p||company())return;wish=id;wishAt=Date.now();tell(id,'want');toast('Asked {0} to let you in',p.nm)}
function addFriend(id){const p=online2(id)||hall.past[id];if(!p||hall.fr[id])return;if(hall.inn[id]){answer({k:'friend',id},true);return}delete hall.no[id];hall.out[id]={nm:p.nm,ch:p.ch};if(online2(id)){met.add(id);tell(id,'friend')}keepHall();toast('Friend request sent to {0}',p.nm)}
/* whoever shared a battle with me stays in the list for a while, so that we can become friends later */
const rival=()=>net&&net.id&&room?folks().find(p=>p.peer===net.op&&HID.test(of(p).hid)&&of(p).hid!==hall.id):null;
function playedWith(){const p=rival();if(p){const id=of(p).hid,q=hall.past[id],at=Date.now();if(!q||at-q.at>600000){hall.past[id]={nm:cleanName(of(p).nm),ch:num(of(p).ch,0,4)|0,at};for(const[k]of Object.entries(hall.past).sort((a,b)=>b[1].at-a[1].at).slice(12))delete hall.past[k];keepHall()}}
 const id=p&&S.phase==='over'&&of(p).hid,on=id&&!hall.fr[id],b=$('mates');b.hidden=!on;if(on){const out=hall.out[id]&&!hall.inn[id];b.disabled=!!out;b.dataset.p=id;const s=_t(out?'Friend asked':hall.inn[id]?'Accept':'+ Friend')+' · '+cleanName(of(p).nm);if(b.textContent!==s)b.textContent=s}}
$('mates').onclick=()=>{addFriend($('mates').dataset.p);playedWith()};
function answer(b,yes){bans=bans.filter(q=>q!==b&&!(q.k===b.k&&q.id===b.id));if(b.k==='friend'){const m=hall.inn[b.id];if(!m)return;if(yes){befriend(b.id,m);tell(b.id,'friendyes')}else{delete hall.inn[b.id];hall.no[b.id]=Date.now();keepHall();tell(b.id,'friendno')}}
 else{shut.add(b.id+b.c);if(b.k==='want')tell(b.id,yes&&net&&S.phase==='lobby'?'here':'no',net?net.code:0);else if(yes)joinRoom(b.id,b.c);else if(b.k==='play')tell(b.id,'no',b.c)}hallView()}
/* the request on the screen */
const mayShow=b=>{if(inBattle())return false;if(b.k==='friend')return!!hall.inn[b.id]&&!(S.phase!=='menu'&&!net);if(b.k==='want')return!!net&&S.phase==='lobby'&&crew().length<2&&!!online2(b.id);if(company()||b.k==='open'&&!['menu','lobby'].includes(S.phase))return false;const p=online2(b.id);return!!p&&(b.k==='play'||p.rq===b.c)};
function banView(){if(ban&&(!bans.includes(ban)||!mayShow(ban)))ban=null;if(ban&&Date.now()>ban.end){const b=ban;bans=bans.filter(q=>q!==b);if(b.k!=='friend'&&b.k!=='want')shut.add(b.id+b.c);ban=null}if(ban&&ban.k!=='play'&&bans.some(b=>b.k==='play'&&mayShow(b)))ban=null;
 if(!ban&&(ban=bans.find(mayShow)||null)){ban.end=Date.now()+ASKT*1000;const p=online2(ban.id)||hall.inn[ban.id]||ban;$('askp').innerHTML=face(p.ch|0,'happy');$('askn').textContent=cleanName(p.nm);$('askt').textContent=_t({open:'wants to play. Join?',play:'challenges you!',want:'wants to join you',friend:'wants to be your friend'}[ban.k]);SND.load()}
 $('ask').hidden=!ban;if(ban)$('askb').style.width=clamp((ban.end-Date.now())/ASKT/10,0,100)+'%'}
$('askyes').onclick=()=>ban&&answer(ban,true);$('askno').onclick=()=>ban&&answer(ban,false);
/* the list of friends and players */
const peopleOpen=()=>S.phase==='menu'&&tab==='friends'||S.phase==='lobby'&&!!net&&net.pane==='people';
function hallView(){banView();const on=people(),fon=on.filter(id=>hall.fr[id]).length,news=Object.keys(hall.inn).length,e=$('nav').querySelector('[data-t=friends] em');if(e){const v=news?'!':fon?_d(fon):'';if(e.textContent!==v)e.textContent=v;e.hidden=!v;e.className=news?'new':''}
 $('lppl').textContent=_t('Players online: {0}',on.length);if(net){$('lpub').textContent=_t(net.set.pub?'Open to all: on':'Open to all: off');$('lpub').setAttribute('aria-pressed',net.set.pub);$('lpub').disabled=!leading()}
 if(!peopleOpen()){hallKey='';return}const up=!!line&&line.ok(),st=!up?'Connecting…':on.length?'':'Nobody else has the game open right now.';$('pstat').textContent=_t(st);$('pstat').hidden=!st;$('rqt').textContent=_t(hall.all?'Requests from everyone: on':'Requests from everyone: off');$('rqt').setAttribute('aria-pressed',hall.all);$('pback').hidden=!net;
 const fr=Object.entries(hall.fr).sort((a,b)=>(online2(b[0])?1:0)-(online2(a[0])?1:0)||(a[1].nm<b[1].nm?-1:1)),late=Object.entries(hall.past).filter(([id])=>!hall.fr[id]&&!hall.inn[id]).sort((a,b)=>b[1].at-a[1].at),rest=on.filter(id=>!hall.fr[id]&&!hall.inn[id]&&!hall.past[id]).map(id=>[id,seen.get(id)]),inn=Object.entries(hall.inn),o3=id=>{const p=online2(id);return p&&[p.st,p.rq,p.old,p.nm,p.ch]};
 const key=JSON.stringify([company(),fr.map(([id,q])=>[id,q.nm,o3(id)]),rest.map(([id])=>[id,o3(id),!!hall.out[id]]),late.map(([id,q])=>[id,q.nm,o3(id),!!hall.out[id]]),inn,Object.keys(asked),wish,sure,net&&net.code,LANG.now]);if(key===hallKey)return;hallKey=key;
 const btn=(a,id,t,c='',dis)=>`<button data-a="${a}" data-p="${id}" class="${c}" ${dis?'disabled':''}>${_t(t)}</button>`,row=(id,q,kind)=>{const p=online2(id),free=p&&!p.old&&['free','solo','watch'].includes(p.st),s=!p?'Offline':p.old?'Has to reload the page':{free:'Online',solo:'Online, playing alone',room:'In a room',battle:'In a battle',watch:'Watching a battle'}[p.st],join=p&&!p.old&&p.rq&&!(net&&net.code===p.rq);
  const a=kind==='inn'?btn('yes',id,'Accept','go')+btn('no',id,'No'):join?btn('join',id,'Join','go'):p&&!p.old&&p.st==='battle'&&!company()?btn('look',id,'Watch','go'):p?btn('play',id,asked[id]||wish===id?'Asked':p.st==='room'?'Join':'Play',free||p.st==='room'&&!p.old?'go':'dim'):'',b=kind==='fr'?btn('del',id,sure===id?'Remove?':'✕',sure===id?'red':'x'):kind==='on'?btn('add',id,hall.out[id]?'Friend asked':'+ Friend','',!!hall.out[id]):'';
  return`<div class="pp ${p?'on':''}"><span class="pf">${face(num((p||q).ch,0,4)|0,'normal')}</span><span class="who"><b>${cleanName((p||q).nm)}</b><small>${_t(kind==='inn'?'Wants to be your friend':s)}</small></span>${a}${b}</div>`},part=(t,l,k,none)=>l.length||none?`<h3>${_t(t)}</h3>`+(l.length?l.map(([id,q])=>row(id,q,k)).join(''):`<p>${_t(none)}</p>`):'';
 $('plist').innerHTML=part('Friend requests',inn,'inn')+part('Friends',fr,'fr','No friends yet. Press "+ Friend" next to a player who is online.')+part('Played with lately',late,'on')+part('Players online',rest,'on')}
$('plist').onclick=e=>{const b=e.target.closest('button');if(!b)return;const id=b.dataset.p,a=b.dataset.a,p=online2(id);if(a!=='del')sure='';if(a==='yes'||a==='no')answer({k:'friend',id},a==='yes');if(a==='add')addFriend(id);if(a==='look'&&p)spyOn(id);
 if(a==='play'&&p){if(p.old)toast('{0} has an old version and must open the page again',p.nm);else if(p.st==='battle')toast('{0} is in a battle right now',p.nm);else if(p.st==='room'){if(company())toast('{0} is in another room',p.nm);else wantIn(id)}else challenge(id)}
 if(a==='join'&&p&&p.rq&&!company())joinRoom(id,p.rq);if(a==='del'){if(sure===id){delete hall.fr[id];hall.cut[id]=1;sure='';keepHall();tell(id,'unfriend')}else sure=id}hallView()};
$('rqt').onclick=()=>{hall.all=!hall.all;if(!hall.all)bans=bans.filter(b=>b.k!=='open');keepHall();hallView()};$('lpub').onclick=()=>{if(net){choose({pub:!net.set.pub});hello();hallView()}};$('lppl').onclick=()=>{if(net)net.pane='people';view()};$('pback').onclick=()=>{if(net)net.pane='';view()};
for(const id of['nick','nick2']){const e=$(id);e.value=nick;e.oninput=()=>{const v=e.value.trim();if(!v)return;nick=cleanName(v);try{localStorage.setItem('tw2name',nick)}catch{}$(id==='nick'?'nick2':'nick').value=nick;if(net)send({nm:nick})};e.onblur=()=>e.value=nick}
$('mp2').onclick=()=>net&&choose({map:(net.set.map+5)%6});$('mx2').onclick=()=>net&&choose({map:(net.set.map+1)%6});pick('rads',i=>choose({radar:!i}));pick('hlps',i=>choose({help:!i}));$('lgo').onclick=()=>match();$('room').onclick=()=>toLobby();
function hallTick(){const now=Date.now();if(net&&net.me===0)myRoom=net.code;for(const[id,p]of seen)if(now-p.at>GONE)seen.delete(id);
 for(const id in asked)if(!net||asked[id].c!==net.code){tell(id,'off');delete asked[id]}else if(now-asked[id].at>(ASKT+3)*1000){const p=online2(id);if(p)toast('{0} did not answer',p.nm);else toast('No answer');delete asked[id]}
 if(wish&&now-wishAt>ASKT*1000){toast('No answer');wish=''}
 const st=[myState(),openRoom(),nick,S.hero].join();if(st!==lastState||now-beatT>5000){lastState=st;beatT=now;if(!document.hidden)hello()}
 if(net&&net.via&&S.phase==='lobby'&&now>net.till&&room.ok()){const l=leader();if(!l||!crew().some(p=>p.sameTab)){leave();toast(l?'That room is full':'That room is closed')}else if(crew().length>1)net.via=''}
 playedWith();hallView()}
/* a newer version is online: offer it with a button, but never in the middle of a game */
const EDITION=+((document.querySelector('script[src*="game.js?v="]')||{}).src||'').split('?v=')[1]||0;let newest=0,askedNew=0;
async function newer(){$('newv').hidden=!newest||!!net||S.phase!=='menu';if(!EDITION||newest||document.hidden||net||Date.now()-askedNew<20000)return;askedNew=Date.now();try{const m=/game\.js\?v=(\d+)/.exec(await(await fetch(location.pathname+'?new='+askedNew,{cache:'no-store'})).text());if(m&&+m[1]>EDITION)newest=1}catch{}}
$('newgo').onclick=()=>location.replace(location.pathname+'?r='+Date.now());setInterval(newer,5000);

/* ===== start ===== */
function draw(dt){camera(dt);const m=['menu','lobby','over'].includes(S.phase);S.T.forEach((t,i)=>W.place(i,t,S.tr&&i===1&&t.z<-100?'look':!m&&i===S.me&&(canGuard()?'mg':watchHit()||scope?'look':'own'),dt));if(S.Q){const q=S.Q[S.qi];W.showMarks(q=>markPos(q),!m&&q&&!q.hit?{...markPos(q),r:MK[q.k].r}:null,clock)}W.showShells(shells);W.render(dt,clock);if(!m){overlay();
  if(!calm){const v=S.T[S.me].sp;$('desk').style.transform=Math.abs(v)>1?`translateY(${Math.sin(clock*31)*.5}px)`:''}}}
try{W=TW.makeWorld($('gl'));}catch(e){console.error(e);$('menu').innerHTML='<div class="sheet"><h2>'+_t('3D is not available')+'</h2><p>'+_t('This game needs WebGL. Please open it in an up-to-date browser with graphics acceleration on.')+'</p></div>'}
if(W){newField();const ro=new ResizeObserver(()=>{const p=$('port');W.resize(p.clientWidth,p.clientHeight)});ro.observe($('port'));view();let last=performance.now();const loop=n=>{const dt=Math.min(.05,(n-last)/1000);last=n;requestAnimationFrame(loop);tick(dt);if(S.phase!=='hand')draw(dt)};requestAnimationFrame(loop);line=window.tankHall(hall.id,onHello,onTell,id=>{seen.delete(id);hallView()},hello);document.addEventListener('visibilitychange',()=>document.hidden||hello());setInterval(hallTick,400);byHash()}
window.tw2={hall,seen,picture,trainStart,lesson,LESSONS,reach,markPos,pickMark,foe,aimHelp,setPw(v){pw=v},get room(){return room},match,get net(){return net},get wait(){return wait},online,S,GUNS,tick,fire,turn,ready,shoot,trace,shots,power,sees,get W(){return W},get ai(){return ai},get sh(){return sh},get pw(){return pw},set pw(v){pw=v},get shells(){return shells},get belt(){return belt},set mg(v){mgOn=v},mgAngle,begin,draw,hurt,pad};
}
