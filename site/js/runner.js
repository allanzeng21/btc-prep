// Owns the Pyodide worker. Recover lazily after timeouts, crashes or failed startup.
export const TIMEOUT_MS = 5000;
const INIT_TIMEOUT_MS=60000, PACKAGE_TIMEOUT_MS=90000;
const workerUrl = new URL("./py-worker.js", import.meta.url);
const checkerUrl = new URL("../py/checker.py", import.meta.url).href;
let worker=null,ready=null,nextId=1,queue=Promise.resolve();
const pending=new Map(),statusListeners=new Set();
export function onStatus(fn){statusListeners.add(fn);}
function status(state,text){statusListeners.forEach(fn=>fn(state,text));}
function stop(error){
  const w=worker;worker=null;ready=null;
  if(w)w.terminate();
  pending.forEach(p=>p.reject(error));pending.clear();
}
function send(msg){
  const id=nextId++;
  return new Promise((resolve,reject)=>{
    pending.set(id,{resolve,reject});
    try{worker.postMessage({...msg,id});}
    catch(err){pending.delete(id);reject(err);}
  });
}
async function deadline(promise,ms,error){
  let timer;
  try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(error),ms);})]);}
  finally{clearTimeout(timer);}
}
function start(){
  status("loading","Loading Python… (first time takes a few seconds)");
  let current;
  try{current=new Worker(workerUrl);}
  catch(err){status("error","Python failed to start: "+err.message);return Promise.reject(err);}
  worker=current;
  current.onmessage=e=>{
    if(worker!==current)return;
    const p=pending.get(e.data.id);if(!p)return;
    pending.delete(e.data.id);
    e.data.ok?p.resolve(e.data.result):p.reject(new Error(e.data.error));
  };
  current.onerror=e=>{
    if(worker!==current)return;
    const error=new Error(e.message||"Python worker crashed");
    stop(error);status("error",error.message+"; retry Run or Check.");
  };
  ready=deadline(send({type:"init",checkerUrl}),INIT_TIMEOUT_MS,new Error("Python startup timed out")).then(
    ()=>status("ready","Python ready"),
    err=>{if(worker===current){stop(err);status("error","Python failed to load: "+err.message+"; retry Run or Check.");}throw err;}
  );
  ready.catch(()=>{}); // callers can still await the original rejection
  return ready;
}
export function warmUp(){
  const p=worker?ready:start();p.catch(()=>{});return p;
}
async function job(type,payload){
  await warmUp();
  if(payload.packages?.length){
    status("loading","Loading "+payload.packages.join(", ")+"…");
    try{await deadline(send({type:"packages",packages:payload.packages}),PACKAGE_TIMEOUT_MS,new Error("Package loading timed out"));}
    catch(err){stop(err);status("error","Package loading failed: "+err.message+"; retry Run or Check.");throw err;}
    status("ready","Python ready");
  }
  const timeout=new Error("Python execution timed out");
  try{return await deadline(send({type,...payload}),TIMEOUT_MS,timeout);}
  catch(err){
    if(err===timeout){stop(err);status("idle","Python stopped; next run restarts it.");return {timedOut:true};}
    throw err;
  }
}
function enqueue(type,payload){
  const p=queue.then(()=>job(type,payload));queue=p.catch(()=>{});return p;
}
export const runPython=(code,opts={})=>enqueue("run",{code,files:opts.files,packages:opts.packages});
export const checkPython=(code,tests,opts={})=>enqueue("check",{code,tests,files:opts.files,packages:opts.packages});
