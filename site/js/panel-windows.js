// Independent, browser-local lesson and Python panel geometry.
// Docked panes keep the original layout. Floating panes are constrained to the viewport.
const KEY="learninglab:panel-layout:v1";
const BREAKPOINT=901, PAD=8;
const main=()=>document.getElementById("main");
const lessonFrame=()=>document.getElementById("lesson-window");
const isLessonFloat=()=>lessonFrame()?.classList.contains("is-floating");
export function lessonScrollMetrics(){
  const m=main();
  return isLessonFloat()?{y:m.scrollTop,total:m.scrollHeight,viewport:m.clientHeight,top:m.getBoundingClientRect().top}:{y:window.scrollY,total:document.documentElement.scrollHeight,viewport:window.innerHeight,top:0};
}
export function scrollLessonTo(y,behavior="auto"){
  if(isLessonFloat())main().scrollTo({top:y,behavior});
  else window.scrollTo({top:y,behavior});
}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function viewport(){
  const top=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top"))||56;
  return {left:PAD,top:top+PAD,right:window.innerWidth-PAD,bottom:window.innerHeight-PAD};
}
export function clampRect(r,b,minW,minH){
  const availableW=Math.max(1,b.right-b.left),availableH=Math.max(1,b.bottom-b.top);
  const w=clamp(Number.isFinite(r.w)?r.w:minW,Math.min(minW,availableW),availableW);
  const h=clamp(Number.isFinite(r.h)?r.h:minH,Math.min(minH,availableH),availableH);
  return {x:clamp(Number.isFinite(r.x)?r.x:b.left,b.left,b.right-w),y:clamp(Number.isFinite(r.y)?r.y:b.top,b.top,b.bottom-h),w,h};
}
export function resizeRect(start,edge,dx,dy,b,minW,minH){
  const r={...start},right=start.x+start.w,bottom=start.y+start.h;
  minW=Math.min(minW,b.right-b.left);minH=Math.min(minH,b.bottom-b.top);
  if(edge.includes("e"))r.w=clamp(start.w+dx,minW,b.right-start.x);
  if(edge.includes("s"))r.h=clamp(start.h+dy,minH,b.bottom-start.y);
  if(edge.includes("w")){r.x=clamp(start.x+dx,b.left,right-minW);r.w=right-r.x;}
  if(edge.includes("n")){r.y=clamp(start.y+dy,b.top,bottom-minH);r.h=bottom-r.y;}
  return clampRect(r,b,minW,minH);
}
let state={lesson:{floating:false,rect:null},python:{floating:false,rect:null}};
try{
  const saved=JSON.parse(localStorage.getItem(KEY)||"null");
  for(const id of Object.keys(state))if(saved?.[id]&&typeof saved[id].floating==="boolean")state[id]={floating:saved[id].floating,rect:saved[id].rect&&typeof saved[id].rect==="object"?saved[id].rect:null};
}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}};
let panels={},lessonActive=false,z=39,gesture=null;
const desktop=()=>window.innerWidth>=BREAKPOINT&&window.innerHeight>=360;
function captureAnchor(){
  const m=main(),metrics=lessonScrollMetrics();
  const top=metrics.top+(isLessonFloat()?48:118);
  const candidates=m.querySelectorAll("article.lesson h2, article.lesson h3, article.lesson p, article.lesson pre, article.lesson table");
  const node=[...candidates].find(n=>{const r=n.getBoundingClientRect();return r.bottom>top&&r.top<top+metrics.viewport;});
  return {node,offset:node?node.getBoundingClientRect().top-top:0,y:metrics.y};
}
function restoreAnchor(anchor){
  if(!anchor)return;
  requestAnimationFrame(()=>{
    if(!lessonActive)return;
    const metrics=lessonScrollMetrics(),top=metrics.top+(isLessonFloat()?48:118);
    if(anchor.node?.isConnected)scrollLessonTo(Math.max(0,metrics.y+anchor.node.getBoundingClientRect().top-top-anchor.offset));
    else scrollLessonTo(anchor.y);
    window.dispatchEvent(new Event("resize"));
  });
}
function defaultRect(p){
  const b=viewport(),r=(p.id==="lesson"?p.bar:p.frame).getBoundingClientRect();
  const w=Math.min(p.id==="lesson"?Math.max(540,Math.min(r.width||900,1020)):Math.max(400,Math.min(r.width||540,700)),b.right-b.left);
  const h=Math.min(p.id==="lesson"?Math.max(380,(b.bottom-b.top)*.84):Math.max(320,(b.bottom-b.top)*.82),b.bottom-b.top);
  return clampRect({x:r.width?r.left+4:(p.id==="lesson"?b.left:b.right-w),y:b.top+4,w,h},b,p.minW,p.minH);
}
function raise(p){
  if(p.frame.classList.contains("is-floating"))p.frame.style.zIndex=String(++z);
}
function apply(p,{preserve=false}={}){
  const on=state[p.id].floating&&desktop()&&(p.id!=="lesson"||lessonActive);
  const was=p.frame.classList.contains("is-floating");
  const anchor=p.id==="lesson"&&preserve&&was!==on?captureAnchor():null;
  p.frame.classList.toggle("is-floating",on);
  if(p.id==="lesson")document.body.classList.toggle("lesson-floated",on);
  else document.body.classList.toggle("editor-floated",on);
  p.btn.textContent=on?"Dock":"Float";
  p.btn.setAttribute("aria-pressed",String(on));
  if(on){
    const rect=clampRect(state[p.id].rect||defaultRect(p),viewport(),p.minW,p.minH);
    state[p.id].rect=rect;
    Object.assign(p.frame.style,{left:rect.x+"px",top:rect.y+"px",width:rect.w+"px",height:rect.h+"px"});
    if(!was)raise(p);
  }else{
    for(const k of ["left","top","width","height","zIndex"])p.frame.style[k]="";
  }
  if(anchor)restoreAnchor(anchor);
}
function floatPanel(p,rect){
  state[p.id].floating=true;state[p.id].rect=rect||state[p.id].rect||defaultRect(p);
  apply(p,{preserve:true});raise(p);
}
function toggle(p){
  if(!desktop())return;
  if(p.frame.classList.contains("is-floating")){
    state[p.id].floating=false;apply(p,{preserve:true});
  }else floatPanel(p);
  save();
}
function begin(e,p,edge,handle){
  if(!desktop()||e.button!==0||gesture)return;
  if(edge!=="move"&&!p.frame.classList.contains("is-floating"))return;
  const floating=p.frame.classList.contains("is-floating");
  const rect=floating?{...state[p.id].rect}:defaultRect(p);
  gesture={pointer:e.pointerId,p,edge,handle,rect,x:e.clientX,y:e.clientY,floating,moved:false};
  handle.setPointerCapture(e.pointerId);
  e.preventDefault();raise(p);
}
function move(e){
  const g=gesture;if(!g||e.pointerId!==g.pointer)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(!g.moved&&Math.abs(dx)+Math.abs(dy)<4)return;
  g.moved=true;
  document.body.classList.add("panel-dragging");
  if(!g.floating){floatPanel(g.p,g.rect);g.floating=true;}
  const b=viewport();
  state[g.p.id].rect=g.edge==="move"?clampRect({...g.rect,x:g.rect.x+dx,y:g.rect.y+dy},b,g.p.minW,g.p.minH):resizeRect(g.rect,g.edge,dx,dy,b,g.p.minW,g.p.minH);
  apply(g.p);
}
function end(e){
  if(!gesture||e.pointerId!==gesture.pointer)return;
  if(gesture.moved)save();
  gesture=null;document.body.classList.remove("panel-dragging");
}
function keyboard(e,p,edge){
  if(edge==="move"&&(e.key==="Enter"||e.key===" ")){e.preventDefault();toggle(p);return;}
  const map={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(!map[e.key]||!desktop())return;
  e.preventDefault();if(!p.frame.classList.contains("is-floating"))floatPanel(p);
  const [x,y]=map[e.key].map(v=>v*(e.shiftKey?32:10));
  const rect=state[p.id].rect,b=viewport();
  state[p.id].rect=edge==="move"?clampRect({...rect,x:rect.x+x,y:rect.y+y},b,p.minW,p.minH):resizeRect(rect,edge,x,y,b,p.minW,p.minH);
  apply(p);raise(p);save();
}
function setup(id,frameId,barId,handleId,btnId,minW,minH){
  const p={id,frame:document.getElementById(frameId),bar:document.getElementById(barId),handle:document.getElementById(handleId),btn:document.getElementById(btnId),minW,minH};
  panels[id]=p;
  p.btn.addEventListener("click",()=>toggle(p));
  p.handle.addEventListener("pointerdown",e=>begin(e,p,"move",p.handle));
  p.handle.addEventListener("lostpointercapture",end);
  p.handle.addEventListener("keydown",e=>keyboard(e,p,"move"));
  p.frame.addEventListener("pointerdown",()=>raise(p));
  for(const edge of ["n","s","e","w","ne","nw","se","sw"]){
    const grip=document.createElement("div");
    grip.className="window-grip grip-"+edge;
    if(edge==="se"){grip.tabIndex=0;grip.setAttribute("role","button");grip.setAttribute("aria-label","Resize window with arrow keys");grip.addEventListener("keydown",e=>keyboard(e,p,edge));}
    else grip.setAttribute("aria-hidden","true");
    grip.addEventListener("pointerdown",e=>begin(e,p,edge,grip));grip.addEventListener("lostpointercapture",end);p.frame.append(grip);
  }
}
function init(){
  setup("lesson","lesson-window","lesson-window-bar","lesson-drag-handle","lesson-window-float",420,260);
  setup("python","py-sidebar","python-window-bar","python-drag-handle","python-window-float",320,300);
  document.getElementById("reset-panel-layout").addEventListener("click",()=>{
    for(const p of Object.values(panels)){state[p.id]={floating:false,rect:null};apply(p,{preserve:true});}
    document.documentElement.style.setProperty("--editor-width","440px");
    try{localStorage.removeItem("btcprep:editor-width");}catch{}
    save();
  });
  window.addEventListener("pointermove",move);
  window.addEventListener("pointerup",end);
  window.addEventListener("pointercancel",end);
  window.addEventListener("resize",()=>{for(const p of Object.values(panels))apply(p);});
  apply(panels.python);
}
function setLessonActive(active){
  if(!panels.lesson)return;
  lessonActive=Boolean(active);document.body.classList.toggle("lesson-window-active",lessonActive);
  panels.lesson.bar.hidden=!lessonActive;
  apply(panels.lesson);
}
export const panelWindows={init,setLessonActive};
