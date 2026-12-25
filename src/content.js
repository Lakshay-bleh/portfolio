// Every fact here comes from Lakshay's résumé record. Edit this file to update the site.
export const links = {
  github: 'https://github.com/Lakshay-bleh',
  linkedin: 'https://www.linkedin.com/in/lakshay-bleh',
  email: 'jlakshay05@gmail.com',
  echosoul: 'https://echosoul-frontend.vercel.app',
  resume: '/Lakshay_Jain_Resume.pdf',
};

export const nav = [
  ['about', 'About'],
  ['experience', 'Experience'],
  ['projects', 'Projects'],
  ['skills', 'Skills'],
  ['contact', 'Contact'],
];

// Ordered top → bottom, matching the four layers of the switchboard.
export const layers = [
  {
    key: 'interface',
    name: 'Interface',
    title: 'The part people touch.',
    text: 'An Electron desktop app and a Flutter Android app for Escanor. Customer and admin portals with usage heatmaps and maps for a utility metering platform. A Three.js 3D viewer for an AI interior design product.',
    tags: ['React', 'Next.js', 'Flutter', 'Electron', 'Three.js'],
  },
  {
    key: 'api',
    name: 'APIs',
    title: 'The contracts behind it.',
    text: 'FastAPI, NestJS and Node backends, Stripe subscription billing, WebSocket streaming, Redis job queues and Elixir modules fed by RabbitMQ and ZeroMQ.',
    tags: ['FastAPI', 'NestJS', 'WebSockets', 'PostgreSQL', 'MongoDB'],
  },
  {
    key: 'agents',
    name: 'AI agents',
    title: 'The part that thinks.',
    text: 'MCP servers that give agents access to 250+ services, with an approval step before any risky write. RAG with cited answers over Oracle ERP docs. Voice agents that take phone calls and join meetings.',
    tags: ['MCP', 'RAG', 'Voice AI', 'LLMs', 'PyTorch'],
  },
  {
    key: 'infra',
    name: 'Infrastructure',
    title: 'What keeps it standing.',
    text: 'AWS, Docker and Linux services, self-hosted GitHub Actions runners, release pipelines for Linux, Windows, macOS and Android, uptime checks and a monthly cloud cost cap.',
    tags: ['AWS', 'Docker', 'GitHub Actions', 'Linux', 'Cloudflare'],
  },
];

export const stats = [
  ['9.05', 'CGPA, B.Tech CSE'],
  ['250+', 'services wired to AI agents'],
  ['15k+', 'users on a URL shortener I built'],
  ['10k+', 'products in an AI design catalog'],
];

export const experience = [
  {
    company: 'Escanor Labs',
    role: 'Founder & Engineer',
    dates: 'Sep 2026 — Present',
    place: 'Delhi, India',
    points: [
      'Started the company and built its product solo: an Electron desktop app, a Flutter Android app and a FastAPI + MongoDB backend on AWS that let developers control and fix their apps from any device.',
      'Wrote MCP servers that give AI agents access to 250+ services (GitHub, AWS, Stripe, databases, monitoring), with per-device keys and an approval step before any risky write.',
      'Built an auto-fix pipeline that spots a failing site or app, writes a patch with an LLM, checks it against tests and ships it.',
    ],
  },
  {
    company: 'NeuronERP',
    role: 'Software Engineering Intern',
    dates: 'Feb 2026 — Jun 2026',
    place: 'Remote (USA)',
    points: [
      'Built a RAG system and MCP server over Oracle ERP documentation (~500K tokens) so AI agents could answer ERP questions with sources, with a nightly job that re-indexes only what changed.',
      'Built low-latency speech infrastructure for AI voice agents that join Google Meet and Microsoft Teams calls.',
      'Built an ERP incident triage portal (Next.js, FastAPI, AWS Lambda, S3, DynamoDB) where an LLM enriches and sorts incidents.',
    ],
  },
  {
    company: 'Alazia Labs',
    role: 'Forward Deployed Engineer',
    dates: 'Jun 2025 — Aug 2026',
    place: 'Remote',
    points: [
      'Built the customer and admin portals for Kryos.ai, a gas, water and electricity metering platform, with role-based access, usage heatmaps and map views.',
      'Built Parchment.ai, an AI interior design platform with image-to-3D workflows, a Three.js viewer and a catalog of 10,000+ products.',
      'Built a pipeline that turns a walkthrough video of a room into a dimensioned floorplan (AutoCAD/Revit-ready DXF).',
      'Built a database of Indian court cases: rate-limited scraper, Redis job queue, partitioned PostgreSQL, search API and daily refresh.',
    ],
  },
  {
    company: 'Spectriv',
    role: 'Full Stack Developer Intern',
    dates: 'Dec 2025 — Jan 2026',
    place: 'Remote',
    points: [
      'Built a URL shortener that grew to 15,000+ users.',
      'Built subscription billing with Stripe on FastAPI and Node.js with PostgreSQL, Redis and S3, shipped with Docker and Kubernetes.',
    ],
  },
  {
    company: 'Clickites',
    role: 'Backend Developer Intern',
    dates: 'Nov 2025 — Jan 2026',
    place: 'Remote',
    points: [
      'Built the backend for SIAARA, an AI sales voice agent that makes and takes phone calls (Twilio, Deepgram, Whisper, Azure Speech, OpenAI and Gemini).',
      'Cut response time by streaming speech-to-text, the LLM and text-to-speech over WebSockets.',
    ],
  },
  {
    company: 'Harkeswanen',
    role: 'Full Stack Developer Intern',
    dates: 'Aug 2025 — Oct 2025',
    place: 'Remote',
    points: [
      "Built the company's blog website end to end (Next.js, Node.js, Express, MongoDB) and deployed it with Docker and GitHub Actions CI/CD.",
    ],
  },
];

export const projects = [
  {
    name: 'EchoSoul',
    kind: 'AI companion · live',
    text: 'An AI companion that remembers past conversations, with a personality model and voice chat. Every NestJS API, the schema and migrations, and the vector-search memory retrieval are hand-written.',
    stack: ['Next.js', 'NestJS', 'PostgreSQL', 'NVIDIA NIM'],
    links: [['Open live app', links.echosoul], ['Code', 'https://github.com/Lakshay-bleh/echosoul-frontend']],
  },
  {
    name: 'Chess Engine',
    kind: 'Rust · systems',
    text: 'A UCI chess engine written from scratch: legal move generation, evaluation, alpha-beta search with iterative deepening. Playable in the browser.',
    stack: ['Rust', 'Alpha-beta', 'UCI'],
    links: [['Play it', 'https://chess-bleh.vercel.app'], ['Code', 'https://github.com/Lakshay-bleh/chess']],
  },
  {
    name: 'Vision Transformer',
    kind: 'PyTorch · from scratch',
    text: 'Patch embeddings, multi-head attention and encoder blocks written by hand, trained and evaluated on CIFAR-10.',
    stack: ['PyTorch', 'CIFAR-10'],
    links: [['Code', 'https://github.com/Lakshay-bleh/vision-transformer']],
  },
  {
    name: 'FlashDecks',
    kind: 'React · Node.js',
    text: 'A spaced-repetition flashcards app that generates cards from your notes using Hugging Face models.',
    stack: ['React', 'Node.js', 'MongoDB', 'Hugging Face'],
    links: [['Code', 'https://github.com/Lakshay-bleh/flashcards-ai']],
  },
  {
    name: 'Realtime Chat',
    kind: 'Elixir · Phoenix',
    text: 'A realtime chat app built on Phoenix channels.',
    stack: ['Elixir', 'Phoenix'],
    links: [['Code', 'https://github.com/Lakshay-bleh/phoenix-chat-app']],
  },
];

export const skills = [
  ['AI', ['LLMs', 'RAG', 'MCP', 'AI agents', 'Voice AI (STT/TTS)', 'PyTorch', 'scikit-learn', 'Vector databases', 'Ollama']],
  ['Backend', ['Python', 'FastAPI', 'Node.js', 'NestJS', 'Express', 'REST', 'WebSockets', 'RabbitMQ']],
  ['Frontend', ['TypeScript', 'React', 'Next.js', 'Tailwind CSS', 'Three.js']],
  ['Data', ['PostgreSQL', 'MongoDB', 'Redis', 'MySQL', 'DynamoDB', 'Firebase']],
  ['Cloud', ['AWS (EC2, S3, Lambda)', 'Docker', 'GitHub Actions', 'Linux', 'Cloudflare']],
  ['Also used', ['C++', 'Rust', 'Elixir', 'Kotlin', 'Dart', 'Flutter', 'React Native', 'Kubernetes', 'Terraform']],
];

export const beyond = [
  ['Research', 'Influential nodes in complex networks, USICT', 'Studying influence maximisation with centrality measures and diffusion models, working toward a publication. Jun 2025 — Present.'],
  ['Leadership', 'Graphic Team Lead, IEEE USICT', "Lead a 20+ member design team and own the chapter's branding. Nov 2023 — Present."],
  ['Community', 'Mobile App Developer, GDSC USICT', 'Built event and student utility apps in Flutter and Kotlin. Oct 2025 — Present.'],
  ['Education', 'B.Tech CSE, GGSIPU (USICT)', 'CGPA 9.05 / 10. Sep 2023 — Aug 2027, final year.'],
];
