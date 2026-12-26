import { progress } from "./progress.js";
import { loadCatalog } from "./catalog.js";
import { problemCard } from "./lesson.js";
const BRIDGE=[
  {
    "id": "bridge-np-diffs",
    "title": "NumPy · consecutive differences",
    "section": "practice",
    "packages": [
      "numpy"
    ],
    "spec": "Compare with Python: `[b-a for a,b in zip(prices[:-1], prices[1:])]`. Write `array_changes(prices)` using a NumPy array and slicing (no Python loop). Return a Python list; zero or one price gives `[]`.",
    "starter": "import numpy as np\n\ndef array_changes(prices):\n    ...\n",
    "hint": "Convert to np.array, subtract the two shifted slices, then use .tolist().",
    "tests": [
      {
        "call": "array_changes([100,105,102,110])",
        "expected": "[5,-3,8]"
      },
      {
        "call": "array_changes([8])",
        "expected": "[]"
      },
      {
        "call": "array_changes([])",
        "expected": "[]"
      }
    ]
  },
  {
    "id": "bridge-np-mask",
    "title": "NumPy · positive P&L mask",
    "section": "practice",
    "packages": [
      "numpy"
    ],
    "spec": "Python filtering: `[x for x in pnls if x > 0]`. Write `positive_pnls(pnls)` using a Boolean mask on a NumPy array. Return the profitable values as a list; exclude zero.",
    "starter": "import numpy as np\n\ndef positive_pnls(pnls):\n    ...\n",
    "hint": "A comparison on an array yields an array of True/False values. Index with that mask.",
    "tests": [
      {
        "call": "positive_pnls([120,-50,200,0,90])",
        "expected": "[120,200,90]"
      },
      {
        "call": "positive_pnls([-1,0])",
        "expected": "[]"
      },
      {
        "call": "positive_pnls([])",
        "expected": "[]"
      }
    ]
  },
  {
    "id": "bridge-pd-group",
    "title": "pandas · aggregate by symbol",
    "section": "practice",
    "packages": [
      "pandas"
    ],
    "spec": "Python grouping uses `totals[symbol] = totals.get(symbol, 0) + profit`. Write `pnl_by_symbol(trades)` where trades is a list of `(symbol, pnl)` tuples. Build a DataFrame, group by symbol, sum P&L, and return a dictionary.",
    "starter": "import pandas as pd\n\ndef pnl_by_symbol(trades):\n    ...\n",
    "hint": "Use pd.DataFrame(trades, columns=['symbol', 'pnl']), groupby, sum and to_dict.",
    "tests": [
      {
        "call": "pnl_by_symbol([('A',100),('B',-50),('A',200),('B',150)])",
        "expected": "{'A':300,'B':100}"
      },
      {
        "call": "pnl_by_symbol([('Z',-5)])",
        "expected": "{'Z':-5}"
      },
      {
        "call": "pnl_by_symbol([])",
        "expected": "{}"
      }
    ]
  },
  {
    "id": "bridge-pd-returns",
    "title": "pandas · adjacent returns",
    "section": "practice",
    "packages": [
      "pandas"
    ],
    "spec": "Python: `(today-yesterday)/yesterday` for adjacent prices. Write `series_returns(prices)` with a pandas Series and `pct_change`. Return the nonmissing returns as a Python list. Inputs are strictly positive finite prices; an empty or one-value list returns `[]`.",
    "starter": "import pandas as pd\n\ndef series_returns(prices):\n    ...\n",
    "hint": "Use pd.Series(prices, dtype=float), pct_change(), dropna() and tolist().",
    "tests": [
      {
        "call": "series_returns([100,110,99])",
        "expected": "[0.1,-0.1]"
      },
      {
        "call": "series_returns([5])",
        "expected": "[]"
      },
      {
        "call": "series_returns([])",
        "expected": "[]"
      }
    ]
  }
];
export function selectPractice(rows,reached,limit=3){
  const allowed=new Set(reached);
  const all=rows.filter(r=>allowed.has(r.key)).flatMap(r=>r.problems.filter(p=>(p.section||"practice")==="practice").map(p=>({p,key:r.key,lesson:r.lesson,stat:progress.codingOf(p.id)})));
  const rank=x=>x.stat&&!x.stat.lastPassed?0:!progress.isPassed(x.p.id)?1:2;
  return all.sort((a,b)=>rank(a)-rank(b)||(b.stat?.failures||0)-(a.stat?.failures||0)).slice(0,limit);
}
function h(tag,attrs={},...kids){
  const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){
    if(k==="text")e.textContent=v;else if(k==="class")e.className=v;else e.setAttribute(k,v);
  }for(const k of kids)if(k!=null)e.append(k);return e;
}
function btn(text,fn,cls="btn"){const b=h("button",{type:"button",text,class:cls});b.addEventListener("click",fn);return b;}
export async function renderCodingCoach(main,base,index,reached){
  const stage=h("div",{}), status=h("p",{class:"muted","aria-live":"polite"}), wrapper=h("section",{class:"lesson reference-page"},h("h1",{text:"Coding coach"}),h("p",{text:"Practice real Python problems based on failed checks, then transfer familiar logic into NumPy and pandas."}),status,stage);
  main.replaceChildren(wrapper);
  const catalog=await loadCatalog(base,index);
  function menu(){
    const attempted=catalog.rows.filter(r=>reached.includes(r.key)).flatMap(r=>r.problems).filter(p=>progress.codingOf(p.id));
    const misses=attempted.filter(p=>!progress.codingOf(p.id).lastPassed).length;
    status.textContent=attempted.length+" lesson exercises checked · "+misses+" last checked with errors";
    const queue=selectPractice(catalog.rows,reached);
    stage.replaceChildren(h("div",{class:"tile",style:"display:block;padding:18px"},h("h2",{text:"Adaptive practice"}),h("p",{text:"Failed checks first, then unfinished exercises and review. Fresh starter code; your lesson drafts are safe."}),
      h("ul",{},...queue.map(x=>h("li",{},h("strong",{text:x.p.title})," · "+(x.stat&&!x.stat.lastPassed?"Retry: "+x.stat.lastCategory:progress.isPassed(x.p.id)?"Refresh":"Not yet passed")," · ",h("a",{href:"#/lesson/"+x.key,text:"Lesson "+x.key})))),
      queue.length?btn("Start "+queue.length+"-problem session",()=>session(queue),"btn primary"):h("p",{text:"No exercises available yet."})),
      h("div",{class:"tile",style:"display:block;padding:18px;margin-top:14px"},h("h2",{text:"Python → NumPy → pandas bridge"}),h("p",{text:"Solve the same operations using arrays and tables. Four optional, auto-checked exercises; try after the corresponding library lesson."}),
        ...BRIDGE.map((p,i)=>h("div",{class:"bar",style:"margin:6px 0"},btn(p.title,()=>showBridge(i)),h("span",{class:"muted",text:progress.codingOf(p.id)?.lastPassed?"Passed":"Practice"})))));
  }
  function session(queue){
    let i=0;const done=new Set();
    function show(){
      if(i>=queue.length){status.textContent="Practice complete";stage.replaceChildren(h("h2",{text:done.size+" of "+queue.length+" passed this session"}),btn("Return to coach",menu,"btn primary"));return;}
      const x=queue[i];status.textContent=(i+1)+" / "+queue.length+" · "+x.p.title;
      const next=btn("Skip for now",()=>{i++;show();});
      stage.replaceChildren(h("p",{},h("a",{href:"#/lesson/"+x.key,text:"Review related lesson"})),
        problemCard(x.p,i+1,"practice",{nn:x.key},{review:true,track:true,label:x.p.title,onPass:()=>{done.add(x.p.id);next.textContent="Next exercise →";}}),h("div",{class:"bar"},next,btn("End session",menu,"btn ghost")));
    }show();
  }
  function showBridge(i){
    const p=BRIDGE[i];status.textContent="Bridge "+(i+1)+" / "+BRIDGE.length;
    stage.replaceChildren(problemCard(p,i+1,"practice",{nn:i<2?"17":"19a"},{noMarkPassed:true,label:p.title}),h("div",{class:"bar"},i+1<BRIDGE.length?btn("Next bridge exercise →",()=>showBridge(i+1)):null,btn("Return to coach",menu,"btn ghost")));
  }
  menu();
}
