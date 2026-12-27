import { useEffect,useMemo,useState,type ReactNode,type CSSProperties } from "react";
import { ChevronDown,Play,RotateCcw,StepForward } from "lucide-react";
import { projects,type ProjectKey } from "./ProjectCatalog";
import {useSceneSignal} from "./SceneSignals";

type P={id:ProjectKey};
type ControlProps={children:ReactNode;onClick:()=>void;active?:boolean;disabled?:boolean;label?:string};
const Control=({children,onClick,active,disabled,label}:ControlProps)=><button type="button" onClick={onClick} className={"pm-button "+(active?"active":"")} aria-pressed={active===undefined?undefined:active} disabled={disabled} aria-label={label}>{children}</button>;
function Options({values,value,onChange,label}:{values:string[];value:string;onChange:(v:string)=>void;label:string}){return <div className="pm-options" role="group" aria-label={label}>{values.map(v=><Control key={v} active={v===value} onClick={()=>onChange(v)}>{v}</Control>)}</div>}
function Body({children,controls,status,kind=""}:{children:ReactNode;controls:ReactNode;status:ReactNode;kind?:string}){return <><div className={"pm-screen "+kind}>{children}</div><div className="pm-status" aria-live="polite">{status}</div><div className="pm-controls">{controls}</div></>}
const fmt=(v:number,n=2)=>Number.isFinite(v)?v.toFixed(n):"–";
const clamp=(n:number,a=0,b=1)=>Math.max(a,Math.min(b,n));
const range=(n:number)=>Array.from({length:n},(_,i)=>i);

const a=[2,1,3,0,1,4,0,2,2,0,1,3,1,2,2,1],b=[1,2,0,3,2,0,1,1,1,1,3,0,0,2,1,2];
const product=range(16).map(i=>range(4).reduce((r,k)=>r+a[Math.floor(i/4)*4+k]*b[k*4+(i%4)],0));
function Matrix({values,label,filled,hot}:{values:number[];label:string;filled?:(i:number)=>boolean;hot?:(i:number)=>boolean}){return <div className="pm-matrix"><strong>{label}</strong><div>{values.map((n,i)=><i key={i} className={(filled?filled(i)?"computed":"empty":"")+(hot?.(i)?" hot":"")}>{filled&&!filled(i)?"·":n}</i>)}</div></div>}
function Cuda(){
 const [mode,setMode]=useState("Tiled"),[steps,setSteps]=useState(0),[running,setRunning]=useState(false);
 const max=mode==="CPU"?16:mode==="Naive"?4:4;
 useEffect(()=>{if(!running)return;const t=window.setInterval(()=>setSteps(i=>Math.min(max,i+1)),mode==="CPU"?150:400);return()=>clearInterval(t)},[running,mode,max]);
 useEffect(()=>{if(steps>=max)setRunning(false)},[steps,max]);
 const filled=(i:number)=>mode==="CPU"?i<steps:mode==="Naive"?Math.floor(i/4)<steps:(Math.floor(Math.floor(i/4)/2)*2+Math.floor((i%4)/2))<steps;
 const count=range(16).filter(filled).length;
 useSceneSignal({id:"cuda",active:range(16).filter(filled),count,mode,values:product,phase:running?1:0});
 const setKernel=(v:string)=>{setMode(v);setSteps(0);setRunning(false)};
 return <Body kind="pm-cuda" controls={<><Options values={["CPU","Naive","Tiled"]} value={mode} onChange={setKernel} label="Kernel"/><Control onClick={()=>{if(steps===max)setSteps(0);setRunning(true)}} disabled={running}><Play size={14}/> Run</Control><Control onClick={()=>{setRunning(false);setSteps(i=>i===max?0:i+1)}} label="Step matrix operation"><StepForward size={16}/></Control></>} status={<><b>{count}/16 output cells</b><span>{mode==="CPU"?"Serial cells":mode==="Naive"?"Parallel row groups":"2 × 2 shared-memory tiles"}</span></>}>
  <div className="pm-matrix-row"><Matrix values={a} label="A" hot={i=>running&&Math.floor(i/4)===Math.min(3,steps%4)}/><span className="pm-operator">×</span><Matrix values={b} label="B" hot={i=>running&&i%4===Math.min(3,steps%4)}/><span className="pm-operator">=</span><Matrix values={product} label="C" filled={filled}/></div>
  <div className="pm-chip"><span className="pm-chip-pins"/><div className="pm-chip-core"><small>CUDA EXECUTION</small><div className="pm-tile-grid">{range(16).map(i=><i key={i} className={filled(i)?"lit":""}/>)}</div></div><span className="pm-chip-pins"/></div>
 </Body>
}
const sampleTokens=["The"," GPU"," makes"," models"," run"," faster"," today","."];
function LLM(){
 const [cached,setCached]=useState("KV cache"),[n,setN]=useState(3);
 const entries=n,work=cached==="KV cache"?1:entries;
 useSceneSignal({id:"llm",count:entries,mode:cached,active:range(entries).filter(i=>cached==="Recompute"||i===entries-1),labels:sampleTokens.slice(0,n).map(t=>t.trim())});
 const add=()=>setN(i=>i===sampleTokens.length?3:i+1);
 return <Body kind="pm-llm" controls={<><Options values={["KV cache","Recompute"]} value={cached} onChange={setCached} label="Decoding mode"/><Control onClick={add}><StepForward size={14}/> Decode token</Control><Control onClick={()=>setN(3)} label="Reset tokens"><RotateCcw size={15}/></Control></>} status={<><b>{work} new K/V {work===1?"entry":"entries"}</b><span>{entries} context tokens · toy decode</span></>}>
 <div className="pm-token-row">{sampleTokens.slice(0,n).map((t,i)=><div className={i===n-1?"pm-token current":"pm-token"} key={i}>{t.trim()}</div>)}</div>
 <div className="pm-flow-line"><span>Token</span><i/><span>Attention</span><i/><span>Logits</span></div>
 <div className="pm-cache"><div className="pm-cache-head"><span>KEY / VALUE MEMORY</span><span>{cached==="KV cache"?"REUSE":"REBUILD"}</span></div><div className="pm-cache-pages">{range(8).map(i=><div className={i<entries?(cached==="Recompute"||i===entries-1?"now":"old"):"unused"} key={i}><span>K{i+1}</span><span>V{i+1}</span></div>)}</div><div className="pm-cache-legend"><span><i className="old"/> Reused</span><span><i className="now"/> Computed</span><span><i className="unused"/> Empty</span></div></div>
 </Body>
}
const tokenLabels=["matrix","language","image","code"];
const logits=[[2.5,1.2,.4,0.1,1.6],[.5,2.8,.8,1.9,.2],[1.6,.7,3.1,.4,1.2],[1.5,1.4,.3,2.9,1.2]];
function MoE(){
 const [token,setToken]=useState(0),[k,setK]=useState("Top-2");
 const probs=logits[token].map(x=>Math.exp(x)/logits[token].reduce((t,v)=>t+Math.exp(v),0));
 const selected=probs.map((p,i)=>({p,i})).sort((x,y)=>y.p-x.p).slice(0,k==="Top-1"?1:2);
 const total=selected.reduce((t,s)=>t+s.p,0);
 useSceneSignal({id:"moe",active:selected.map(x=>x.i),values:probs,labels: [tokenLabels[token]],count:selected.length});
 return <Body kind="pm-moe" controls={<><Options values={["Top-1","Top-2"]} value={k} onChange={setK} label="Routing sparsity"/><Control onClick={()=>setToken(i=>(i+1)%tokenLabels.length)}>Route next token</Control></>} status={<><b>{selected.length}/5 experts active</b><span>Combine: {selected.map(x=>`E${x.i+1} × ${fmt(x.p/total,2)}`).join(" + ")}</span></>}>
 <div className="pm-router"><div className="pm-router-in"><small>TOKEN</small><b>{tokenLabels[token]}</b><div className="pm-route-arrow"/><div className="pm-router-box">ROUTER<small>softmax</small></div></div><div className="pm-router-rays" aria-hidden="true">{range(5).map(i=><i key={i} className={selected.some(x=>x.i===i)?"active":""} style={{"--angle":`${(i-2)*21}deg`} as CSSProperties}/>)}</div><div className="pm-experts">{probs.map((p,i)=><div key={i} className={selected.some(x=>x.i===i)?"active":""}><span>E{i+1}</span><div><i style={{width:p*100+"%"}}/></div><b>{Math.round(p*100)}%</b></div>)}</div></div>
 </Body>
}
const initialTasks=[{id:"P1",left:4},{id:"P2",left:3},{id:"P3",left:5}];
function OS(){
 const [tasks,setTasks]=useState(initialTasks),[history,setHistory]=useState<string[]>([]);
 const current=tasks[0];
 useSceneSignal({id:"os",active:current?[Number(current.id.slice(1))-1]:[],values:initialTasks.map(t=>tasks.find(x=>x.id===t.id)?.left||0),count:history.length,labels:tasks.map(t=>t.id)});
 const step=()=>{if(!current)return;setHistory(h=>[...h,current.id]);setTasks(t=>{const [head,...rest]=t;return head.left>1?[...rest,{...head,left:head.left-1}]:rest})};
 return <Body kind="pm-os" controls={<><Control onClick={step} disabled={!current}><StepForward size={15}/> Next quantum</Control><Control onClick={()=>{setTasks(initialTasks);setHistory([])}}><RotateCcw size={14}/> Reset</Control></>} status={<><b>{current?`${current.id} ready · ${current.left} ticks left`:"All processes complete"}</b><span>{history.length} CPU ticks elapsed</span></>}>
 <div className="pm-os-line"><div className="pm-runq"><small>RUNNABLE QUEUE</small>{tasks.length?tasks.map((t,i)=><div key={t.id} className={i===0?"active":""}>{t.id}<span>{t.left} ticks</span></div>):<div>EMPTY</div>}</div><div className="pm-os-kernel"><div className="pm-kernel-shell"><small>x86_64</small><strong>CPU</strong><b>{current?.id||"IDLE"}</b></div><span>ROUND ROBIN</span></div></div>
 <div className="pm-os-ticks"><small>EXECUTION TRACE</small><div>{range(12).map(i=><i key={i} className={history[i]?"done":""}>{history[i]||"·"}</i>)}</div></div>
 </Body>
}
const docs=[{id:"D1",title:"GPU kernels",body:"gpu gpu cuda matrix parallel computation"},{id:"D2",title:"Model serving",body:"llm inference cache gpu model tokens"},{id:"D3",title:"Learning systems",body:"machine learning model training gradient model"},{id:"D4",title:"CUDA tiling",body:"cuda cuda gpu matrix tile shared memory"}];
function Search(){
 const [query,setQuery]=useState("gpu cuda"),[mode,setMode]=useState("BM25");
 const terms=query.toLowerCase().match(/[a-z0-9]+/g)||[],avg=docs.reduce((v,d)=>v+d.body.split(" ").length,0)/docs.length;
 const results=docs.map(d=>{const words=d.body.split(" "),score=terms.reduce((s,t)=>{const tf=words.filter(w=>w===t).length,df=docs.filter(o=>o.body.split(" ").includes(t)).length;if(!tf)return s;if(mode==="TF-IDF")return s+tf*(Math.log((docs.length+1)/(df+1))+1);const idf=Math.log(1+(docs.length-df+.5)/(df+.5));return s+idf*tf*2.5/(tf+1.5*(.25+.75*words.length/avg))},0);return {...d,score}}).filter(d=>d.score>0).sort((a,b)=>b.score-a.score);
 const first=terms[0]||"";
 useSceneSignal({id:"search",active:results.map(d=>docs.indexOf(docs.find(x=>x.id===d.id)!)),values:docs.map(d=>results.find(x=>x.id===d.id)?.score||0),labels:[query,...results.map(d=>d.title)],mode,count:results.length});
 return <Body kind="pm-search" controls={<><input className="pm-input" aria-label="Search sample documents" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search terms"/><Options values={["BM25","TF-IDF"]} value={mode} onChange={setMode} label="Ranking method"/></>} status={<><b>{results.length} matching documents</b><span>{mode} · synthetic corpus</span></>}>
 <div className="pm-postings"><small>POSTINGS FOR {first?first.toUpperCase():"QUERY"}</small><div>{docs.map(d=><span key={d.id} className={first&&d.body.split(" ").includes(first)?"active":""}>{d.id}</span>)}</div></div>
 <div className="pm-ranking"><small>RANKED RESULTS</small>{results.length?results.map((d,i)=><div key={d.id}><b>{i+1}</b><span>{d.title}</span><i><em style={{width:(d.score/(results[0]?.score||1))*100+"%"}}/></i><strong>{fmt(d.score)}</strong></div>):<p>No matching documents.</p>}</div>
 </Body>
}
type MemoryBlock={id:number;size:number;used:boolean;reused?:boolean};
function MiniCUDA(){
 const [blocks,setBlocks]=useState<MemoryBlock[]>([{id:1,size:4,used:true},{id:2,size:4,used:false},{id:3,size:2,used:true}]),[msg,setMsg]=useState("Free block available");
 const reserved=blocks.reduce((s,b)=>s+b.size,0),used=blocks.reduce((s,b)=>s+(b.used?b.size:0),0);
 useSceneSignal({id:"minicuda",active:blocks.flatMap((b,i)=>b.used?[i]:[]),values:blocks.map(b=>b.size),count:used,phase:reserved,labels:blocks.map(b=>b.used?"USED":"CACHED")});
 const alloc=()=>{const free=blocks.find(b=>!b.used&&b.size===4);if(free){setBlocks(bs=>bs.map(b=>b.id===free.id?{...b,used:true,reused:true}:b));setMsg("Cache hit · reused 4 MB block")}else if(reserved+4<=16){setBlocks(bs=>[...bs,{id:Math.max(0,...bs.map(b=>b.id))+1,size:4,used:true}]);setMsg("Cache miss · reserved 4 MB")}else setMsg("Pool limit reached · free a block")};
 const free=()=>{const b=[...blocks].reverse().find(b=>b.used&&b.size===4);if(b){setBlocks(bs=>bs.map(x=>x.id===b.id?{...x,used:false,reused:false}:x));setMsg("4 MB returned to cache")}else setMsg("No allocated 4 MB block")};
 return <Body kind="pm-memory" controls={<><Control onClick={alloc}>Allocate 4 MB</Control><Control onClick={free}>Free 4 MB</Control><Control onClick={()=>{setBlocks([{id:1,size:4,used:true},{id:2,size:4,used:false},{id:3,size:2,used:true}]);setMsg("Free block available")}} label="Reset allocator"><RotateCcw size={16}/></Control></>} status={<><b>{msg}</b><span>{used} MB in use / {reserved} MB reserved</span></>}>
 <div className="pm-memory-head"><small>DEVICE MEMORY POOL</small><b>16 MB</b></div><div className="pm-memory-pool">{blocks.map(b=><div key={b.id} className={b.used?(b.reused?"reuse":"used"):"free"} style={{flex:b.size}}><b>{b.size} MB</b><span>{b.used?(b.reused?"REUSED":"USED"):"CACHED"}</span></div>)}{reserved<16&&<div style={{flex:16-reserved}} className="unreserved"><span>UNRESERVED</span></div>}</div>
 <div className="pm-streams"><small>STREAM EXECUTION</small><div><label>S0</label><i>matmul</i><i>bias + GELU</i><span>event</span></div><div><label>S1</label><i>copy</i><span>wait</span><i>softmax</i></div></div>
 </Body>
}
const vectors=[[-.77,.65],[-.57,.49],[-.64,.22],[-.35,.72],[-.29,.35],[-.43,.03],[.12,.69],[.35,.55],[.58,.72],[.75,.35],[.38,.23],[.12,.16],[-.76,-.49],[-.56,-.68],[-.25,-.54],[-.38,-.2],[.2,-.4],[.43,-.64],[.67,-.56],[.73,-.22],[.32,-.08],[-.07,-.12]];
function VectorDB(){
 const [q,setQ]=useState<[number,number]>([.35,.25]),[k,setK]=useState("3"),[metric,setMetric]=useState("L2");
 const rank=vectors.map((v,i)=>({v,i,d:metric==="L2"?Math.hypot(v[0]-q[0],v[1]-q[1]):1-(v[0]*q[0]+v[1]*q[1])/(Math.hypot(...v)*Math.max(.001,Math.hypot(...q)))})).sort((a,b)=>a.d-b.d).slice(0,Number(k));
 useSceneSignal({id:"vector",active:rank.map(r=>r.i),query:q,points:vectors,mode:metric,count:+k,values:rank.map(r=>r.d)});
 const sx=(n:number)=>160+n*130,sy=(n:number)=>88-n*78;
 function setFromPoint(e:React.PointerEvent<SVGSVGElement>){const r=e.currentTarget.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*320,y=(e.clientY-r.top)/r.height*176;setQ([clamp((x-160)/130,-1,1),clamp((88-y)/78,-1,1)])}
 return <Body kind="pm-vector" controls={<><Options values={["L2","Cosine"]} value={metric} onChange={setMetric} label="Distance metric"/><Options values={["3","5","8"]} value={k} onChange={setK} label="Top k neighbors"/><Control onClick={()=>setQ([q[0]>=.55?-.7:q[0]+.35,q[1]>.5?-.65:q[1]+.24])}>Move query</Control></>} status={<><b>Top {k} · {metric} distance</b><span>{rank.slice(0,3).map(r=>`V${r.i+1} ${fmt(r.d)}`).join(" / ")}</span></>}>
 <svg viewBox="0 0 320 176" className="pm-vector-map" role="img" aria-label="Synthetic two-dimensional vector embedding map. Select a query location or use Move query." onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setFromPoint(e)}} onPointerMove={e=>{if(e.buttons===1)setFromPoint(e)}}>
  <rect x="10" y="4" width="300" height="168" fill="#0d1414" stroke="#ffffff22"/>{range(11).map(i=><line x1={30+26*i} x2={30+26*i} y1="10" y2="166" key={"x"+i} stroke="#ffffff0e"/>)}{range(7).map(i=><line x1="20" x2="300" y1={10+26*i} y2={10+26*i} key={"y"+i} stroke="#ffffff0e"/>)}
  {rank.map(r=><line key={r.i} x1={sx(q[0])} y1={sy(q[1])} x2={sx(r.v[0])} y2={sy(r.v[1])} stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" opacity=".8"/>)}
  {vectors.map((v,i)=><g key={i}><circle cx={sx(v[0])} cy={sy(v[1])} r={rank.some(r=>r.i===i)?4.5:2.8} fill={rank.some(r=>r.i===i)?"currentColor":"#798b8a"} opacity={rank.some(r=>r.i===i)?1:.65}/>{rank.some(r=>r.i===i)&&<text x={sx(v[0])+6} y={sy(v[1])-4} fontSize="7" fill="currentColor">V{i+1}</text>}</g>)}
  <circle cx={sx(q[0])} cy={sy(q[1])} r="10" fill="none" stroke="currentColor" strokeWidth="1.2" className="pm-query-ring"/><circle cx={sx(q[0])} cy={sy(q[1])} r="4" fill="#fff"/><text x={sx(q[0])+12} y={sy(q[1])+9} fill="#fff" fontSize="9">QUERY</text>
 </svg>
 </Body>
}
const rows=[{name:"Ada",age:20},{name:"Lin",age:17},{name:"Kai",age:24},{name:"Sam",age:19},{name:"Mia",age:21}];
function DB(){
 const [age,setAge]=useState(18),[scan,setScan]=useState("Index");
 const matching=rows.filter(r=>r.age>age);
 useSceneSignal({id:"db",active:rows.flatMap((r,i)=>r.age>age?[i]:[]),count:matching.length,values:rows.map(r=>r.age),mode:scan,phase:age,labels:rows.map(r=>r.name)});
 return <Body kind="pm-db" controls={<><label className="pm-range">Age &gt; {age}<input type="range" min="16" max="25" value={age} aria-label="Minimum age predicate" onChange={e=>setAge(+e.target.value)}/></label><Options values={["Index","Sequential"]} value={scan} onChange={setScan} label="Scan method"/></>} status={<><b>{matching.length} rows returned</b><span>SELECT name WHERE age &gt; {age}</span></>}>
 <div className="pm-db-plan"><span>SQL</span><i/><span>{scan==="Index"?"INDEX SCAN":"SEQ SCAN"}</span><i/><span>PROJECT</span></div>
 <div className="pm-db-tables"><div className="pm-table"><small>USERS</small><div className="pm-table-head"><span>name</span><span>age</span></div>{rows.map(r=><div key={r.name} className={r.age>age?"active":""}><span>{r.name}</span><span>{r.age}</span></div>)}</div><div className="pm-table projected"><small>RESULT</small><div className="pm-table-head"><span>name</span></div>{matching.map(r=><div className="active" key={r.name}><span>{r.name}</span></div>)}{!matching.length&&<div className="empty">No matches</div>}</div></div>
 </Body>
}
const stages=["Source","Lexer","AST","IR","Bytecode","VM"];
const snippets=[
 "print(3 * (4 + 2));",
 "PRINT ( NUM(3) * (\n  NUM(4) + NUM(2) ) ) ;",
 "Call: print\n└─ Multiply\n   ├─ 3\n   └─ Add\n      ├─ 4\n      └─ 2",
 "t0 = 4 + 2\nt1 = 3 * t0\ncall print(t1)\n\n; constant folding\ncall print(18)",
 "PUSH 18\nPRINT\nHALT",
 "stack: [18] → []\nstdout: 18"
];
function Compiler(){
 const [stage,setStage]=useState(0);
 useSceneSignal({id:"compiler",active:[stage],count:stage,labels:stages});
 return <Body kind="pm-compiler" controls={<><Control onClick={()=>setStage(i=>(i+1)%stages.length)}><StepForward size={14}/> {stage===5?"Restart":"Next stage"}</Control><Control onClick={()=>setStage(0)} label="Reset compilation"><RotateCcw size={15}/></Control></>} status={<><b>{stages[stage]}</b><span>{["Toy language source","Tokenization","Abstract syntax tree","IR & constant folding","Stack instructions","Output: 18"][stage]}</span></>}>
 <div className="pm-compiler-stages" role="group" aria-label="Compiler stage">{stages.map((s,i)=><button key={s} className={stage===i?"active":i<stage?"completed":""} onClick={()=>setStage(i)} aria-pressed={stage===i}>{s}</button>)}</div>
 <div className="pm-code" key={stage}><div><i/> {stages[stage].toUpperCase()}</div><pre>{snippets[stage]}</pre></div>
 </Body>
}
function Distributed(){
 const [workers,setWorkers]=useState("4"),[style,setStyle]=useState("Server"),[synced,setSynced]=useState(false);
 const vals=[.8,-.2,1.4,.4,-.6,.7,.3,.9].slice(0,+workers),mean=vals.reduce((a,b)=>a+b,0)/vals.length;
 useSceneSignal({id:"distributed",count:+workers,mode:style,phase:synced?1:0,values:vals.map(v=>synced?mean:v),active:synced?range(+workers):[]});
 return <Body kind="pm-distributed" controls={<><Options values={["2","4","8"]} value={workers} onChange={v=>{setWorkers(v);setSynced(false)}} label="Worker count"/><Options values={["Server","Ring"]} value={style} onChange={v=>{setStyle(v);setSynced(false)}} label="Synchronization method"/><Control onClick={()=>setSynced(v=>!v)}>{synced?"Reset":"Sync gradients"}</Control></>} status={<><b>{synced?`Mean gradient = ${fmt(mean)}`:"Local gradients ready"}</b><span>{workers} workers · {style==="Server"?"parameter server":"ring all-reduce"}</span></>}>
 <svg className="pm-network" viewBox="0 0 320 186" role="img" aria-label={synced?`All workers synchronized to mean ${fmt(mean)}`:"Worker network with local gradients"}>
  {vals.map((v,i)=>{const angle=2*Math.PI*i/vals.length-Math.PI/2;const x=160+108*Math.cos(angle),y=92+62*Math.sin(angle),j=(i+1)%vals.length,ang2=2*Math.PI*j/vals.length-Math.PI/2;return <line key={i} x1={x} y1={y} x2={style==="Server"?160:160+108*Math.cos(ang2)} y2={style==="Server"?92:92+62*Math.sin(ang2)} stroke="currentColor" opacity={synced?.95:.28} strokeWidth="1.8" strokeDasharray={synced?"5 4":"3 5"} className={synced?"pm-sync-line":""}/>})}
  {style==="Server"&&<g><rect x="132" y="74" width="56" height="36" rx="4" fill="#171c22" stroke="currentColor" strokeWidth="1.4"/><text x="160" y="88" fill="currentColor" fontSize="8" textAnchor="middle">SERVER</text><text x="160" y="101" fill="#eee" fontSize="10" textAnchor="middle">{synced?fmt(mean):"∑ / n"}</text></g>}
  {style==="Ring"&&<text x="160" y="96" fontSize="12" fill="currentColor" textAnchor="middle">{synced?fmt(mean):"ALL-REDUCE"}</text>}
  {vals.map((v,i)=>{const angle=2*Math.PI*i/vals.length-Math.PI/2,x=160+108*Math.cos(angle),y=92+62*Math.sin(angle);return <g key={i}><rect x={x-23} y={y-15} width="46" height="30" rx="4" fill="#10151c" stroke="currentColor" opacity={synced?1:.8}/><text x={x} y={y-2} fill="#ccc" fontSize="8" textAnchor="middle">W{i+1}</text><text x={x} y={y+10} fill="currentColor" fontSize="10" textAnchor="middle">{fmt(synced?mean:v,1)}</text></g>})}
 </svg>
 </Body>
}
function Torch(){
 const [x,setX]=useState(2),[w,setW]=useState(.5),[phase,setPhase]=useState("Forward");
 const pred=x*w,loss=(pred-4)**2,grad=2*(pred-4)*x;
 useSceneSignal({id:"torch",values:[x,w,pred,loss,grad],active:phase==="Backward"?[0,1,2,3]:[2,3],mode:phase});
 return <Body kind="pm-torch" controls={<><label className="pm-range">x = {x}<input aria-label="Input x" type="range" min="1" max="5" value={x} onChange={e=>{setX(+e.target.value);setPhase("Forward")}}/></label><Control active={phase==="Backward"} onClick={()=>setPhase("Backward")}>Backprop</Control><Control onClick={()=>{setW(v=>v-.025*grad);setPhase("Forward")}}>SGD step</Control><Control onClick={()=>{setW(.5);setX(2);setPhase("Forward")}} label="Reset autograd"><RotateCcw size={15}/></Control></>} status={<><b>Loss {fmt(loss)}</b><span>{phase==="Backward"?`∂L/∂w = ${fmt(grad)}`:`Prediction ${fmt(pred)} · target 4`}</span></>}>
 <div className={"pm-graph "+(phase==="Backward"?"backward":"")}><div className="pm-graph-input"><div><small>x</small><b>{x}</b></div><div><small>w</small><b>{fmt(w)}</b></div></div><div className="pm-two-lines"><i/><i/></div><div className="pm-graph-node"><small>MULTIPLY</small><b>{fmt(pred)}</b></div><i className="pm-graph-edge"/><div className="pm-graph-node"><small>MSE</small><b>{fmt(loss)}</b></div></div>
 <div className="pm-gradbar"><span>FORWARD <b>y = x · w</b></span><span>BACKWARD <b>{phase==="Backward"?fmt(grad):"∂L/∂w"}</b></span></div>
 </Body>
}
const boxes=[{x:106,y:14,w:99,h:146,conf:.93},{x:100,y:19,w:106,h:140,conf:.82},{x:115,y:10,w:88,h:152,conf:.58},{x:227,y:76,w:51,h:60,conf:.36}];
function iou(a:typeof boxes[number],b:typeof boxes[number]){const inter=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));return inter/(a.w*a.h+b.w*b.h-inter||1)}
function Vision(){
 const [threshold,setThreshold]=useState(.5),[nms,setNms]=useState(true);
 const candidates=boxes.filter(b=>b.conf>=threshold).sort((a,b)=>b.conf-a.conf);const shown:typeof boxes=[];for(const b of candidates)if(!nms||!shown.some(s=>iou(s,b)>.45))shown.push(b);
 useSceneSignal({id:"vision",active:shown.map(b=>boxes.indexOf(b)),values:boxes.map(b=>b.conf),count:shown.length,phase:threshold,mode:nms?"NMS on":"NMS off",points:boxes.map(b=>[b.x,b.y,b.w,b.h])});
 return <Body kind="pm-vision" controls={<><label className="pm-range">Confidence {Math.round(threshold*100)}%<input aria-label="Detection confidence threshold" type="range" min=".2" max=".99" step=".01" value={threshold} onChange={e=>setThreshold(+e.target.value)}/></label><Control active={nms} onClick={()=>setNms(v=>!v)}>NMS {nms?"on":"off"}</Control></>} status={<><b>{shown.length} retained boxes</b><span>{candidates.length} candidates · synthetic frame</span></>}>
 <svg viewBox="0 0 320 176" className="pm-vision-frame" role="img" aria-label="Synthetic hand silhouette and sample detection bounding boxes">
  <rect x="10" y="5" width="300" height="166" fill="#121713" stroke="#bed8bd44"/>
  {range(8).map(i=><line key={i} x1="10" x2="310" y1={15+i*22} y2={15+i*22} stroke="#ffffff0c"/>)}
  <path d="M142 153 L140 127 Q129 121 119 104 L106 83 Q101 75 108 71 Q114 68 122 77 L135 91 L132 40 Q132 32 139 32 Q146 32 147 42 L152 76 L154 22 Q154 15 162 15 Q168 15 169 23 L170 75 L177 33 Q178 25 185 27 Q191 29 189 38 L183 82 L193 53 Q196 47 202 50 Q208 53 205 63 L195 113 Q190 133 178 139 L177 153 Z" fill="#5a6d5b" stroke="#c7dfbe" strokeWidth="1.4" opacity=".85"/>
  {shown.map((b,i)=><g key={i}><rect x={b.x} y={b.y} width={b.w} height={b.h} fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray={i?"4 2":undefined}/><rect x={b.x} y={Math.max(1,b.y-11)} width="63" height="11" fill="currentColor"/><text x={b.x+3} y={Math.max(9,b.y-3)} fill="#0c110c" fontSize="7.5" fontWeight="bold">gesture {Math.round(b.conf*100)}%</text></g>)}
  <text x="17" y="165" fontSize="7.5" fill="#9aab99">SYNTHETIC FRAME · YOLO-STYLE POST-PROCESSING</text>
 </svg>
 </Body>
}
const models:Record<ProjectKey,()=>React.ReactElement>={cuda:Cuda,llm:LLM,moe:MoE,os:OS,search:Search,minicuda:MiniCUDA,vector:VectorDB,db:DB,compiler:Compiler,distributed:Distributed,torch:Torch,vision:Vision};
export default function ProjectModel({id}:P){const model=projects.find(p=>p.id===id)!;const Component=models[id];return <div className="project-model" style={{"--pm-color":model.color} as CSSProperties}><div className="pm-heading"><span><i/>{model.model}</span><span>WORKING DEMO</span></div><Component/><div className="pm-explain">{model.demo}</div></div>}
