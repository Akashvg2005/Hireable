import type { Skill, SkillCategory, SkillRelationship } from './types';

// 17 initial categories directly matching PRD Section 7.2
export const SKILL_CATEGORIES: SkillCategory[] = [
  { id: 'programming-languages', name: 'Programming Languages', description: 'Core general-purpose and systems languages.' },
  { id: 'web-development', name: 'Web Development', description: 'Frontend frameworks, HTML/CSS, accessibility, and browser APIs.' },
  { id: 'backend-development', name: 'Backend Development', description: 'APIs, servers, microservices, auth, and distributed systems.' },
  { id: 'ai-ml', name: 'AI & Machine Learning', description: 'Supervised/unsupervised learning, deep learning, and MLOps.' },
  { id: 'generative-ai', name: 'Generative AI', description: 'LLMs, prompt engineering, RAG, agents, and evaluation.' },
  { id: 'computer-vision', name: 'Computer Vision', description: 'Image processing, detection, segmentation, and OpenCV.' },
  { id: 'data-science', name: 'Data Science', description: 'Statistics, EDA, visualization, and analytical workflows.' },
  { id: 'databases', name: 'Databases', description: 'Relational, NoSQL, indexing, and query optimization.' },
  { id: 'cloud', name: 'Cloud', description: 'GCP, AWS, Azure, Firebase, and serverless architectures.' },
  { id: 'devops', name: 'DevOps', description: 'CI/CD, containers, IaC, observability, and Linux.' },
  { id: 'cybersecurity', name: 'Cybersecurity', description: 'Application security, IAM, OWASP, and secure design.' },
  { id: 'cs-fundamentals', name: 'CS Fundamentals', description: 'DSA, OOP, OS, DBMS, and computer networks.' },
  { id: 'software-engineering', name: 'Software Engineering', description: 'Git, testing, system design, and engineering practices.' },
  { id: 'design', name: 'Design', description: 'UI/UX, Figma, wireframing, and user research.' },
  { id: 'management', name: 'Management', description: 'Product management, agile delivery, and stakeholder alignment.' },
  { id: 'business', name: 'Business', description: 'Business analysis, strategy, Excel, and market research.' },
  { id: 'soft-skills', name: 'Soft Skills', description: 'Communication, teamwork, leadership, and structured problem solving.' },
];

export const SKILLS_CATALOGUE: Skill[] = [
  // Programming Languages
  { id: 'python', name: 'Python', categoryId: 'programming-languages', aliases: ['py', 'python3'], description: 'Versatile language for backend, data science, and AI/ML.' },
  { id: 'javascript', name: 'JavaScript', categoryId: 'programming-languages', aliases: ['js', 'es6', 'ecmascript'], description: 'Core language of the web platform.' },
  { id: 'typescript', name: 'TypeScript', categoryId: 'programming-languages', aliases: ['ts'], description: 'Statically typed superset of JavaScript.' },
  { id: 'java', name: 'Java', categoryId: 'programming-languages', aliases: ['jdk', 'core java'], description: 'Object-oriented language widely used in enterprise backends and DSA.' },
  { id: 'cpp', name: 'C++', categoryId: 'programming-languages', aliases: ['c++', 'cplusplus'], description: 'High-performance systems and competitive programming language.' },
  { id: 'c', name: 'C', categoryId: 'programming-languages', aliases: ['c language'], description: 'Low-level procedural systems programming language.' },
  { id: 'sql', name: 'SQL', categoryId: 'programming-languages', aliases: ['structured query language', 't-sql', 'plsql'], description: 'Declarative language for relational database querying.' },
  { id: 'go', name: 'Go', categoryId: 'programming-languages', aliases: ['golang'], description: 'Concurrent, compiled language for cloud-native services.' },

  // Web Development
  { id: 'html-css', name: 'HTML & CSS', categoryId: 'web-development', aliases: ['html', 'css', 'html5', 'css3', 'semantic html'], description: 'Core markup and responsive styling foundations.' },
  { id: 'react', name: 'React', categoryId: 'web-development', aliases: ['reactjs', 'react.js'], description: 'Component-based UI library for modern web apps.' },
  { id: 'nextjs', name: 'Next.js', categoryId: 'web-development', aliases: ['next', 'next.js'], description: 'Full-stack React framework with SSR, routing, and API routes.' },
  { id: 'tailwind', name: 'Tailwind CSS', categoryId: 'web-development', aliases: ['tailwindcss', 'tailwind'], description: 'Utility-first CSS framework for rapid UI development.' },
  { id: 'web-accessibility', name: 'Web Accessibility (WCAG)', categoryId: 'web-development', aliases: ['a11y', 'wcag', 'aria'], description: 'Building inclusive interfaces usable with assistive tech.' },
  { id: 'state-management', name: 'State Management', categoryId: 'web-development', aliases: ['redux', 'zustand', 'context api'], description: 'Predictable client and server state patterns.' },

  // Backend Development
  { id: 'nodejs', name: 'Node.js', categoryId: 'backend-development', aliases: ['node', 'node.js'], description: 'JavaScript runtime for scalable backend APIs.' },
  { id: 'express', name: 'Express.js', categoryId: 'backend-development', aliases: ['express', 'expressjs'], description: 'Minimalist web framework for Node.js APIs.' },
  { id: 'rest-api', name: 'REST API Design', categoryId: 'backend-development', aliases: ['rest', 'restful', 'rest apis', 'api design'], description: 'Resource modeling, HTTP semantics, pagination, and versioning.' },
  { id: 'graphql', name: 'GraphQL', categoryId: 'backend-development', aliases: ['gql'], description: 'Schema-driven query language for APIs.' },
  { id: 'auth-oauth', name: 'Authentication & OAuth', categoryId: 'backend-development', aliases: ['oauth', 'oauth2', 'jwt', 'oidc', 'firebase auth'], description: 'Secure identity, sessions, tokens, and RBAC.' },
  { id: 'fastapi', name: 'FastAPI', categoryId: 'backend-development', aliases: ['fast api'], description: 'High-performance Python API framework with OpenAPI.' },

  // AI & ML
  { id: 'machine-learning', name: 'Machine Learning', categoryId: 'ai-ml', aliases: ['ml', 'scikit-learn', 'sklearn'], description: 'Feature engineering, model training, validation, and metrics.' },
  { id: 'deep-learning', name: 'Deep Learning', categoryId: 'ai-ml', aliases: ['dl', 'neural networks'], description: 'Neural architectures, backpropagation, and regularization.' },
  { id: 'pytorch', name: 'PyTorch', categoryId: 'ai-ml', aliases: ['torch'], description: 'Dynamic deep learning framework for research and production.' },
  { id: 'tensorflow', name: 'TensorFlow', categoryId: 'ai-ml', aliases: ['tf', 'keras'], description: 'End-to-end machine learning and deep learning platform.' },
  { id: 'nlp', name: 'Natural Language Processing', categoryId: 'ai-ml', aliases: ['nlp', 'text mining'], description: 'Text representation, transformers, and sequence modeling.' },

  // Generative AI
  { id: 'llm-apps', name: 'LLM Application Development', categoryId: 'generative-ai', aliases: ['llms', 'llm', 'genai', 'generative ai', 'gemini', 'openai'], description: 'Integrating foundation models safely into products.' },
  { id: 'prompt-engineering', name: 'Prompt Engineering', categoryId: 'generative-ai', aliases: ['prompting', 'structured outputs'], description: 'Designing reliable prompts, schemas, and evaluation loops.' },
  { id: 'rag', name: 'RAG (Retrieval-Augmented Generation)', categoryId: 'generative-ai', aliases: ['rag', 'vector search', 'embeddings'], description: 'Grounding LLM outputs in private knowledge bases.' },
  { id: 'ai-evaluation', name: 'AI Evaluation & Guardrails', categoryId: 'generative-ai', aliases: ['evals', 'hallucination'], description: 'Measuring grounding, accuracy, latency, and safety.' },

  // Computer Vision
  { id: 'opencv', name: 'OpenCV', categoryId: 'computer-vision', aliases: ['open cv'], description: 'Real-time image processing and computer vision utilities.' },
  { id: 'object-detection', name: 'Object Detection', categoryId: 'computer-vision', aliases: ['yolo', 'cnn', 'image classification'], description: 'Detection, localization, and evaluation (mAP, IoU).' },

  // Data Science
  { id: 'pandas-numpy', name: 'Pandas & NumPy', categoryId: 'data-science', aliases: ['pandas', 'numpy'], description: 'Tabular manipulation and vectorized numerical computing.' },
  { id: 'statistics', name: 'Statistics & Probability', categoryId: 'data-science', aliases: ['stats', 'hypothesis testing', 'a/b testing'], description: 'Distributions, inference, p-values, and experiment design.' },
  { id: 'data-visualization', name: 'Data Visualization', categoryId: 'data-science', aliases: ['tableau', 'power bi', 'matplotlib', 'bi'], description: 'Clear storytelling with charts and dashboards.' },
  { id: 'eda', name: 'Exploratory Data Analysis', categoryId: 'data-science', aliases: ['eda', 'data cleaning'], description: 'Uncovering anomalies, correlations, and data quality issues.' },

  // Databases
  { id: 'postgresql', name: 'PostgreSQL', categoryId: 'databases', aliases: ['postgres', 'rdbms'], description: 'Advanced open-source relational database.' },
  { id: 'mysql', name: 'MySQL', categoryId: 'databases', aliases: ['my sql'], description: 'Widely deployed relational database system.' },
  { id: 'firestore', name: 'Cloud Firestore', categoryId: 'databases', aliases: ['firestore', 'firebase firestore'], description: 'Serverless NoSQL document database with real-time sync.' },
  { id: 'mongodb', name: 'MongoDB', categoryId: 'databases', aliases: ['mongo', 'nosql'], description: 'Document-oriented NoSQL database.' },
  { id: 'redis', name: 'Redis', categoryId: 'databases', aliases: ['caching'], description: 'In-memory key-value store for caching and queues.' },

  // Cloud
  { id: 'firebase', name: 'Firebase', categoryId: 'cloud', aliases: ['firebase auth', 'cloud functions', 'firebase hosting'], description: 'Google app platform: Auth, Firestore, Storage, Functions.' },
  { id: 'gcp', name: 'Google Cloud (GCP)', categoryId: 'cloud', aliases: ['gcp', 'google cloud', 'cloud run'], description: 'Cloud Run, IAM, Secret Manager, and Cloud Tasks.' },
  { id: 'aws', name: 'Amazon Web Services (AWS)', categoryId: 'cloud', aliases: ['aws', 'ec2', 's3', 'lambda'], description: 'Core compute, storage, serverless, and IAM services.' },
  { id: 'azure', name: 'Microsoft Azure', categoryId: 'cloud', aliases: ['azure'], description: 'Cloud services for enterprise applications and AI.' },

  // DevOps
  { id: 'docker', name: 'Docker', categoryId: 'devops', aliases: ['containers', 'dockerfile'], description: 'Containerization for reproducible builds and deployments.' },
  { id: 'ci-cd', name: 'CI/CD Pipelines', categoryId: 'devops', aliases: ['github actions', 'jenkins', 'cicd', 'ci/cd'], description: 'Automated testing, linting, and deployment workflows.' },
  { id: 'linux', name: 'Linux & Shell Scripting', categoryId: 'devops', aliases: ['linux', 'bash', 'shell', 'unix'], description: 'Command-line administration, processes, and permissions.' },
  { id: 'kubernetes', name: 'Kubernetes', categoryId: 'devops', aliases: ['k8s'], description: 'Container orchestration and resilient deployment.' },
  { id: 'monitoring', name: 'Logging & Monitoring', categoryId: 'devops', aliases: ['observability', 'cloud logging', 'prometheus'], description: 'Metrics, structured logs, alerts, and SLOs.' },

  // Cybersecurity
  { id: 'owasp', name: 'Web Security (OWASP)', categoryId: 'cybersecurity', aliases: ['owasp', 'xss', 'csrf', 'sql injection'], description: 'Preventing common web vulnerabilities and misconfigs.' },
  { id: 'iam-security', name: 'IAM & Least Privilege', categoryId: 'cybersecurity', aliases: ['iam', 'security rules', 'rbac'], description: 'Access control policies, secrets handling, and auditing.' },

  // CS Fundamentals
  { id: 'dsa', name: 'Data Structures & Algorithms', categoryId: 'cs-fundamentals', aliases: ['dsa', 'algorithms', 'data structures', 'leetcode'], description: 'Arrays, trees, graphs, DP, greedy, and complexity analysis.' },
  { id: 'oop', name: 'Object-Oriented Programming', categoryId: 'cs-fundamentals', aliases: ['oop', 'oops', 'solid'], description: 'Encapsulation, inheritance, polymorphism, and design principles.' },
  { id: 'dbms', name: 'DBMS Concepts', categoryId: 'cs-fundamentals', aliases: ['dbms', 'normalization', 'acid', 'transactions'], description: 'Normalization, indexing, ACID properties, and concurrency.' },
  { id: 'os', name: 'Operating Systems', categoryId: 'cs-fundamentals', aliases: ['os', 'operating system', 'concurrency', 'deadlock'], description: 'Processes, threads, scheduling, memory, and synchronization.' },
  { id: 'computer-networks', name: 'Computer Networks', categoryId: 'cs-fundamentals', aliases: ['networking', 'tcp/ip', 'http', 'dns'], description: 'OSI/TCP-IP layers, HTTP/HTTPS, DNS, and sockets.' },

  // Software Engineering
  { id: 'git', name: 'Git & GitHub', categoryId: 'software-engineering', aliases: ['git', 'github', 'version control'], description: 'Branching, code reviews, PRs, and collaboration.' },
  { id: 'testing', name: 'Software Testing', categoryId: 'software-engineering', aliases: ['unit testing', 'vitest', 'jest', 'playwright', 'qa', 'tdd'], description: 'Unit, integration, and end-to-end testing practices.' },
  { id: 'system-design', name: 'System Design', categoryId: 'software-engineering', aliases: ['hld', 'lld', 'scalability', 'architecture'], description: 'Designing scalable, reliable, maintainable systems.' },
  { id: 'zod-validation', name: 'Schema Validation', categoryId: 'software-engineering', aliases: ['zod', 'json schema', 'validation'], description: 'Runtime contract validation across frontend and backend.' },

  // Design
  { id: 'ui-ux', name: 'UI/UX Design', categoryId: 'design', aliases: ['ux', 'ui', 'user experience'], description: 'User flows, visual hierarchy, and usability heuristics.' },
  { id: 'figma', name: 'Figma', categoryId: 'design', aliases: ['wireframing', 'prototyping'], description: 'Component systems, auto-layout, and interactive prototypes.' },

  // Management
  { id: 'product-management', name: 'Product Management', categoryId: 'management', aliases: ['pm', 'prd', 'roadmapping'], description: 'Requirements, prioritization, user discovery, and metrics.' },
  { id: 'agile', name: 'Agile & Scrum', categoryId: 'management', aliases: ['agile', 'scrum', 'kanban', 'sprint'], description: 'Iterative planning, retros, and cross-functional delivery.' },

  // Business
  { id: 'excel', name: 'Microsoft Excel & Sheets', categoryId: 'business', aliases: ['excel', 'spreadsheets', 'pivot tables'], description: 'Formulas, pivots, modeling, and quick analysis.' },
  { id: 'business-analysis', name: 'Business Analysis', categoryId: 'business', aliases: ['analytics', 'kpis', 'requirements'], description: 'Translating business goals into measurable specs.' },

  // Soft Skills
  { id: 'communication', name: 'Communication', categoryId: 'soft-skills', aliases: ['verbal communication', 'written communication', 'presentation'], description: 'Explaining technical and business ideas clearly.' },
  { id: 'problem-solving', name: 'Problem Solving', categoryId: 'soft-skills', aliases: ['analytical thinking', 'critical thinking'], description: 'Breaking ambiguous problems into testable steps.' },
  { id: 'teamwork', name: 'Teamwork & Collaboration', categoryId: 'soft-skills', aliases: ['collaboration', 'cross-functional'], description: 'Working effectively across roles and resolving friction.' },
  { id: 'leadership', name: 'Leadership & Ownership', categoryId: 'soft-skills', aliases: ['leadership', 'ownership', 'mentoring'], description: 'Driving initiatives to completion and lifting peers.' },
  { id: 'star-storytelling', name: 'Structured Interviewing (STAR)', categoryId: 'soft-skills', aliases: ['star method', 'behavioral'], description: 'Presenting experience concisely via Situation-Task-Action-Result.' },
];

export const SKILL_RELATIONSHIPS: SkillRelationship[] = [
  { id: 'rel-py-ml', fromSkillId: 'python', toSkillId: 'machine-learning', type: 'prerequisite', note: 'Python is the primary ecosystem for ML modeling and notebooks.' },
  { id: 'rel-py-ds', fromSkillId: 'python', toSkillId: 'pandas-numpy', type: 'prerequisite', note: 'Core language for Pandas and NumPy workflows.' },
  { id: 'rel-py-fastapi', fromSkillId: 'python', toSkillId: 'fastapi', type: 'builds_into', note: 'Powers typed async Python APIs.' },
  { id: 'rel-js-ts', fromSkillId: 'javascript', toSkillId: 'typescript', type: 'prerequisite', note: 'TypeScript adds static types on top of JavaScript.' },
  { id: 'rel-js-react', fromSkillId: 'javascript', toSkillId: 'react', type: 'prerequisite', note: 'Modern React relies heavily on ES6+ JavaScript.' },
  { id: 'rel-react-next', fromSkillId: 'react', toSkillId: 'nextjs', type: 'prerequisite', note: 'Next.js extends React with routing and SSR.' },
  { id: 'rel-ts-next', fromSkillId: 'typescript', toSkillId: 'nextjs', type: 'related', note: 'TypeScript improves full-stack Next.js safety.' },
  { id: 'rel-js-node', fromSkillId: 'javascript', toSkillId: 'nodejs', type: 'prerequisite', note: 'Node.js executes JavaScript on the server.' },
  { id: 'rel-node-rest', fromSkillId: 'nodejs', toSkillId: 'rest-api', type: 'builds_into', note: 'Common stack for building RESTful services.' },
  { id: 'rel-sql-dbms', fromSkillId: 'sql', toSkillId: 'dbms', type: 'related', note: 'SQL connects directly to relational schema & transaction concepts.' },
  { id: 'rel-sql-pg', fromSkillId: 'sql', toSkillId: 'postgresql', type: 'prerequisite', note: 'PostgreSQL uses ANSI SQL plus rich extensions.' },
  { id: 'rel-ml-dl', fromSkillId: 'machine-learning', toSkillId: 'deep-learning', type: 'prerequisite', note: 'Validation, bias/variance, and loss intuition carry into DL.' },
  { id: 'rel-ml-llm', fromSkillId: 'machine-learning', toSkillId: 'llm-apps', type: 'related', note: 'ML intuition helps evaluate LLM behavior and failure modes.' },
  { id: 'rel-llm-rag', fromSkillId: 'llm-apps', toSkillId: 'rag', type: 'builds_into', note: 'RAG grounds LLM answers with retrieved context.' },
  { id: 'rel-llm-eval', fromSkillId: 'llm-apps', toSkillId: 'ai-evaluation', type: 'builds_into', note: 'Production LLM systems require repeatable evals.' },
  { id: 'rel-dsa-sys', fromSkillId: 'dsa', toSkillId: 'system-design', type: 'related', note: 'Complexity trade-offs inform caching, sharding, and indexing.' },
  { id: 'rel-docker-k8s', fromSkillId: 'docker', toSkillId: 'kubernetes', type: 'prerequisite', note: 'Container fundamentals are essential before orchestration.' },
  { id: 'rel-docker-cicd', fromSkillId: 'docker', toSkillId: 'ci-cd', type: 'related', note: 'Containers standardize CI/CD build and deploy stages.' },
  { id: 'rel-fb-gcp', fromSkillId: 'firebase', toSkillId: 'gcp', type: 'builds_into', note: 'Firebase projects run on top of Google Cloud infrastructure.' },
  { id: 'rel-fb-fs', fromSkillId: 'firebase', toSkillId: 'firestore', type: 'related', note: 'Cloud Firestore is Firebase’s primary NoSQL database.' },
  { id: 'rel-git-cicd', fromSkillId: 'git', toSkillId: 'ci-cd', type: 'prerequisite', note: 'CI/CD pipelines are usually triggered by Git events.' },
  { id: 'rel-stats-ml', fromSkillId: 'statistics', toSkillId: 'machine-learning', type: 'prerequisite', note: 'Probability and inference underpin ML algorithms.' },
  { id: 'rel-oop-sys', fromSkillId: 'oop', toSkillId: 'system-design', type: 'related', note: 'Clean abstractions scale from classes to services.' },
];

export const CATEGORY_BY_ID = new Map(SKILL_CATEGORIES.map((c) => [c.id, c]));
export const SKILL_BY_ID = new Map(SKILLS_CATALOGUE.map((s) => [s.id, s]));

export function findSkillByText(text: string): Skill | undefined {
  const normalized = text.trim().toLowerCase();
  if (!normalized) return undefined;
  // Exact match on id, name, or alias first
  for (const skill of SKILLS_CATALOGUE) {
    if (
      skill.id === normalized ||
      skill.name.toLowerCase() === normalized ||
      skill.aliases.some((a) => a.toLowerCase() === normalized)
    ) {
      return skill;
    }
  }
  // Substring match (longest alias/name match wins)
  let best: { skill: Skill; len: number } | undefined;
  for (const skill of SKILLS_CATALOGUE) {
    const candidates = [skill.name.toLowerCase(), ...skill.aliases.map((a) => a.toLowerCase())];
    for (const c of candidates) {
      if (c.length < 2) continue;
      const escaped = c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[^a-z0-9+#])${escaped}($|[^a-z0-9+#])`, 'i');
      if (regex.test(normalized)) {
        if (!best || c.length > best.len) {
          best = { skill, len: c.length };
        }
      }
    }
  }
  return best?.skill;
}

export function getRelatedSkills(skillId: string): Array<{ skill: Skill; relationship: SkillRelationship; direction: 'outgoing' | 'incoming' }> {
  const results: Array<{ skill: Skill; relationship: SkillRelationship; direction: 'outgoing' | 'incoming' }> = [];
  for (const rel of SKILL_RELATIONSHIPS) {
    if (rel.fromSkillId === skillId) {
      const target = SKILL_BY_ID.get(rel.toSkillId);
      if (target) results.push({ skill: target, relationship: rel, direction: 'outgoing' });
    } else if (rel.toSkillId === skillId) {
      const source = SKILL_BY_ID.get(rel.fromSkillId);
      if (source) results.push({ skill: source, relationship: rel, direction: 'incoming' });
    }
  }
  return results;
}
