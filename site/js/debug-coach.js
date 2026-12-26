// Local, deterministic debugging guidance; no model or network calls.
export function diagnose(result){
  if(result.passed)return {key:"passed",title:"All checks passed",tip:"Explain why your code works, then move on."};
  if(result.timedOut)return {key:"timeout",title:"Execution timed out",tip:"Trace a tiny input and verify your loop condition changes on each iteration."};
  const f=(result.results||[]).find(t=>!t.passed);
  const raw=[result.error,result.friendly,f?.actual,f?.message].filter(Boolean).join("\n");
  const cases=[
    [/IndentationError|TabError/i,"indentation","Indentation","Check the flagged line and the line above it. Indent each function, loop and condition body; check return placement."],
    [/SyntaxError|invalid syntax/i,"syntax","Syntax and punctuation","Check for missing colons, commas, brackets and parentheses. Dictionary literals use key: value; updates use =."],
    [/NameError|not defined|Couldn't find/i,"names","Variable or function names","Compare the exact name with its definition. Check singular/plural names and the required function signature."],
    [/AttributeError|has no attribute/i,"methods","Method recall","Check type(object) first. Verify the exact method and parentheses, e.g. dict.items() or list.append()."],
    [/IndexError|out of range/i,"indexing","Indexing and boundaries","Print the index and len(sequence) before accessing it. Check the exclusive range stop and any i+1 or i-1 access."],
    [/KeyError/i,"dictionary","Dictionary key","Print the key and available keys. Is the grouping key the symbol or value? If absent keys are expected, consider .get(key, default)."],
    [/ZeroDivisionError/i,"edge","Zero denominator","Inspect the denominator and the spec's empty or zero-input behavior."],
    [/TypeError/i,"types","Type mismatch","Print type() for the object and argument. Is a loop variable an individual number while the full input is a list?"],
    [/ValueError/i,"values","Value or unpacking","Inspect the input shape, legal values, and number of values unpacked."]
  ];
  for(const [re,key,title,tip] of cases)if(re.test(raw))return {key,title,tip};
  if(String(f?.actual)==="None"||/returned None/i.test(raw))return {key:"return",title:"Missing return value",tip:"Check that the function returns rather than prints. Trace every required branch and return after collecting results."};
  return {key:"logic",title:"Unexpected result",tip:"Trace the first failed case by hand. Check the result shape, initialization, key/index and loop boundaries. Change one thing and check again."};
}
export function tutorBrief(problem,code,result){
  const f=(result.results||[]).find(t=>!t.passed);
  const info=[result.timedOut?"Execution timed out.":null,result.error,f?.name?"First failed check: "+f.name:null,f?.actual!=null?"Actual: "+f.actual:null,f&&!problem.hide_expected&&!f.hide_expected&&f.expected!=null?"Expected: "+f.expected:null].filter(Boolean).join("\n");
  return ["Tutor me in Quant Lab for quantitative trading. Explain the first uncertain step, give one hint, then wait for my attempt; do not give the full solution immediately.","Problem: "+problem.title,problem.spec||"", "My code:\n"+code, "Observed feedback:\n"+info].join("\n\n");
}
