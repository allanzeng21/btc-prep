// Browser-local learning workspaces. No course notes or attachments leave the device.
const KEY = "learninglab:workspaces:v1";
const templates = [
  ["data-c8","DATA C8","Foundations of Data Science","Data analysis, computational thinking"],
  ["math-54","MATH 54","Linear Algebra and Differential Equations","Mathematics"],
  ["econ-101a","ECON 101A","Microeconomic Theory (Quantitative)","Economics"],
  ["cdss-60","CDSS 60","Anthropology, Data and Technology","Data and society"],
  ["green-book","Green Book","Probability & interview practice","Deferred until you are ready"]
];
const id = () => globalThis.crypto?.randomUUID?.() || String(Date.now()) + Math.random().toString(36).slice(2);
const fresh = (slug,code,title,description) => ({id:slug,code,title,description,topics:[],notes:"",sources:[]});
function initial(){return {courses:templates.map(t=>fresh(...t))};}
let state;
let storageError = "";
function read(){
  if(state) return state;
  try { const raw = localStorage.getItem(KEY); state = raw ? JSON.parse(raw) : initial();
    if(!Array.isArray(state.courses)) throw Error("Invalid workspace data");
  } catch(e) { storageError="Could not read saved workspaces. Changes may not persist."; state=initial(); }
  return state;
}
function save(){
  try {localStorage.setItem(KEY,JSON.stringify(read()));storageError="";return true;}
  catch(e){storageError="Could not save changes in this browser. Export your workspace before leaving.";return false;}
}
const el = (tag, attrs={}, ...children) => {
  const x=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)){if(k==="class")x.className=v;else if(k==="text")x.textContent=v;else x.setAttribute(k,v);}
  for(const c of children) if(c!=null)x.append(c);
  return x;
};
const link=(href,text,cls="btn")=>el("a",{href,text,class:cls});
const button=(text,action,cls="btn")=>{const b=el("button",{type:"button",class:cls,text});b.addEventListener("click",action);return b;};
const field=(label,input)=>el("label",{class:"ll-field"},el("span",{text:label}),input);
const panel=(title,...children)=>el("section",{class:"ll-panel"},el("h2",{text:title}),...children);
const courseURL=c=>"#/course/"+encodeURIComponent(c.id);
const providerLinks={ChatGPT:"https://chatgpt.com/",Claude:"https://claude.ai/",Gemini:"https://gemini.google.com/"};
const modes={
  "Teach me":"Explain the intuition, then the exact steps with one worked example. Ask one teach-back question before moving on.",
  "Socratic tutor":"Give only the next useful hint. Ask me to justify each step; do not reveal the final answer until requested.",
  "Practice quiz":"Give one question at a time, adjust difficulty from my answers, and track the concepts I miss.",
  "Check my work":"Identify the exact step where my reasoning went wrong, explain the underlying concept, and give one similar exercise.",
  "Exam review":"Create a focused review from the provided material, prioritize gaps, and quiz me rather than just summarizing.",
  "Study notes":"Organize the provided material into concise notes, concepts, examples and active-recall questions."
};
function brief(c,mode,topic,question,attempt,includeNotes){
  return ["Act as my learning tutor for "+c.code+" — "+c.title+".",modes[mode]||modes["Teach me"],
    "Topic: "+(topic.trim()||"Ask me which topic to start with."),"Question / goal: "+(question.trim()||"Help me identify what I need to learn."),
    attempt.trim()?"My attempt / what confuses me:\n"+attempt.trim():"",
    includeNotes&&c.notes.trim()?"My course notes:\n"+c.notes:"",
    c.sources.length?"Local source files (I will attach relevant files separately; you do not have access to them yet): "+c.sources.map(s=>s.name).join(", "):"",
    "Use the supplied material when available; do not invent course policies, assignments, or syllabus details. Be clear about uncertainty."].filter(Boolean).join("\n\n");
}
function exportState(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(read(),null,2)],{type:"application/json"}));
  const a=el("a",{href:url,download:"learning-lab-workspaces.json"});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function dbOpen(){return new Promise((resolve,reject)=>{
  const r=indexedDB.open("learninglab-local-files",1);
  r.onupgradeneeded=()=>r.result.createObjectStore("files");r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
});}
async function fileOp(mode,op){
  const db=await dbOpen();
  try {return await new Promise((resolve,reject)=>{
    const tx=db.transaction("files",mode);const request=op(tx.objectStore("files"));
    tx.oncomplete=()=>resolve(request.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });} finally{db.close();}
}
async function copy(value,input,status){
  try{await navigator.clipboard.writeText(value);status.textContent="Copied. Paste into your chosen tutor.";}
  catch{input.focus();input.select();status.textContent="Select and copy the brief manually.";}
}
export function renderLearningNav(nav){
  nav.append(el("li",{class:"phase"},el("span",{class:"phase-name",text:"WORKSPACES"})));
  const item=(href,code,title)=>el("li",{},el("a",{href},el("span",{class:"n",text:code}),el("span",{class:"t",text:title})));
  nav.append(item("#/","Home","Learning center"),item("#/quant","PY","Quant Lab"));
  for(const c of read().courses)nav.append(item(courseURL(c),c.code,c.title));
}
export function renderLearningHome(main,quant){
  const status=el("p",{class:"muted",role:"status",text:storageError});
  const grid=el("div",{class:"ll-grid"});
  function draw(){
    grid.replaceChildren(el("a",{class:"ll-card ll-quant",href:"#/quant"},el("span",{class:"ll-code",text:"SELF-PACED"}),el("h2",{text:"Quant Lab"}),el("p",{text:"Python, NumPy, pandas, trading systems and simulated strategies"}),el("span",{class:"ll-count",text:quant.done+" / "+quant.total+" active lessons complete"})));
    for(const c of read().courses){
      const done=c.topics.filter(t=>t.done).length;
      grid.append(el("a",{class:"ll-card",href:courseURL(c)},el("span",{class:"ll-code",text:c.code}),el("h2",{text:c.title}),el("p",{text:c.description}),el("span",{class:"ll-count",text:c.id==="green-book"?"On hold · add a PDF later":c.topics.length?done+" / "+c.topics.length+" topics complete":"Set up topics, sources and tutoring"})));
    }
  }
  draw();
  const code=el("input",{placeholder:"Course code",maxlength:"24",required:""});
  const title=el("input",{placeholder:"Course title",maxlength:"100",required:""});
  const add=el("form",{class:"ll-inline"},field("Course code",code),field("Course title",title),el("button",{class:"btn primary",type:"submit",text:"Add course"}));
  add.addEventListener("submit",e=>{e.preventDefault();if(!code.value.trim()||!title.value.trim())return;read().courses.push(fresh(id(),code.value.trim(),title.value.trim(),"Custom workspace"));status.textContent=save()?"Course added.":storageError;add.reset();draw();renderLearningNavRefresh();});
  main.replaceChildren(el("div",{class:"ll-page ll-dashboard"},
    el("header",{class:"ll-hero"},el("span",{class:"ll-code",text:"PERSONAL LEARNING CENTER"}),el("h1",{text:"Learning Lab"}),el("p",{text:"Your classes, independent learning and AI tutoring in one place. Work at your pace."}),
      el("div",{class:"ll-actions"},link(quant.next||"#/quant",quant.next?"Resume Quant Lab →":"Open Quant Lab","btn primary"),button("Export workspace notes",exportState))),
    el("div",{class:"ll-section-head"},el("h2",{text:"Your learning workspaces"}),el("span",{class:"muted",text:"Spring 2027 starter templates · syllabi pending"})),grid,
    panel("Add a workspace",add,status),el("p",{class:"ll-disclaimer",text:"Notes, topics and attached files are stored in this browser, not in GitHub. Export notes for backup; files are not included in the export. No automatic bCourses or AI account sync yet."})));
}
function renderLearningNavRefresh(){const nav=document.getElementById("lesson-nav");if(nav){nav.replaceChildren();renderLearningNav(nav);}}
export function renderCourse(main,slug){
  const c=read().courses.find(x=>x.id===slug);
  if(!c){main.replaceChildren(el("p",{text:"Workspace not found."}),link("#/","Back to Learning Lab"));return;}
  const status=el("p",{class:"muted",role:"status",text:storageError});
  const persist=()=>{status.textContent=save()?"Saved on this device.":storageError;};
  const topics=el("ul",{class:"ll-list"});
  const topicInput=el("input",{placeholder:"e.g. matrix eigenvalues",required:"",maxlength:"180"});
  const topicForm=el("form",{class:"ll-inline"},field("New topic or task",topicInput),el("button",{type:"submit",class:"btn primary",text:"Add"}));
  const currentTopic=el("input",{placeholder:"Choose a topic or enter one"});
  function drawTopics(){
    topics.replaceChildren();
    if(!c.topics.length)topics.append(el("li",{class:"muted",text:"No topics yet. Add one from your syllabus or notes."}));
    for(const t of c.topics){
      const box=el("input",{type:"checkbox","aria-label":"Complete "+t.title});box.checked=t.done;
      box.addEventListener("change",()=>{t.done=box.checked;persist();drawTopics();});
      topics.append(el("li",{class:"ll-task"},box,el("span",{class:t.done?"ll-done":"",text:t.title}),button("Study",()=>{currentTopic.value=t.title;currentTopic.focus();},"btn ghost"),button("Remove",()=>{c.topics=c.topics.filter(x=>x.id!==t.id);persist();drawTopics();},"btn ghost")));
    }
  }
  topicForm.addEventListener("submit",e=>{e.preventDefault();if(!topicInput.value.trim())return;c.topics.push({id:id(),title:topicInput.value.trim(),done:false});topicForm.reset();persist();drawTopics();});
  drawTopics();
  const notes=el("textarea",{rows:"8",placeholder:"Paste notes, formulas, mistakes or assignment requirements."});notes.value=c.notes;
  notes.addEventListener("input",()=>{c.notes=notes.value;persist();});
  const sources=el("ul",{class:"ll-list"});
  const fileInput=el("input",{type:"file",accept:".pdf,.txt,.md,.csv,.ipynb",multiple:""});
  const fileStatus=el("p",{class:"muted",role:"status"});
  function drawSources(){
    sources.replaceChildren();
    if(!c.sources.length)sources.append(el("li",{class:"muted",text:"No source files attached yet."}));
    for(const s of c.sources)sources.append(el("li",{class:"ll-task"},el("span",{text:s.name}),button("Download",async()=>{
      try{const blob=await fileOp("readonly",store=>store.get(s.id));if(!blob)throw Error("File unavailable on this device");
        const url=URL.createObjectURL(blob);const a=el("a",{href:url,download:s.name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      }catch(e){fileStatus.textContent="Could not open source: "+e.message;}
    },"btn ghost"),button("Remove",async()=>{try{await fileOp("readwrite",store=>store.delete(s.id));c.sources=c.sources.filter(x=>x.id!==s.id);persist();drawSources();}catch(e){fileStatus.textContent="Could not remove file: "+e.message;}},"btn ghost")));
  }
  drawSources();
  fileInput.addEventListener("change",async()=>{
    const files=[...fileInput.files];fileInput.disabled=true;
    for(const file of files){
      if(file.size>50*1024*1024){fileStatus.textContent="File exceeds 50 MB: "+file.name;continue;}
      const fileId=id();try{await fileOp("readwrite",store=>store.put(file,fileId));c.sources.push({id:fileId,name:file.name,size:file.size});persist();fileStatus.textContent="Attached locally: "+file.name;}catch(e){fileStatus.textContent="Unable to save "+file.name+": "+e.message;}
    }
    fileInput.value="";fileInput.disabled=false;drawSources();
  });
  const mode=el("select",{},...Object.keys(modes).map(x=>el("option",{value:x,text:x})));
  const provider=el("select",{},...Object.keys(providerLinks).map(x=>el("option",{value:x,text:x})));
  const question=el("textarea",{rows:"3",placeholder:"What do you want to understand or accomplish?"});
  const attempt=el("textarea",{rows:"3",placeholder:"Paste your work and point out the step where you got stuck."});
  const include=el("input",{type:"checkbox"});const output=el("textarea",{rows:"10",readonly:"",placeholder:"Generate your brief here."});
  const tutorStatus=el("p",{class:"muted",role:"status"});
  const generate=()=>{output.value=brief(c,mode.value,currentTopic.value,question.value,attempt.value,include.checked);tutorStatus.textContent="Brief ready. Review it before sharing."};
  const agent=panel("AI study session",el("p",{class:"muted",text:"Create a tutoring brief, copy it, then open the provider you prefer. Attach relevant source PDFs yourself; the tutor cannot see local files automatically."}),
    el("div",{class:"ll-inline"},field("Tutoring mode",mode),field("AI tutor",provider)),field("Topic",currentTopic),field("Question or goal",question),field("Your attempt",attempt),
    el("label",{class:"ll-check"},include,"Include saved course notes in the brief"),el("div",{class:"ll-actions"},button("Generate study brief",generate,"btn primary"),button("Copy brief",()=>{generate();copy(output.value,output,tutorStatus);}),button("Open selected tutor ↗",()=>window.open(providerLinks[provider.value],"_blank","noopener,noreferrer"))),field("Generated brief",output),tutorStatus);
  main.replaceChildren(el("div",{class:"ll-page ll-course"},el("div",{class:"ll-back"},link("#/","← All workspaces","btn ghost")),
    el("header",{class:"ll-hero"},el("span",{class:"ll-code",text:c.code}),el("h1",{text:c.title}),el("p",{text:c.id==="green-book"?"Deferred workspace. No probability practice is assigned. Attach your Green Book PDF when you want to begin.":"Build your own course sequence around actual lecture materials and assignments."})),
    status,el("div",{class:"ll-course-grid"},el("div",{class:"ll-workspace-stack"},panel("Study queue",topicForm,topics),panel("Source materials",el("p",{class:"muted",text:"PDFs, notes and notebooks stay on this device (up to 50 MB per file). No automatic extraction yet."}),field("Attach source files",fileInput),fileStatus,sources),panel("Course notes",field("Saved notes",notes))),agent)));
}
