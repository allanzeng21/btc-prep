import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {spawnSync} from "node:child_process";
const root=new URL("../site/js/",import.meta.url);
const read=name=>readFileSync(new URL(name,root),"utf8");
const source=name=>read(name).replace(/^import .*;$/gm,"").replace(/^export /gm,"").replaceAll("import.meta.url",JSON.stringify(new URL(name,root).href));
for(const file of readdirSync(root).filter(s=>s.endsWith(".js"))){
  const check=spawnSync(process.execPath,["--input-type=module","--check"],{input:read(file),encoding:"utf8"});
  assert.equal(check.status,0,file+": "+check.stderr);
}
const stored={};const storage={getItem:k=>stored[k]??null,setItem:(k,v)=>stored[k]=v};
const progressFactory=new Function("localStorage",source("progress.js")+"\nreturn {progress,today};");
const {progress,today}=progressFactory(storage);
progress.setCode("draft","latest");
assert.equal(progress.getCode("draft"),"latest");
assert.equal(JSON.parse(progress.exportJson()).code.draft,"latest");
progress.setCode("draft","old delayed write");
progress.importJson(JSON.stringify({version:1,passed:{},completed:{},code:{draft:"imported"}}));
await new Promise(r=>setTimeout(r,450));
assert.equal(progress.getCode("draft"),"imported");
progress.setCode("draft","page exit");progress.flushCode();
assert.equal(progressFactory(storage).progress.getCode("draft"),"page exit");
progress.recordRecall("focus:a","again");
assert.equal(progress.recallOf("focus:a").due,today());
progress.recordRecall("focus:a","good");progress.recordRecall("focus:a","good");
assert.equal(progress.recallOf("focus:a").level,0);
progress.recordCoding("b",{passed:false,category:"indexing",firstCheck:true,hintUsed:false});
const {selectPractice}=new Function("progress",source("coding-coach.js")+"\nreturn {selectPractice};")(progress);
assert.deepEqual(selectPractice([{key:"04",problems:[{id:"a"},{id:"b"},{id:"c"}]},{key:"17",problems:[{id:"d"}]}],["04"]).map(x=>x.p.id),["b","a","c"]);
const {diagnose,tutorBrief}=new Function(source("debug-coach.js")+"\nreturn {diagnose,tutorBrief};")();
for(const [error,expected] of [["SyntaxError: invalid syntax","syntax"],["NameError: name is not defined","names"],["AttributeError: has no attribute","methods"],["IndexError: out of range","indexing"],["KeyError: x","dictionary"],["TypeError: object has no len()","types"]])assert.equal(diagnose({error}).key,expected);
assert.equal(diagnose({results:[{passed:false,actual:"None"}]}).key,"return");
assert.equal(diagnose({timedOut:true}).key,"timeout");
assert.ok(!tutorBrief({title:"x",hide_expected:true},"code",{results:[{passed:false,actual:"0",expected:"SECRET"}]}).includes("SECRET"));
const exported=progress.exportJson();progress.setCode("draft","stray");progress.resetAll();
await new Promise(r=>setTimeout(r,450));
assert.equal(progress.getCode("draft"),undefined);
assert.equal(progress.codingOf("b"),null);
progress.importJson(exported);assert.equal(progress.codingOf("b").lastCategory,"indexing");

let startupFailures=1,packageFailures=1,instances=0;
class WorkerMock {
  constructor(){instances++;this.terminated=false;}
  terminate(){this.terminated=true;}
  postMessage(msg){
    if(msg.type==="run"&&msg.code==="hang")return;
    queueMicrotask(()=>{
      if(this.terminated)return;
      if(msg.type==="init"&&startupFailures-->0){this.onmessage({data:{id:msg.id,ok:false,error:"init failed"}});return;}
      if(msg.type==="packages"&&packageFailures-->0){this.onmessage({data:{id:msg.id,ok:false,error:"package failed"}});return;}
      this.onmessage({data:{id:msg.id,ok:true,result:{stdout:"ok"}}});
    });
  }
}
const timers=(fn,ms)=>setTimeout(fn,ms===5000?10:ms);
const {runPython}=new Function("Worker","setTimeout","clearTimeout",source("runner.js")+"\nreturn {runPython};")(WorkerMock,timers,clearTimeout);
await assert.rejects(runPython("x"),/init failed/);
assert.equal((await runPython("x")).stdout,"ok");
await assert.rejects(runPython("x",{packages:["numpy"]}),/package failed/);
assert.equal((await runPython("x",{packages:["numpy"]})).stdout,"ok");
assert.deepEqual(await runPython("hang"),{timedOut:true});
assert.equal((await runPython("x")).stdout,"ok");
assert.equal(instances,4);
console.log("Verified module syntax, draft persistence/import/reset, recall and retry selection, tutoring privacy, and Python startup/package/timeout recovery.");
