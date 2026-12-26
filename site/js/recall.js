// Self-rated recall: prompts are shown before tools or syntax, all progress stays local.
import { progress, today } from "./progress.js";
import { referenceEntries } from "./reference.js";

const CUSTOM = [
  {
    "id": "focus:slices",
    "lesson": "04",
    "topic": "Python fluency",
    "prompt": "Given x = [10, 20, 30, 40], predict x[:-1], x[1:] and len(x).",
    "answer": "[10, 20, 30]; [20, 30, 40]; 4. The stop is exclusive; len counts elements."
  },
  {
    "id": "focus:adjacent-range",
    "lesson": "04a",
    "topic": "Python fluency",
    "prompt": "Write a loop header for each adjacent pair in x, using range and indexing (not zip).",
    "answer": "for i in range(1, len(x)):\n    previous, current = x[i-1], x[i]"
  },
  {
    "id": "focus:zip-enumerate",
    "lesson": "04a",
    "topic": "Python fluency",
    "prompt": "Which tool pairs yesterday and today? Which gives each item's index and value?",
    "answer": "zip(x[:-1], x[1:]); enumerate(x). Both can be unpacked in a for loop."
  },
  {
    "id": "focus:aggregates",
    "lesson": "04c",
    "topic": "Python fluency",
    "prompt": "Given pnls = [8, -2, 4, 0], choose expressions for total, mean, minimum, maximum and count.",
    "answer": "sum(pnls); sum(pnls)/len(pnls); min(pnls); max(pnls); len(pnls)."
  },
  {
    "id": "focus:count-wins",
    "lesson": "04c",
    "topic": "Python fluency",
    "prompt": "Count strictly positive P&Ls without building a new list. What is the win rate for [8, -2, 4, 0]?",
    "answer": "wins = 0\nfor pnl in pnls:\n    if pnl > 0:\n        wins += 1\nwin_rate = wins / len(pnls)  # 0.5"
  },
  {
    "id": "focus:dict-literal",
    "lesson": "05",
    "topic": "Python fluency",
    "prompt": "Create a dictionary with symbol ABC and profit 12. Then update its value to 15.",
    "answer": "pnl = {'ABC': 12}\npnl['ABC'] = 15  # colon in a literal; equals for assignment; comma between entries."
  },
  {
    "id": "focus:dict-items",
    "lesson": "05",
    "topic": "Python fluency",
    "prompt": "How do you loop through the keys and values of a dictionary together?",
    "answer": "for symbol, profit in portfolio.items():\n    print(symbol, profit)"
  },
  {
    "id": "focus:nested-lookup",
    "lesson": "05a",
    "topic": "Python fluency",
    "prompt": "rows = [{'symbol': 'ABC', 'pnl': 12}]. How do you access 12?",
    "answer": "rows[0]['pnl']  # list index, then dictionary key"
  },
  {
    "id": "focus:dict-aggregate",
    "lesson": "05b",
    "topic": "Python fluency",
    "prompt": "For repeated (symbol, pnl) tuples, write the one line that accumulates profit in totals.",
    "answer": "totals[symbol] = totals.get(symbol, 0) + pnl  # group by symbol, add the value."
  },
  {
    "id": "focus:len-type",
    "lesson": "04b",
    "topic": "Python fluency",
    "prompt": "Why does len(pnl) fail inside for pnl in pnls when pnls is a list of integers?",
    "answer": "pnl is one integer, not the list. len(pnls) counts the full list. Read the last traceback line."
  },
  {
    "id": "focus:return-placement",
    "lesson": "06a",
    "topic": "Python fluency",
    "prompt": "Where does return belong when collecting all results into a list?",
    "answer": "Initialize the list before the loop, append inside the loop, and return after the loop. Returning inside stops at the first iteration."
  }
];
const REFERENCES = referenceEntries.map(e=>({
  id:"fn:"+e.name, lesson:e.lesson, topic:e.topic, prompt:e.recall,
  answer:e.name+" — "+e.when+"\n\n"+e.code+"\n\nExpected output:\n"+e.output+"\n\nWatch out: "+e.pitfall
}));
const CARDS=[...CUSTOM,...REFERENCES];
const FOUNDATION=new Set(["01","02","03","04","04a","04b","04c","05","05a","05b","06","06a"]);
const INTERVIEW_SIZE=5;
export function recallPool(scope="focus",nextKey=null){
  if(scope==="all")return CARDS;
  if(scope==="python")return CARDS.filter(c=>FOUNDATION.has(c.lesson));
  if(scope==="numpy")return REFERENCES.filter(c=>c.topic==="NumPy");
  if(scope==="pandas")return REFERENCES.filter(c=>c.topic==="pandas");
  return [...CUSTOM,...REFERENCES.filter(c=>progress.isCompleted(c.lesson)||c.lesson===nextKey)];
}
export function recallStats(scope="focus",nextKey=null){
  const pool=recallPool(scope,nextKey), now=today();
  const attempted=pool.filter(c=>progress.recallOf(c.id));
  return {total:pool.length,seen:attempted.length,due:pool.filter(c=>{const r=progress.recallOf(c.id);return r&&r.due<=now;}).length,
    fresh:pool.length-attempted.length,secure:attempted.filter(c=>progress.recallOf(c.id).level>=2).length};
}
export function recallQueue(scope="focus",nextKey=null,{includeFuture=false,limit=INTERVIEW_SIZE}={}){
  const now=today();
  const score=c=>{const r=progress.recallOf(c.id);return !r?1:r.due<=now?0:2};
  return recallPool(scope,nextKey).filter(c=>includeFuture||score(c)<2)
    .sort((a,b)=>score(a)-score(b)||(progress.recallOf(a.id)?.due||"").localeCompare(progress.recallOf(b.id)?.due||""))
    .slice(0,limit);
}
function node(tag,attrs={},...kids){
  const e=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)){
    if(k==="text")e.textContent=v;else if(k==="class")e.className=v;else e.setAttribute(k,v);
  }
  for(const k of kids)if(k!=null)e.append(k);
  return e;
}
function button(label,fn,style="btn"){
  const b=node("button",{type:"button",class:style,text:label});
  b.addEventListener("click",fn);return b;
}
export function renderRecall(main,nextKey=null){
  let scope="focus";
  const stage=node("div",{class:"tile",style:"display:block;padding:20px; min-width:0"});
  const metrics=node("p",{class:"muted","aria-live":"polite"});
  const mode=node("select",{class:"ref-input","aria-label":"Recall card topic"},
    ...[["focus","Recommended for current lesson"],["python","Python foundations"],["numpy","NumPy"],["pandas","pandas"],["all","All function cards"]].map(([value,text])=>node("option",{value,text})));
  function stats(){
    const s=recallStats(scope,nextKey);
    metrics.textContent=s.due+" ready to revisit · "+s.fresh+" new · "+s.secure+" recalled across spaced sessions";
  }
  function menu(){
    stats();
    const s=recallStats(scope,nextKey);
    stage.replaceChildren(node("h2",{text:"Recall practice"}),node("p",{text:"Write or say the answer before revealing the example. Grade yourself honestly; this is not an automated coding assessment."}),
      button(s.due+s.fresh?"Start 5-card session":"Review 5 cards",()=>session(s.due+s.fresh===0),"btn primary"),
      node("p",{class:"muted",text:"Missed cards return in the next session. Partial recall returns tomorrow. Confident recall increases the interval."}));
  }
  function session(includeFuture){
    const queue=recallQueue(scope,nextKey,{includeFuture});let i=0;const totals={again:0,partial:0,good:0};
    function show(){
      stats();
      if(i>=queue.length){
        stage.replaceChildren(node("h2",{text:"Session complete"}),node("p",{text:totals.good+" recalled · "+totals.partial+" partial · "+totals.again+" to retry"}),
          button("Start another session",menu,"btn primary"),node("p",{},node("a",{href:"#/quant",text:"Return to Quant Lab"})));
        return;
      }
      const card=queue[i];
      const answer=node("textarea",{class:"ref-input",rows:"4",style:"display:block;width:100%;box-sizing:border-box;font-family:monospace;resize:vertical",placeholder:"Sketch your answer or code here (optional)","aria-label":"Your answer"});
      const feedback=node("div",{style:"margin-top:12px"});
      let revealed=false,graded=false;
      const reveal=button("Reveal answer",()=>{
        if(revealed)return;revealed=true;reveal.disabled=true;
        feedback.replaceChildren(node("pre",{style:"white-space:pre-wrap;overflow-wrap:anywhere",text:card.answer}),node("p",{class:"muted",text:"How well did you recall it before revealing?"}),
          node("div",{class:"bar",style:"flex-wrap:wrap"},...[
            ["again","Couldn't recall"],["partial","Partly recalled"],["good","Recalled without help"]
          ].map(([rating,label])=>button(label,()=>{
            if(graded)return;graded=true;progress.recordRecall(card.id,rating);totals[rating]++;i++;show();
          },rating==="good"?"btn primary":"btn"))),
          node("p",{},node("a",{href:"#/lesson/"+card.lesson,target:"_blank",rel:"noopener",text:"Open related lesson in new tab"})));
      },"btn primary");
      stage.replaceChildren(node("p",{class:"muted",text:(i+1)+" / "+queue.length+" · "+card.topic}),node("h2",{text:card.prompt}),answer,
        node("div",{class:"bar"},reveal,button("End session",menu,"btn ghost")),feedback);
    }
    if(!queue.length){menu();return;}show();
  }
  mode.addEventListener("change",()=>{scope=mode.value;menu();});
  main.replaceChildren(node("section",{class:"lesson reference-page"},node("h1",{text:"Active recall"}),node("p",{text:"Retrieve Python, NumPy and pandas syntax from memory. Revisit weak skills before relying on the function library."}),
    node("div",{class:"reference-controls"},mode,node("a",{class:"btn ghost",href:"#/reference",text:"Function library"})),metrics,stage));
  menu();
}
