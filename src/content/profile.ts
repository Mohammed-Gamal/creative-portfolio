/**
 * Single source of truth for everything personal on this site.
 *
 * Nothing below is fetched at runtime except GitHub statistics — edit this file
 * and the hero, the about grid, the terminal, the SEO blob and the CV links all
 * follow. If you only ever touch one file in this repo, make it this one.
 */

export const SITE_URL = 'https://mohammed-gamal.github.io/Portofolio/';

export const GITHUB_USERNAME = 'Mohammed-Gamal';

export const identity = {
  name: 'Elfadel Mohamed',
  firstName: 'Mohamed',
  /** Shown under the name in the hero. Keep it to one line. */
  role: 'Software Engineer',
  discipline: 'Machine Learning',
  location: 'Debrecen, Hungary',
  /** IANA zone — drives the live clock in the contact section. */
  timezone: 'Europe/Budapest',
  availability: 'Open to ML / software internships and graduate roles — remote or on-site',
  email: 'elfadelmohamed54@gmail.com',
  /** Used for the hero portrait. */
  portrait: './portrait.jpg',
  portraitAlt: 'Elfadel Mohamed standing on a bridge over the Danube',
} as const;

/** Three sentences, in Mohamed's own register — not a CV summary read aloud. */
export const bio = {
  lede: 'I build things that learn, and I teach the people who will build the next ones.',
  paragraphs: [
    "I'm a software engineer and an MSc Computer Science student at the University of Debrecen, where I finished my first year with a 5.0 / 5.0. Before Hungary there was Suez Canal University — a BSc with honours, a pre-master's, and three years of standing in front of a lab full of students explaining why their pointer is null.",
    'My work sits where machine learning meets something you can actually open and use. A CNN that recognises faces under bad lighting became a Springer paper. A seasonal-baseline dashboard for Suez Canal traffic became a tool an analyst could answer a real question with. A fraud classifier for job ads became a pipeline and a web page, not a notebook that only runs on my laptop.',
    "I like the unglamorous half of the job: reading the paper properly, checking the baseline, writing the thing down so the next person doesn't have to guess. I'm told this is an unusual hobby.",
  ],
  /** Rendered as a small mono list. Keep each under ~40 characters. */
  currently: [
    { label: 'Studying', value: 'MSc Computer Science, Year 2' },
    { label: 'Learning', value: 'Rust, distributed systems' },
    { label: 'Reading', value: 'Papers on efficient inference' },
    { label: 'Building', value: 'Visual analytics for maritime data' },
    { label: 'Lifting', value: 'Heavier than last month' },
  ],
} as const;

export const socials = [
  { id: 'github', label: 'GitHub', handle: '@Mohammed-Gamal', url: 'https://github.com/Mohammed-Gamal' },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    handle: 'mohamed-gamal',
    url: 'https://www.linkedin.com/in/mohamed-gamal-74192b1a7/',
  },
  { id: 'x', label: 'X', handle: '@MohamedGam22544', url: 'https://x.com/MohamedGam22544' },
  {
    id: 'slideshare',
    label: 'SlideShare',
    handle: '1mohamedgamal54',
    url: 'https://www.slideshare.net/1mohamedgamal54',
  },
  { id: 'doi', label: 'Published paper', handle: 'DOI 10.1007/…', url: 'https://doi.org/10.1007/978-981-97-6714-4_9' },
] as const;

export const cvs = [
  {
    id: 'professional',
    label: 'Professional CV',
    blurb: 'One page, industry-facing. Start here if you are hiring.',
    file: './cv/Elfadel-Mohamed-Professional-CV.pdf',
  },
  {
    id: 'modern',
    label: 'Modern CV',
    blurb: 'Projects and tech stacks in detail, two pages.',
    file: './cv/Elfadel-Mohamed-Modern-CV.pdf',
  },
  {
    id: 'academic',
    label: 'Academic CV',
    blurb: 'Full research record, referees and publications.',
    file: './cv/Elfadel-Mohamed-Academic-CV.pdf',
  },
] as const;

/** Answers the question a recruiter actually has, before they have to ask. */
export const lookingFor = [
  { k: 'Roles', v: 'ML and software engineering internships now; graduate positions from 2027.' },
  { k: 'Where', v: 'Hungary, anywhere in the EU, or fully remote. I have moved countries once already.' },
  {
    k: 'Work I want',
    v: 'Applied machine learning, computer vision, data-heavy products — anywhere a model has to survive contact with real inputs.',
  },
  { k: 'Also glad to', v: 'Collaborate on research, read a paper draft, or help a student who is stuck.' },
] as const;

/* -------------------------------------------------------------------------- */
/*  Projects                                                                   */
/* -------------------------------------------------------------------------- */

export type Featured = {
  /** Repository name on GitHub. `null` for work with no public repo. */
  repo: string | null;
  title: string;
  /** One sentence. What it is, for whom. */
  summary: string;
  /** The detail worth stealing a recruiter's attention with. */
  highlight: string;
  tags: string[];
  /** Optional external link shown next to the repo link. */
  demo?: { label: string; url: string };
  /** Short label in the corner of the card. */
  kind: 'Research' | 'Machine Learning' | 'Visual Analytics' | 'Systems' | 'Product' | 'Graphics';
  /** 0–1. Only used to order cards when GitHub data is unavailable. */
  weight: number;
};

/**
 * Reordering this array reorders the featured grid. Remove an entry and the
 * repo drops back into the explorer below it — nothing else needs touching.
 */
export const featured: Featured[] = [
  {
    repo: null,
    title: 'Real-Time Criminal Facial Recognition',
    summary:
      'The graduation project that became a peer-reviewed paper: a CNN that holds its accuracy when the lighting stops cooperating.',
    highlight:
      'Published by Springer Nature. Took first place at the faculty showcase and was picked up by the press.',
    tags: ['PyTorch', 'OpenCV', 'CNN', 'Computer Vision'],
    demo: { label: 'Read the paper', url: 'https://doi.org/10.1007/978-981-97-6714-4_9' },
    kind: 'Research',
    weight: 1,
  },
  {
    repo: 'Chokepoint-Lens',
    title: 'Chokepoint Lens',
    summary:
      "A dashboard that answers the question every other Suez Canal tracker skips: is today's traffic normal for this time of year?",
    highlight:
      'Daily transits read against a seasonal baseline on IMF PortWatch data, so a quiet week in August and a quiet week in March stop looking the same.',
    tags: ['Python', 'Visual Analytics', 'Time Series', 'Dashboard'],
    kind: 'Visual Analytics',
    weight: 0.97,
  },
  {
    repo: 'Fraudulent-Job-Posting-Detection',
    title: 'Fraudulent Job Posting Detection',
    summary:
      'Five models asked to spot scam job ads from their text alone, on a dataset where 95% accuracy is what you get for guessing.',
    highlight:
      'F1 = 0.853 on the fraudulent class against a majority baseline of 0.000 — with a CLI pipeline and a web interface, not just a notebook.',
    tags: ['Text Mining', 'scikit-learn', 'Embeddings', 'Python'],
    kind: 'Machine Learning',
    weight: 0.94,
  },
  {
    repo: 'machine-learning',
    title: 'ML & Deep Learning, From Scratch',
    summary:
      'Linear and logistic regression, neural networks, gradient descent and backpropagation — implemented with NumPy and nothing else.',
    highlight:
      'Each implementation is benchmarked against scikit-learn and PyTorch, because an algorithm you cannot reproduce is an algorithm you do not understand.',
    tags: ['NumPy', 'Deep Learning', 'Jupyter', 'From Scratch'],
    kind: 'Machine Learning',
    weight: 0.9,
  },
  {
    repo: 'beacon26',
    title: 'Beacon — The Last Standing',
    summary:
      'A browser-based cooperative escape room aboard a drifting spaceship, built in a weekend at the Debrecen University Hackathon 2026.',
    highlight:
      'I took the networking: live movement sync, shared cursors and multiplayer puzzle state across a 3D scene without the latency showing.',
    tags: ['JavaScript', 'WebSockets', 'Real-Time', 'Docker'],
    kind: 'Product',
    weight: 0.86,
  },
  {
    repo: 'TUITE',
    title: 'TUITE — a tiny Rust editor',
    summary:
      'One text editor, two front ends: a terminal UI on ratatui and a desktop GUI on egui, sharing a single buffer implementation.',
    highlight:
      'UTF-8 aware with BOM preservation, goto-line, a formatting pass and an unsaved-changes guard — the boring parts, done properly.',
    tags: ['Rust', 'ratatui', 'egui', 'TUI'],
    kind: 'Systems',
    weight: 0.82,
  },
];

/**
 * Early tutorial repositories. They stay on GitHub — they are just filtered out
 * of the default explorer view, which is honest rather than hidden: the count
 * is shown and one click brings them back.
 */
export const learningRepos = new Set([
  'Vue3-intro','Vue.js-3-Basics','Vue-Practice','Vue.js-router-in-depth','real-world-vue-3','vue-3-forms',
  'vue-3-gmail-clone','vue-income','vue-music-app','vue-movie-app','vue-quote-app','rest-sys-2022',
  'BootstrapV5-1','BootstrapV5-2','HTML-Css-Project-1','HTML-Css-Project-2','HTML-Css-Project-3',
  'Responsive-Website-Design','Special-Design-JS-Only','analog-clock','live-clock','countdown-timer',
  'end-year-date','control-localStorage','web-shorts','js-slider','TODO-List','Dynamic-Products','quiz-app',
  'memory-game','typing-test-game','the-buzzards','Splendid-Food','fake-server','First-CS50-Project','check50',
  'hello-world.','Basket-Ball.','Mohammed-Gamal','React','Fetch-Github-Repositories','OpenGL-C-','File-Processing',
  'Java-Currency-Converter','euler-and-pi','zellers-day-finder','streamlit-data-visualization','FastAPI_Tutorial',
]);

/* -------------------------------------------------------------------------- */
/*  Research, teaching, education                                              */
/* -------------------------------------------------------------------------- */

export const publications = [
  {
    title: 'Innovative Convolutional Neural Network Approach to Enhance Real-Time Face Recognition Accuracy',
    venue: 'Springer Nature — conference paper',
    year: '2024',
    doi: '10.1007/978-981-97-6714-4_9',
    url: 'https://doi.org/10.1007/978-981-97-6714-4_9',
    note: 'A CNN architecture tuned for real-time recognition under variable lighting, with OpenCV preprocessing and augmentation pipelines.',
  },
] as const;

export const awards = [
  {
    year: '2023',
    title: 'Honoured by the President of Egypt',
    detail:
      'Named among the top graduates of Egyptian universities at the Egypt University Excellence Day ceremony.',
  },
  {
    year: '2023',
    title: 'First place, graduation project showcase',
    detail: 'Certificate of recognition for the criminal facial recognition system, featured in the press.',
  },
  { year: '2020', title: 'Honoured by the Information Technology Institute', detail: 'ITI recognition, Ismailia branch.' },
] as const;

export const timeline = [
  {
    period: '2025 — 2027',
    title: 'MSc Computer Science',
    org: 'University of Debrecen',
    place: 'Debrecen, Hungary',
    detail: 'Year 1 complete with a 5.0 / 5.0 GPA. Machine learning, text mining, visual analytics, geometric modelling.',
    kind: 'education' as const,
  },
  {
    period: '2023 — 2026',
    title: 'External Instructor',
    org: 'Information Technology Institute (ITI)',
    place: 'Ismailia, Egypt',
    detail: 'Wrote and delivered workshop curricula on programming fundamentals and modern tooling.',
    kind: 'work' as const,
  },
  {
    period: '2024 — 2025',
    title: 'Teaching Assistant',
    org: 'Suez Canal University',
    place: 'Ismailia, Egypt',
    detail: 'Ran lab sessions in C++, Python, data structures, algorithms and Linux for undergraduates.',
    kind: 'work' as const,
  },
  {
    period: '2023 — 2024',
    title: "Pre-Master's, Computer Science",
    org: 'Suez Canal University',
    place: 'Ismailia, Egypt',
    detail: 'Graded Excellent.',
    kind: 'education' as const,
  },
  {
    period: '2019 — 2023',
    title: 'BSc Computer Science',
    org: 'Suez Canal University',
    place: 'Ismailia, Egypt',
    detail: 'Excellent with Honours. Thesis: criminal facial recognition with deep learning.',
    kind: 'education' as const,
  },
];

/* -------------------------------------------------------------------------- */
/*  Skills — laid out as a 2-D embedding rather than a bar chart               */
/* -------------------------------------------------------------------------- */

export type Skill = { name: string; x: number; y: number; cluster: ClusterId; note?: string };
export type ClusterId = 'ml' | 'languages' | 'tooling' | 'craft';

export const clusters: Record<ClusterId, { label: string; color: string; blurb: string }> = {
  ml: { label: 'Machine learning', color: 'var(--c-magenta)', blurb: 'Where most of my time goes.' },
  languages: { label: 'Languages', color: 'var(--c-accent-vivid)', blurb: 'Python first, C++ when it has to be fast.' },
  tooling: { label: 'Tooling & platforms', color: 'var(--c-violet)', blurb: 'The boring infrastructure that makes work reproducible.' },
  craft: { label: 'Craft', color: 'var(--c-teal)', blurb: 'The parts nobody puts on a skills bar chart.' },
};

/**
 * Coordinates are hand-placed in a unit square so related skills sit near each
 * other — a legible fake of a real embedding, which is the joke.
 */
export const skills: Skill[] = [
  { name: 'PyTorch', x: 0.21, y: 0.26, cluster: 'ml', note: 'CNNs, training loops, the occasional custom layer' },
  { name: 'scikit-learn', x: 0.32, y: 0.16, cluster: 'ml' },
  { name: 'NumPy', x: 0.14, y: 0.14, cluster: 'ml' },
  { name: 'Pandas', x: 0.3, y: 0.31, cluster: 'ml' },
  { name: 'Matplotlib', x: 0.42, y: 0.24, cluster: 'ml' },
  { name: 'OpenCV', x: 0.1, y: 0.37, cluster: 'ml', note: 'Preprocessing and augmentation pipelines' },
  { name: 'Deep learning', x: 0.23, y: 0.44, cluster: 'ml' },
  { name: 'Text mining', x: 0.4, y: 0.42, cluster: 'ml' },

  { name: 'Python', x: 0.68, y: 0.2, cluster: 'languages', note: 'The default' },
  { name: 'C++', x: 0.84, y: 0.14, cluster: 'languages', note: 'Taught it for two years' },
  { name: 'SQL', x: 0.76, y: 0.33, cluster: 'languages' },
  { name: 'JavaScript', x: 0.88, y: 0.29, cluster: 'languages' },
  { name: 'Rust', x: 0.68, y: 0.09, cluster: 'languages', note: 'Learning in public — see TUITE' },
  { name: 'Java', x: 0.9, y: 0.42, cluster: 'languages' },

  { name: 'Git', x: 0.72, y: 0.66, cluster: 'tooling' },
  { name: 'Linux', x: 0.86, y: 0.7, cluster: 'tooling' },
  { name: 'Docker', x: 0.78, y: 0.8, cluster: 'tooling' },
  { name: 'Jupyter', x: 0.63, y: 0.78, cluster: 'tooling' },
  { name: 'FastAPI', x: 0.9, y: 0.58, cluster: 'tooling' },
  { name: 'Streamlit', x: 0.62, y: 0.6, cluster: 'tooling' },

  { name: 'Teaching', x: 0.2, y: 0.72, cluster: 'craft', note: 'Three years of it, and it shows in my docs' },
  { name: 'Technical writing', x: 0.34, y: 0.82, cluster: 'craft' },
  { name: 'Reading papers', x: 0.12, y: 0.86, cluster: 'craft' },
  { name: 'Arabic · English · French', x: 0.38, y: 0.66, cluster: 'craft', note: 'Native · fluent (IELTS) · basic' },
];

/* -------------------------------------------------------------------------- */
/*  Navigation                                                                 */
/* -------------------------------------------------------------------------- */

export const sections = [
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'research', label: 'Research' },
  { id: 'path', label: 'Path' },
  { id: 'skills', label: 'Skills' },
  { id: 'terminal', label: 'Terminal' },
  { id: 'contact', label: 'Contact' },
] as const;

export type SectionId = (typeof sections)[number]['id'];
