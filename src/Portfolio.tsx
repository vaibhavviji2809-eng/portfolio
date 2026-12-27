import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Code2, Cpu, Download, Github, Linkedin, Mail, Menu, X, Zap } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { HeroField, CountUp, ProjectReel, CinemaDialog, ComputeComparison, ShowreelButton, Journey } from "./MotionExperience";

export const links = {
  github: "https://github.com/vaibhavviji2809-eng",
  linkedin: "https://www.linkedin.com/in/vaibhav-viswanath-a65125315",
  email: "mailto:vaibhavviji2809@gmail.com",
  resume: `${import.meta.env.BASE_URL}resume.pdf`,
  portrait: `${import.meta.env.BASE_URL}portrait.webp`,
};
const nav = [["work", "Work"], ["research", "Research"], ["about", "About"], ["experience", "Experience"], ["contact", "Contact"]] as const;

export type Project = { title: string; category: "Systems" | "Computer Vision" | "Deep Learning"; type: string; description: string; detail: string; tech: string[]; result: string; repo: string; art: string; };
export const projects: Project[] = [
  { title: "CUDA Kernel Optimization", category: "Systems", type: "HIGH-PERFORMANCE COMPUTING", description: "Naive and tiled GPU kernels, benchmarked against a CPU baseline.", detail: "Implemented matrix multiplication using naive and shared-memory-tiled CUDA kernels, comparing execution time against a CPU baseline. Tiling reduced global memory access and improved execution time on the measured workload.", tech: ["CUDA", "C++", "GPU Computing"], result: "≈240× speedup", repo: links.github + "/cuda-nn-engine", art: "cuda" },
  { title: "LLM Inference Engine", category: "Systems", type: "MODEL SYSTEMS", description: "Exploring low-latency serving and performance optimization for language models.", detail: "An experimental inference engine for running language models and inspecting the performance of the serving stack. The work focuses on practical inference, with attention to latency, memory overhead and the architecture of model execution.", tech: ["Python", "PyTorch", "LLM Inference"], result: "Inference systems", repo: links.github + "/llm-inference-engine", art: "llm" },
  { title: "MiniPyTorch", category: "Deep Learning", type: "FRAMEWORK INTERNALS", description: "A lightweight PyTorch-inspired framework for understanding deep learning from first principles.", detail: "Implemented a compact framework to explore the mechanics behind tensor operations, automatic differentiation and model computation. The project is a hands-on investigation of the abstractions supporting modern deep learning.", tech: ["Python", "Tensors", "Autograd"], result: "From first principles", repo: links.github + "/MiniPyTorch", art: "tensor" },
  { title: "TensorRT Inference Acceleration", category: "Systems", type: "INFERENCE OPTIMIZATION", description: "Optimized deep learning inference with FP16 TensorRT engines.", detail: "Converted deep learning models into TensorRT engines and explored FP16 precision to reduce inference latency. The emphasis is on evaluating the tradeoff between deployment performance and numerical precision.", tech: ["TensorRT", "FP16", "Deep Learning"], result: "Optimized inference", repo: links.github, art: "trt" },
  { title: "Multilingual Sign Language Detection", category: "Computer Vision", type: "REAL-TIME COMPUTER VISION", description: "A YOLOv8 and MobileNetV2 pipeline for multilingual sign language detection.", detail: "Combined a detection pipeline with a lightweight classifier and GPU-optimized inference. The system explores real-time sign recognition and accessibility-oriented machine learning.", tech: ["YOLOv8", "MobileNetV2", "GPU"], result: "Real-time vision", repo: links.github + "/sign-language-project", art: "vision" },
  { title: "Mini Distributed Training Framework", category: "Deep Learning", type: "DISTRIBUTED SYSTEMS", description: "An experimental framework for model training and distributed scaling.", detail: "Built a compact framework to experiment with distributed training workflows and deep learning systems concepts, exploring how computation and coordination affect learning at scale.", tech: ["Python", "Distributed Training", "PyTorch"], result: "Distributed scaling", repo: links.github + "/Mini-Distributed-Training-Framework", art: "distributed" },
];

export const papers = [
  { title: "Artificial Intelligence and Privacy Concerns: Balancing Innovation with Security", status: "Published", topic: "AI security & privacy", detail: "Examines privacy vulnerabilities associated with large-scale AI systems and mitigation strategies for secure deployment.", url: "https://doi.org/10.7759/s44389-025-03689-z", year: "2025" },
  { title: "Operating System-Level Optimization for Accelerating AI Inference", status: "Manuscript", topic: "Systems & performance", detail: "Studies NUMA-aware CPU affinity, memory binding, scheduling and system-level bottlenecks in inference performance.", url: "", year: "" },
  { title: "Emotion Detection Using Artificial Intelligence", status: "Manuscript", topic: "Computer vision", detail: "Explores multimodal emotion recognition, CNN-based approaches, potential applications and ethical considerations.", url: "", year: "" },
  { title: "Suicide Risk Prediction using Machine Learning", status: "Manuscript", topic: "Applied machine learning", detail: "Explores predictive ML and the evaluation of imbalanced classification using ROC-AUC and F1 metrics.", url: "", year: "" },
];

export const timeline = [
  { date: "Oct 2026 — Present", role: "NSF CISE REU Researcher", org: "University of Maryland, Baltimore County", desc: "Research in machine learning, federated learning and AI systems in clinical applications.", skills: ["Federated Learning","PyTorch","Clinical ML"], highlights: ["Exploring privacy-conscious machine learning for clinical applications.", "Reproducing classification experiments and evaluating model performance."] },
  { date: "2026 — Present", role: "B.S. Computer Science", org: "University of Maryland, Baltimore County", desc: "Undergraduate transfer, focusing on machine learning, systems and computer science fundamentals.", skills: ["Computer Science","Algorithms","Discrete Structures"], highlights: ["Transferred from VIT Vellore to UMBC.", "Combining academic coursework with undergraduate research and independent systems projects."] },
  { date: "Summer 2026", role: "Research Analyst Intern", org: "ANGARAI International", desc: "Worked on enterprise AI workflows, integration and research for agent-based applications.", skills: ["Enterprise AI","Integration","Research"], highlights: ["Researched agent-based enterprise workflows.", "Contributed to workflow integration and application research."] },
  { date: "2024 — 2026", role: "Computer Science & Engineering — AI/ML", org: "VIT Vellore", desc: "Studied computer science and AI/ML, with independent research, GPU computing and machine learning projects.", skills: ["CUDA","C++","Python","Deep Learning"], highlights: ["Developed GPU computing and machine learning projects.", "Studied foundational computer science and AI/ML concepts while pursuing independent research."] },
];

export const skills = [
  ["Systems & performance", ["CUDA", "C / C++", "Linux", "NUMA", "TensorRT", "Parallel Computing"]],
  ["Machine learning", ["Python", "PyTorch", "CNNs", "YOLO", "Scikit-learn", "Federated Learning"]],
  ["Engineering", ["Git", "SQL", "REST APIs", "NumPy", "Pandas", "Data Structures"]],
];

function Reveal({ children, className = "" }: {children: React.ReactNode; className?: string}) {
  const reduced = useReducedMotion();
  return <motion.div className={className} initial={reduced ? false : {opacity: 0, y: 22}} whileInView={{opacity: 1, y: 0}} viewport={{once: true, amount: 0.12}} transition={{duration: .58, ease: [0.22, 1, 0.36, 1]}}>{children}</motion.div>;
}

function ProjectArt({art}: {art: string}) {
  if (art === "cuda") return <div className="work-art art-cuda" aria-hidden="true"><div className="art-grid"/><div className="chip-wrap"><div className="chip-board"><div className="chip-circuit"/><div className="chip-core"><Cpu size={35} strokeWidth={1.2}/><b>CUDA</b></div></div></div><div className="art-label">GPU / PARALLEL COMPUTE</div></div>;
  if (art === "llm") return <div className="work-art art-llm" aria-hidden="true"><div className="art-grid"/><div className="token-lines">{[0,1,2,3,4].map(row=><div key={row}>{Array.from({length: 8},(_,i)=><i key={i} style={{animationDelay: `${(i + row * 2) * .17}s`, opacity: i < 4+row%3 ? 1 : .18}}/>)}</div>)}</div><span className="art-label">TOKEN GENERATION / INFERENCE</span></div>;
  if (art === "tensor") return <div className="work-art art-tensor" aria-hidden="true"><div className="art-grid"/><div className="tensor-stack">{[0,1,2,3].map(i=><div key={i} style={{transform: `translateY(${i* -19}px) rotateX(56deg) rotateZ(-36deg)`}}>{Array.from({length:36},(_,n)=><i key={n} style={{opacity:(n*7+i*3)%9/10+.12}}/>)}</div>)}</div><span className="art-label">TENSORS / COMPUTATION GRAPH</span></div>;
  if (art === "trt") return <div className="work-art art-trt" aria-hidden="true"><div className="art-grid"/><div className="trt-visual"><div>FP32</div><ArrowRight size={32}/><div>FP16</div></div><span className="art-label">PRECISION / OPTIMIZATION</span></div>;
  if (art === "vision") return <div className="work-art art-vision" aria-hidden="true"><div className="art-grid"/><div className="vision-frame"><div className="vision-focus"><span>DETECTION</span><i/><i/><i/><i/></div><div className="vision-scan"/></div><span className="art-label">FRAME / DETECTION / CLASSIFICATION</span></div>;
  return <div className="work-art art-dist" aria-hidden="true"><div className="art-grid"/><div className="node-visual">{Array.from({length:9},(_,i)=><i key={i} className={i===4?"center-node":""}><Cpu size={19}/></i>)}</div><span className="art-label">NODES / COMPUTATION</span></div>;
}

function Benchmark() {
  const [mode, setMode] = useState<"speed"|"time">("speed");
  const stats = [{name:"CPU baseline", time:34.5, speed:1}, {name:"CUDA naive", time:.2246, speed:34.5/.2246}, {name:"CUDA tiled", time:.1438, speed:34.5/.1438}];
  const max = Math.max(...stats.map(s => mode==="speed"?s.speed:s.time));
  return <Reveal className="benchmark">
    <div className="benchmark-copy">
      <div className="eyebrow"><span className="accent-line"/> PERFORMANCE CASE STUDY</div>
      <p className="benchmark-number">240<span>×</span></p>
      <h3>Every millisecond counts.</h3>
      <p>Comparing matrix multiplication on CPU and CUDA. Shared-memory tiling made the GPU kernel faster than the naive implementation in this benchmark.</p>
      <a className="inline-link" href={projects[0].repo} target="_blank" rel="noreferrer">Explore the code <ArrowUpRight size={16}/></a>
    </div>
    <div className="benchmark-data">
      <div className="chart-head"><div><span className="micro muted">MATRIX MULTIPLICATION</span><h4>{mode==="speed"?"Speedup over CPU":"Execution time"}</h4></div><div className="toggle" aria-label="Benchmark metric"><button className={mode==="speed"?"active":""} onClick={()=>setMode("speed")} aria-pressed={mode==="speed"}>Speedup</button><button className={mode==="time"?"active":""} onClick={()=>setMode("time")} aria-pressed={mode==="time"}>Time</button></div></div>
      <div className="chart" role="img" aria-label={stats.map(s=>`${s.name}: ${mode==="speed"?s.speed.toFixed(2)+" times":s.time+" seconds"}`).join("; ")}>
        {stats.map((s,i)=><div className="chart-row" key={s.name}><div className="chart-label"><span>{s.name}</span><b>{mode==="speed"?`${s.speed.toFixed(i===0?0:2)}×`:`${s.time} s`}</b></div><div className="chart-track"><div className={`chart-bar bar-${i}`} style={{width:`${(mode==="speed"?s.speed:s.time)/max*100}%`}}/></div></div>)}
      </div>
      <p className="chart-note">Speedups use rounded execution times from one matrix multiplication experiment; not a universal speedup.</p>
    </div>
  </Reveal>;
}

function ProjectDialog({ project, onClose }: { project: Project; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if(d && !d.open) d.showModal(); const old = document.body.style.overflow; document.body.style.overflow="hidden"; return ()=> { document.body.style.overflow=old; }; }, []);
  return <dialog ref={ref} className="project-dialog" onCancel={onClose} onClick={e=>{if(e.target===e.currentTarget)onClose()}} aria-labelledby="project-title">
    <div className="dialog-inner">
      <button className="close-btn" aria-label="Close project" onClick={onClose} autoFocus><X size={20}/></button>
      <ProjectArt art={project.art}/>
      <div className="dialog-body">
        <span className="micro red">{project.type}</span><h2 id="project-title">{project.title}</h2>
        <p>{project.detail}</p>
        <div className="dialog-result"><Zap size={19}/>{project.result}</div>
        <div className="tags">{project.tech.map(t=><span key={t}>{t}</span>)}</div>
        <a className="primary-btn" href={project.repo} target="_blank" rel="noreferrer">{project.repo === links.github ? "View GitHub profile" : "View repository"} <ArrowUpRight size={18}/></a>
      </div>
    </div>
  </dialog>;
}

export default function Portfolio() {
  const [menu, setMenu] = useState(false);
  const [showreel,setShowreel] = useState(false);
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<Project|null>(null);
  const [active, setActive] = useState("home");
  const [copied, setCopied] = useState(false);
  const [progress, setProgress] = useState(0);
  const reduced = useReducedMotion();
  useEffect(()=>{
    const onScroll=()=>{const max=document.documentElement.scrollHeight-window.innerHeight;setProgress(max>0?Math.min(Math.max(window.scrollY/max,0),1):0);const hero=document.getElementById("home");if(hero)hero.style.setProperty("--hero-scroll", String(Math.min(1,Math.max(0,window.scrollY/hero.offsetHeight))));const sections=["home",...nav.map(([id])=>id)];let next="home";for(const id of sections){if((document.getElementById(id)?.getBoundingClientRect().top??99999)<window.innerHeight*.36)next=id;}setActive(next)};
    onScroll();window.addEventListener("scroll",onScroll,{passive:true});window.addEventListener("resize",onScroll);return()=>{window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",onScroll)}
  },[]);
  useEffect(()=>{if(!menu)return;const close=(e:KeyboardEvent)=>{if(e.key==="Escape")setMenu(false)};window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close)},[menu]);
  const display = filter==="All"?projects:projects.filter(p=>p.category===filter);
  async function copyEmail(){try{await navigator.clipboard.writeText("vaibhavviji2809@gmail.com");setCopied(true);window.setTimeout(()=>setCopied(false),2500)}catch{window.location.href=links.email}}
  return <div className="portfolio">
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="header">
      <div className="shell header-inner">
        <a href="#home" className="brand" aria-label="Vaibhav Viswanath home" onClick={()=>setMenu(false)}>VV<span>.</span><small>VAIBHAV<br/>VISWANATH</small></a>
        <nav className={`navigation ${menu?"is-open":""}`} aria-label="Main navigation" id="navigation">
          {nav.map(([id,label])=><a key={id} href={`#${id}`} className={active===id?"current":""} onClick={()=>setMenu(false)}>{label}</a>)}
          <a className="mobile-resume" href={links.resume} target="_blank" rel="noreferrer">Résumé <ArrowUpRight size={15}/></a>
        </nav>
        <div className="header-actions"><a className="nav-resume" href={links.resume} target="_blank" rel="noreferrer">RÉSUMÉ <ArrowUpRight size={14}/></a><button className="menu-btn" aria-label={menu?"Close menu":"Open menu"} aria-expanded={menu} aria-controls="navigation" onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button></div>
      </div>
      <div className="progress" style={{transform:`scaleX(${progress})`}}/>
    </header>

    <main id="main">
      <section id="home" className="hero motion-hero" onPointerMove={e=>{if(reduced||e.pointerType==="touch")return;const el=e.currentTarget,b=el.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;el.style.setProperty("--hero-x",String(x));el.style.setProperty("--hero-y",String(y));}} onPointerLeave={e=>{e.currentTarget.style.setProperty("--hero-x","0");e.currentTarget.style.setProperty("--hero-y","0")}}>
        <HeroField/><div className="hero-ghost" aria-hidden="true">SYSTEMS<span>.</span></div>
        <div className="shell hero-inner">
          <div className="hero-grid">
            <div className="hero-copy">
              <motion.div className="eyebrow hero-kicker" initial={reduced?false:{opacity:0,y:10}} animate={{opacity:1,y:0}}><span className="status-dot"/> AVAILABLE FOR ENGINEERING OPPORTUNITIES</motion.div>
              <h1 className="kinetic-title" aria-label="Building intelligence."><span className="kinetic-line"><motion.span aria-hidden="true" initial={reduced?false:{y:"110%"}} animate={{y:0}} transition={{duration:.95,delay:.04,ease:[.19,1,.22,1]}}>BUILDING</motion.span></span><span className="kinetic-line"><motion.em aria-hidden="true" initial={reduced?false:{y:"110%"}} animate={{y:0}} transition={{duration:1,delay:.18,ease:[.19,1,.22,1]}}>INTELLIGENCE.</motion.em></span></h1>
              <motion.div initial={reduced?false:{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{duration:.65,delay:.22}} className="hero-info">
                <p className="hero-name">Vaibhav Viswanath</p>
                <p className="hero-role">AI/ML Systems Engineer &amp; Researcher</p>
                <p className="hero-description">I build machine learning systems with a focus on GPU acceleration, scalable inference and research-driven performance.</p>
                <div className="hero-actions"><a className="primary-btn" href="#work">Explore my work <ArrowDown size={17}/></a><a className="outline-btn" href={links.resume} target="_blank" rel="noreferrer">Résumé <ArrowUpRight size={16}/></a></div><ShowreelButton onClick={()=>setShowreel(true)}/>
              </motion.div>
            </div>
            <motion.div className="portrait-stage" initial={reduced?false:{opacity:0,x:24}} animate={{opacity:1,x:0}} transition={{duration:.85,delay:.16}}>
              <div className="portrait-grid"/>
              <div className="portrait-type" aria-hidden="true">VV</div>
              <div className="portrait-frame"><img src={links.portrait} alt="Portrait of Vaibhav Viswanath" fetchPriority="high"/><div className="portrait-vignette"/><div className="portrait-beam" aria-hidden="true"/></div>
              
              <div className="portrait-caption"><span className="portrait-mark">+</span><div>COMPUTER SCIENCE<small>UMBC · MARYLAND, US</small></div></div>
            </motion.div>
          </div>
          <div className="hero-footer"><div className="hero-metrics"><div><strong><CountUp value={240} suffix="×"/></strong><small>GPU speedup benchmark</small></div><div><strong><CountUp value={6}/></strong><small>Featured engineering projects</small></div><div><strong><CountUp value={1}/></strong><small>Published research paper</small></div></div><a className="scroll-cue" href="#work"><span>SCROLL TO EXPLORE</span><ArrowDown size={18}/></a></div>
        </div>
      </section>

      <div className="topic-band"><div className="shell topic-inner">{["AI SYSTEMS","CUDA","GPU COMPUTING","LLM INFERENCE","FEDERATED LEARNING","RESEARCH"].map((t,i)=><span key={t}>{t}{i!==5&&<i/>}</span>)}</div></div>

      <section id="work" className="shell section">
        <Reveal className="section-intro">
          <div><p className="eyebrow"><span className="accent-line"/> SELECTED WORK</p><h2>Engineered to <em>perform.</em></h2></div>
          <p>From low-level kernels to full learning systems, a collection of projects built to solve measurable technical problems.</p>
        </Reveal>
        <Reveal className="reel-wrap"><ProjectReel items={projects} renderArt={art=><ProjectArt art={art}/>} autoStart onDetails={index=>setSelected(projects[index])}/></Reveal>
        <div className="work-controls"><div className="filters" aria-label="Filter projects">{["All","Systems","Computer Vision","Deep Learning"].map(t=><button key={t} aria-pressed={filter===t} className={filter===t?"active":""} onClick={()=>setFilter(t)}>{t}</button>)}</div><a className="inline-link github-link" href={links.github} target="_blank" rel="noreferrer">All repositories <ArrowUpRight size={16}/></a></div>
        <div className="work-grid">
          {display.map((p)=><Reveal key={p.title} className="work-card"><button className="card-art-btn" onClick={()=>setSelected(p)} aria-label={`View case study: ${p.title}`}><ProjectArt art={p.art}/><span className="card-open"><ArrowUpRight size={22}/></span></button><div className="work-card-info"><div className="micro red">{p.type}</div><h3><button onClick={()=>setSelected(p)}>{p.title}</button></h3><p>{p.description}</p><div className="tags">{p.tech.map(t=><span key={t}>{t}</span>)}</div><div className="card-bottom"><b>{p.result}</b><a href={p.repo} target="_blank" rel="noreferrer" aria-label={p.repo===links.github?"View GitHub profile":`View GitHub repository for ${p.title}`}><Github size={17}/><ArrowUpRight size={13}/></a></div></div></Reveal>)}
        </div>
        <Reveal><ComputeComparison/></Reveal>
        <Benchmark/>
      </section>

      <section id="research" className="research-section">
        <div className="shell section">
          <Reveal className="section-intro"><div><p className="eyebrow"><span className="accent-line"/> RESEARCH &amp; PUBLICATIONS</p><h2>Beyond <em>the code.</em></h2></div><p>Research interests span efficient AI inference, privacy, clinical machine learning and trustworthy systems.</p></Reveal>
          <div className="research-layout">
            <Reveal className="research-feature"><div className="micro red">CURRENT RESEARCH</div><Cpu size={39} strokeWidth={1.2}/><h3>Machine learning in clinical systems.</h3><p>NSF CISE REU researcher at UMBC, exploring federated learning and AI for clinical applications.</p><div className="feature-foot"><span>UMBC</span><span>2026 — PRESENT</span></div></Reveal>
            <div className="paper-list">{papers.map(p=><Reveal key={p.title} className="paper-row"><div className="paper-meta"><span className={p.status==="Published"?"paper-status published":"paper-status"}>{p.status}</span><span>{p.topic}</span>{p.year&&<span>{p.year}</span>}</div><h3>{p.url?<a href={p.url} target="_blank" rel="noreferrer">{p.title} <ArrowUpRight size={17}/></a>:p.title}</h3><p>{p.detail}</p></Reveal>)}</div>
          </div>
        </div>
      </section>

      <section id="about" className="shell section">
        <Reveal className="section-intro"><div><p className="eyebrow"><span className="accent-line"/> ABOUT ME</p><h2>Curiosity.<br/><em>Compute. Impact.</em></h2></div><p>I'm a Computer Science undergraduate at UMBC with an interest in the intersection of machine learning, hardware and systems engineering.</p></Reveal>
        <div className="about-grid"><Reveal className="about-story"><h3>Good models deserve good systems.</h3><p>I'm interested in what happens beneath the model: memory hierarchy, GPU parallelism, latency, distributed computation and the infrastructure that makes intelligent systems useful. I enjoy understanding the fundamentals, measuring the bottleneck and building better solutions.</p><p>I'm currently pursuing research in AI and machine learning, while developing projects that bridge theory with practical engineering.</p><div className="about-links"><a className="inline-link" href={links.github} target="_blank" rel="noreferrer"><Github size={18}/> GitHub <ArrowUpRight size={14}/></a><a className="inline-link" href={links.linkedin} target="_blank" rel="noreferrer"><Linkedin size={18}/> LinkedIn <ArrowUpRight size={14}/></a></div></Reveal><div className="skills-grid">{skills.map(([name,items])=><Reveal key={String(name)} className="skill-group"><h3>{String(name)}</h3><div className="tags">{(items as string[]).map(t=><span key={t}>{t}</span>)}</div></Reveal>)}</div></div>
      </section>

      <section id="experience" className="experience-section">
        <div className="shell section">
          <Reveal className="section-intro"><div><p className="eyebrow"><span className="accent-line"/> EXPERIENCE &amp; EDUCATION</p><h2>Always <em>building.</em></h2></div><p>An evolving journey through research, computer science and hands-on engineering.</p></Reveal>
          <Reveal><Journey items={timeline}/></Reveal>
        </div>
      </section>

      <section id="contact" className="contact">
        <div className="shell section contact-inner">
          <Reveal className="contact-copy"><p className="eyebrow"><span className="accent-line"/> LET'S CONNECT</p><h2>Let's make<br/>something <em>real.</em></h2><p>Open to AI/ML, systems engineering, GPU computing and research opportunities. If you're working on something ambitious, I'd love to hear from you.</p><a href={links.email} className="primary-btn">Get in touch <ArrowUpRight size={19}/></a></Reveal>
          <Reveal className="contact-links"><div className="micro muted">FIND ME ONLINE</div><a href={links.email}><span><Mail size={21}/> Email</span><ArrowUpRight size={18}/></a><button onClick={copyEmail}><span>{copied?<Check size={19}/>:<Code2 size={19}/>} {copied?"Email copied":"Copy email address"}</span>{copied?<Check size={18}/>:<ArrowRight size={18}/>}</button><a href={links.github} target="_blank" rel="noreferrer"><span><Github size={21}/> GitHub</span><ArrowUpRight size={18}/></a><a href={links.linkedin} target="_blank" rel="noreferrer"><span><Linkedin size={21}/> LinkedIn</span><ArrowUpRight size={18}/></a><a href={links.resume} download><span><Download size={21}/> Download résumé</span><ArrowUpRight size={18}/></a></Reveal>
        </div>
        <footer className="shell footer"><a href="#home" className="brand">VV<span>.</span></a><p>© {new Date().getFullYear()} Vaibhav Viswanath</p><a className="inline-link" href="#home">Back to top <ArrowUpRight size={14}/></a></footer>
      </section>
    </main>
    {showreel&&<CinemaDialog onClose={()=>setShowreel(false)}><ProjectReel items={projects} renderArt={art=><ProjectArt art={art}/>} fullscreen autoStart onClose={()=>setShowreel(false)} onDetails={index=>{setShowreel(false);setSelected(projects[index])}}/></CinemaDialog>}
    {selected&&<ProjectDialog project={selected} onClose={()=>setSelected(null)}/>}
  </div>
}
