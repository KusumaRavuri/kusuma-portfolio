export type ZoneId =
  | 'overview'
  | 'about'
  | 'education'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'achievements'
  | 'workshop'
  | 'secret';

export type CoreZoneId =
  | 'about'
  | 'education'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'achievements';

export interface ZoneMeta {
  id: ZoneId;
  label: string;
  landmark: string;
  shortHint: string;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface EducationItem {
  id: string;
  starIndex: number;
  title: string;
  institution: string;
  period: string;
  summary: string;
  focus: string[];
}

export interface ExperienceItem {
  id: string;
  fragmentIndex: number;
  role: string;
  organization: string;
  period: string;
  summary: string;
  highlights: string[];
  certificateUrl?: string;
  certificateLabel?: string;
}

export interface ProjectItem {
  id: string;
  artifactType: 'drone' | 'interface' | 'security';
  title: string;
  category: string;
  year: string;
  summary: string;
  features: string[];
  stack: string[];
  repoUrl: string;
  demoUrl: string;
}

export interface SkillNode {
  id: string;
  label: string;
  group: 'Languages' | 'Systems & Web' | 'AI & Data' | 'Infrastructure';
  position: [number, number, number];
  connections: string[];
  description: string;
  tools: string[];
}

export interface AchievementStar {
  id: string;
  starIndex: number;
  title: string;
  issuer: string;
  period: string;
  description: string;
  position: [number, number, number];
  certificateUrl?: string;
  certificateLabel?: string;
}


export const PROFILE = {
  name: 'Kusuma Ravuri',
  role: 'Computer Science Engineering Student',
  location: 'India',
  greeting: 'Welcome to my digital world.',
  invitation: 'Explore my journey.',
  bio: "I'm a Computer Science Engineering student who enjoys exploring technology and turning ideas into projects. From Python and AI to VR and 3D graphics during my internship at ADA, I love learning by building, experimenting, and solving problems. Always curious about what's next and open to new opportunities and collaborations!",
  focus: [
    'Software Development & Web Applications',
    'AI, Data Science & Intelligent Applications',
    'Computer Graphics & Interactive 3D Systems',
  ],
  links: {
    github: 'https://github.com/KusumaRavuri',
    linkedin: 'https://linkedin.com/in/kusuma-ravuri',
    resume: `${import.meta.env.BASE_URL}Kusuma_Resumee.pdf`,
    email: 'mailto:ravurikusuma05@gmail.com',
    emailLabel: 'Email Me',
  },
};

export const ZONES: Record<ZoneId, ZoneMeta> = {
  overview: {
    id: 'overview',
    label: 'Overview',
    landmark: 'The Floating Island',
    shortHint: 'Drag to orbit · Click any glowing structure to explore',
    cameraPos: [0, 12.5, 25.5],
    cameraTarget: [0, 1.4, 0],
  },
  about: {
    id: 'about',
    label: 'About',
    landmark: 'The Origin',
    shortHint: 'Activate to awaken the island core',
    cameraPos: [5.4, 4.6, 8.8],
    cameraTarget: [0.8, 2.3, 0],
  },
  education: {
    id: 'education',
    label: 'Education',
    landmark: 'Knowledge Observatory',
    shortHint: 'Select orbital stars to trace academic milestones',
    cameraPos: [-12.2, 5.2, 1.8],
    cameraTarget: [-6.4, 2.2, -5.2],
  },
  experience: {
    id: 'experience',
    label: 'Experience',
    landmark: 'Memory Chamber',
    shortHint: 'Inspect floating memory fragments',
    cameraPos: [13.2, 4.6, 1.6],
    cameraTarget: [6.8, 2.0, -4.6],
  },
  projects: {
    id: 'projects',
    label: 'Projects',
    landmark: 'The Innovation Lab',
    shortHint: 'Select an artifact to unfold its build',
    cameraPos: [12.4, 4.5, 11.8],
    cameraTarget: [6.6, 1.8, 4.8],
  },
  skills: {
    id: 'skills',
    label: 'Skills',
    landmark: 'Energy Network',
    shortHint: 'Click nodes to illuminate connections',
    cameraPos: [-12.8, 5.4, 11.4],
    cameraTarget: [-6.8, 2.0, 4.8],
  },
  achievements: {
    id: 'achievements',
    label: 'Milestones',
    landmark: 'Sky Constellation',
    shortHint: 'Link stars across the northern horizon',
    cameraPos: [0.8, 8.2, 14.5],
    cameraTarget: [0, 8.8, -11.5],
  },
  workshop: {
    id: 'workshop',
    label: 'Workshops & Events',
    landmark: 'The Discovery',
    shortHint: 'Discover new ideas and experiences',
    cameraPos: [4.6, 3.6, -4.4],
    cameraTarget: [0, 1.35, -10.8],
  },
  secret: {
    id: 'secret',
    label: 'Quiet Prism',
    landmark: 'Hidden Ledge',
    shortHint: 'A faint light beneath the south-west stone',
    cameraPos: [-5.6, -0.4, 13.8],
    cameraTarget: [-2.0, -1.6, 8.2],
  },
};

export const CORE_ZONE_ORDER: CoreZoneId[] = [
  'about',
  'education',
  'experience',
  'projects',
  'skills',
  'achievements',
];


export const EDUCATION_ITEMS: EducationItem[] = [
  {
    id: 'edu-degree',
    starIndex: 0,
    title: 'B.Tech in Computer Science Engineering',
    institution: 'GITAM Deemed to be University',
    period: '2023 — 2027 (Expected)',
    summary:
      'Pursuing a Bachelor of Technology in Computer Science Engineering with a CGPA of 9.13/10. Building a strong foundation in programming, software development, databases, and computer science fundamentals.',
    focus: [
      'Programming & Data Structures',
      'Database Management Systems',
      'Operating Systems & Computer Networks',
      'Software Development & Artificial Intelligence',
    ],
  },
  {
    id: 'edu-secondary',
    starIndex: 1,
    title: 'Intermediate — MPC',
    institution: 'Bhavan’s Sri Aurobindo Junior College',
    period: '2021 — 2023',
    summary:
      'Completed Intermediate education in Mathematics, Physics, and Chemistry with an overall score of 96.1%.',
    focus: [
      'Mathematics',
      'Physics',
      'Chemistry',
    ],
  },
  {
    id: 'edu-school',
    starIndex: 2,
    title: 'Secondary Education',
    institution: 'Bhavan’s Sri Ramakrishna Vidyalaya',
    period: '2020 — 2021',
    summary:
      'Completed secondary school education with an overall score of 84.8%, developing a foundation for further studies in science and technology.',
    focus: [
      'Science',
      'Mathematics',
      'Foundational Computing',
    ],
  },
];


export const EXPERIENCE_ITEMS: ExperienceItem[] = [
  {
    id: 'exp-1',
    fragmentIndex: 0,
    role: 'Project Trainee — Virtual Reality Division',
    organization: 'Aeronautical Development Agency (ADA), Ministry of Defence',
    period: 'May 2026 — July 2026',
    summary:
      'Worked on interactive 3D graphics and application development during a project traineeship in the Virtual Reality Division at ADA, Bengaluru.',
    highlights: [
      'Explored Modern OpenGL and ODE for physics-based 3D graphics, collision detection, and rigid-body dynamics; also explored the rbfx game engine.',
      'Developed a Flask-based application portal with multi-step forms, file uploads, PDF generation, and Excel record management.',
      'Presented the work to the Director of ADA.',
    ],
    certificateUrl: `${import.meta.env.BASE_URL}${encodeURIComponent('Internship Certificate.pdf')}`,
    certificateLabel: 'View Certificate',
  },
  {
    id: 'exp-2',
    fragmentIndex: 1,
    role: 'Virtual Intern — Springboard Internship 6.0',
    organization: 'Infosys Springboard',
    period: 'November 2025 — January 2026',
    summary:
      'Worked on AirAware, an air-quality prediction project, applying Python-based data analysis and visualization techniques.',
    highlights: [
      'Used Python and Pandas for data preprocessing and exploratory data analysis.',
      'Explored air-quality data patterns and created visualizations to communicate findings.',
    ],
    certificateUrl: `${import.meta.env.BASE_URL}${encodeURIComponent('Infosys Virtual internship 6.0.pdf')}`,
    certificateLabel: 'View Certificate',
  },
  {
    id: 'exp-3',
    fragmentIndex: 2,
    role: 'Data Science Trainee — Pragati Cohort 5',
    organization: 'Infosys',
    period: 'April 2025 — July 2025',
    summary:
      'Participated in the Pragati Path to Future program, following the Data Science learning track.',
    highlights: [
      'Completed 20+ hours of training in Data Science.',
      'Earned more than 15+ certifications through the learning program.',
    ],
    certificateUrl: `${import.meta.env.BASE_URL}${encodeURIComponent('Infosys Pragati path to future.pdf')}`,
    certificateLabel: 'View Certificate',
  },
];



export const PROJECT_ITEMS: ProjectItem[] = [
  {
    id: 'proj-drone',
    artifactType: 'drone',
    title: 'Campus Assistant — Academic Regulations RAG',
    category: 'AI & Retrieval-Augmented Generation',
    year: '2026',
    summary:
      'Built an AI-powered campus assistant that helps students explore official GITAM academic regulations using retrieval-augmented generation and semantic search.',
    features: [
      'Indexed official academic regulations into 493 searchable chunks.',
      'Used FAISS and Sentence Transformers for semantic retrieval.',
      'Integrated the Gemini API and built an interactive Streamlit application.',
    ],
    stack: [
      'Python',
      'FAISS',
      'Sentence Transformers',
      'Gemini API',
      'Streamlit',
    ],
    repoUrl: 'https://github.com/KusumaRavuri/CampusAssistant',
    demoUrl: 'https://campus-assistant-gitam.streamlit.app',
  },
  {
    id: 'proj-interface',
    artifactType: 'interface',
    title: 'ADA Application Portal',
    category: 'Full-Stack Web Application',
    year: '2026',
    summary:
      'Developed a Flask-based application portal during my project traineeship at ADA, simplifying application data collection and record management.',
    features: [
      'Created multi-step forms and file-upload workflows.',
      'Automated PDF generation and Excel record management.',
      'Built the application using a Python backend and a web-based interface.',
    ],
    stack: [
      'Python',
      'Flask',
      'HTML',
      'CSS',
      'JavaScript',
      'Bootstrap',
      'openpyxl',
      'ReportLab',
    ],
    repoUrl: 'https://github.com/KusumaRavuri/ADA_Application_Website',
    demoUrl: 'https://ada-application-website.onrender.com',
  },
  {
    id: 'proj-security',
    artifactType: 'security',
    title: 'TruthLens — Fake News Detection',
    category: 'Machine Learning & Text Classification',
    year: '2025',
    summary:
      'Developed a machine learning application to classify news articles as real or fake using text processing and a Logistic Regression model.',
    features: [
      'Applied TF-IDF to convert article text into numerical features.',
      'Trained a Logistic Regression classifier using a dataset of more than 20,000+ articles.',
      'Built a Streamlit interface for interactive predictions.',
    ],
    stack: [
      'Python',
      'Scikit-learn',
      'TF-IDF',
      'Logistic Regression',
      'Streamlit',
    ],
    repoUrl: 'https://github.com/KusumaRavuri/Fake_News_Detection_System',
    demoUrl: 'https://truthlens-fake-news.streamlit.app',
  },
];


export const SKILL_NODES: SkillNode[] = [
  {
    id: 'sk-cpp',
    label: 'Programming Languages',
    group: 'Languages',
    position: [-1.8, 1.5, -1.2],
    connections: ['sk-algo', 'sk-py', 'sk-sys'],
    description:
      'Programming fundamentals using Python, C, and Java, with a focus on problem-solving and building practical applications.',
    tools: ['Python', 'C', 'Java'],
  },
  {
    id: 'sk-py',
    label: 'Python Libraries',
    group: 'Languages',
    position: [0.0, 2.25, -1.55],
    connections: ['sk-cpp', 'sk-ai', 'sk-ts'],
    description:
      'Using Python libraries for data analysis, numerical computing, machine learning, and automated document and spreadsheet generation.',
    tools: [
      'Pandas',
      'NumPy',
      'Scikit-learn',
      'openpyxl',
      'ReportLab',
    ],
  },
  {
    id: 'sk-ts',
    label: 'Web Development',
    group: 'Systems & Web',
    position: [1.85, 1.6, -0.75],
    connections: ['sk-py', 'sk-ai', 'sk-graphics', 'sk-sys'],
    description:
      'Building interactive web applications using frontend technologies, Python-based backend frameworks, and responsive user interfaces.',
    tools: ['HTML', 'CSS', 'JavaScript', 'Bootstrap', 'Flask'],
  },
  {
    id: 'sk-algo',
    label: 'Data Structures & Core CS',
    group: 'Systems & Web',
    position: [-1.65, 2.45, 0.75],
    connections: ['sk-cpp', 'sk-ai', 'sk-sys'],
    description:
      'Building a foundation in data structures, algorithms, object-oriented programming, database management, SQL, and problem-solving.',
    tools: [
      'Data Structures',
      'Algorithms',
      'OOP',
      'DBMS',
      'SQL',
      'Problem Solving',
    ],
  },
  {
    id: 'sk-ai',
    label: 'AI & Data Science',
    group: 'AI & Data',
    position: [-0.2, 3.15, -0.1],
    connections: ['sk-py', 'sk-algo', 'sk-ts', 'sk-graphics'],
    description:
      'Applying machine learning, text classification, data preprocessing, and retrieval-based techniques in practical projects.',
    tools: [
      'Machine Learning',
      'TF-IDF',
      'Scikit-learn',
      'FAISS',
      'Sentence Transformers',
      'Gemini API',
    ],
  },
  {
    id: 'sk-sys',
    label: 'Development Tools',
    group: 'Infrastructure',
    position: [-0.95, 1.05, 1.55],
    connections: ['sk-cpp', 'sk-algo', 'sk-ts'],
    description:
      'Using development, version control, and deployment tools to build, manage, test, and deploy software projects.',
    tools: [
      'Git',
      'GitHub',
      'VS Code',
      'Visual Studio 2022',
      'Streamlit',
      'Render',
    ],
  },
  {
    id: 'sk-graphics',
    label: '3D Graphics & VR',
    group: 'Systems & Web',
    position: [0.85, 2.95, -0.15],
    connections: ['sk-ts', 'sk-ai'],
    description:
      'Exploring interactive 3D graphics, physics-based simulations, collision detection, and real-time visual experiences.',
    tools: ['Modern OpenGL', 'ODE Physics', 'rbfx'],
  },
];


export const ACHIEVEMENT_STARS: AchievementStar[] = [
  {
    id: 'ach-1',
    starIndex: 0,
    title: 'Google Crash Course in Python',
    issuer: 'Google / Coursera',
    period: '2025',
    description:
      'Completed a Python-focused course covering programming fundamentals, automation, and practical problem-solving.',
    position: [-6.4, 9.6, -12.6],
    certificateUrl: `${import.meta.env.BASE_URL}${encodeURIComponent('Coursera Python CrashCourse_Kusuma.pdf')}`,
    certificateLabel: 'View Certificate',
  },
  {
    id: 'ach-2',
    starIndex: 1,
    title: 'Meta Front-End Developer Professional Certificate',
    issuer: 'Meta / Coursera',
    period: '2025',
    description:
      'Completed professional training focused on modern front-end development and building interactive web experiences.',
    position: [-3.1, 11.4, -13.6],
    certificateUrl: `${import.meta.env.BASE_URL}${encodeURIComponent('Coursera Meta frontend_Kusuma.pdf')}`,
    certificateLabel: 'View Certificate',
  },
  {
    id: 'ach-3',
    starIndex: 2,
    title: 'Data Analytics Job Simulation',
    issuer: 'Deloitte Australia / Forage',
    period: '2025',
    description:
      'Completed a practical data analytics job simulation involving data analysis and visualization tasks.',
    position: [0.2, 10.2, -14.2],
    certificateUrl: `${import.meta.env.BASE_URL}${encodeURIComponent('Deloitte(Forage)_Kusuma.pdf')}`,
    certificateLabel: 'View Certificate',
  },
  {
    id: 'ach-4',
    starIndex: 3,
    title: 'Introduction to Augmented Reality and ARCore',
    issuer: 'Google',
    period: '2025',
    description:
      'Completed introductory learning in augmented reality concepts and ARCore-based development.',
    position: [3.6, 11.6, -13.3],
    certificateUrl: `${import.meta.env.BASE_URL}${encodeURIComponent('Coursera Intro to AR&VR.pdf')}`,
    certificateLabel: 'View Certificate',
  },
  {
    id: 'ach-5',
    starIndex: 4,
    title: 'Claude Code',
    issuer: 'Anthropic / Skilljar',
    period: '2026',
    description:
      'Completed training focused on using Claude Code for AI-assisted software development workflows.',
    position: [6.8, 9.3, -12.2],
    certificateUrl: `${import.meta.env.BASE_URL}${encodeURIComponent('Claude Code 101_Kusuma.pdf')}`,
    certificateLabel: 'View Certificate',
  },
];


export const AGENTIC_WORKSHOP = {
  title: 'Agentic AI Workshop',
  institution: 'IIIT Hyderabad',
  date: 'October 2026',
  location: 'Hyderabad, India',
  summary:
    'Attended an Agentic AI workshop at IIIT Hyderabad, exploring tools and approaches for building AI-powered workflows and applications.',
  highlights: [
    'Explored the fundamentals of agentic AI and AI-driven workflows.',
    'Gained exposure to tools such as n8n, Postman, and Model Context Protocol (MCP).',
    'Explored workflow integration and automation through practical experimentation.',
  ],
  topics: [
    'Agentic AI',
    'n8n',
    'Postman',
    'Model Context Protocol (MCP)',
    'Workflow Automation',
  ],
  certificateUrl: `${import.meta.env.BASE_URL}Agentic_AI_Workshop_Certificate.pdf`,
  certificateLabel: 'View Certificate',
};


export const SECRET_NOTE = {
  title: 'You looked beneath the ledge.',
  subtitle: 'A little world built from things I love',
  body: 'I love games, 3D worlds, and places that feel a little magical. I wanted my portfolio to be more than a page to scroll through — a world to explore, where every corner holds something new. This little world brings together my love for games, 3D graphics, and fantasy with the work I want to share. Thanks for taking the long way around.',
  signature: '— Kusuma Ravuri',
};
