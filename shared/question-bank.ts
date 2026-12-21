import type { Question } from './types';

// Seed adaptive question bank (difficulty 1 = Beginner, 5 = Expert)
export const QUESTION_BANK: Question[] = [
  // -------------------- JavaScript --------------------
  {
    id: 'js-1', skillId: 'javascript', categoryId: 'programming-languages', type: 'mcq', difficulty: 1,
    prompt: 'Which declaration creates a block-scoped variable that cannot be reassigned?',
    options: ['var', 'let', 'const', 'static'], correctOptionIndex: 2,
    explanation: '`const` is block-scoped and prevents reassigning the binding (though objects held by it can still be mutated).',
  },
  {
    id: 'js-2', skillId: 'javascript', categoryId: 'programming-languages', type: 'mcq', difficulty: 2,
    prompt: 'What does `Array.prototype.map()` return?',
    options: ['The original mutated array', 'A new array with transformed elements', 'The first matching element', 'A boolean indicating whether all items matched'],
    correctOptionIndex: 1,
    explanation: '`map()` creates a new array of the same length containing the return value of the callback for each item.',
  },
  {
    id: 'js-3', skillId: 'javascript', categoryId: 'programming-languages', type: 'mcq', difficulty: 3,
    prompt: 'In the JavaScript event loop, which queue has higher priority after the current call stack empties?',
    options: ['Macrotask queue (setTimeout)', 'Microtask queue (Promise callbacks)', 'UI paint queue', 'Network I/O queue'],
    correctOptionIndex: 1,
    explanation: 'All queued microtasks (Promise `.then`/`.catch`, `queueMicrotask`) drain before the next macrotask runs.',
  },
  {
    id: 'js-4', skillId: 'javascript', categoryId: 'programming-languages', type: 'descriptive', difficulty: 4,
    prompt: 'Explain closures in JavaScript and give one practical use case (e.g., debouncing, private state, or factory functions).',
    rubricKeywords: ['lexical', 'scope', 'outer', 'remember', 'private', 'state', 'debounce', 'function', 'return'],
    rubricGuidance: 'Strong answers mention lexical scope, inner function retaining access to outer variables after the outer function returns, and a real practical use case.',
    explanation: 'A closure pairs a function with its lexical environment, allowing inner functions to retain access to outer bindings.',
    followUpHint: 'How might closures accidentally cause memory retention in long-lived listeners?',
  },
  {
    id: 'js-5', skillId: 'javascript', categoryId: 'programming-languages', type: 'scenario', difficulty: 5,
    prompt: 'A dashboard triggers 10 rapid search requests on keystrokes and sometimes displays stale results from an earlier slower request. How would you prevent this race condition cleanly?',
    rubricKeywords: ['debounce', 'abortcontroller', 'cancel', 'signal', 'sequence', 'ignore', 'stale', 'race'],
    rubricGuidance: 'Look for debouncing + AbortController cancellation or tracking the latest request ID so out-of-order responses never overwrite newer state.',
    explanation: 'Combine debouncing to reduce calls with `AbortController` (or a request sequence counter) to ignore/cancel superseded responses.',
  },

  // -------------------- TypeScript --------------------
  {
    id: 'ts-1', skillId: 'typescript', categoryId: 'programming-languages', type: 'mcq', difficulty: 1,
    prompt: 'What is the main benefit of TypeScript over plain JavaScript?',
    options: ['Faster native CPU execution in browsers', 'Static type checking at compile time', 'Automatic database indexing', 'Built-in CSS styling'],
    correctOptionIndex: 1,
    explanation: 'TypeScript catches type mismatches during development and improves editor tooling; types are erased at runtime.',
  },
  {
    id: 'ts-2', skillId: 'typescript', categoryId: 'programming-languages', type: 'mcq', difficulty: 2,
    prompt: 'Which type forces you to narrow or check the value before calling methods on it?',
    options: ['any', 'unknown', 'object', 'never'],
    correctOptionIndex: 1,
    explanation: '`unknown` is the type-safe counterpart of `any`: you must narrow it with type guards before operating on it.',
  },
  {
    id: 'ts-3', skillId: 'typescript', categoryId: 'programming-languages', type: 'mcq', difficulty: 3,
    prompt: 'What does `Partial<User>` produce?',
    options: ['Makes every property of User required', 'Makes every property of User optional', 'Removes all methods from User', 'Makes every property readonly'],
    correctOptionIndex: 1,
    explanation: '`Partial<T>` constructs a type with all properties of `T` set to optional (`?`).',
  },
  {
    id: 'ts-4', skillId: 'typescript', categoryId: 'programming-languages', type: 'descriptive', difficulty: 4,
    prompt: 'Why is TypeScript alone not enough to validate data coming from an external API or user upload? How do you bridge that gap?',
    rubricKeywords: ['runtime', 'erased', 'compile', 'zod', 'schema', 'validate', 'parse', 'boundary', 'type guard'],
    rubricGuidance: 'Explain that TypeScript types are erased at runtime and recommend runtime schema validation (e.g., Zod) or explicit type guards at API boundaries.',
    explanation: 'Because TypeScript types disappear at runtime, validate untrusted JSON/input with Zod or custom type guards.',
  },

  // -------------------- React --------------------
  {
    id: 'react-1', skillId: 'react', categoryId: 'web-development', type: 'mcq', difficulty: 1,
    prompt: 'Why should items rendered with `.map()` in React include a stable `key` prop?',
    options: ['To apply CSS styles faster', 'To help React identify which items changed, added, or removed', 'To sort the array automatically', 'To enable server-side routing'],
    correctOptionIndex: 1,
    explanation: 'Stable keys preserve component state and DOM identity correctly during reconciliation.',
  },
  {
    id: 'react-2', skillId: 'react', categoryId: 'web-development', type: 'mcq', difficulty: 2,
    prompt: 'When does a `useEffect` with an empty dependency array `[]` run?',
    options: ['On every render', 'Once after the initial mount (and cleanup on unmount)', 'Never', 'Before the component mounts'],
    correctOptionIndex: 1,
    explanation: 'An empty dependency array tells React the effect depends on no reactive values, so it runs after mount.',
  },
  {
    id: 'react-3', skillId: 'react', categoryId: 'web-development', type: 'mcq', difficulty: 3,
    prompt: 'Which pattern avoids unnecessary derived state bugs in React?',
    options: ['Mirroring props into useState and syncing with useEffect', 'Computing derived values directly during render (memoizing only if expensive)', 'Storing all values in window globals', 'Using nested setTimeout calls'],
    correctOptionIndex: 1,
    explanation: 'Computing derived state during render keeps a single source of truth and avoids extra render passes.',
  },
  {
    id: 'react-4', skillId: 'react', categoryId: 'web-development', type: 'descriptive', difficulty: 4,
    prompt: 'How would you diagnose and fix a React page that feels sluggish when typing into a search input over a large list?',
    rubricKeywords: ['profile', 're-render', 'debounce', 'memo', 'usememo', 'virtualize', 'deferred', 'state', 'colocate'],
    rubricGuidance: 'Look for profiling first, colocating state, debouncing/`useDeferredValue`, list virtualization, and targeted memoization.',
    explanation: 'Profile with React DevTools, colocate input state, use `useDeferredValue`/debounce, virtualize long lists, and avoid broad context churn.',
  },

  // -------------------- Next.js --------------------
  {
    id: 'next-1', skillId: 'nextjs', categoryId: 'web-development', type: 'mcq', difficulty: 2,
    prompt: 'In the Next.js App Router, what is a component by default if you do NOT add `"use client"`?',
    options: ['A Client Component', 'A Server Component', 'A Web Worker', 'A Static Image'],
    correctOptionIndex: 1,
    explanation: 'App Router components default to React Server Components, keeping server-only logic and heavy dependencies off the client bundle.',
  },
  {
    id: 'next-2', skillId: 'nextjs', categoryId: 'web-development', type: 'mcq', difficulty: 3,
    prompt: 'Why should secrets like `GEMINI_API_KEY` never be prefixed with `NEXT_PUBLIC_`?',
    options: ['Next.js rejects underscores in env vars', 'NEXT_PUBLIC_ variables are inlined into the browser bundle and exposed to every user', 'They disable TypeScript checking', 'They slow down CSS compilation'],
    correctOptionIndex: 1,
    explanation: 'Any variable prefixed with `NEXT_PUBLIC_` is embedded into client-side JS and visible publicly.',
  },
  {
    id: 'next-3', skillId: 'nextjs', categoryId: 'web-development', type: 'descriptive', difficulty: 4,
    prompt: 'When would you choose Server Components vs Client Components in a Next.js App Router career dashboard?',
    rubricKeywords: ['server', 'client', 'interactivity', 'state', 'hook', 'bundle', 'secret', 'data', 'fetch'],
    rubricGuidance: 'Server Components for initial layout, data fetching, secrets, and zero-JS static UI; Client Components for interactive forms, hooks, animations, and browser APIs.',
    explanation: 'Push `"use client"` down to interactive leaves while keeping data loading, secrets, and static shells on the server.',
  },

  // -------------------- Python --------------------
  {
    id: 'py-1', skillId: 'python', categoryId: 'programming-languages', type: 'mcq', difficulty: 1,
    prompt: 'Which Python data structure is ordered, mutable, and allows duplicate elements?',
    options: ['set', 'tuple', 'list', 'frozenset'],
    correctOptionIndex: 2,
    explanation: '`list` is ordered, mutable, and permits duplicate values.',
  },
  {
    id: 'py-2', skillId: 'python', categoryId: 'programming-languages', type: 'mcq', difficulty: 2,
    prompt: 'What is the average time complexity of checking `x in my_dict` in Python?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctOptionIndex: 0,
    explanation: 'Python dictionaries are hash tables, giving O(1) average lookup by key.',
  },
  {
    id: 'py-3', skillId: 'python', categoryId: 'programming-languages', type: 'mcq', difficulty: 3,
    prompt: 'Why is using a mutable default argument like `def add_item(x, items=[]):` usually a bug?',
    options: ['Python throws a SyntaxError', 'The default list is created once at function definition and shared across calls', 'Lists cannot be passed as arguments', 'It forces recursion'],
    correctOptionIndex: 1,
    explanation: 'Default values are evaluated once when `def` executes; use `items=None` and initialize inside the function.',
  },
  {
    id: 'py-4', skillId: 'python', categoryId: 'programming-languages', type: 'descriptive', difficulty: 4,
    prompt: 'Compare lists and generators in Python. When should you prefer a generator?',
    rubricKeywords: ['memory', 'lazy', 'yield', 'iteration', 'stream', 'large', 'once', 'iterator'],
    rubricGuidance: 'Generators yield items lazily one at a time, drastically reducing memory usage for large streams/files; lists support random indexing and multiple passes.',
    explanation: 'Generators compute values on demand using `yield`, ideal for large datasets or pipelines where full in-memory storage is wasteful.',
  },

  // -------------------- SQL & DBMS --------------------
  {
    id: 'sql-1', skillId: 'sql', categoryId: 'programming-languages', type: 'mcq', difficulty: 1,
    prompt: 'Which SQL clause filters rows BEFORE grouping with `GROUP BY`?',
    options: ['HAVING', 'WHERE', 'ORDER BY', 'LIMIT'],
    correctOptionIndex: 1,
    explanation: '`WHERE` filters individual rows before aggregation; `HAVING` filters grouped results after aggregation.',
  },
  {
    id: 'sql-2', skillId: 'sql', categoryId: 'programming-languages', type: 'mcq', difficulty: 2,
    prompt: 'What does a `LEFT JOIN` between tables A and B return?',
    options: ['Only matching rows in both A and B', 'All rows from A, with NULLs where no match exists in B', 'All rows from B only', 'The Cartesian product of A and B'],
    correctOptionIndex: 1,
    explanation: '`LEFT JOIN` preserves every row from the left table (A) and fills unmatched right-table columns with NULL.',
  },
  {
    id: 'sql-3', skillId: 'sql', categoryId: 'programming-languages', type: 'mcq', difficulty: 3,
    prompt: 'Which index trade-off is most accurate in relational databases?',
    options: ['Indexes speed up reads and writes equally', 'Indexes speed up selective reads but add storage and write overhead', 'Indexes delete duplicate rows automatically', 'Indexes replace foreign keys'],
    correctOptionIndex: 1,
    explanation: 'Every INSERT/UPDATE/DELETE must keep indexes consistent, trading write overhead and space for faster lookups.',
  },
  {
    id: 'sql-4', skillId: 'sql', categoryId: 'programming-languages', type: 'descriptive', difficulty: 4,
    prompt: 'Explain the ACID properties of database transactions using a simple money-transfer example.',
    rubricKeywords: ['atomicity', 'consistency', 'isolation', 'durability', 'rollback', 'commit', 'concurrent', 'crash'],
    rubricGuidance: 'Cover Atomicity (all-or-nothing debit/credit), Consistency (constraints/totals preserved), Isolation (concurrent transfers safe), Durability (survives crash after commit).',
    explanation: 'ACID guarantees reliable transactions even under concurrent load or sudden crashes.',
  },

  // -------------------- DSA --------------------
  {
    id: 'dsa-1', skillId: 'dsa', categoryId: 'cs-fundamentals', type: 'mcq', difficulty: 1,
    prompt: 'What is the time complexity of binary search on a sorted array of size n?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
    correctOptionIndex: 1,
    explanation: 'Binary search halves the remaining search space each step, taking O(log n) time.',
  },
  {
    id: 'dsa-2', skillId: 'dsa', categoryId: 'cs-fundamentals', type: 'mcq', difficulty: 2,
    prompt: 'Which data structure naturally powers Breadth-First Search (BFS) on a graph?',
    options: ['Stack', 'Queue', 'Min-Heap only', 'Disjoint Set'],
    correctOptionIndex: 1,
    explanation: 'A FIFO queue explores nodes layer by layer, guaranteeing shortest paths in unweighted graphs.',
  },
  {
    id: 'dsa-3', skillId: 'dsa', categoryId: 'cs-fundamentals', type: 'mcq', difficulty: 3,
    prompt: 'When is dynamic programming applicable to a problem?',
    options: ['Only when sorting is required', 'When it exhibits optimal substructure and overlapping subproblems', 'Only on linked lists', 'When greedy always fails and graphs have negative cycles'],
    correctOptionIndex: 1,
    explanation: 'DP avoids recomputing overlapping subproblems by caching results (memoization or tabulation).',
  },
  {
    id: 'dsa-4', skillId: 'dsa', categoryId: 'cs-fundamentals', type: 'descriptive', difficulty: 4,
    prompt: 'How would you detect a cycle in a singly linked list in O(n) time and O(1) extra space? Explain why it works.',
    rubricKeywords: ['slow', 'fast', 'floyd', 'tortoise', 'hare', 'pointer', 'meet', 'o(1)', 'cycle'],
    rubricGuidance: 'Floyd’s cycle detection: slow moves 1 step, fast moves 2 steps; inside a cycle the relative gap shrinks by 1 each iteration so they must meet.',
    explanation: 'Two pointers moving at speeds 1 and 2 inevitably collide if a cycle exists, using O(1) space.',
  },

  // -------------------- Cloud Firestore & Firebase --------------------
  {
    id: 'fs-1', skillId: 'firestore', categoryId: 'databases', type: 'mcq', difficulty: 2,
    prompt: 'Which design constraint is TRUE about Cloud Firestore documents?',
    options: ['Documents have a maximum size of 1 MiB', 'Firestore supports native SQL JOINs across collections', 'A single document can safely sustain 50,000 writes/second', 'Security rules allow all reads by default forever'],
    correctOptionIndex: 0,
    explanation: 'Firestore documents are capped at 1 MiB, lack joins (so display fields are often denormalized), and should follow deny-by-default rules.',
  },
  {
    id: 'fs-2', skillId: 'firestore', categoryId: 'databases', type: 'descriptive', difficulty: 3,
    prompt: 'Why should Hireable denormalize `skillName` and `categoryName` inside `users/{uid}/userSkills/{skillId}` in Firestore?',
    rubricKeywords: ['join', 'read', 'cost', 'latency', 'denormalize', 'single', 'query', 'fan-out'],
    rubricGuidance: 'Mention lack of server-side joins, reducing extra document reads/cost, faster dashboard rendering, and updating carefully if the master catalogue changes.',
    explanation: 'Denormalizing frequently displayed fields cuts Firestore read costs and keeps UI views fast with single-collection queries.',
  },

  // -------------------- Machine Learning & GenAI --------------------
  {
    id: 'ml-1', skillId: 'machine-learning', categoryId: 'ai-ml', type: 'mcq', difficulty: 1,
    prompt: 'What does overfitting mean in machine learning?',
    options: ['The model performs poorly on both train and test sets', 'The model memorizes training noise and generalizes poorly to unseen data', 'The dataset is too clean', 'Training takes less than one second'],
    correctOptionIndex: 1,
    explanation: 'Overfitting occurs when a model has high variance and fits training-specific patterns that do not generalize.',
  },
  {
    id: 'ml-2', skillId: 'machine-learning', categoryId: 'ai-ml', type: 'mcq', difficulty: 3,
    prompt: 'On a heavily imbalanced dataset (e.g., 1% fraud), why is raw accuracy misleading?',
    options: ['Accuracy is always 0%', 'A trivial model predicting "not fraud" gets 99% accuracy while catching zero fraud', 'Precision becomes undefined above 90%', 'ROC curves cannot be plotted'],
    correctOptionIndex: 1,
    explanation: 'Use precision, recall, F1, or PR-AUC to evaluate rare-class performance meaningfully.',
  },
  {
    id: 'rag-1', skillId: 'rag', categoryId: 'generative-ai', type: 'mcq', difficulty: 2,
    prompt: 'What is the primary goal of Retrieval-Augmented Generation (RAG)?',
    options: ['Training a brand new LLM from scratch', 'Grounding model responses in relevant retrieved documents to improve factual accuracy', 'Compressing images for mobile browsers', 'Replacing authentication systems'],
    correctOptionIndex: 1,
    explanation: 'RAG fetches relevant context at query time so the LLM can answer with up-to-date, cited evidence.',
  },
  {
    id: 'llm-1', skillId: 'llm-apps', categoryId: 'generative-ai', type: 'descriptive', difficulty: 3,
    prompt: 'Design two practical safeguards to prevent an AI resume assistant from hallucinating metrics or employers on a candidate’s resume.',
    rubricKeywords: ['prompt', 'ground', 'source', 'placeholder', 'verify', 'review', 'diff', 'temperature', 'constraint', 'human'],
    rubricGuidance: 'Look for strict system prompting with bracketed placeholders, side-by-side user approval/diffing, low temperature, and checking numeric/entity diffs against source text.',
    explanation: 'Combine strict prompt constraints, user-facing diff approval, and automated checks that flag newly introduced numbers or organizations.',
  },

  // -------------------- REST APIs & System Design --------------------
  {
    id: 'rest-1', skillId: 'rest-api', categoryId: 'backend-development', type: 'mcq', difficulty: 2,
    prompt: 'Which HTTP status code best indicates a request was well-formed syntactically, understood, and rejected because the user lacks permission?',
    options: ['401 Unauthorized', '403 Forbidden', '404 Not Found', '500 Internal Server Error'],
    correctOptionIndex: 1,
    explanation: '`401` means unauthenticated; `403` means authenticated but not authorized to access the resource.',
  },
  {
    id: 'rest-2', skillId: 'rest-api', categoryId: 'backend-development', type: 'mcq', difficulty: 3,
    prompt: 'Which HTTP method is defined as idempotent by default?',
    options: ['POST', 'PUT', 'Both POST and CONNECT', 'None'],
    correctOptionIndex: 1,
    explanation: 'Repeating an identical `PUT` request produces the same server state as executing it once.',
  },
  {
    id: 'sys-1', skillId: 'system-design', categoryId: 'software-engineering', type: 'scenario', difficulty: 4,
    prompt: 'Parsing uploaded PDF resumes with an LLM takes 8–15 seconds per file. Why shouldn’t you block the main synchronous request indefinitely, and how would you architect it on Firebase/GCP?',
    rubricKeywords: ['async', 'queue', 'cloud tasks', 'storage', 'trigger', 'status', 'progress', 'retry', 'backoff', 'timeout'],
    rubricGuidance: 'Recommend uploading to Cloud Storage, enqueueing a Cloud Tasks background job, tracking status in Firestore (`pending`/`done`/`failed`), retries with backoff, and showing progressive UI updates.',
    explanation: 'Offload slow parsing/AI work to Cloud Tasks or async workers, store progress in Firestore, and stream/poll updates gracefully.',
  },

  // -------------------- Git & Testing --------------------
  {
    id: 'git-1', skillId: 'git', categoryId: 'software-engineering', type: 'mcq', difficulty: 1,
    prompt: 'Which command creates a new branch and switches to it in modern Git?',
    options: ['git switch -c feature/login', 'git init feature/login', 'git commit -b feature/login', 'git clone -b feature/login'],
    correctOptionIndex: 0,
    explanation: '`git switch -c <branch>` (or legacy `git checkout -b <branch>`) creates and switches to the new branch.',
  },
  {
    id: 'test-1', skillId: 'testing', categoryId: 'software-engineering', type: 'mcq', difficulty: 2,
    prompt: 'What distinguishes a unit test from an end-to-end (E2E) test?',
    options: ['Unit tests require a live production database', 'Unit tests isolate small functions/modules quickly; E2E tests verify full user flows across the stack', 'E2E tests only run in TypeScript', 'There is no difference'],
    correctOptionIndex: 1,
    explanation: 'Unit tests give fast, isolated feedback; E2E tests (e.g., Playwright) verify critical user journeys end to end.',
  },

  // -------------------- Communication & Soft Skills --------------------
  {
    id: 'comm-1', skillId: 'communication', categoryId: 'soft-skills', type: 'descriptive', difficulty: 2,
    prompt: 'Use the STAR structure (Situation, Task, Action, Result) to outline how you resolved a technical blocker or disagreement in a team project.',
    rubricKeywords: ['situation', 'task', 'action', 'result', 'team', 'resolved', 'outcome', 'learned', 'measure'],
    rubricGuidance: 'Check for clear separation of context, personal responsibility/actions (not just "we"), and a truthful outcome or takeaway.',
    explanation: 'Concise STAR answers highlight your personal ownership, reasoning, and measurable or concrete outcome.',
  },
];

// Fallback questions for any skill that doesn't yet have dedicated items
export function buildQuestionsForSkill(
  skillId: string,
  skillName: string,
  categoryId: string,
  startDifficulty: number
): Question[] {
  const dedicated = QUESTION_BANK.filter((q) => q.skillId === skillId);
  if (dedicated.length >= 3) {
    // Sort starting close to diagnostic difficulty, mix mcq + descriptive
    return [...dedicated].sort(
      (a, b) => Math.abs(a.difficulty - startDifficulty) - Math.abs(b.difficulty - startDifficulty)
    );
  }
  const sameCategory = QUESTION_BANK.filter(
    (q) => q.categoryId === categoryId && q.skillId !== skillId
  );
  const dynamicPrompts: Question[] = [
    {
      id: `${skillId}-dyn-1`,
      skillId,
      categoryId,
      type: 'descriptive',
      difficulty: Math.max(1, Math.min(5, startDifficulty)),
      prompt: `Explain the core fundamentals of ${skillName} and describe one concrete problem or task where it is the right tool.`,
      rubricKeywords: [skillName.toLowerCase(), 'problem', 'example', 'use', 'trade-off', 'because', 'project', 'result'],
      rubricGuidance: `Evaluate whether the candidate accurately explains ${skillName} concepts, gives a grounded use case, and notes practical considerations.`,
      explanation: `Clear fundamentals plus a specific real-world example demonstrate working knowledge of ${skillName}.`,
    },
    {
      id: `${skillId}-dyn-2`,
      skillId,
      categoryId,
      type: 'scenario',
      difficulty: Math.max(1, Math.min(5, startDifficulty + 1)),
      prompt: `Imagine you join a team project that uses ${skillName} heavily, and a feature relying on it starts failing or underperforming. Walk through how you would debug and verify your fix.`,
      rubricKeywords: ['reproduce', 'logs', 'isolate', 'test', 'root cause', 'verify', 'monitor', 'rollback', 'document'],
      rubricGuidance: 'Look for systematic debugging: reproduce, check evidence/logs, isolate root cause, test fix, and prevent regressions.',
      explanation: 'Structured debugging shows practical competence even beyond memorized syntax.',
    },
    {
      id: `${skillId}-dyn-3`,
      skillId,
      categoryId,
      type: 'descriptive',
      difficulty: Math.max(1, Math.min(5, startDifficulty - 1)),
      prompt: `What is one common mistake beginners make with ${skillName}, and how do you avoid it in your own work?`,
      rubricKeywords: ['mistake', 'avoid', 'best practice', 'edge', 'check', 'review', 'test', 'learn'],
      rubricGuidance: 'Assess self-awareness, understanding of pitfalls, and preventive habits.',
      explanation: 'Recognizing pitfalls early indicates growing practical maturity.',
    },
  ];
  return [...dedicated, ...sameCategory.slice(0, 1), ...dynamicPrompts];
}
