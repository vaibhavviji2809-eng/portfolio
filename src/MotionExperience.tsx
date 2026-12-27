import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, CirclePlay, Pause, Play, RotateCcw, X, ArrowUpRight, MoveHorizontal } from "lucide-react";

export type ReelItem = { title: string; type: string; detail: string; description: string; tech: string[]; result: string; art: string; repo: string };

export function HeroField() {
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const reduced=useReducedMotion();
  useEffect(()=>{
    const canvas=canvasRef.current;
    const parent=canvas?.parentElement;
    const ctx=canvas?.getContext("2d");
    if(!canvas||!parent||!ctx)return;
    let w=0,h=0,ratio=1,raf=0,visible=true, mouseX=.52,mouseY=.18,px=.52,py=.18;
    let dots:{x:number;y:number;phase:number;speed:number}[]=[];
    const resize=()=>{
      w=parent.clientWidth; h=parent.clientHeight; ratio=Math.min(1.5,window.devicePixelRatio||1);
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      dots=Array.from({length:w<700?34:62},(_,i)=>({x:((i*47+13)%97)/97,y:((i*29+11)%89)/89,phase:i*.35,speed:.35+i%4*.11}));
    };
    const pointer=(e:PointerEvent)=>{const b=parent.getBoundingClientRect();mouseX=Math.max(0,Math.min(1,(e.clientX-b.left)/b.width));mouseY=Math.max(0,Math.min(1,(e.clientY-b.top)/b.height));};
    const leave=()=>{mouseX=.55;mouseY=.22;};
    const draw=(time:number)=>{
      if(!visible){raf=0;return;}
      px+=(mouseX-px)*.055;py+=(mouseY-py)*.055;const t=reduced?0:time*.001;ctx.clearRect(0,0,w,h);
      const gradient=ctx.createRadialGradient(px*w,py*h,0,px*w,py*h,Math.max(w,h)*.65);gradient.addColorStop(0,"rgba(232,70,64,.11)");gradient.addColorStop(1,"rgba(232,70,64,0)");ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
      const positions=dots.map(d=>({x:d.x*w + Math.sin(t*d.speed+d.phase)*12,y:d.y*h+Math.cos(t*d.speed+d.phase)*9,phase:d.phase}));
      for(let i=0;i<positions.length;i++){
        const a=positions[i],dm=Math.hypot(a.x-px*w,a.y-py*h);const strength=Math.max(0,1-dm/(w*.45+100));ctx.fillStyle=`rgba(239,108,98,${.16+strength*.5+Math.sin(t+a.phase)*.05})`;ctx.beginPath();ctx.arc(a.x,a.y,1+strength*1.25,0,Math.PI*2);ctx.fill();
        for(let j=i+1;j<positions.length;j++){const b=positions[j],d=Math.hypot(a.x-b.x,a.y-b.y);if(d<155){ctx.strokeStyle=`rgba(223,67,64,${(1-d/155)*(.04+strength*.18)})`;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}}
      }
      if(!reduced)raf=requestAnimationFrame(draw);
    };
    const observer=new ResizeObserver(()=>{resize();if(reduced)draw(0)});observer.observe(parent);resize();
    const intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible&&!raf&&!reduced)raf=requestAnimationFrame(draw);else if(!visible&&raf){cancelAnimationFrame(raf);raf=0}});intersection.observe(parent);
    parent.addEventListener("pointermove",pointer,{passive:true});parent.addEventListener("pointerleave",leave);
    if(reduced)draw(0);else raf=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(raf);observer.disconnect();intersection.disconnect();parent.removeEventListener("pointermove",pointer);parent.removeEventListener("pointerleave",leave)};
  },[reduced]);
  return <canvas className="hero-field" ref={canvasRef} aria-hidden="true"/>;
}

export function CountUp({value,suffix=""}:{value:number;suffix?:string}) {
  const ref=useRef<HTMLSpanElement>(null);const viewed=useInView(ref,{once:true});const reduced=useReducedMotion();const [n,setN]=useState(value);
  useEffect(()=>{if(reduced||!viewed){setN(value);return}let id=0;const start=performance.now();const run=(t:number)=>{const p=Math.min(1,(t-start)/1100);setN(Math.round(value*(1-Math.pow(1-p,3))));if(p<1)id=requestAnimationFrame(run)};setN(0);id=requestAnimationFrame(run);return()=>cancelAnimationFrame(id)},[value,viewed,reduced]);
  return <span className="count-up" ref={ref}><span className="sr-only">{value}{suffix}</span><span aria-hidden="true">{n}{suffix&&<i>{suffix}</i>}</span></span>;
}

export function ProjectReel({items,renderArt,onDetails,fullscreen=false,autoStart=false,onClose}:{items:ReelItem[];renderArt:(art:string)=>React.ReactNode;onDetails:(index:number)=>void;fullscreen?:boolean;autoStart?:boolean;onClose?:()=>void}) {
  const reduced=useReducedMotion();
  const [index,setIndex]=useState(0);const [direction,setDirection]=useState(1);
  const [playing,setPlaying]=useState(autoStart && !reduced);const [progress,setProgress]=useState(0);
  const [interacting,setInteracting]=useState(false);const frameRef=useRef<HTMLDivElement>(null);const gesture=useRef<{x:number;y:number}|null>(null);const inView=useInView(frameRef,{amount:.3});
  const change=(i:number,d:number)=>{setIndex((i+items.length)%items.length);setDirection(d);setProgress(0);setPlaying(false)};
  const next=()=>change(index+1,1);const prev=()=>change(index-1,-1);
  useEffect(()=>{if(!playing||!inView||interacting)return;let raf=0;let start=performance.now();const advance=(t:number)=>{const p=Math.min(1,(t-start)/5500);setProgress(p);if(p>=1){setDirection(1);setIndex(i=>(i+1)%items.length);setProgress(0);}else raf=requestAnimationFrame(advance)};raf=requestAnimationFrame(advance);return()=>cancelAnimationFrame(raf)},[index,playing,inView,interacting,reduced,items.length]);
  const p=items[index];
  return <div className={`project-reel ${fullscreen?"fullscreen-reel":""}`} ref={frameRef} tabIndex={0} aria-label="Interactive project showcase" onKeyDown={e=>{if(e.target!==e.currentTarget)return;if(e.key==="ArrowRight"){e.preventDefault();next()}else if(e.key==="ArrowLeft"){e.preventDefault();prev()}}}>
    <div className="reel-top"><span className="reel-indicator"><span/> ENGINEERING SHOWCASE</span><div className="reel-top-actions"><span className="reel-counter">{String(index+1).padStart(2,"0")} / {String(items.length).padStart(2,"0")}</span>{onClose&&<button className="reel-icon" onClick={onClose} aria-label="Close showcase"><X size={22}/></button>}</div></div>
    <div className="reel-stage" onPointerDown={e=>{if((e.target as HTMLElement).closest("button,a"))return;gesture.current={x:e.clientX,y:e.clientY};setInteracting(true);e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={e=>{if(!gesture.current)return;const dx=e.clientX-gesture.current.x,dy=e.clientY-gesture.current.y;gesture.current=null;setInteracting(false);if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)){dx<0?next():prev()}}} onPointerCancel={()=>{gesture.current=null;setInteracting(false)}} onPointerMove={e=>{const el=e.currentTarget;const b=el.getBoundingClientRect();el.style.setProperty("--reel-x",`${(e.clientX-b.left)/b.width*100}%`);el.style.setProperty("--reel-y",`${(e.clientY-b.top)/b.height*100}%`)}}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={p.art} className="reel-slide" initial={reduced?false:{opacity:0,x:direction*40,filter:"blur(9px)"}} animate={{opacity:1,x:0,filter:"blur(0px)"}} exit={reduced?undefined:{opacity:0,x:direction*-30,filter:"blur(5px)"}} transition={{duration:.32,ease:[.22,1,.36,1]}}>
          <div className="reel-art">{renderArt(p.art)}<div className="reel-art-overlay"/><span className="reel-art-result">{p.result}</span></div>
          <div className="reel-copy"><div className="micro red">{p.type}</div><h3>{p.title}</h3><p>{p.description}</p><div className="tags">{p.tech.map(t=><span key={t}>{t}</span>)}</div><button className="reel-details" onClick={()=>onDetails(index)}>Open case study <ArrowUpRight size={18}/></button></div>
        </motion.div>
      </AnimatePresence>
      <div className="reel-stage-frame" aria-hidden="true"/>
    </div>
    <div className="reel-controls"><div className="reel-navigation"><button className="reel-icon" onClick={prev} aria-label="Previous project"><ChevronLeft size={23}/></button><button className="reel-icon" onClick={next} aria-label="Next project"><ChevronRight size={23}/></button><button className="reel-play" onClick={()=>{setPlaying(!playing);setProgress(0)}} aria-label={playing?"Pause project reel":"Resume project reel"}>{playing?<Pause size={17}/>:<Play size={17}/>}<span>{playing?"Pause":"Play"}</span></button></div>
      <div className="reel-progress" aria-hidden="true"><span style={{width:`${((index+(playing?progress:.0))/items.length)*100}%`}}/></div><span className="reel-drag-hint"><MoveHorizontal size={16}/> Swipe to explore</span>
    </div>
    <div className="reel-filmstrip" aria-label="Choose a project">{items.map((q,i)=><button key={q.art} className={i===index?"current":""} aria-current={i===index?"true":undefined} onClick={()=>change(i,i>index?1:-1)}><div className="strip-art">{renderArt(q.art)}</div><span>{q.title}</span></button>)}</div>
  </div>
}

export function CinemaDialog({onClose,children}:{onClose:()=>void;children:React.ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const d=ref.current;if(d&&!d.open)d.showModal();const previous=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{document.body.style.overflow=previous}},[]);
  return <dialog className="cinema-dialog" aria-label="Project showreel" ref={ref} onCancel={onClose} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>{children}</dialog>
}

function ComputePanel({gpu,epoch}:{gpu:boolean;epoch:number}) {
  const prefix=gpu?"GPU / TILED CUDA":"CPU / BASELINE";
  return <div className={`compute-panel ${gpu?"gpu-panel":"cpu-panel"}`}>
    <div className="compute-panel-top"><span><i/>{prefix}</span><b>{gpu?"0.1438 s":"34.5 s"}</b></div>
    <div className="compute-visual" aria-hidden="true">
      <div className="compute-board" key={epoch}>{Array.from({length:120},(_,i)=><span key={i} style={{"--delay":`${gpu?((Math.floor(i/12)+Math.floor(i%12/3))*.09):i*.04}s`,"--duration":gpu?".38s":".31s"} as React.CSSProperties}/>)}</div>
      <div className="compute-decoration"><span>MATMUL</span><div className="compute-bars">{Array.from({length:9},(_,i)=><i style={{height:`${22+((i*13)%63)}%`}} key={i}/>)}</div><span>{gpu?"TILED BLOCKS":"SERIAL FLOW"}</span></div>
    </div>
    <div className="compute-panel-bottom"><span>{gpu?"Concurrent thread blocks":"Illustrative sequential execution"}</span><span>{gpu?"SHARED MEMORY":"CPU BASELINE"}</span></div>
  </div>
}

export function ComputeComparison() {
  const [split,setSplit]=useState(48);const [epoch,setEpoch]=useState(0);const ref=useRef<HTMLDivElement>(null);const inView=useInView(ref,{once:true,amount:.35});
  useEffect(()=>{if(inView)setEpoch(e=>e+1)},[inView]);
  return <div className="compute-lab" ref={ref}>
    <div className="compute-copy"><p className="eyebrow"><span className="accent-line"/> INTERACTIVE SYSTEMS LAB</p><h3>From serial<br/>to <em>parallel.</em></h3><p>Drag between CPU and tiled CUDA execution. See how a GPU can process groups of work concurrently, then inspect the measured benchmark below.</p><button className="outline-btn replay-btn" onClick={()=>setEpoch(e=>e+1)}><RotateCcw size={16}/> Replay illustration</button></div>
    <div className="compute-main">
      <div className="compute-compare" style={{"--split":`${split}%`} as React.CSSProperties}>
        <ComputePanel gpu epoch={epoch}/><div className="compare-layer"><ComputePanel gpu={false} epoch={epoch}/></div>
        <div className="compare-divider" aria-hidden="true"><div className="compare-knob"><ChevronLeft size={21}/><ChevronRight size={21}/></div></div>
        <input type="range" value={split} min={0} max={100} onChange={e=>setSplit(Number(e.target.value))} aria-label="Drag to compare CPU and tiled CUDA execution" aria-valuetext={`${split}% CPU, ${100-split}% GPU`}/>
        <div className="compare-caption" aria-hidden="true"><span>CPU</span><span>DRAG TO COMPARE</span><span>CUDA</span></div>
      </div>
      <div className="compute-labels"><span>CPU baseline <strong>34.5 s</strong></span><span>CUDA tiled <strong>0.1438 s</strong></span></div>
      <p className="chart-note">Conceptual animation, not a live benchmark or a time-scaled simulation. Measurements are from one matrix multiplication experiment.</p>
    </div>
  </div>
}

export function ShowreelButton({onClick}:{onClick:()=>void}) {return <button onClick={onClick} className="showreel-button"><span className="showreel-icon"><CirclePlay size={22} strokeWidth={1.4}/></span><span>Play project reel <small>6 project stories</small></span></button>}

type JourneyItem={date:string;role:string;org:string;desc:string;skills?:string[];highlights?:string[]};
export function Journey({items}:{items:JourneyItem[]}) {
  const [active,setActive]=useState(0);const reduced=useReducedMotion();
  const current=items[active];
  return <div className="journey">
    <div className="journey-list" role="tablist" aria-label="Career and education timeline" aria-orientation="vertical">
      {items.map((item,i)=><button key={item.role} role="tab" id={`journey-tab-${i}`} aria-controls="journey-panel" aria-selected={i===active} tabIndex={i===active?0:-1} className={i===active?"active":""} onClick={()=>setActive(i)} onKeyDown={e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"||e.key==="Home"||e.key==="End"){e.preventDefault();const index=e.key==="Home"?0:e.key==="End"?items.length-1:(i+(e.key==="ArrowDown"?1:-1)+items.length)%items.length;setActive(index);document.getElementById(`journey-tab-${index}`)?.focus()}}}><span className="journey-node"/><span className="journey-tab-copy"><span className="journey-date">{item.date}</span><strong>{item.role}</strong><small>{item.org}</small></span><ChevronRight size={17}/></button>)}
    </div>
    <div className="journey-panel" role="tabpanel" id="journey-panel" aria-labelledby={`journey-tab-${active}`} tabIndex={0}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={current.role} initial={reduced?false:{opacity:0,y:16}} animate={{opacity:1,y:0}} exit={reduced?undefined:{opacity:0,y:-10}} transition={{duration:.25}}>
          <div className="journey-org"><span className="status-dot"/>{current.org}</div><h3>{current.role}</h3><p>{current.desc}</p>
          {current.highlights&&<ul>{current.highlights.map(t=><li key={t}>{t}</li>)}</ul>}
          {current.skills&&<div className="tags">{current.skills.map(t=><span key={t}>{t}</span>)}</div>}
          <div className="journey-foot"><span>{current.date}</span><a href="#work">Explore projects <ArrowUpRight size={15}/></a></div>
        </motion.div>
      </AnimatePresence>
    </div>
  </div>
}
