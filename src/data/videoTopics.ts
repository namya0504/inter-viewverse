// Topic-based question banks for Video → Quiz generator.
// Detection happens from video title keywords; falls back to "generic".

export type MCQ = { type: "mcq"; q: string; options: string[]; answer: number; explain: string };
export type TF = { type: "tf"; q: string; answer: boolean; explain: string };
export type FIB = { type: "fib"; q: string; answer: string; explain: string };
export type SA = { type: "sa"; q: string; model: string; keywords: string[] };
export type AnyQ = MCQ | TF | FIB | SA;

export interface TopicBank {
  id: string;
  label: string;
  keywords: string[]; // lower-case match against title
  summary: string;
  concepts: { title: string; body: string }[];
  examples: string[];
  importantPoints: string[];
  interviewQs: string[];
  mcqs: Omit<MCQ, "type">[];
  tfs: Omit<TF, "type">[];
  fibs: Omit<FIB, "type">[];
  sas: Omit<SA, "type">[];
}

export const TOPIC_BANKS: TopicBank[] = [
  {
    id: "react",
    label: "React",
    keywords: ["react", "jsx", "hooks", "next.js", "nextjs"],
    summary:
      "React is a JavaScript library for building component-based user interfaces. It uses a virtual DOM for efficient rendering and a declarative model based on state and props.",
    concepts: [
      { title: "Components", body: "Reusable functions that return JSX describing UI." },
      { title: "State & Props", body: "State is internal mutable data; props are inputs passed from parents." },
      { title: "Hooks", body: "Functions like useState, useEffect, useMemo that let function components use React features." },
      { title: "Virtual DOM", body: "In-memory tree React diffs against the previous render to apply minimal real-DOM updates." },
    ],
    examples: ["const [count, setCount] = useState(0)", "useEffect(() => fetchData(), [id])"],
    importantPoints: [
      "Keys must be stable and unique inside lists.",
      "State updates are asynchronous and batched.",
      "Hooks must be called at the top level, not inside conditionals.",
    ],
    interviewQs: [
      "Explain reconciliation and the virtual DOM.",
      "Difference between controlled and uncontrolled components?",
      "When would you use useMemo vs useCallback?",
    ],
    mcqs: [
      { q: "What is React mainly used for?", options: ["Building user interfaces", "Managing databases", "Server-side networking", "Operating systems"], answer: 0, explain: "React is a JavaScript library used for building user interfaces." },
      { q: "Which hook manages local component state?", options: ["useEffect", "useState", "useRef", "useMemo"], answer: 1, explain: "useState returns a stateful value and a setter." },
      { q: "What does JSX compile to?", options: ["HTML strings", "React.createElement calls", "Web Components", "Template literals"], answer: 1, explain: "JSX is syntactic sugar for React.createElement(...)." },
      { q: "When does useEffect with [] run?", options: ["On every render", "Only once after mount", "Before render", "Never"], answer: 1, explain: "An empty dependency array runs the effect only after the first mount." },
      { q: "Props in React are…", options: ["Mutable inside the child", "Read-only inputs from parent", "Stored in context", "A type of hook"], answer: 1, explain: "Props are read-only inputs passed from parent to child." },
      { q: "Which is NOT a valid React hook?", options: ["useState", "useReducer", "useFetch", "useContext"], answer: 2, explain: "useFetch is not built in; useState/useReducer/useContext are." },
    ],
    tfs: [
      { q: "React is a backend framework.", answer: false, explain: "React is a frontend library." },
      { q: "useEffect runs after the DOM is updated.", answer: true, explain: "Effects run after commit, after DOM mutations are applied." },
      { q: "Components must always be class-based.", answer: false, explain: "Function components with hooks are the modern default." },
      { q: "Keys help React identify changed list items.", answer: true, explain: "Keys give items a stable identity across renders." },
      { q: "Mutating state directly will trigger re-render.", answer: false, explain: "You must call the setter so React knows state changed." },
    ],
    fibs: [
      { q: "React uses a virtual ______.", answer: "DOM", explain: "The Virtual DOM enables efficient diff-based updates." },
      { q: "______ are read-only inputs passed to a component.", answer: "props", explain: "Props flow from parent to child." },
      { q: "The ______ hook handles side effects.", answer: "useEffect", explain: "useEffect runs after render for side effects." },
    ],
    sas: [
      { q: "Explain the purpose of state in React.", model: "State is a component's internal, mutable data. When state changes via its setter, React re-renders the component to reflect the new UI. It enables interactivity such as form input, counters, and toggles.", keywords: ["state", "render", "data"] },
      { q: "What problem does the Virtual DOM solve?", model: "Direct DOM manipulation is slow. The Virtual DOM lets React diff the previous and next UI trees and apply only the minimal real-DOM mutations, improving performance and developer ergonomics.", keywords: ["dom", "diff", "render", "performance"] },
    ],
  },
  {
    id: "javascript",
    label: "JavaScript",
    keywords: ["javascript", "js ", "es6", "ecmascript", "node.js", "nodejs"],
    summary:
      "JavaScript is a dynamic, single-threaded language with first-class functions, prototype-based inheritance, and an event-loop concurrency model. It powers both browsers and servers (Node.js).",
    concepts: [
      { title: "Closures", body: "Functions capture variables from their lexical scope." },
      { title: "Event Loop", body: "Microtasks (Promises) run before the next macrotask (setTimeout)." },
      { title: "Prototype Chain", body: "Objects inherit from prototypes, not classes underneath." },
      { title: "let / const / var", body: "let and const are block-scoped; var is function-scoped and hoisted." },
    ],
    examples: ["const add = (a, b) => a + b", "Promise.all([p1, p2]).then(...)"],
    importantPoints: [
      "=== compares without type coercion; == coerces.",
      "Arrow functions don't have their own `this`.",
      "Promises run on the microtask queue.",
    ],
    interviewQs: [
      "Explain the event loop.",
      "What is a closure? Give a use case.",
      "Difference between call, apply, and bind.",
    ],
    mcqs: [
      { q: "Which keyword declares a block-scoped variable that cannot be reassigned?", options: ["var", "let", "const", "static"], answer: 2, explain: "const is block-scoped and read-only after assignment." },
      { q: "typeof null returns…", options: ['"null"', '"object"', '"undefined"', '"number"'], answer: 1, explain: 'Historical bug — typeof null is "object".' },
      { q: "Which queue do Promise callbacks run on?", options: ["Macrotask", "Microtask", "Animation", "I/O"], answer: 1, explain: "Promise .then callbacks are microtasks." },
      { q: "What does '2' + 2 evaluate to?", options: ["4", '"22"', "NaN", "undefined"], answer: 1, explain: "+ with a string coerces the other operand to string." },
      { q: "Arrow functions…", options: ["Have their own this", "Inherit this from enclosing scope", "Cannot return values", "Are hoisted"], answer: 1, explain: "Arrow functions capture `this` lexically." },
      { q: "Which method creates a new array with transformed items?", options: ["forEach", "map", "filter", "reduce"], answer: 1, explain: "map returns a new array of the same length." },
    ],
    tfs: [
      { q: "JavaScript is single-threaded.", answer: true, explain: "It has one main thread plus the event loop." },
      { q: "let variables are hoisted and initialized to undefined.", answer: false, explain: "They're hoisted but in the temporal dead zone until declared." },
      { q: "NaN === NaN is true.", answer: false, explain: "NaN is never equal to itself." },
      { q: "JSON.parse can parse JavaScript objects directly.", answer: false, explain: "It parses JSON strings, not JS object literals." },
      { q: "Promises are always asynchronous.", answer: true, explain: "Even resolved promises defer .then to the microtask queue." },
    ],
    fibs: [
      { q: "A function that 'remembers' variables from its outer scope is called a ______.", answer: "closure", explain: "Closures capture lexical scope." },
      { q: "Use ______ to compare without type coercion.", answer: "===", explain: "Strict equality compares value and type." },
      { q: "The ______ loop handles async callbacks in JS.", answer: "event", explain: "The event loop schedules tasks and microtasks." },
    ],
    sas: [
      { q: "Explain hoisting in JavaScript.", model: "Hoisting moves declarations to the top of their scope at compile time. var declarations are initialised to undefined; let/const stay in the temporal dead zone until reached; function declarations are fully hoisted with their body.", keywords: ["hoist", "var", "let", "scope"] },
      { q: "What is the event loop?", model: "The event loop continuously checks the call stack and task queues. When the stack is empty it drains all microtasks (Promises) and then runs one macrotask (timers, I/O), repainting between cycles in the browser.", keywords: ["event", "loop", "microtask", "stack"] },
    ],
  },
  {
    id: "python",
    label: "Python",
    keywords: ["python", "django", "flask", "pandas", "numpy"],
    summary:
      "Python is a high-level, dynamically typed, interpreted language emphasising readability. It's widely used for web backends, data science, scripting, and ML.",
    concepts: [
      { title: "Lists vs Tuples", body: "Lists are mutable; tuples are immutable and hashable." },
      { title: "Comprehensions", body: "Concise expressions to build lists/sets/dicts." },
      { title: "GIL", body: "CPython's Global Interpreter Lock allows one thread to execute bytecode at a time." },
      { title: "Duck Typing", body: 'If it walks and quacks like a duck — Python cares about behaviour, not type.' },
    ],
    examples: ["[x*x for x in range(10)]", "with open('f.txt') as f: data = f.read()"],
    importantPoints: [
      "Indentation defines blocks — be consistent.",
      "Default mutable arguments are shared across calls.",
      "Use virtualenv/venv to isolate dependencies.",
    ],
    interviewQs: [
      "Explain the GIL and its impact on threading.",
      "Difference between deep and shallow copy?",
      "How do *args and **kwargs work?",
    ],
    mcqs: [
      { q: "Which is immutable?", options: ["list", "dict", "tuple", "set"], answer: 2, explain: "Tuples are immutable." },
      { q: "What does len('hello') return?", options: ["4", "5", "6", "Error"], answer: 1, explain: "There are 5 characters in 'hello'." },
      { q: "Which builds a list of squares?", options: ["[x**2 for x in range(5)]", "{x**2 for x in range(5)}", "(x**2 for x in range(5))", "list(x**2)"], answer: 0, explain: "Square brackets create a list comprehension." },
      { q: "Which keyword defines a function?", options: ["function", "def", "fn", "lambda"], answer: 1, explain: "def defines a regular function." },
      { q: "Which collection has unique unordered items?", options: ["list", "set", "tuple", "dict"], answer: 1, explain: "Sets store unique unordered elements." },
      { q: "What does 'is' check?", options: ["Value equality", "Identity (same object)", "Type", "Length"], answer: 1, explain: "`is` checks object identity, not value equality." },
    ],
    tfs: [
      { q: "Python is statically typed.", answer: false, explain: "Python is dynamically typed." },
      { q: "Strings in Python are immutable.", answer: true, explain: "String operations return new strings." },
      { q: "The GIL allows true parallel CPU-bound threading.", answer: false, explain: "GIL prevents simultaneous bytecode execution on threads." },
      { q: "Indentation is part of Python syntax.", answer: true, explain: "Blocks are defined by indentation." },
      { q: "Dict keys must be hashable.", answer: true, explain: "Only hashable types can be keys." },
    ],
    fibs: [
      { q: "Use ______ to open a file with automatic close.", answer: "with", explain: "The with statement uses context managers." },
      { q: "______ is Python's package installer.", answer: "pip", explain: "pip installs packages from PyPI." },
      { q: "A function defined with ______ returns a value without a name.", answer: "lambda", explain: "Lambda expressions create anonymous functions." },
    ],
    sas: [
      { q: "Explain list comprehensions.", model: "A list comprehension builds a new list from an iterable using the form [expr for item in iterable if condition]. It is more concise and often faster than the equivalent for-loop append pattern.", keywords: ["list", "comprehension", "iterable"] },
      { q: "What is the GIL?", model: "The Global Interpreter Lock is a CPython mutex that allows only one thread to execute Python bytecode at a time. It simplifies memory management but limits CPU-bound multi-threading; use multiprocessing or async I/O to scale.", keywords: ["gil", "thread", "cpython", "lock"] },
    ],
  },
  {
    id: "dsa",
    label: "Data Structures & Algorithms",
    keywords: ["data structure", "algorithm", "dsa", "leetcode", "big o", "binary tree", "graph"],
    summary:
      "DSA covers ways to organise data and the algorithms that operate on them. Choosing the right structure dictates time/space complexity, which determines whether code scales.",
    concepts: [
      { title: "Big-O Notation", body: "Describes worst-case growth as input size grows." },
      { title: "Arrays vs Linked Lists", body: "Arrays: O(1) random access; lists: O(1) inserts at head." },
      { title: "Hash Tables", body: "Average O(1) lookup via hashing keys to buckets." },
      { title: "Recursion", body: "Function calls itself; needs a base case." },
    ],
    examples: ["Binary search runs in O(log n)", "BFS uses a queue; DFS uses a stack/recursion"],
    importantPoints: [
      "Always state assumptions (sorted? unique?) before solving.",
      "Trade space for time with hashing.",
      "Recursion needs a base case to terminate.",
    ],
    interviewQs: [
      "Reverse a linked list iteratively and recursively.",
      "Find the kth largest element in O(n) average.",
      "Detect a cycle in a graph.",
    ],
    mcqs: [
      { q: "Binary search runs in…", options: ["O(n)", "O(log n)", "O(n log n)", "O(1)"], answer: 1, explain: "It halves the search space each step." },
      { q: "Which structure is FIFO?", options: ["Stack", "Queue", "Heap", "Tree"], answer: 1, explain: "Queues are first-in, first-out." },
      { q: "Average lookup time of a hash table?", options: ["O(1)", "O(log n)", "O(n)", "O(n²)"], answer: 0, explain: "With a good hash, average lookup is O(1)." },
      { q: "Which traversal visits root, left, right?", options: ["Inorder", "Preorder", "Postorder", "Level order"], answer: 1, explain: "Preorder = root → left → right." },
      { q: "Best case of QuickSort?", options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"], answer: 1, explain: "Balanced partitions give O(n log n)." },
      { q: "Which solves shortest path in unweighted graph?", options: ["DFS", "BFS", "Dijkstra", "Bellman-Ford"], answer: 1, explain: "BFS explores by levels, giving shortest unweighted path." },
    ],
    tfs: [
      { q: "A stack is LIFO.", answer: true, explain: "Last in, first out." },
      { q: "A balanced BST has O(log n) lookup.", answer: true, explain: "Balanced height is log n." },
      { q: "Merge sort is in-place.", answer: false, explain: "It typically needs O(n) extra space." },
      { q: "BFS uses a stack.", answer: false, explain: "BFS uses a queue." },
      { q: "Hash collisions are impossible.", answer: false, explain: "Collisions are handled by chaining or probing." },
    ],
    fibs: [
      { q: "______ notation describes algorithm growth.", answer: "Big-O", explain: "Big-O bounds worst-case complexity." },
      { q: "A ______ uses LIFO order.", answer: "stack", explain: "Stacks are last-in, first-out." },
      { q: "______ first search explores level by level.", answer: "Breadth", explain: "BFS explores neighbours before going deeper." },
    ],
    sas: [
      { q: "Explain time vs space complexity trade-offs.", model: "Time complexity measures operations as input grows; space measures memory. Hashing trades space for time (O(n) memory for O(1) lookups). Streaming reduces space at the cost of repeated work.", keywords: ["time", "space", "complexity"] },
      { q: "When would you use BFS over DFS?", model: "Use BFS when you need the shortest path in an unweighted graph, or when answers are likely close to the source. DFS is better for connectivity, cycle detection, or topological ordering, and uses less memory on deep narrow graphs.", keywords: ["bfs", "dfs", "shortest", "graph"] },
    ],
  },
  {
    id: "sql",
    label: "SQL & Databases",
    keywords: ["sql", "database", "mysql", "postgres", "postgresql", "dbms", "join"],
    summary:
      "SQL is the declarative language for relational databases. You describe the data you want; the query planner decides how to fetch it efficiently using indexes and joins.",
    concepts: [
      { title: "Joins", body: "INNER returns matches; LEFT keeps all left rows; FULL keeps both." },
      { title: "Indexes", body: "B-tree structures that speed up lookups at the cost of writes." },
      { title: "Normalization", body: "Reducing redundancy by splitting tables (1NF–3NF)." },
      { title: "Transactions", body: "ACID guarantees: atomic, consistent, isolated, durable." },
    ],
    examples: ["SELECT name FROM users WHERE active = true", "CREATE INDEX idx_email ON users(email)"],
    importantPoints: [
      "Always parameterize queries to prevent SQL injection.",
      "Indexes speed reads but slow writes.",
      "GROUP BY columns must appear in SELECT unless aggregated.",
    ],
    interviewQs: [
      "Difference between WHERE and HAVING?",
      "Explain the ACID properties.",
      "What is a covering index?",
    ],
    mcqs: [
      { q: "Which join keeps all rows from the left table?", options: ["INNER", "LEFT", "RIGHT", "CROSS"], answer: 1, explain: "LEFT JOIN keeps all left rows; nulls on no match." },
      { q: "Which clause filters groups?", options: ["WHERE", "HAVING", "GROUP BY", "ORDER BY"], answer: 1, explain: "HAVING filters after aggregation." },
      { q: "ACID's 'A' stands for…", options: ["Atomicity", "Access", "Aggregation", "Asynchronous"], answer: 0, explain: "Atomicity means all-or-nothing." },
      { q: "Which is NOT a DDL command?", options: ["CREATE", "ALTER", "DROP", "SELECT"], answer: 3, explain: "SELECT is DML." },
      { q: "Primary key implies…", options: ["NULL allowed", "Unique and NOT NULL", "Foreign reference", "Index optional"], answer: 1, explain: "Primary keys are unique and non-null." },
      { q: "Which index type is most common?", options: ["Hash", "B-tree", "Bitmap", "GiST"], answer: 1, explain: "B-tree indexes are the default in most RDBMS." },
    ],
    tfs: [
      { q: "SQL is case-sensitive for keywords.", answer: false, explain: "Keywords are case-insensitive; identifiers may not be." },
      { q: "An index can slow down INSERT operations.", answer: true, explain: "Each index must be updated on write." },
      { q: "INNER JOIN returns unmatched rows.", answer: false, explain: "Only matching rows are returned." },
      { q: "A view can be queried like a table.", answer: true, explain: "Views are saved queries that look like tables." },
      { q: "NULL equals NULL in SQL.", answer: false, explain: "Comparisons with NULL yield UNKNOWN; use IS NULL." },
    ],
    fibs: [
      { q: "Use ______ to remove duplicate rows in a SELECT.", answer: "DISTINCT", explain: "DISTINCT removes duplicates." },
      { q: "The ______ clause sorts rows.", answer: "ORDER BY", explain: "ORDER BY sorts results." },
      { q: "______ properties guarantee reliable transactions.", answer: "ACID", explain: "Atomic, Consistent, Isolated, Durable." },
    ],
    sas: [
      { q: "Explain the difference between INNER and LEFT JOIN.", model: "INNER JOIN returns only rows that match in both tables. LEFT JOIN returns all rows from the left table and matching rows from the right, filling unmatched right-side columns with NULL.", keywords: ["inner", "left", "join", "null"] },
      { q: "What is database normalization?", model: "Normalization splits tables to reduce redundancy and update anomalies. 1NF removes repeating groups, 2NF removes partial dependencies on composite keys, 3NF removes transitive dependencies.", keywords: ["normalization", "1nf", "redundancy"] },
    ],
  },
  {
    id: "ml",
    label: "Machine Learning",
    keywords: ["machine learning", "ml ", "deep learning", "neural", "ai ", "tensorflow", "pytorch"],
    summary:
      "Machine learning systems learn patterns from data instead of being explicitly programmed. Models are trained by minimising a loss function over a training set and evaluated on held-out data.",
    concepts: [
      { title: "Supervised vs Unsupervised", body: "Supervised uses labels; unsupervised finds structure." },
      { title: "Overfitting", body: "Model memorises training data and fails to generalise." },
      { title: "Gradient Descent", body: "Iterative optimisation by following the negative gradient of the loss." },
      { title: "Train / Val / Test split", body: "Tune on validation, report on test." },
    ],
    examples: ["Linear regression minimises MSE", "Softmax + cross-entropy for classification"],
    importantPoints: [
      "Always hold out a test set you never tune against.",
      "More data usually beats more parameters.",
      "Regularisation (L2, dropout) fights overfitting.",
    ],
    interviewQs: [
      "Bias-variance trade-off?",
      "How does backpropagation work?",
      "Why use a validation set?",
    ],
    mcqs: [
      { q: "Which is a supervised algorithm?", options: ["K-means", "Linear regression", "PCA", "DBSCAN"], answer: 1, explain: "Linear regression learns from labelled data." },
      { q: "Overfitting means the model…", options: ["Underperforms on training data", "Memorises training and generalises poorly", "Has too little capacity", "Is too simple"], answer: 1, explain: "Overfitting = great train, poor test." },
      { q: "Gradient descent updates weights in the direction of…", options: ["Positive gradient", "Negative gradient", "Zero", "Random"], answer: 1, explain: "We step against the gradient to reduce loss." },
      { q: "Which loss is used for binary classification?", options: ["MSE", "MAE", "Binary cross-entropy", "Hinge only"], answer: 2, explain: "Binary cross-entropy is standard." },
      { q: "Dropout helps by…", options: ["Adding parameters", "Randomly disabling neurons during training", "Increasing learning rate", "Removing labels"], answer: 1, explain: "Dropout regularises by randomly zeroing activations." },
      { q: "PCA is used for…", options: ["Classification", "Regression", "Dimensionality reduction", "Clustering"], answer: 2, explain: "PCA reduces dimensionality via top eigenvectors." },
    ],
    tfs: [
      { q: "Unsupervised learning uses labels.", answer: false, explain: "It finds structure without labels." },
      { q: "A higher learning rate always converges faster.", answer: false, explain: "Too high diverges; too low is slow." },
      { q: "Batch normalisation can stabilise training.", answer: true, explain: "It normalises layer inputs per batch." },
      { q: "Cross-validation reduces variance of the estimate.", answer: true, explain: "Averaging across folds gives stabler estimates." },
      { q: "More features always improves the model.", answer: false, explain: "Curse of dimensionality and overfitting risk." },
    ],
    fibs: [
      { q: "______ descent minimises loss iteratively.", answer: "Gradient", explain: "Gradient descent steps against the loss gradient." },
      { q: "Splitting data into train/val/______ avoids leakage.", answer: "test", explain: "The test set is for final reporting." },
      { q: "______ neural networks excel at image tasks.", answer: "Convolutional", explain: "CNNs exploit spatial structure." },
    ],
    sas: [
      { q: "Explain the bias-variance trade-off.", model: "Bias is error from over-simplified models; variance is error from oversensitivity to training data. Reducing one usually increases the other; the goal is a sweet spot that minimises total expected error.", keywords: ["bias", "variance", "tradeoff", "error"] },
      { q: "What is overfitting and how do you fight it?", model: "Overfitting means the model fits noise in training data and fails on new data. Combat with more data, regularisation (L1/L2, dropout), early stopping, simpler models, and cross-validation.", keywords: ["overfit", "regular", "dropout", "validation"] },
    ],
  },
  {
    id: "generic",
    label: "General Tech",
    keywords: [],
    summary:
      "This video covers a technology topic. While we don't have a deep template for it, the generated quiz tests universal software-engineering reasoning that applies broadly.",
    concepts: [
      { title: "Abstraction", body: "Hide complexity behind a simple interface." },
      { title: "Trade-offs", body: "Every choice exchanges one property (e.g. speed) for another (e.g. memory)." },
      { title: "Testing", body: "Automated tests catch regressions early." },
      { title: "Source Control", body: "Git tracks history and enables collaboration." },
    ],
    examples: ["git commit -m 'feat: add quiz'", "unit tests verify a single behaviour"],
    importantPoints: [
      "Read documentation before guessing.",
      "Prefer clarity over cleverness.",
      "Measure before optimising.",
    ],
    interviewQs: [
      "Walk through your debugging process.",
      "How do you keep code maintainable?",
      "How do you decide between two libraries?",
    ],
    mcqs: [
      { q: "What does an API stand for?", options: ["Application Programming Interface", "Applied Process Index", "Application Protocol Interchange", "Async Process Invocation"], answer: 0, explain: "API = Application Programming Interface." },
      { q: "Git is a…", options: ["Compiler", "Distributed version control system", "Database", "Build tool"], answer: 1, explain: "Git is a distributed VCS." },
      { q: "HTTP status 404 means…", options: ["Server error", "Not found", "Unauthorized", "Success"], answer: 1, explain: "404 = resource not found." },
      { q: "Which is NOT a programming paradigm?", options: ["Functional", "Object-oriented", "Procedural", "Encrypted"], answer: 3, explain: "Encryption is not a paradigm." },
      { q: "What does CI/CD stand for?", options: ["Code Inspection / Code Delivery", "Continuous Integration / Continuous Deployment", "Compile Independent / Container Deploy", "Central Index / Central Deploy"], answer: 1, explain: "CI/CD = Continuous Integration & Deployment." },
      { q: "REST APIs typically use…", options: ["SOAP envelopes", "HTTP verbs", "GraphQL only", "Raw TCP"], answer: 1, explain: "REST uses HTTP verbs (GET/POST/PUT/DELETE)." },
    ],
    tfs: [
      { q: "HTTPS encrypts traffic between client and server.", answer: true, explain: "TLS encrypts the connection." },
      { q: "JSON stands for JavaScript Object Notation.", answer: true, explain: "JSON is a text format for structured data." },
      { q: "Unit tests should depend on a real database.", answer: false, explain: "Unit tests mock dependencies; integration tests touch the DB." },
      { q: "Version control is optional for team projects.", answer: false, explain: "Teams require version control to collaborate." },
      { q: "Code reviews catch bugs before production.", answer: true, explain: "Reviews are a key quality gate." },
    ],
    fibs: [
      { q: "______ is the most popular distributed VCS.", answer: "Git", explain: "Git dominates version control." },
      { q: "HTTP status ______ means OK.", answer: "200", explain: "200 = success." },
      { q: "______ is JavaScript's standard data interchange format.", answer: "JSON", explain: "JSON is ubiquitous for APIs." },
    ],
    sas: [
      { q: "Describe your approach to debugging a failing program.", model: "Reproduce the bug reliably, narrow the failing input, read error messages and stack traces, form a hypothesis, test it with logs or a debugger, fix the smallest possible change, then add a regression test.", keywords: ["reproduce", "log", "test", "hypothesis"] },
      { q: "Why is version control important?", model: "Version control tracks history, enables collaboration through branches and merges, lets you revert mistakes, and supports code review and continuous integration workflows.", keywords: ["history", "branch", "collaborate", "revert"] },
    ],
  },
];

export function detectTopic(title: string): TopicBank {
  const t = title.toLowerCase();
  for (const b of TOPIC_BANKS) {
    if (b.keywords.some((k) => t.includes(k))) return b;
  }
  return TOPIC_BANKS[TOPIC_BANKS.length - 1]; // generic
}
