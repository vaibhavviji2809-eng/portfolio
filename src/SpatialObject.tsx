import { useEffect,useRef } from "react";
import { useReducedMotion } from "framer-motion";

type V=[number,number,number,number];
const TAU=Math.PI*2;
const N=1900;
const random=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const palette=["#fc6038","#c4d4fc","#e9bf95","#ff7654","#b9d3a0","#e7c2ff"];
const points:V[][]=Array.from({length:6},(_,s)=>Array.from({length:N},(_,i)=>{
 const r=random(i*4+3),v=random(i*4+4),w=random(i*4+5),q=random(i*4+6);
 if(s===0){ // silicon chip: square layers, buses, pins, central die
   if(i<1100){const edge=i%4,a=(r-.5)*2.55,layer=Math.floor(v*5)*.13-.26;return (edge===0?[a,layer,-1.27,w]:edge===1?[a,layer,1.27,w]:edge===2?[-1.27,layer,a,w]:[1.27,layer,a,w]) as V;}
   if(i<1570){const side=i%4,d=(r-.5)*2.3,extent=1.30+v*.56;return (side===0?[d,-.22,-extent,w]:side===1?[d,-.22,extent,w]:side===2?[-extent,-.22,d,w]:[extent,-.22,d,w]) as V;}
   const gp=Math.floor(r*17)/16*1.65-.825,gq=Math.floor(v*17)/16*1.65-.825;return [gp,.32+q*.09,gq,w];
 }
 if(s===1){ // stacked stream of tokens winding around a central core
   const t=r*TAU*3.6,rad=.84+v*.34;return [Math.cos(t)*rad,(t/(TAU*3.6)-.5)*3.3+q*.08,Math.sin(t)*rad,w];
 }
 if(s===2){ // tensor grid
   const layer=Math.floor(r*5),x=Math.floor(v*14)/13*2.5-1.25,z=Math.floor(w*14)/13*2.5-1.25;return [x+(q-.5)*.045,(layer-2)*.47,z,q];
 }
 if(s===3){ // two precision forms converging
   const side=i%2,t=r*TAU,phi=Math.acos(2*v-1),rad=side?.77:1.02;return [Math.sin(phi)*Math.cos(t)*rad+(side?1.07:-1.07),Math.cos(phi)*rad,Math.sin(phi)*Math.sin(t)*rad,w];
 }
 if(s===4){ // scanning spherical sensor
   const t=r*TAU,phi=Math.acos(2*v-1),rad=1.34+q*.055;if(i>1500){const a=r*TAU;return [Math.cos(a)*1.85,(v-.5)*.12,Math.sin(a)*1.85,q];}return [Math.sin(phi)*Math.cos(t)*rad,Math.cos(phi)*rad,Math.sin(phi)*Math.sin(t)*rad,w];
 }
 const nodes=[[-1.2,-.6,-.6],[1.2,-.6,-.6],[-1.2,.6,.6],[1.2,.6,.6],[0,0,0],[0,1.25,-.6],[0,-1.25,.6]];
 const node=nodes[i%nodes.length],t=r*TAU,phi=Math.acos(2*v-1);
 if(i<1430){const rad=i%7===4?.47:.28;return [node[0]+Math.sin(phi)*Math.cos(t)*rad,node[1]+Math.cos(phi)*rad,node[2]+Math.sin(phi)*Math.sin(t)*rad,w];}
 const end=nodes[1+i%6],k=r;return [end[0]*k,end[1]*k,end[2]*k,w];
}));

export default function SpatialObject({scene=0,interactive=true,variant="work",running=true}:{scene?:number;interactive?:boolean;variant?:"work"|"hero"|"detail";running?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null), state=useRef({scene,interactive,running});const reset=useRef<()=>void>(()=>{});const reduced=useReducedMotion();
 state.current={scene,interactive,running};
 useEffect(()=>{
  const cv=ref.current,context=cv?.getContext("2d");if(!cv||!context)return;const ctx:CanvasRenderingContext2D=context;
  let width=0,height=0,dpr=1,raf=0,visible=true,active=-1, last=0,elapsed=0,blend=1;
  let yaw=-.6,pitch=.47,targetYaw=-.6,targetPitch=.47,drag=false,px=0,py=0,mx=0,my=0,lastT=0;
  let from=points[state.current.scene%6].map(p=>[...p] as V),curr=from.map(p=>[...p] as V);
  const size=()=>{const rect=cv.getBoundingClientRect();width=rect.width;height=rect.height;dpr=Math.min(1.7,window.devicePixelRatio||1);cv.width=Math.round(width*dpr);cv.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);if(reduced)draw(performance.now())};
  const project=(p:V)=>{let x=p[0],y=p[1],z=p[2];const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch);const xx=x*c+z*s,zz=-x*s+z*c;const yy=y*a-zz*b,depth=y*b+zz*a;const f=4.7/(4.7-depth);const scale=Math.min(width,height)*(variant==="hero"?.215:.207);return [width*.5+xx*scale*f,height*.5-yy*scale*f,depth,f] as const};
  const line=(a:V,b:V,color:string)=>{const p=project(a),q=project(b);ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke()};
  function draw(t:number){if(!visible||width===0||height===0)return;const dt=Math.min(45,Math.max(0,t-(lastT||t)));lastT=t;
    const next=state.current.scene%6;if(next!==active){from=curr.map(p=>[...p] as V);active=next;blend=reduced?1:0;last=t;}
    blend=reduced?1:Math.min(1,(t-last)/900);const ease=blend*blend*(3-2*blend);
    if(!reduced&&state.current.running&&!drag)targetYaw+=dt*.00021;
    yaw=mix(yaw,targetYaw+mx*.16,.075);pitch=mix(pitch,targetPitch+my*.12,.075);
    if(reduced){yaw=targetYaw;pitch=targetPitch}
    if(state.current.running&&!reduced)elapsed+=dt;
    ctx.clearRect(0,0,width,height);const g=ctx.createRadialGradient(width*.5,height*.5,0,width*.5,height*.52,Math.min(width,height)*.57);g.addColorStop(0,active===1?"#7285c331":active===4?"#98c27922":"#f34e2b26");g.addColorStop(1,"#08080900");ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
    // precise engineering axis / plane
    ctx.lineWidth=.75;
    for(let i=-4;i<=4;i++){let q=i*.5;line([-2,-1.67,q,0],[2,-1.67,q,0],"rgba(230,215,195,.10)");line([q,-1.67,-2,0],[q,-1.67,2,0],"rgba(230,215,195,.10)");}
    const color=palette[active];
    const ring=(rad:number,cy:number,axis:number,c:string)=>{let prev:V|null=null;for(let j=0;j<=80;j++){const a=j/80*TAU;const q:V=axis===0?[Math.cos(a)*rad,cy,Math.sin(a)*rad,0]:axis===1?[Math.cos(a)*rad,Math.sin(a)*rad,cy,0]:[cy,Math.cos(a)*rad,Math.sin(a)*rad,0];if(prev)line(prev,q,c);prev=q}};
    const plane=(y:number,extent:number,c:string,grid=false)=>{const vs:V[]=[[-extent,y,-extent,0],[extent,y,-extent,0],[extent,y,extent,0],[-extent,y,extent,0]];ctx.beginPath();vs.forEach((v,i)=>{const p=project(v);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])});ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=color+"8a";ctx.stroke();if(grid)for(let i=1;i<9;i++){const q=-extent+i*extent/5;line([q,y,-extent,0],[q,y,extent,0],color+"30");line([-extent,y,q,0],[extent,y,q,0],color+"30")}};
    if(blend>.88){ctx.globalAlpha=(blend-.88)/.12;
      if(active===0){for(let i=0;i<4;i++)plane(-.27+i*.15,1.27,color+"0e");plane(.34,.82,color+"1a",true);for(let i=0;i<16;i++){const a=-1.1+i*.145;line([a,-.21,-1.28,0],[a,-.21,-1.88,0],color+"89");line([a,-.21,1.28,0],[a,-.21,1.88,0],color+"89");line([-1.28,-.21,a,0],[-1.88,-.21,a,0],color+"89");line([1.28,-.21,a,0],[1.88,-.21,a,0],color+"89")}}
      if(active===1){for(let shift=0;shift<3;shift++){let prev:V|null=null;for(let j=0;j<=145;j++){const t=j/145*TAU*3.6;const q:V=[Math.cos(t+shift*TAU/3)*1.03,(j/145-.5)*3.3,Math.sin(t+shift*TAU/3)*1.03,0];if(prev)line(prev,q,color+"75");prev=q}}}
      if(active===2)for(let i=0;i<5;i++)plane((i-2)*.47,1.27,color+"0d",true);
      if(active===4){ring(1.4,0,0,color+"a0");ring(1.4,0,1,color+"70");ring(1.4,0,2,color+"70");ring(1.85,0,0,color+"95")}
      ctx.globalAlpha=1;
    }
    const dest=points[active],t0=elapsed*.001;
    for(let i=0;i<N;i++){const p=from[i],q=dest[i];const burst=Math.sin(blend*Math.PI)*(random(i+7)-.5)*.45;
      curr[i]=[mix(p[0],q[0],ease)+burst,mix(p[1],q[1],ease)+burst*.35,mix(p[2],q[2],ease)+burst,q[3]];}
    const mapped=curr.map((p,i)=>({p:project(p),i})).sort((a,b)=>a.p[2]-b.p[2]);
    for(const {p,i} of mapped){const v0=curr[i][3],glow=(Math.sin(t0*2.2+i*.026)+1)*.5; const depth=(p[2]+2.4)/4.8;ctx.globalAlpha=Math.max(.36,Math.min(1,.38+v0*.3+depth*.35+glow*.25));ctx.fillStyle=i%11===0?"#ffffff":color;const rad=(i%11===0?3.2:1.9)*p[3]*(1+glow*.20);ctx.fillRect(p[0]-rad*.5,p[1]-rad*.5,rad,rad);}
    ctx.globalAlpha=1;
    if(active===0&&blend===1){const c=[-1.3,1.3];for(const y of [-.29,.31])for(const x of c)line([x,y,-1.3,0],[x,y,1.3,0],"rgba(255,127,89,.65)");for(const y of [-.29,.31])for(const z of c)line([-1.3,y,z,0],[1.3,y,z,0],"rgba(255,127,89,.65)");for(const x of c)for(const z of c)line([x,-.29,z,0],[x,.31,z,0],"rgba(255,127,89,.65)");}
    if(active===5&&blend===1){for(const n of [[-1.2,-.6,-.6],[1.2,-.6,-.6],[-1.2,.6,.6],[1.2,.6,.6],[0,1.25,-.6],[0,-1.25,.6]])line([0,0,0,0],[n[0],n[1],n[2],0],"rgba(235,202,255,.32)");}
  }
  const loop=(t:number)=>{raf=0;draw(t);if(visible&&!reduced)raf=requestAnimationFrame(loop)};
  const ro=new ResizeObserver(size);ro.observe(cv);size();const io=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible){if(reduced)draw(performance.now());else if(!raf)raf=requestAnimationFrame(loop)}else{cancelAnimationFrame(raf);raf=0}});io.observe(cv);
  const pointer=(e:PointerEvent)=>{const b=cv.getBoundingClientRect();mx=(e.clientX-b.left)/b.width-.5;my=(e.clientY-b.top)/b.height-.5;if(drag){targetYaw+=(e.clientX-px)*.009;targetPitch=Math.max(-1.45,Math.min(1.45,targetPitch+(e.clientY-py)*.009));px=e.clientX;py=e.clientY;if(reduced)draw(performance.now())}};
  const down=(e:PointerEvent)=>{if(!state.current.interactive)return;drag=true;px=e.clientX;py=e.clientY;cv.setPointerCapture(e.pointerId);cv.classList.add("dragging")};
  const up=()=>{drag=false;cv.classList.remove("dragging")};
  const leave=()=>{mx=0;my=0};
  const key=(e:KeyboardEvent)=>{if(!state.current.interactive)return;if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(e.key)){e.preventDefault();if(e.key==="ArrowLeft")targetYaw-=.3;if(e.key==="ArrowRight")targetYaw+=.3;if(e.key==="ArrowUp")targetPitch-=.18;if(e.key==="ArrowDown")targetPitch+=.18;if(e.key==="Home"){targetYaw=-.6;targetPitch=.47}if(reduced)draw(performance.now())}};
  reset.current=()=>{targetYaw=-.6;targetPitch=.47;if(reduced)draw(performance.now())};
  cv.addEventListener("pointerdown",down);cv.addEventListener("pointermove",pointer);cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);cv.addEventListener("pointerleave",leave);cv.addEventListener("keydown",key);
  if(reduced)draw(performance.now());else raf=requestAnimationFrame(loop);
  return()=>{cancelAnimationFrame(raf);ro.disconnect();io.disconnect();cv.removeEventListener("pointerdown",down);cv.removeEventListener("pointermove",pointer);cv.removeEventListener("pointerup",up);cv.removeEventListener("pointercancel",up);cv.removeEventListener("pointerleave",leave);cv.removeEventListener("keydown",key)}
 },[variant,reduced]);
 // Reduced-motion users still receive a new frame when scene selection changes.
 useEffect(()=>{if(reduced)reset.current()},[scene,reduced]);
 return <canvas ref={ref} className={"spatial-canvas "+(interactive?"is-interactive":"")} tabIndex={interactive?0:undefined} aria-label={interactive?"Interactive conceptual three-dimensional project visualization. Drag or use arrow keys to rotate, Home to reset.":undefined} aria-hidden={interactive?undefined:true}/>;
}
