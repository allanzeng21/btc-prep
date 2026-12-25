// Guided, analogous examples; intentionally do not expose problem solutions.
export const lessonGuides = {
  "17": [
    "Start with a numeric array and inspect it",
    [
      "Convert numeric collections with np.array before vectorized arithmetic.",
      "Check .shape and .dtype when the operation behaves unexpectedly.",
      "Use elementwise operations and Boolean masks instead of writing a loop by habit."
    ],
    "import numpy as np\np = np.array([20., 25., 20.])\nprint(p.shape)\nprint((p[1:] / p[:-1] - 1).round(2).tolist())",
    "(3,)\n[0.25, -0.2]",
    "Why is a Python list multiplied by 2 different from a NumPy array?",
    "A list repeats its elements; an array scales each element."
  ],
  "18": [
    "Check matrix dimensions before multiplying",
    [
      "Write down the dimensions and what rows and columns represent.",
      "A dot product multiplies corresponding entries and sums them.",
      "For regression, distinguish the feature matrix from the target vector; keep their row counts aligned."
    ],
    "import numpy as np\nweights = np.array([0.25, 0.75])\nvalues = np.array([4., 8.])\nprint(weights @ values)",
    "7.0",
    "What is the difference between weights * values and weights @ values?",
    "The former returns elementwise products; the latter sums their products into a scalar here."
  ],
  "19": [
    "Think in columns, not individual records",
    [
      "A DataFrame is a named two-dimensional table, a Series is one column.",
      "Select rows with a Boolean condition and columns with labels.",
      "Use column arithmetic so each row is processed together."
    ],
    "import pandas as pd\ndf = pd.DataFrame({'symbol':['X','Y'], 'qty':[2,3], 'price':[4,5]})\ndf['value'] = df['qty'] * df['price']\nprint(df.loc[df['value'] > 10, 'symbol'].tolist())",
    "['Y']",
    "Does df['value'] > 10 return a filtered DataFrame?",
    "No; it produces a Boolean Series used to select rows."
  ],
  "20": [
    "Keep observations aligned with time",
    [
      "Make dates explicit and sort before applying rolling calculations.",
      "Choose the intended window and understand initial missing rows.",
      "Plot or inspect small results; don't silently treat unknown values as zero."
    ],
    "import pandas as pd\nprices = pd.Series([8.0, 10.0, 12.0])\nprint(prices.rolling(2).mean().dropna().tolist())",
    "[9.0, 11.0]",
    "Why is the first rolling result missing?",
    "A default two-period window requires two observations."
  ],
  "01": [
    "Understand values before doing arithmetic",
    [
      "Identify whether each input is text, a number or a collection.",
      "Convert strings that represent numbers before doing arithmetic.",
      "Print intermediate values and their types; return the final value only when a function is requested."
    ],
    "raw_price = '12.5'\nquantity = 4\nprice = float(raw_price)\nprint(price * quantity)",
    "50.0",
    "Why would raw_price * quantity behave differently?",
    "A string repeats when multiplied by an integer; float(raw_price) converts it to a number."
  ],
  "02": [
    "Decide whether to branch or repeat",
    [
      "Use if when one decision is required.",
      "Use for when you have a sequence or known number of iterations.",
      "Use an accumulator outside the loop; update it only when the condition matches."
    ],
    "moves = [3, -1, 0, 2]\ncount = 0\nfor move in moves:\n    if move > 0:\n        count += 1\nprint(count)",
    "2",
    "What does count contain after each of the four iterations?",
    "1, 1, 1, 2. Zero is not strictly positive."
  ],
  "03": [
    "Separate the calculation from the function call",
    [
      "Read the signature and identify each argument.",
      "Work a concrete calculation by hand first.",
      "Use return to hand the calculated value back, then call the function with an example."
    ],
    "def dollar_change(old, new):\n    difference = new - old\n    return difference\nresult = dollar_change(8, 11)\nprint(result)",
    "3",
    "What changes if you replace return difference with print(difference)?",
    "The function prints 3 but result becomes None."
  ],
  "04": [
    "Think about index positions and output shapes",
    [
      "Draw the list and label indices starting at zero.",
      "Use a slice for a range of values; the stopping index is excluded.",
      "Use append to collect values, rather than assigning the return value of append."
    ],
    "prices = [20, 22, 19, 23]\nprint(prices[:2])\nprint(prices[1:])\nout = []\nfor price in prices:\n    if price >= 22:\n        out.append(price)\nprint(out)",
    "[20, 22]\n[22, 19, 23]\n[22, 23]",
    "Why doesn't prices[:2] include the value at index 2?",
    "The slice stops before index 2."
  ],
  "04a": [
    "Choose enumerate, zip or a plain loop",
    [
      "Need only values? Iterate directly.",
      "Need index plus value? Use enumerate.",
      "Need values from two aligned sequences? Use zip, and use shifted slices for adjacent observations."
    ],
    "prices = [8, 10, 9]\nprint(prices[:-1])\nprint(prices[1:])\nfor old, new in zip(prices[:-1], prices[1:]):\n    print(old, new, new - old)",
    "[8, 10]\n[10, 9]\n8 10 2\n10 9 -1",
    "Why is there no third pair?",
    "There are only two adjacent intervals among three prices."
  ],
  "04b": [
    "Debug one variable at a time",
    [
      "Read the last line of the traceback to find the exception type.",
      "Locate your line, then inspect each variable with print and type.",
      "Reproduce with the smallest input; change only the faulty expression."
    ],
    "s = '20'\nprint(type(s).__name__)\nnumber = int(s)\nprint(type(number).__name__)\nprint(number + 5)",
    "str\nint\n25",
    "If s is '20.5', why does int(s) fail?",
    "It is decimal text, so use float(s) when a decimal value is intended."
  ],
  "04c": [
    "Work backward from the return type",
    [
      "Name the result: one number, a Boolean, a list, or a dictionary.",
      "If collecting items, start with an empty list; if finding one answer, use an early return.",
      "Choose the operation after understanding the result, not before."
    ],
    "values = [4, -3, 8]\npositives = []\nfor value in values:\n    if value > 0:\n        positives.append(value)\nprint(positives, sum(positives))",
    "[4, 8] 12",
    "Which part answers 'which values' and which answers 'how much'?",
    "The list holds the matching values; sum aggregates them."
  ],
  "05": [
    "Map a label to a value",
    [
      "Ask whether you need ordered observations (list) or named values (dict).",
      "Read a dictionary value with d[key]; use d.items() to bind key and value together.",
      "Insert or update using d[key] = value; append is for lists."
    ],
    "portfolio = {'A': 7, 'B': 3}\nwinners = {}\nfor symbol, quantity in portfolio.items():\n    if quantity > 5:\n        winners[symbol] = quantity\nprint(winners)",
    "{'A': 7}",
    "If symbol is 'A', what exact dictionary key does winners[symbol] refer to?",
    "The string 'A'. The assignment stores the current quantity under that key."
  ],
  "05a": [
    "Unpack the data one layer at a time",
    [
      "A list of records requires a loop over records first.",
      "Within each record, access named fields using record['field'].",
      "Decide whether to append a new list item or update a dictionary total."
    ],
    "orders = [{'ticker': 'X', 'qty': 2}, {'ticker': 'Y', 'qty': 5}]\nfor order in orders:\n    print(order['ticker'], order['qty'])",
    "X 2\nY 5",
    "What does orders[0]['qty'] mean?",
    "Index 0 chooses the first record; 'qty' selects the named field inside it."
  ],
  "05b": [
    "Distinguish filtering from grouping",
    [
      "Filtering copies matching entries; grouping accumulates multiple records under one key.",
      "Use .get(key, 0) for a prior total that may not exist.",
      "Use assignment to save the new value. Trace a repeated key twice."
    ],
    "totals = {}\nfor ticker, qty in [('X', 3), ('X', -1), ('Y', 4)]:\n    totals[ticker] = totals.get(ticker, 0) + qty\nprint(totals)",
    "{'X': 2, 'Y': 4}",
    "What would totals[ticker] = qty do instead?",
    "It would replace the previous quantity, losing earlier trades."
  ],
  "06": [
    "Validate external data at the boundary",
    [
      "Read file/text data before assuming a type.",
      "Convert fields explicitly and handle expected bad data with a narrow exception.",
      "Test your parsing function with a tiny good and bad example."
    ],
    "for raw in ['12.5', 'bad', '8']:\n    try:\n        value = float(raw)\n        print(value)\n    except ValueError:\n        print('invalid')",
    "12.5\ninvalid\n8.0",
    "Why is ValueError a better choice than a bare except here?",
    "It catches the expected conversion error without hiding unrelated errors."
  ],
  "06a": [
    "Build calculations from small reusable functions",
    [
      "Confirm units: dollar changes differ from percentage returns.",
      "Calculate adjacent returns, then compound with multiplication.",
      "Test empty and one-observation inputs before longer sequences."
    ],
    "price = [20, 25, 20]\nreturns = [(b-a)/a for a,b in zip(price[:-1], price[1:])]\nwealth = 1.0\nfor r in returns:\n    wealth *= 1+r\nprint(returns)\nprint(wealth)",
    "[0.25, -0.2]\n1.0",
    "Why doesn't summing 0.25 and -0.2 give the correct combined return?",
    "Returns apply to different starting wealth values; multiply the growth factors."
  ],
  "17a": [
    "Draw the shape and choose an axis",
    [
      "For a date-by-asset matrix, label rows as dates and columns as assets.",
      "axis=0 reduces rows; axis=1 reduces columns.",
      "Check the resulting shape before converting arrays to native lists."
    ],
    "import numpy as np\na = np.array([[2, 6], [4, 8]])\nprint(a.mean(axis=0).tolist())\nprint(a.mean(axis=1).tolist())",
    "[3.0, 7.0]\n[4.0, 6.0]",
    "Which output gives one average per asset?",
    "The first: reducing the date rows with axis=0."
  ],
  "19a": [
    "Separate selection, cleaning and aggregation",
    [
      "Decide which columns and rows belong in the analysis.",
      "Drop or retain missing values explicitly; don't fabricate prices.",
      "Group by the identity column, then reduce the desired numeric column."
    ],
    "import pandas as pd\ndf = pd.DataFrame({'symbol':['X','Y','X'], 'qty':[2,5,3]})\nprint(df.groupby('symbol')['qty'].sum().to_dict())",
    "{'X': 5, 'Y': 5}",
    "Why group by symbol before summing quantities?",
    "It preserves one total per symbol, instead of one grand total."
  ],
  "20a": [
    "Calculate the signal, then lag it",
    [
      "Define what information is available at each timestamp.",
      "Shift a close-based signal before applying it to the next period's return.",
      "Inspect the first few signal, held-position and return rows by hand."
    ],
    "import pandas as pd\nsignal = pd.Series([1, 0, 1])\nheld = signal.shift(1, fill_value=0)\nprint(held.tolist())",
    "[0, 1, 0]",
    "Which position applies to period 1?",
    "The signal from period 0, whose value is 1."
  ]
};
