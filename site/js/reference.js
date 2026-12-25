// Quant Lab function library. Examples are small, independent and use synthetic data.
import { pySidebar } from "./py-sidebar.js";

export const referenceEntries = [
 [
  "len()",
  "Core Python",
  "01",
  "Count elements, characters, or dictionary keys.",
  "print(len([100, 105, 102]))",
  "3",
  "len() counts elements, not the sum.",
  "How many prices are in a list?"
 ],
 [
  "type()",
  "Core Python",
  "01",
  "Inspect a value's Python type while debugging.",
  "print(type(3.5).__name__)",
  "float",
  "A numeric-looking string is still str.",
  "Which function tells you whether a value is an int, float or str?"
 ],
 [
  "int() / float() / str()",
  "Core Python",
  "01",
  "Convert parsed text into numbers, or numbers into text.",
  "print(float('189.5') * int('2'))",
  "379.0",
  "int('189.5') fails; use float() first for decimal text.",
  "Turn string prices into numbers for arithmetic."
 ],
 [
  "print()",
  "Core Python",
  "01",
  "Inspect output, intermediate variables and types.",
  "print('price:', 100)",
  "price: 100",
  "Printing is not returning: print() displays a value and itself returns None.",
  "Inspect an intermediate result without changing it."
 ],
 [
  "range()",
  "Core Python",
  "02",
  "Repeat a loop or produce integer indices.",
  "print(list(range(1, 5)))",
  "[1, 2, 3, 4]",
  "The stop index is excluded.",
  "Produce integers from 1 through 4."
 ],
 [
  "if / elif / else",
  "Core Python",
  "02",
  "Choose a branch based on a condition.",
  "r = -0.02\nif r > 0:\n    print('up')\nelif r < 0:\n    print('down')\nelse:\n    print('flat')",
  "down",
  "Use == for comparison; = assigns.",
  "Classify a return as up, down or flat."
 ],
 [
  "def / return",
  "Core Python",
  "03",
  "Wrap reusable calculations in a function.",
  "def notional(qty, price):\n    return qty * price\nprint(notional(5, 20))",
  "100",
  "Return sends data to the caller; indent it inside a loop only for early exits.",
  "Build a reusable function that returns a calculated value."
 ],
 [
  "list slicing",
  "Lists and loops",
  "04",
  "Extract a sublist or shift a sequence by one.",
  "p = [10, 12, 11, 13]\nprint(p[:-1])\nprint(p[1:])",
  "[10, 12, 11]\n[12, 11, 13]",
  "End index excluded; negative indices count from the right.",
  "Get all prices except the first, then all except the last."
 ],
 [
  "list.append()",
  "Lists and loops",
  "04",
  "Add one object to the end of a list.",
  "prices = [100]\nprices.append(105)\nprint(prices)",
  "[100, 105]",
  "append returns None; do not assign the result back to the list.",
  "Collect one computed return at each iteration."
 ],
 [
  "list.extend()",
  "Lists and loops",
  "04",
  "Add each element of another iterable to a list.",
  "a = [1, 2]\na.extend([3, 4])\nprint(a)",
  "[1, 2, 3, 4]",
  "append([3, 4]) adds the whole nested list as one object.",
  "Combine two groups into one list."
 ],
 [
  "str.strip() / split()",
  "Core Python",
  "04",
  "Clean and tokenize raw trade strings.",
  "print(' BUY 5 XYZ '.strip().split())",
  "['BUY', '5', 'XYZ']",
  "split returns strings, not numbers.",
  "Parse a trade string separated by whitespace."
 ],
 [
  "str.join()",
  "Core Python",
  "04a",
  "Combine strings using a delimiter.",
  "print(' | '.join(['AAPL', 'MSFT']))",
  "AAPL | MSFT",
  "The separator is the object before .join(); all elements must be strings.",
  "Create a pipe-separated ticker list."
 ],
 [
  "sum()",
  "Lists and loops",
  "04a",
  "Accumulate numeric values.",
  "print(sum([0.05, -0.02, 0.01]))",
  "0.04 (approximately)",
  "sum of returns is not the exact compounded return.",
  "Calculate total daily P&L from a list."
 ],
 [
  "min() / max()",
  "Lists and loops",
  "04a",
  "Find the smallest or largest element.",
  "print(min([7, 2, 5]), max([7, 2, 5]))",
  "2 7",
  "Both raise ValueError for an empty list without a default.",
  "Find the worst and best daily return."
 ],
 [
  "abs() / round()",
  "Core Python",
  "04a",
  "Get magnitude or round a result for display.",
  "print(abs(-3.2), round(2.71828, 2))",
  "3.2 2.72",
  "Do not round each return before aggregating unless required.",
  "Get absolute P&L and show two decimals."
 ],
 [
  "enumerate()",
  "Lists and loops",
  "04a",
  "Iterate with each item's index and value.",
  "print(list(enumerate(['X', 'Y'])))",
  "[(0, 'X'), (1, 'Y')]",
  "For a dict, enumerate yields (index, key), not (key, value).",
  "Find an index while looping through values."
 ],
 [
  "zip()",
  "Lists and loops",
  "04a",
  "Pair items across iterables by position.",
  "print(list(zip([100, 105], [105, 102])))",
  "[(100, 105), (105, 102)]",
  "Stops at shortest input. zip(one_list) gives one-item tuples.",
  "Pair each price with its next-day price."
 ],
 [
  "list comprehension",
  "Lists and loops",
  "04",
  "Build or filter a list in one expression.",
  "print([x * 2 for x in [1, 3, 5] if x > 1])",
  "[6, 10]",
  "The expression comes first, followed by for and optional if.",
  "Create a transformed list while skipping unwanted inputs."
 ],
 [
  "dict[key] = value",
  "Dictionaries",
  "05",
  "Insert or overwrite a key-value pair.",
  "d = {'X': 2}\nd['X'] = 5\nd['Y'] = 3\nprint(d)",
  "{'X': 5, 'Y': 3}",
  "A dict has no .append(); assigning an existing key replaces its value.",
  "Store a numeric return under its stock ticker."
 ],
 [
  "dict.items()",
  "Dictionaries",
  "05",
  "Loop over both key and value.",
  "d = {'X': 0.1, 'Y': -0.2}\nprint(list(d.items()))",
  "[('X', 0.1), ('Y', -0.2)]",
  "Use items(), not enumerate(d), when you need the value.",
  "Loop over ticker and return together."
 ],
 [
  "dict.get()",
  "Dictionaries",
  "05",
  "Read a key with a fallback for missing keys.",
  "d = {'X': 4}\nprint(d.get('Y', 0))",
  "0",
  "get() does not insert the fallback into the dictionary.",
  "Read a missing position as zero without raising KeyError."
 ],
 [
  "dict.keys() / values()",
  "Dictionaries",
  "05",
  "Access only keys or only values.",
  "d = {'X': 2, 'Y': 3}\nprint(list(d.keys()), list(d.values()))",
  "['X', 'Y'] [2, 3]",
  "Use items() if you need both; don't pair unrelated dicts by insertion order.",
  "Get all ticker names, then all quantities."
 ],
 [
  "dict comprehension",
  "Dictionaries",
  "05",
  "Filter or transform a dictionary.",
  "d = {'X': 7, 'Y': 2}\nprint({s: q for s, q in d.items() if q > 5})",
  "{'X': 7}",
  "Use key: value inside braces; omit the colon and you build a set.",
  "Keep only symbols with quantity greater than five."
 ],
 [
  "set() / in",
  "Dictionaries",
  "05",
  "Remove duplicates or test membership.",
  "s = set(['X', 'Y', 'X'])\nprint(sorted(s), 'X' in s)",
  "['X', 'Y'] True",
  "Sets are unordered; {} is an empty dict, not an empty set.",
  "Find which unique tickers appear in trades."
 ],
 [
  "tuple unpacking",
  "Dictionaries",
  "05",
  "Assign the components of a fixed record.",
  "side, qty, price = ('BUY', 5, 20)\nprint(side, qty * price)",
  "BUY 100",
  "Number of target variables must match the record length.",
  "Extract side, quantity and price from a fill."
 ],
 [
  "sorted() / list.sort()",
  "Lists and loops",
  "05",
  "Order items or create a ranked list.",
  "d = {'X': 4, 'Y': 9}\nprint(sorted(d, key=d.get, reverse=True))",
  "['Y', 'X']",
  "sorted returns a new list; .sort changes a list in place and returns None.",
  "Rank assets by their dictionary values."
 ],
 [
  "collections.Counter",
  "Dictionaries",
  "05",
  "Count occurrences of hashable objects.",
  "from collections import Counter\nprint(Counter(['X', 'Y', 'X']).most_common(1))",
  "[('X', 2)]",
  "A Counter counts occurrences, not trade quantities.",
  "Identify the most frequently appearing ticker."
 ],
 [
  "list of dicts",
  "Dictionaries",
  "05a",
  "Represent table-like records before pandas.",
  "rows = [{'symbol': 'X', 'qty': 3}, {'symbol': 'Y', 'qty': 7}]\nprint([r['symbol'] for r in rows if r['qty'] > 5])",
  "['Y']",
  "Index the list by position, then the record by key.",
  "Filter trade records by a field and collect their symbols."
 ],
 [
  "try / except",
  "Core Python",
  "06",
  "Handle a specific expected error.",
  "try:\n    print(float('bad'))\nexcept ValueError:\n    print('invalid price')",
  "invalid price",
  "Do not catch every exception and hide programming bugs.",
  "Handle non-numeric input gracefully."
 ],
 [
  "import / from",
  "Core Python",
  "06",
  "Bring a module or specific function into scope.",
  "import math\nfrom math import sqrt\nprint(math.sqrt(9), sqrt(16))",
  "3.0 4.0",
  "An alias such as np is only defined after importing it.",
  "Import a library and call a function by its namespace."
 ],
 [
  "open() / with",
  "Core Python",
  "06",
  "Read/write local data with automatic file closing.",
  "with open('example.txt', 'w') as f:\n    f.write('price')\nwith open('example.txt') as f:\n    print(f.read())",
  "price",
  "Use a context manager; avoid overwriting real input files with 'w'.",
  "Read a text file and close it automatically."
 ],
 [
  "np.array() / .shape",
  "NumPy",
  "17",
  "Convert lists into arrays; inspect their dimensions.",
  "import numpy as np\na = np.array([[1, 2], [3, 4]])\nprint(a.shape)",
  "(2, 2)",
  "A list has no ndarray shape; convert it first.",
  "Represent a days-by-assets price matrix."
 ],
 [
  "NumPy vectorized returns",
  "NumPy",
  "17",
  "Calculate all adjacent simple returns with array slicing.",
  "import numpy as np\np = np.array([100., 110., 99.])\nprint(np.round(p[1:] / p[:-1] - 1, 2).tolist())",
  "[0.1, -0.1]",
  "Convert Python lists to arrays before elementwise division; first price has no return.",
  "Calculate all day-over-day returns without a loop."
 ],
 [
  "np.mean() / np.std()",
  "NumPy",
  "17",
  "Summarize a series and its variability.",
  "import numpy as np\nprint(np.mean([1, 2, 3]), round(float(np.std([1, 2, 3])), 3))",
  "2.0 0.816",
  "Default np.std uses ddof=0; for sample standard deviation use ddof=1.",
  "Measure average return and dispersion."
 ],
 [
  "NumPy boolean masks",
  "NumPy",
  "17",
  "Select elements matching a vectorized condition.",
  "import numpy as np\nr = np.array([-0.02, 0.03, 0.01])\nprint(r[r > 0].tolist())",
  "[0.03, 0.01]",
  "Use & and | with parentheses for compound array conditions, not and/or.",
  "Select all positive observations."
 ],
 [
  "np.sum(axis=...)",
  "NumPy",
  "17",
  "Reduce rows or columns along a chosen axis.",
  "import numpy as np\na = np.array([[1, 2], [3, 4]])\nprint(a.sum(axis=0).tolist(), a.sum(axis=1).tolist())",
  "[4, 6] [3, 7]",
  "axis=0 collapses rows; axis=1 collapses columns.",
  "Compute one total per asset from a days-by-assets matrix."
 ],
 [
  "NumPy broadcasting",
  "NumPy",
  "17",
  "Apply aligned vectors or scalars across arrays.",
  "import numpy as np\na = np.array([[1, 2], [3, 4]])\nprint((a * np.array([10, 100])).tolist())",
  "[[10, 200], [30, 400]]",
  "Shapes must be compatible from the right, equal or size one.",
  "Multiply each asset column by its own weight."
 ],
 [
  "np.random.default_rng()",
  "NumPy",
  "17",
  "Create a reproducible random-number generator.",
  "import numpy as np\nrng = np.random.default_rng(42)\nprint(rng.integers(1, 7, size=5).shape)",
  "(5,)",
  "Upper integer bound is excluded; set a seed for reproducible studies.",
  "Simulate many dice rolls with a fixed seed."
 ],
 [
  "np.dot() / @",
  "NumPy",
  "18",
  "Compute a dot product or matrix product.",
  "import numpy as np\nw = np.array([0.5, 0.3, 0.2])\nr = np.array([0.1, -0.05, 0.2])\nprint(round(float(w @ r), 3))",
  "0.075",
  "Align asset order before taking the product; NumPy does not align ticker labels.",
  "Calculate weighted portfolio return in one expression."
 ],
 [
  "np.cov() / np.corrcoef()",
  "NumPy",
  "18",
  "Estimate co-movement or correlation between numeric series.",
  "import numpy as np\nprint(np.corrcoef([1, 2, 3], [2, 4, 6])[0, 1].round(2))",
  "1.0",
  "Know whether observations are rows or columns; rowvar=False for columns in np.cov.",
  "Measure linear co-movement across two asset return series."
 ],
 [
  "pd.Series()",
  "pandas",
  "19",
  "Create a labeled one-dimensional numerical series.",
  "import pandas as pd\ns = pd.Series([100, 105], index=['Mon','Tue'])\nprint(s.loc['Tue'])",
  "105",
  "Series operations align on index labels, not always position.",
  "Store prices indexed by trading day."
 ],
 [
  "pd.DataFrame()",
  "pandas",
  "19",
  "Create a table with named columns.",
  "import pandas as pd\ndf = pd.DataFrame({'symbol':['X','Y'], 'price':[10,20]})\nprint(df.shape)",
  "(2, 2)",
  "All dictionary columns must have compatible lengths.",
  "Build a two-column stock table."
 ],
 [
  ".loc[] / .iloc[]",
  "pandas",
  "19",
  "Select rows and columns by label or integer position.",
  "import pandas as pd\ndf = pd.DataFrame({'price':[10,20]}, index=['a','b'])\nprint(df.loc['b','price'], df.iloc[0,0])",
  "20 10",
  "loc uses labels; iloc uses zero-based positions.",
  "Select a given date or the first row."
 ],
 [
  "pd.read_csv()",
  "pandas",
  "19",
  "Load tabular data from a CSV file or file-like object.",
  "import pandas as pd\nfrom io import StringIO\ndf = pd.read_csv(StringIO('symbol,price\\nX,10\\nY,20'))\nprint(df['price'].tolist())",
  "[10, 20]",
  "Check dtypes and column headers after loading.",
  "Read a CSV of market data into a DataFrame."
 ],
 [
  ".pct_change()",
  "pandas",
  "19",
  "Compute simple fractional change between observations.",
  "import pandas as pd\ns = pd.Series([100.,110.,99.])\nprint(s.pct_change().dropna().round(2).tolist())",
  "[0.1, -0.1]",
  "First result is NaN; a fraction 0.1 means 10%, not 0.1%.",
  "Calculate daily returns from a price series."
 ],
 [
  ".isna() / .dropna() / .ffill()",
  "pandas",
  "19",
  "Detect, remove or forward-fill missing observations.",
  "import pandas as pd\ns = pd.Series([100., None, 105.])\nprint(s.ffill().tolist())",
  "[100.0, 100.0, 105.0]",
  "Backfilling can leak future information; forward-fill only if the prior value was available.",
  "Handle missing prices without reading future data."
 ],
 [
  ".set_index() / .sort_index()",
  "pandas",
  "19",
  "Use a column as the row label and sort observations.",
  "import pandas as pd\ndf = pd.DataFrame({'day':[2,1],'price':[20,10]}).set_index('day').sort_index()\nprint(df['price'].tolist())",
  "[10, 20]",
  "Time series should be sorted before calculating changes.",
  "Index and order prices by trading date."
 ],
 [
  "pd.to_datetime() / .resample()",
  "pandas",
  "19",
  "Convert dates and aggregate a series by frequency.",
  "import pandas as pd\ns = pd.Series([10,20],index=pd.to_datetime(['2024-01-10','2024-01-20']))\nprint(s.resample('ME').last().tolist())",
  "[20]",
  "Resampling needs a datetime-like index; select the right close/aggregation.",
  "Find month-end prices from dated data."
 ],
 [
  ".groupby()",
  "pandas",
  "20",
  "Aggregate observations by category.",
  "import pandas as pd\ndf = pd.DataFrame({'symbol':['X','Y','X'],'qty':[2,3,4]})\nprint(df.groupby('symbol')['qty'].sum().to_dict())",
  "{'X': 6, 'Y': 3}",
  "Pick the right aggregation; grouping itself does not compute totals.",
  "Sum trade quantity by ticker."
 ],
 [
  "pd.merge()",
  "pandas",
  "20",
  "Join tables using common key columns.",
  "import pandas as pd\na = pd.DataFrame({'symbol':['X','Y'],'qty':[2,3]})\nb = pd.DataFrame({'symbol':['Y'],'price':[10]})\nprint(pd.merge(a,b,on='symbol',how='inner')['symbol'].tolist())",
  "['Y']",
  "Duplicate keys can multiply rows. Check join keys and cardinality.",
  "Combine positions with closing prices by symbol."
 ],
 [
  ".rolling()",
  "pandas",
  "20",
  "Compute statistics over trailing windows.",
  "import pandas as pd\ns = pd.Series([1,2,3,4])\nprint(s.rolling(2).mean().dropna().tolist())",
  "[1.5, 2.5, 3.5]",
  "First window is incomplete; observations are rows, not necessarily calendar days.",
  "Calculate a two-observation moving average."
 ],
 [
  ".shift()",
  "pandas",
  "20",
  "Align observations from different periods without changing index labels.",
  "import pandas as pd\ns = pd.Series([10,20,30])\nprint(s.shift(1).dropna().tolist())",
  "[10.0, 20.0]",
  "shift(-1) uses future rows; don't include tomorrow's signal in today's decision.",
  "Lag a series by one observation."
 ],
 [
  ".pivot_table()",
  "pandas",
  "20",
  "Reshape long records into a summarized table.",
  "import pandas as pd\ndf = pd.DataFrame({'symbol':['X','X'],'side':['BUY','SELL'],'qty':[2,1]})\nprint(df.pivot_table(index='symbol',columns='side',values='qty',aggfunc='sum').loc['X','BUY'])",
  "2",
  "Default aggfunc is mean; use sum for summed quantities.",
  "Show total buy and sell quantities per ticker."
 ],
["Adjacent pairs + enumerate","Lists and loops","04c","Index changes while pairing consecutive values.","p = [10, 15, 12]\nprint(list(enumerate(zip(p[:-1], p[1:]), start=1)))","[(1, (10, 15)), (2, (15, 12))]","The index labels the new observation if you start at 1.","Find the date index of a move between adjacent prices."],
["Accumulating by key","Dictionaries","05b","Add repeated records under the same key.","d = {}\nfor k, x in [('A', 2), ('B', 3), ('A', 4)]:\n    d[k] = d.get(k, 0) + x\nprint(d)","{'A': 6, 'B': 3}","Assignment alone overwrites; get supplies the previous total.","Total quantities by symbol in many records."],
["Dictionary membership","Dictionaries","05b","Check if a key is present without KeyError.","p = {'X': 0}\nprint('X' in p, 'Y' in p)","True False","A present key with value zero is not missing.","Check whether every position has a price."],
["Compound growth loop","Lists and loops","06a","Multiply successive growth factors.","g = 1.0\nfor r in [0.5, -0.5]:\n    g *= 1 + r\nprint(g - 1)","-0.25","Adding returns is not the same as compounding them.","Calculate exact compounded decimal return from periods."],
["Running peak","Lists and loops","06a","Track the largest value seen so far.","peak = 100\nfor equity in [120, 90]:\n    peak = max(peak, equity)\nprint((peak - equity) / peak)","0.25","Divide drawdown by the running peak, not by current equity.","Compute the peak-to-trough fractional decline."],
["ndarray.tolist()","NumPy","17a","Convert an array into native Python lists or scalars.","import numpy as np\nprint(np.array([[1, 2], [3, 4]]).tolist())","[[1, 2], [3, 4]]","The shape is preserved as nested lists.","Return array results to ordinary Python code or tests."],
["np.cumprod()","NumPy","17a","Compute cumulative products, including growth factors.","import numpy as np\nprint(np.cumprod([1.5, 0.5]).tolist())","[1.5, 0.75]","Use 1 + returns, not the returns themselves.","Build an equity curve from growth factors."],
["Array row/column slices","NumPy","17a","Select a complete row or column.","import numpy as np\na = np.array([[1,2],[3,4]])\nprint(a[:, 0].tolist())","[1, 3]","The first index is row; second is column.","Retrieve a single asset's entire price history."],
[".copy()","pandas","19a","Create an independent DataFrame before modifying a filtered subset.","import pandas as pd\nd = pd.DataFrame({'x':[1,2]})\na = d.loc[d['x']>1].copy()\na['x'] = 9\nprint(d['x'].tolist())","[1, 2]","Avoid chained assignment on filtered views.","Modify only a deliberately separate subset."],
[".sort_values() / .last()","pandas","19a","Sort observations before taking last per group.","import pandas as pd\nd = pd.DataFrame({'s':['X','X','Y'],'t':[2,1,1],'p':[11,10,8]})\nprint(d.sort_values('t').groupby('s')['p'].last().to_dict())","{'X': 11, 'Y': 8}","last follows order; sort by date first.","Get the latest observed price by ticker."],
[".astype(int)","pandas","20a","Convert Boolean signals to zero and one.","import pandas as pd\nprint((pd.Series([2,-1,0]) > 0).astype(int).tolist())","[1, 0, 0]","Convert the comparison, not the raw return values.","Turn a positive-return condition into a binary signal."],
[".cumprod()","pandas","20a","Compound the growth factors in a Series.","import pandas as pd\nprint((1+pd.Series([0.5,-0.5])).cumprod().tolist())","[1.5, 0.75]","Align and lag strategy signals before computing returns.","Show how wealth changes period by period."]
]
  .map(([name, topic, lesson, when, code, output, pitfall, recall]) => ({ name, topic, lesson, when, code, output, pitfall, recall }));

function node(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k,v] of Object.entries(attrs)) {
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else el.setAttribute(k,v);
  }
  for (const child of children) if (child != null) el.append(child);
  return el;
}
function example(entry) {
  const run = node("button", {class:"btn", type:"button", text:"Try in Python"});
  run.addEventListener("click", () => pySidebar.loadSnippet(entry.code, {tabId:"scratch"}));
  return node("div", {class:"ref-details"},
    node("p", {text:entry.when}),
    node("pre", {}, node("code", {text:entry.code})),
    node("div", {class:"ref-output"}, node("strong", {text:"Expected output"}), node("pre", {text:entry.output})),
    node("p", {class:"ref-pitfall"}, node("strong", {text:"Watch for: "}), entry.pitfall),
    node("div", {class:"ref-actions"}, run, node("a", {href:"#/lesson/"+entry.lesson, text:"Open relevant lesson "+entry.lesson.toUpperCase()})));
}
function card(entry, recallMode) {
  const details = node("details", {class:"ref-expand"});
  details.append(node("summary", {text:recallMode?"Reveal function and example":"Show code, output and common mistake"}));
  const body = example(entry);
  if (recallMode) body.prepend(node("h3", {}, node("code", {text:entry.name})));
  details.append(body);
  return node("article",{class:"ref-card"},
    node("p",{class:"eyebrow",text:entry.topic}),
    recallMode ? node("h3",{text:entry.recall}) : node("h3",{},node("code",{text:entry.name})),
    recallMode?node("p",{class:"muted",text:"Say the function and sketch the syntax before revealing."}):node("p",{text:entry.when}),
    details);
}

export function renderFunctionLibrary(main) {
  const search=node("input",{type:"search",placeholder:"Search: filter rows, zip, missing prices…","aria-label":"Search functions and use cases",class:"ref-input"});
  const topic=node("select",{"aria-label":"Filter function topic",class:"ref-input"});
  topic.append(node("option",{value:"",text:"All topics"}));
  for(const t of [...new Set(referenceEntries.map(e=>e.topic))]) topic.append(node("option",{value:t,text:t}));
  const mode=node("select",{"aria-label":"Study mode",class:"ref-input"},
    node("option",{value:"lookup",text:"Look up functions"}),
    node("option",{value:"recall",text:"Active recall"}));
  const count=node("p",{class:"muted","aria-live":"polite"});
  const list=node("div",{class:"ref-list"});
  const render=()=>{
    const words=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const entries=referenceEntries.filter(e=>(!topic.value||e.topic===topic.value)&&words.every(w=>[e.name,e.when,e.topic,e.recall,e.pitfall].join(" ").toLowerCase().includes(w)));
    count.textContent=entries.length+" of "+referenceEntries.length+" references";
    list.replaceChildren(...entries.map(e=>card(e,mode.value==="recall")));
    if(!entries.length)list.append(node("p",{class:"muted",text:"No match. Try another term or choose All topics."}));
  };
  search.addEventListener("input",render);
  topic.addEventListener("change",render);
  mode.addEventListener("change",render);
  const section=node("section",{class:"lesson reference-page"},
    node("h1",{text:"Function library"}),
    node("p",{text:"Find a tool by the task you need to solve, or switch to Active recall to remember the function before seeing the answer. Every example runs independently in the Python editor."}),
    node("div",{class:"reference-controls"},search,topic,mode),count,list);
  main.replaceChildren(section);
  render();
}

// Lesson anchors surface relevant and earlier recall prompts without altering progress IDs.
export function lessonReference(metaKey, previousKeys = []) {
  const current=referenceEntries.filter(e=>e.lesson===metaKey);
  const prior=referenceEntries.filter(e=>previousKeys.includes(e.lesson));
  // Recent prerequisite concepts first; keep the current lesson cards focused.
  const review=prior.filter(e=>["list slicing","zip()","enumerate()","dict[key] = value","dict.items()","np.array() / .shape","NumPy vectorized returns","pd.Series()",".pct_change()"].includes(e.name)).slice(-4);
  const picks=[...current,...review.filter(e=>!current.includes(e))];
  const panel=node("section",{class:"lesson-reference"},
    node("h3",{text:"Function recall before practice"}),
    node("p",{class:"muted",text:"Try to name the operation and write its syntax first. Open an answer only when you need a reminder."}),
    picks.length?node("div",{class:"ref-list compact"},...picks.map(e=>card(e,true))):null,
    node("a",{class:"btn",href:"#/reference",text:"Browse all "+referenceEntries.length+" functions and patterns"}));
  return panel;
}
