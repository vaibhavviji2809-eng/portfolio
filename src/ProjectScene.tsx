import {useCallback,useEffect,useRef,useState,type CSSProperties} from 'react';
import {useReducedMotion} from 'framer-motion';
import {Box,Layers3,RotateCcw} from 'lucide-react';
import {projects,type ProjectKey} from './ProjectCatalog';
import ProjectModel from './ProjectModels';
import {SceneSignalContext,type SceneSignal} from './SceneSignals';

type V=[number,number,number];
type Edge={a:V;b:V;hot:boolean};
type Face={v:V[];hot:boolean};
type Label={v:V;t:string;hot:boolean};
type Dot={v:V;hot:boolean};
type Geometry={edges:Edge[];faces:Face[];labels:Label[];dots:Dot[]};
const TAU=2*Math.PI,N=1150;
const r=(i:number)=>{const q=Math.sin(i*127.1+311.7)*43758.5453;return q-Math.floor(q)};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const lerp=(a:V,b:V,t:number):V=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const clamp=(n:number,a=0,b=1)=>Math.max(a,Math.min(b,n));
const v=(x:number,y:number,z=0):V=>[x,y,z];
const hex=(h:string)=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const rgba=(rgb:number[],a:number)=>`rgba(${rgb.map(n=>Math.round(n)).join(',')},${clamp(a)})`;
const circle=(i:number,n:number,rad=1.4,z=0):V=>v(Math.cos(i/n*TAU-Math.PI/2)*rad,Math.sin(i/n*TAU-Math.PI/2)*rad,z);
class Build {
 g:Geometry={edges:[],faces:[],labels:[],dots:[]};
 line(a:V,b:V,hot=false){this.g.edges.push({a,b,hot});}
 path(list:V[],hot=false,close=false){for(let i=1;i<list.length;i++)this.line(list[i-1],list[i],hot);if(close)this.line(list[list.length-1],list[0],hot);}
 dot(p:V,hot=false){this.g.dots.push({v:p,hot});}
 label(p:V,t:string,hot=false){this.g.labels.push({v:p,t,hot});}
 face(vv:V[],hot=false){this.g.faces.push({v:vv,hot});}
 box(p:V,w:number,h:number,d:number,hot=false){const [x,y,z]=p;const q:V[]=[v(x-w/2,y-h/2,z-d/2),v(x+w/2,y-h/2,z-d/2),v(x+w/2,y+h/2,z-d/2),v(x-w/2,y+h/2,z-d/2),v(x-w/2,y-h/2,z+d/2),v(x+w/2,y-h/2,z+d/2),v(x+w/2,y+h/2,z+d/2),v(x-w/2,y+h/2,z+d/2)];for(const f of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,3,7,4],[1,2,6,5]])this.face(f.map(i=>q[i]),hot);for(const [a,b] of [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]])this.line(q[a],q[b],hot);}
 ring(p:V,rad:number,hot=false,axis=0){const pts=Array.from({length:44},(_,i)=>{const a=i/44*TAU;return axis===0?v(p[0]+rad*Math.cos(a),p[1]+rad*Math.sin(a),p[2]):v(p[0]+rad*Math.cos(a),p[1],p[2]+rad*Math.sin(a));});this.path(pts,hot,true);}
 sphere(p:V,rad:number,hot=false){this.ring(p,rad,hot);this.ring(p,rad,hot,1);const pts=Array.from({length:36},(_,i)=>v(p[0],p[1]+rad*Math.cos(i/36*TAU),p[2]+rad*Math.sin(i/36*TAU)));this.path(pts,hot,true);this.dot(p,hot);}
}
const transitions:Record<ProjectKey,string>={
 cuda:'The computation starts at the silicon.',minicuda:'Matrix tiles become reusable device-memory blocks.',torch:'Memory blocks become tensors in a computation graph.',distributed:'A computation graph expands into cooperating training workers.',llm:'Training workers converge into token-by-token inference.',moe:'Attention pathways branch into a sparse expert router.',vision:'Specialized neural computation becomes a detection pipeline.',vector:'Visual features motivate a searchable embedding space.',search:'Vector neighborhoods become document rankings.',db:'Ranked retrieval turns into structured query execution.',compiler:'A query plan gives way to the stages of code compilation.',os:'Executable instructions flow into the operating-system scheduler.'};
function geometry(id:ProjectKey,s:SceneSignal):Geometry{
 const b=new Build(),on=(i:number)=>s.active?.includes(i)??false;
 const box=(p:V,w:number,h:number,d:number,hot=false)=>b.box(p,w,h,d,hot);
 if(id==='cuda'){
  // Two inputs feed a tiled output on a GPU backplane; output lights mirror the exact demo cells.
  for(let panel=0;panel<3;panel++){const x=(panel-1)*1.55;box(v(x,0,-.12),1.35,1.35,.12,false);for(let i=0;i<16;i++){const xp=x+(i%4-1.5)*.3,yp=(1.5-Math.floor(i/4))*.3;box(v(xp,yp,.05),.25,.25,.22,panel===2?on(i):i%5===0);}b.label(v(x,.95,.1),['A · INPUT','B · INPUT','C · OUTPUT'][panel],panel===2);}
  box(v(0,-1.27,0),3.1,.3,.65,true);for(let i=0;i<12;i++)b.line(v(-1.47+i*.27,-1.45,0),v(-1.47+i*.27,-1.67,0),true);
  for(const x of [-1.55,0,1.55])b.line(v(x,-.72,0),v(x,-1.08,0),true);b.label(v(0,-1.55,.45),`${s.mode||'TILED'} · ${s.count||0}/16`,true);
 }else if(id==='minicuda'){
  const sizes=s.values||[4,4,2];let x=-2.35;for(let i=0;i<sizes.length;i++){const w=sizes[i]/16*4.7-.07;box(v(x+w/2,.5,0),w,1.2,1.15,on(i));b.label(v(x+w/2,.5,.64),`${sizes[i]}MB`,on(i));x+=w+.07;}const remaining=2.35-x;if(remaining>.12)box(v(x+remaining/2,.5,0),remaining,1.2,1.15,false);
  for(let row=0;row<2;row++){const y=-.65-row*.43;for(let i=0;i<3;i++){const p=v(-1.55+i*1.45,y,0);box(p,1.12,.24,.3,i!==1||row===0);if(i<2)b.line(v(p[0]+.6,y,0),v(p[0]+.83,y,0),true);}b.label(v(-2.35,y,.02),`S${row}`);}
  b.label(v(0,1.35,0),`DEVICE MEMORY · ${s.count??6}/16 MB`,true);
 }else if(id==='torch'){
  const pts=[v(-1.7,.77,0),v(-1.7,-.77,0),v(.0,0,.15),v(1.7,0,0)];const val=s.values||[2,.5,1,9,-12];
  pts.forEach((p,i)=>{box(p,i<2?.7:1.0,.7,.65,on(i));b.label(v(p[0],p[1]+.57,.2),['x','weight','MULTIPLY','MSE'][i],true);b.label(v(p[0],p[1],.39),String(Number(val[i].toFixed(2))),true);});b.line(pts[0],pts[2],true);b.line(pts[1],pts[2],true);b.line(pts[2],pts[3],true);
  b.path([v(1.7,-.42,.2),v(1.7,-1.23,.2),v(-1.7,-1.23,.2),v(-1.7,-1.13,.2)],s.mode==='Backward');b.label(v(0,-1.47,0),s.mode==='Backward'?`BACKPROP · ∂L/∂w ${val[4].toFixed(2)}`:'FORWARD · y = xw',true);
 }else if(id==='distributed'){
  const n=s.count||4,vals=s.values||[.8,-.2,1.4,.4],synced=!!s.phase;const ps=Array.from({length:n},(_,i)=>circle(i,n,1.65,Math.sin(i/n*TAU)*.3));if(s.mode!=='Ring'){box(v(0,0,0),.85,.68,.7,synced);b.label(v(0,0,.43),'SERVER',true);}
  ps.forEach((p,i)=>{box(p,n>4?.53:.78,.48,.5,synced);b.line(p,s.mode==='Ring'?ps[(i+1)%n]:v(0,0,0),synced);b.label(v(p[0],p[1],p[2]+.35),`W${i+1} ${vals[i]?.toFixed(1)??''}`,true);});b.ring(v(0,0,-.35),1.65,false);b.label(v(0,-2.02,0),s.mode==='Ring'?'RING ALL-REDUCE':'PARAMETER SERVER',true);
 }else if(id==='llm'){
  const count=s.count||3;for(let i=0;i<8;i++){const x=(i-3.5)*.57;for(let j=0;j<2;j++)box(v(x,.65-j*.56,0),.44,.42,.6,i<count&&(on(i)||j===1));b.label(v(x,-.22,.25),`K${i+1}/V${i+1}`,i<count);}
  for(let i=0;i<count;i++){const x=(i-3.5)*.57;box(v(x,-1.05,0),.45,.27,.4,i===count-1);b.line(v(x,-.88,0),v(x,-.02,0),i===count-1);}
  box(v(0,1.48,0),1.6,.34,.65,true);for(let i=0;i<count;i++)b.line(v((i-3.5)*.57,.93,0),v(0,1.28,0),on(i));b.label(v(0,1.78,0),'ATTENTION',true);b.label(v(0,-1.42,0),`${count} TOKENS · ${s.mode||'KV CACHE'}`,true);
 }else if(id==='moe'){
  const ps=Array.from({length:5},(_,i)=>v(1.55,(2-i)*.68,Math.sin(i*1.4)*.34));box(v(-1.8,0,0),.65,.48,.45,true);box(v(-.58,0,0),.7,.76,.7,true);b.line(v(-1.46,0,0),v(-.97,0,0),true);b.label(v(-1.8,.48,0),s.labels?.[0]||'TOKEN',true);b.label(v(-.58,.65,0),'ROUTER',true);
  ps.forEach((p,i)=>{b.line(v(-.18,0,0),p,on(i));box(p,.85,.48,.58,on(i));b.label(v(p[0],p[1],p[2]+.36),`E${i+1} ${Math.round((s.values?.[i]||0)*100)}%`,on(i));});b.label(v(0,-1.85,0),`TOP-${s.count||2} · SPARSE DISPATCH`,true);
 }else if(id==='vision'){
  // Synthetic hand skeleton in an image plane, with the actual retained NMS boxes.
  const palm=[v(-.5,-1,0),v(-.68,-.18,0),v(-.6,.45,0),v(.54,.45,0),v(.63,-.3,0),v(.44,-1,0)];b.path(palm,true,true);b.face(palm,true);const fingers=[[-.58,.25,-1.1,.85],[-.41,.42,-.56,1.45],[-.07,.48,-.10,1.67],[.22,.4,.38,1.45],[.5,.29,.78,1.06]];fingers.forEach(([x,y,ex,ey])=>{const p=v(x,y,0),q=v(ex,ey,0),mid=lerp(p,q,.55);b.line(p,mid,true);b.line(mid,q,true);b.sphere(mid,.09,true);b.sphere(q,.08,true);});
  const pts=s.points||[[106,14,99,146],[100,19,106,140],[115,10,88,152],[227,76,51,60]];pts.forEach(([x,y,w,h],i)=>{if(!on(i))return;let xx=(x+w/2-160)/65,yy=(88-y-h/2)/45;box(v(xx,yy,.15+i*.06),w/65,h/45,.055,true);b.label(v(xx,yy+h/90+.13,.17+i*.06),`${Math.round((s.values?.[i]||0)*100)}%`,true);});box(v(0,.05,-.15),4.55,3.65,.08,false);b.label(v(0,-2.03,0),`${s.count??1} RETAINED · ${s.mode||'NMS'}`,true);
 }else if(id==='vector'){
  const pts=s.points||[],query=s.query||[.35,.25],q=v(query[0]*2.05,query[1]*1.65,.25);b.sphere(q,.16,true);b.ring(q,.44,true);b.label(v(q[0],q[1]+.33,.3),'QUERY',true);
  pts.forEach((p,i)=>{const pos=v(p[0]*2.05,p[1]*1.65,0);b.sphere(pos,on(i)?.15:.075,on(i));if(on(i)){b.line(q,pos,true);b.label(v(pos[0],pos[1]+.22,.08),`V${i+1}`,true);}});for(let i=-4;i<=4;i++){b.line(v(i*.5,-1.55,-.15),v(i*.5,1.55,-.15));b.line(v(-2.0,i*.39,-.15),v(2.0,i*.39,-.15));}b.label(v(0,-1.85,0),`TOP-${s.count||3} · ${s.mode||'L2'}`,true);
 }else if(id==='search'){
  const scores=s.values||[1.2,.36,0,1.29],mx=Math.max(1,...scores);const labels=['GPU KERNELS','MODEL SERVING','LEARNING','CUDA TILING'];box(v(-1.65,0,0),1,.6,.6,true);b.label(v(-1.65,.5,.05),'QUERY',true);b.label(v(-1.65,0,.38),(s.labels?.[0]||'gpu cuda').slice(0,15),true);
  scores.forEach((val,i)=>{const y=(1.5-i)*.73,w=Math.max(.13,val/mx*1.7);box(v(.15+w/2,y,0),w,.3,.4,on(i));b.line(v(-1.12,0,0),v(.13,y,0),on(i));b.label(v(.14,y+.24,0),labels[i],on(i));b.label(v(.15+w+.27,y,0),val.toFixed(2),on(i));});b.label(v(0,-1.74,0),`${s.mode||'BM25'} · ${s.count??3} MATCHES`,true);
 }else if(id==='db'){
  const ys=[1,.5,0,-.5,-1];ys.forEach((y,i)=>{box(v(-1.2,y,0),1.35,.34,.45,on(i));b.label(v(-1.2,y,.3),`${s.labels?.[i]||['Ada','Lin','Kai','Sam','Mia'][i]} ${s.values?.[i]??''}`,on(i));if(on(i))b.line(v(-.48,y,0),v(.35,0,0),true);});box(v(.35,0,0),.6,.7,.6,true);b.label(v(.35,.55,0),s.mode==='Sequential'?'SCAN':'INDEX',true);
  let k=0;ys.forEach((_,i)=>{if(on(i)){const y=1-k++*.5;box(v(1.6,y,0),.95,.33,.44,true);b.line(v(.67,0,0),v(1.1,y,0),true);b.label(v(1.6,y,.28),s.labels?.[i]||'',true);}});b.label(v(0,-1.5,0),`AGE > ${s.phase??18} · ${s.count??4} ROWS`,true);
 }else if(id==='compiler'){
  const labels=['SOURCE','LEXER','AST','IR','BYTECODE','VM'],selected=s.count||0;for(let i=0;i<6;i++){const p=v(-1.9+(i%3)*1.9,i<3?.68:-.72,0),actual=i<3?p:v(1.9-(i%3)*1.9,-.72,0);box(actual,1.26,.66,.58,i===selected);b.label(v(actual[0],actual[1],.38),labels[i],i===selected);if(i<5){const next=i===2?v(1.9,-.72,0):v(actual[0]+(i<2?1.9:-1.9),actual[1],0);b.line(actual,next,i<selected);}}
  b.label(v(0,-1.55,0),['print(3 * (4 + 2))','TOKEN STREAM','MULTIPLY → ADD','CONSTANT FOLD → 18','PUSH 18 / PRINT','STDOUT: 18'][selected],true);
 }else if(id==='os'){
  const values=s.values||[4,3,5];for(let i=0;i<3;i++){const p=v(-1.65,.85-i*.7,0);box(p,.95,.45,.58,on(i));b.label(v(p[0],p[1],.36),`P${i+1} ${values[i]}t`,on(i));b.line(p,v(-.15,0,0),on(i));}box(v(.4,0,0),1.35,1.25,.7,!!s.active?.length);b.label(v(.4,.15,.43),'CPU',true);b.label(v(.4,-.2,.43),s.active?.length?`P${s.active[0]+1}`:'IDLE',true);for(let i=0;i<8;i++){let y=-.52+i*.15;b.line(v(1.1,y,0),v(1.48,y,0),!!s.active?.length);}
  for(let i=0;i<12;i++)box(v(-2.05+i*.36,-1.35,0),.29,.26,.32,i<(s.count||0));b.label(v(0,-1.7,0),`${s.count||0} CPU TICKS · ROUND ROBIN`,true);
 }
 return b.g;
}
function sample(g:Geometry){const es=g.edges,weights=es.map(e=>Math.hypot(e.a[0]-e.b[0],e.a[1]-e.b[1],e.a[2]-e.b[2])),acc:number[]=[];let sum=0;weights.forEach(w=>{sum+=w;acc.push(sum)});return Array.from({length:N},(_,i)=>{if(!es.length)return {v:v(0,0,0),hot:false};const x=(i+.5)/N*sum;let lo=0,hi=acc.length-1;while(lo<hi){const m=(lo+hi)>>1;if(acc[m]<x)lo=m+1;else hi=m;}const e=es[lo];const t=r(i+4);const p=lerp(e.a,e.b,t);return {v:v(p[0]+(r(i+17)-.5)*.026,p[1]+(r(i+31)-.5)*.026,p[2]+(r(i+45)-.5)*.026),hot:e.hot};});}
const fallback=(id:ProjectKey):SceneSignal=>({id,active:id==='moe'?[0,4]:id==='os'?[0]:id==='db'?[0,2,3,4]:id==='minicuda'?[0,2]:id==='vision'?[0]:id==='llm'?[2]:id==='torch'?[2,3]:[],count:id==='llm'?3:id==='distributed'?4:id==='vector'?3:id==='moe'?2:undefined});
function CanvasScene({id,signal,color,resetKey,enabled}:{id:ProjectKey;signal:SceneSignal; color:string;resetKey:number;enabled:boolean}){
 const cv=useRef<HTMLCanvasElement>(null),state=useRef({id,signal,color,resetKey,enabled}),red=useReducedMotion();state.current={id,signal,color,resetKey,enabled};const wake=useRef<()=>void>(()=>{});
 useEffect(()=>{
  const el=cv.current,ctx=el?.getContext('2d');if(!el||!ctx)return;const c=ctx;let width=0,height=0,dpr=1,raf=0,vis=true,drag=false,lastX=0,lastY=0,rx=-.35,ry=.22,tx=-.35,ty=.22,mx=0,my=0,lastReset=state.current.resetKey,active=state.current.id,sig=JSON.stringify(state.current.signal),g=geometry(active,state.current.signal),dest=sample(g),from=dest.map(p=>({...p,v:[...p.v] as V})),cur=from.map(p=>({...p,v:[...p.v] as V})),fromColor=hex(state.current.color),rgb=fromColor.slice(),targetColor=rgb.slice(),oldG=g,start=performance.now()-1500,lastTime=0,morphDuration=1050;let scale=1;
  const project=(p:V)=>{const cos=Math.cos(rx),sin=Math.sin(rx),a=Math.cos(ry),b=Math.sin(ry),x=p[0]*cos+p[2]*sin,z=-p[0]*sin+p[2]*cos,y=p[1]*a-z*b,depth=p[1]*b+z*a,f=7/(7-depth);return [width*.5+x*scale*f,height*.49-y*scale*f,depth,f] as const;};
  const line=(a:V,b:V,stroke:string,w=1)=>{const p=project(a),q=project(b);c.strokeStyle=stroke;c.lineWidth=w;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke();};
  function draw(t:number){if(!vis||!width||!height)return;lastTime=t;const s=state.current,ns=JSON.stringify(s.signal);if(s.resetKey!==lastReset){tx=-.35;ty=.22;lastReset=s.resetKey;}
   if(s.id!==active||ns!==sig){const changed=s.id!==active;from=cur.map(p=>({...p,v:[...p.v] as V}));oldG=g;g=geometry(s.id,s.signal);dest=sample(g);fromColor=rgb.slice();targetColor=hex(s.color);const inSceneMorph=morphDuration>600&&t-start<morphDuration;start=t;morphDuration=changed?1250:inSceneMorph?Math.max(650,morphDuration-100):350;active=s.id;sig=ns;if(changed&&!red){tx=Math.max(-.6,Math.min(.6,tx+(projects.findIndex(p=>p.id===active)%2===0?-.16:.16)));}}
   let p=red?1:clamp((t-start)/morphDuration),e=p*p*(3-2*p);rgb=fromColor.map((q,i)=>mix(q,targetColor[i],e));rx=red?tx:mix(rx,tx+mx*.12,.085);ry=red?ty:mix(ry,ty+my*.1,.085);const wave=red?0:Math.sin(t*.0012)*.015;const yFit=active==='cuda'||active==='minicuda'||active==='llm'||active==='torch'||active==='compiler'||active==='os'?3.95:4.45;scale=Math.min(width/5.25,height/yFit)*(1-.08*Math.sin(Math.PI*p)+wave);
   c.clearRect(0,0,width,height);const glow=c.createRadialGradient(width*.5,height*.48,0,width*.5,height*.48,Math.min(width,height)*.73);glow.addColorStop(0,rgba(rgb,.16));glow.addColorStop(.62,rgba(rgb,.025));glow.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=glow;c.fillRect(0,0,width,height);
   // Fine reference grid, projection plane and alignment marks.
   for(let i=-5;i<=5;i++){const n=i*.46;line(v(n,-1.85,-1.4),v(n,-1.85,1.4),'rgba(220,225,230,.075)',.65);line(v(-2.35,-1.85,n*.65),v(2.35,-1.85,n*.65),'rgba(220,225,230,.075)',.65);}
   const drawGeo=(gg:Geometry,alpha:number)=>{if(alpha<.02)return;const faces=gg.faces.map(f=>({f,depth:f.v.reduce((a,b)=>a+project(b)[2],0)/f.v.length})).sort((a,b)=>a.depth-b.depth);for(const {f} of faces){c.beginPath();f.v.forEach((q,i)=>{const pr=project(q);i?c.lineTo(pr[0],pr[1]):c.moveTo(pr[0],pr[1]);});c.closePath();c.fillStyle=rgba(rgb,alpha*(f.hot?.16:.042));c.fill();}for(const edge of gg.edges)line(edge.a,edge.b,rgba(rgb,alpha*(edge.hot?.92:.38)),edge.hot?1.45:.82);for(const d of gg.dots){const pt=project(d.v);c.beginPath();c.arc(pt[0],pt[1],d.hot?3.3:1.8,0,TAU);c.fillStyle=rgba(rgb,alpha*(d.hot?.97:.4));c.fill();}};
   drawGeo(oldG,(1-e)*.55);drawGeo(g,e);
   const burst=Math.sin(p*Math.PI)*(morphDuration>600?.40:.08);for(let i=0;i<N;i++){const a=from[i],b=dest[i],q=lerp(a.v,b.v,e);cur[i]={v:v(q[0]+burst*(r(i+220)-.5),q[1]+burst*(r(i+331)-.5),q[2]+burst*(r(i+467)-.5)),hot:e>.5?b.hot:a.hot};}
   const mapped=cur.map((q,i)=>({q:project(q.v),hot:q.hot,i})).sort((a,b)=>a.q[2]-b.q[2]);for(const {q,hot,i} of mapped){const twinkle=red?.7:.7+.3*Math.sin(t*.003+i*.04);const opacity=(hot?.78:.35)*twinkle+.13+burst*.6;const radius=(hot?2.0:1.28)*q[3]*(width<420?.82:1);c.fillStyle=i%31===0?`rgba(255,255,255,${clamp(opacity+.2)})`:rgba(rgb,opacity);c.fillRect(q[0]-radius/2,q[1]-radius/2,radius,radius);}
   if(e>.65&&!red){const bright=g.edges.filter(x=>x.hot);for(let i=0;i<Math.min(35,bright.length);i++){const edge=bright[Math.floor(i/Math.min(35,bright.length)*bright.length)],pr=project(lerp(edge.a,edge.b,(t*.00065+i*.173)%1));const r0=1.7*pr[3];c.fillStyle=rgba(rgb,.25);c.beginPath();c.arc(pr[0],pr[1],r0*2.6,0,TAU);c.fill();c.fillStyle='#f9fafa';c.beginPath();c.arc(pr[0],pr[1],r0,0,TAU);c.fill();}}
   if(e>.55){c.font=`500 ${width<400?9:11}px ui-monospace, SFMono-Regular, monospace`;c.textAlign='center';c.textBaseline='middle';const opacity=clamp((e-.55)/.45);for(const l of g.labels){const q=project(l.v);const text=l.t.toUpperCase();let w=c.measureText(text).width+8;const x=clamp(q[0],w/2+4,width-w/2-4),y=clamp(q[1],13,height-13);c.fillStyle=`rgba(8,9,9,${.86*opacity})`;c.fillRect(x-w/2,y-7,w,14);c.fillStyle=l.hot?rgba(rgb,opacity):`rgba(215,213,205,${.8*opacity})`;c.fillText(text,x,y);}}
  }
  const loop=(t:number)=>{raf=0;if(!vis||!state.current.enabled)return;if(t-lastTime>=25||!lastTime)draw(t);if(!red)raf=requestAnimationFrame(loop);};
  const kick=()=>{if(!vis||!state.current.enabled)return;if(red)draw(performance.now());else if(!raf)raf=requestAnimationFrame(loop);};wake.current=kick;
  const resize=()=>{const b=el.getBoundingClientRect();if(!b.width||!b.height)return;width=b.width;height=b.height;dpr=Math.min(1.8,window.devicePixelRatio||1);el.width=Math.round(width*dpr);el.height=Math.round(height*dpr);c.setTransform(dpr,0,0,dpr,0,0);kick();};const ro=new ResizeObserver(resize);ro.observe(el);resize();const io=new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis)kick();else{cancelAnimationFrame(raf);raf=0}});io.observe(el);
  const down=(e:PointerEvent)=>{drag=true;lastX=e.clientX;lastY=e.clientY;el.setPointerCapture(e.pointerId);el.classList.add('dragging');};const move=(e:PointerEvent)=>{const b=el.getBoundingClientRect();mx=(e.clientX-b.left)/b.width-.5;my=(e.clientY-b.top)/b.height-.5;if(drag){tx+= (e.clientX-lastX)*.008;ty=clamp(ty+(e.clientY-lastY)*.008,-1.1,1.1);lastX=e.clientX;lastY=e.clientY;kick();}};const up=()=>{drag=false;el.classList.remove('dragging')};const leave=()=>{mx=0;my=0};const key=(e:KeyboardEvent)=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')tx-=.25;if(e.key==='ArrowRight')tx+=.25;if(e.key==='ArrowUp')ty=clamp(ty-.18,-1.1,1.1);if(e.key==='ArrowDown')ty=clamp(ty+.18,-1.1,1.1);if(e.key==='Home'){tx=-.35;ty=.22}kick();};
  el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('pointerleave',leave);el.addEventListener('keydown',key);kick();return()=>{cancelAnimationFrame(raf);ro.disconnect();io.disconnect();el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);el.removeEventListener('pointerleave',leave);el.removeEventListener('keydown',key)};
 },[red]);
 useEffect(()=>wake.current(),[id,signal,color,resetKey,enabled]);
 return <canvas ref={cv} className="journey-canvas" tabIndex={enabled?0:-1} aria-label={`${projects.find(p=>p.id===id)?.title} interactive three-dimensional model. Drag or use arrow keys to rotate. Home resets the view.`}/>;
}
export default function ProjectScene({id}:{id:ProjectKey}){
 const [mode,setMode]=useState<'scene'|'diagram'>('scene'),[signal,setSignal]=useState<SceneSignal>(()=>fallback(id)),[reset,setReset]=useState(0);const receive=useCallback((s:SceneSignal)=>setSignal(s),[]);const project=projects.find(p=>p.id===id)!;
 useEffect(()=>setMode('scene'),[id]);
 return <div className={`journey-instrument ${mode==='diagram'?'diagram-mode':'scene-mode'}`} style={{'--pm-color':project.color} as CSSProperties}>
  <div className="journey-toolbar"><span className="journey-label"><i/>{mode==='scene'?'LIVE 3D MODEL':'ALGORITHM DIAGRAM'}</span><div role="group" aria-label="Visualization mode" className="journey-toggle"><button aria-pressed={mode==='scene'} onClick={()=>setMode('scene')}><Box size={14}/> 3D</button><button aria-pressed={mode==='diagram'} onClick={()=>setMode('diagram')}><Layers3 size={14}/> Diagram</button></div></div>
  <div className="journey-spatial" aria-hidden={mode==='diagram'}><CanvasScene id={id} signal={signal.id===id?signal:fallback(id)} color={project.color} resetKey={reset} enabled={mode==='scene'}/><div className="journey-corner tl"/><div className="journey-corner br"/><div className="journey-spatial-foot"><span>DRAG TO ORBIT</span><button title="Reset 3D view" aria-label="Reset 3D view" onClick={()=>setReset(i=>i+1)} tabIndex={mode==='scene'?0:-1}><RotateCcw size={15}/></button></div></div>
  <SceneSignalContext.Provider value={receive}><ProjectModel key={id} id={id}/></SceneSignalContext.Provider>
 </div>;
}
export {transitions};
