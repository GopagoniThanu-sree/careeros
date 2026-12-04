import React, { useState, useEffect, useRef, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  signOut,
  User
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot
} from 'firebase/firestore';
import {
  Compass,
  Map,
  BookOpen,
  Briefcase,
  Bot,
  Calendar,
  LayoutDashboard,
  UserCheck,
  Sparkles,
  ChevronRight,
  CheckCircle2,
  Circle,
  ArrowRight,
  Award,
  Flame,
  Target,
  Clock,
  Search,
  Filter,
  Bookmark,
  ExternalLink,
  Plus,
  Trash2,
  Edit3,
  Send,
  RefreshCw,
  Menu,
  X,
  GraduationCap,
  Code2,
  Layers,
  Lightbulb,
  ShieldCheck,
  AlertCircle,
  Sliders,
  Download,
  LogOut,
  Check,
  Play,
  Star,
  Zap,
  Globe,
  TrendingUp,
  FolderGit2
} from 'lucide-react';

// ============================================================================
// FIREBASE INITIALIZATION & SAFE RUNTIME GUARDS
// ============================================================================
const rawFirebaseConfig = typeof __firebase_config !== 'undefined' ? __firebase_config : '{}';
const firebaseConfig = JSON.parse(rawFirebaseConfig || '{}');
const appId = typeof __app_id !== 'undefined' ? __app_id : 'careerpilot-ai-default';

let app: any = null;
let auth: any = null;
let db: any = null;

try {
  if (firebaseConfig && firebaseConfig.apiKey) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
} catch (err) {
  console.warn('Firebase initialization skipped or fallback active:', err);
}

// ============================================================================
// TYPES & INTERFACES
// ============================================================================
type PageId =
  | 'landing'
  | 'setup'
  | 'assessment'
  | 'recommendations'
  | 'dashboard'
  | 'roadmap'
  | 'learn'
  | 'opportunities'
  | 'weekly'
  | 'agent'
  | 'profile';

interface StudentProfile {
  name: string;
  email: string;
  educationLevel: string;
  stream: string;
  cityState: string;
  weeklyHours: number;
  existingSkills: string[];
  streakDays: number;
  lastActiveDate: string;
  onboarded: boolean;
}

interface AssessmentAnswers {
  educationLevel: string;
  stream: string;
  favoriteSubjects: string[];
  interests: string[];
  enjoyedActivities: string[];
  domainPreference: 'Technology' | 'Business' | 'Creativity' | 'Science' | 'Management';
  careerGoals: string;
  existingSkills: string;
}

interface CareerRecommendation {
  id: string;
  title: string;
  matchScore: number;
  whyItMatches: string;
  requiredQualifications: string;
  importantSkills: string[];
  growthPossibilities: string;
  alternativeOptions: string[];
  tag: string;
}

interface RoadmapMilestone {
  id: string;
  title: string;
  description: string;
  completed: boolean;
}

interface RoadmapStage {
  id: string;
  stageNumber: number;
  title: string;
  duration: string;
  goalType: 'Short-term' | 'Long-term';
  milestones: RoadmapMilestone[];
}

interface SkillItem {
  id: string;
  name: string;
  category: 'Technical' | 'Soft Skill';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  importance: 'Core' | 'High' | 'Bonus';
  whyNeeded: string;
  resources: { label: string; platform: string }[];
  practiceActivity: string;
  completed: boolean;
}

interface OpportunityItem {
  id: string;
  title: string;
  organisation: string;
  type:
    | 'Hackathons'
    | 'Buildathons'
    | 'Internships'
    | 'Scholarships'
    | 'Coding Competitions'
    | 'Workshops'
    | 'Fellowships'
    | 'Live Projects';
  description: string;
  eligibility: string[];
  requiredSkills: string[];
  deadlineLabel: string;
  location: string;
  portalLabel: string;
  portalUrl: string;
}

interface WeeklyTask {
  id: string;
  day: string;
  title: string;
  category: 'Learning' | 'Practice' | 'Project' | 'Opportunity';
  duration: string;
  completed: boolean;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: string;
  suggestedAction?: {
    type: 'add_task' | 'view_roadmap' | 'explore_opps';
    label: string;
    payload?: string;
  };
}

interface AppState {
  profile: StudentProfile;
  assessment: AssessmentAnswers;
  recommendations: CareerRecommendation[];
  selectedCareer: string;
  roadmap: RoadmapStage[];
  skills: SkillItem[];
  bookmarkedOppIds: string[];
  oppStatuses: Record<string, 'Not Applied' | 'Saved' | 'Preparing' | 'Applied'>;
  weeklyPlan: WeeklyTask[];
  chatHistory: ChatMessage[];
}

// ============================================================================
// DEFAULT DATA & CURATED INDIAN STUDENT CONTENT
// ============================================================================
const EDUCATION_LEVELS = [
  'Class 10',
  'Intermediate / Class 11 & 12',
  'Diploma Student',
  'Undergraduate (B.Sc / BCA / B.Com / BBA)',
  'B.Tech / B.E. Student',
  'Fresh Graduate'
];

const STREAMS_BY_LEVEL: Record<string, string[]> = {
  'Class 10': ['General / CBSE / ICSE / State Board', 'Foundation STEM', 'Commerce & Arts Intro'],
  'Intermediate / Class 11 & 12': ['MPC (Maths, Physics, Chemistry)', 'BiPC (Biology, Physics, Chemistry)', 'MEC (Maths, Economics, Commerce)', 'CEC / Humanities'],
  'Diploma Student': ['Computer Engineering', 'Electronics & Communication', 'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering'],
  'Undergraduate (B.Sc / BCA / B.Com / BBA)': ['BCA (Computer Applications)', 'B.Sc Computer Science / Data Science', 'B.Com / Finance', 'BBA / Management', 'B.Sc Life Sciences'],
  'B.Tech / B.E. Student': ['CSE / IT', 'AI & Data Science / ML', 'ECE (Electronics & Comm.)', 'EEE (Electrical)', 'Mechanical / Robotics', 'Civil Engineering'],
  'Fresh Graduate': ['Software & IT', 'Core Engineering', 'Data & Analytics', 'Product & Business', 'Design & Media']
};

const DEFAULT_RECOMMENDATIONS: CareerRecommendation[] = [
  {
    id: 'sw-dev',
    title: 'Software Developer (Full-Stack & Systems)',
    matchScore: 95,
    tag: 'High Demand • Core Tech',
    whyItMatches: 'Aligns strongly with logical problem-solving, building real software products, and structured engineering workflows.',
    requiredQualifications: 'B.Tech/B.E. (Any branch with coding), BCA, B.Sc CS, or Diploma + strong GitHub portfolio.',
    importantSkills: ['C / Python / JavaScript', 'Data Structures & Algorithms', 'React & Node.js', 'SQL & Git'],
    growthPossibilities: 'SDE-1 → SDE-2 → Senior Engineer → Tech Lead / Engineering Manager or Startup Founder.',
    alternativeOptions: ['Backend Systems Engineer', 'Mobile App Developer', 'DevOps & Cloud Engineer']
  },
  {
    id: 'ai-ds',
    title: 'AI & Data Science Engineer',
    matchScore: 91,
    tag: 'Future-Ready • Analytical',
    whyItMatches: 'Ideal for students who enjoy mathematics, pattern discovery, Python programming, and intelligent automation.',
    requiredQualifications: 'B.Tech (CSE/AI-DS/ECE), B.Sc Data Science/Maths, or targeted certification + Kaggle/project proof.',
    importantSkills: ['Python', 'Statistics & Linear Algebra', 'Machine Learning', 'SQL & Data Visualization'],
    growthPossibilities: 'Data Analyst → ML Engineer → Applied AI Scientist → Head of AI.',
    alternativeOptions: ['Business Intelligence Analyst', 'Data Engineer', 'Prompt & LLM Application Developer']
  },
  {
    id: 'prod-ux',
    title: 'Product Designer & UI/UX Engineer',
    matchScore: 86,
    tag: 'Creative + Tech Hybrid',
    whyItMatches: 'Combines empathy for users, visual creativity, and modern frontend prototyping without heavy low-level math.',
    requiredQualifications: 'Any Degree / B.Des / B.Tech + interactive Figma case studies & frontend basics.',
    importantSkills: ['Figma & Design Systems', 'User Research & Wireframing', 'HTML/CSS/Tailwind', 'Design Thinking'],
    growthPossibilities: 'UI/UX Designer → Senior Product Designer → Design Lead → Product Manager.',
    alternativeOptions: ['Frontend Developer', 'Associate Product Manager', 'Interactive Media Designer']
  },
  {
    id: 'cyber-sec',
    title: 'Cybersecurity & Cloud Analyst',
    matchScore: 82,
    tag: 'Critical Infrastructure',
    whyItMatches: 'Suits curious minds who like understanding how networks work under the hood and defending digital systems.',
    requiredQualifications: 'B.Tech / BCA / B.Sc IT + practical labs (TryHackMe, Linux, Networking fundamentals).',
    importantSkills: ['Linux & Bash', 'Computer Networks', 'Web App Security (OWASP)', 'Cloud Fundamentals (AWS/GCP)'],
    growthPossibilities: 'SOC Analyst → Penetration Tester → Security Architect → CISO.',
    alternativeOptions: ['Cloud Infrastructure Engineer', 'Network Administrator', 'Site Reliability Engineer']
  },
  {
    id: 'tech-pm',
    title: 'Associate Product Manager & Tech Strategist',
    matchScore: 79,
    tag: 'Business + Leadership',
    whyItMatches: 'Great fit if you enjoy coordinating teams, understanding business impact, and translating user needs into features.',
    requiredQualifications: 'B.Tech / BBA / B.Com / MBA or campus leadership + product tear-down portfolio.',
    importantSkills: ['Product Discovery & PRDs', 'Data-Driven Decision Making', 'Communication & Pitching', 'Basic SQL & Tech Literacy'],
    growthPossibilities: 'APM → Product Manager → Senior PM → Group PM / VP of Product.',
    alternativeOptions: ['Business Analyst', 'Startup Operations Lead', 'Growth & Strategy Associate']
  }
];

const DEFAULT_ROADMAP: RoadmapStage[] = [
  {
    id: 'stage-1',
    stageNumber: 1,
    title: 'Stage 1: Programming Fundamentals',
    duration: 'Weeks 1–4',
    goalType: 'Short-term',
    milestones: [
      { id: 'm1-1', title: 'Master C or Python syntax, loops, functions & pointers/references', description: 'Build rock-solid logic without relying on copy-paste.', completed: true },
      { id: 'm1-2', title: 'Solve 40 beginner logic-building problems', description: 'Patterns, arrays, strings, and recursion basics.', completed: true },
      { id: 'm1-3', title: 'Build a CLI Student Management System project', description: 'Practice structs/classes, arrays, functions, and file handling.', completed: false }
    ]
  },
  {
    id: 'stage-2',
    stageNumber: 2,
    title: 'Stage 2: Core Technical Skills',
    duration: 'Weeks 5–10',
    goalType: 'Short-term',
    milestones: [
      { id: 'm2-1', title: 'Data Structures & Algorithms Foundations', description: 'Arrays, Linked Lists, Stacks, Queues, HashMaps, Trees & Time Complexity.', completed: false },
      { id: 'm2-2', title: 'Modern Web Stack (HTML5, CSS3, JavaScript & React)', description: 'Build responsive interactive interfaces with clean state management.', completed: false },
      { id: 'm2-3', title: 'Database Fundamentals (SQL & NoSQL)', description: 'Schema design, CRUD queries, indexing, and authentication.', completed: false }
    ]
  },
  {
    id: 'stage-3',
    stageNumber: 3,
    title: 'Stage 3: Practical Experience & Proof of Work',
    duration: 'Weeks 11–16',
    goalType: 'Long-term',
    milestones: [
      { id: 'm3-1', title: 'Set up a clean GitHub profile with documented READMEs', description: 'Push code daily with meaningful commits and live deployment links.', completed: false },
      { id: 'm3-2', title: 'Build 2 Full-Stack Capstone Projects solving real campus/local problems', description: 'Include authentication, database persistence, and responsive UI.', completed: false },
      { id: 'm3-3', title: 'Participate in at least 1 national Hackathon or Buildathon', description: 'Collaborate in a team under 24–48 hour sprint constraints.', completed: false }
    ]
  },
  {
    id: 'stage-4',
    stageNumber: 4,
    title: 'Stage 4: Professional Development',
    duration: 'Weeks 17–20',
    goalType: 'Long-term',
    milestones: [
      { id: 'm4-1', title: 'Craft an ATS-friendly 1-page technical resume', description: 'Highlight measurable project outcomes, GitHub links, and core stack.', completed: false },
      { id: 'm4-2', title: 'Complete 15 mock technical & behavioural interviews', description: 'Practice explaining trade-offs, system flow, and debugging aloud.', completed: false },
      { id: 'm4-3', title: 'Shortlist & apply to 25 targeted internships', description: 'Focus on startups, product companies, and research fellowships.', completed: false }
    ]
  },
  {
    id: 'stage-5',
    stageNumber: 5,
    title: 'Stage 5: Career Launch & Readiness',
    duration: 'Weeks 21–24',
    goalType: 'Long-term',
    milestones: [
      { id: 'm5-1', title: 'Complete a real-world internship or open-source contribution', description: 'Gain experience working with production codebases and code reviews.', completed: false },
      { id: 'm5-2', title: 'Master Core CS Subjects (OS, DBMS, Computer Networks)', description: 'Essential for campus placements and off-campus SDE interviews.', completed: false },
      { id: 'm5-3', title: 'Final placement & entry-level role readiness sprint', description: 'Company-specific preparation and portfolio showcase.', completed: false }
    ]
  }
];

const DEFAULT_SKILLS: SkillItem[] = [
  {
    id: 'sk-1',
    name: 'Problem Solving with C / Python',
    category: 'Technical',
    difficulty: 'Beginner',
    importance: 'Core',
    whyNeeded: 'Forms the mental foundation for writing clean algorithms, managing memory, and debugging complex code.',
    resources: [
      { label: 'CS50x Introduction to Computer Science', platform: 'Harvard / edX (Free)' },
      { label: 'Programming in C & Python', platform: 'NPTEL Swayam (Free)' }
    ],
    practiceActivity: 'Build a menu-driven Student Record & Grade Calculator using file I/O.',
    completed: true
  },
  {
    id: 'sk-2',
    name: 'Git & GitHub Version Control',
    category: 'Technical',
    difficulty: 'Beginner',
    importance: 'Core',
    whyNeeded: 'Every software team and hackathon requires branching, pull requests, and clean commit histories.',
    resources: [
      { label: 'Git & GitHub Crash Course', platform: 'freeCodeCamp (Free)' },
      { label: 'GitHub Skills Interactive Labs', platform: 'GitHub Docs (Free)' }
    ],
    practiceActivity: 'Create a repository, create a feature branch, commit 3 changes, and merge a PR.',
    completed: false
  },
  {
    id: 'sk-3',
    name: 'Data Structures & Algorithms (DSA)',
    category: 'Technical',
    difficulty: 'Intermediate',
    importance: 'Core',
    whyNeeded: 'Essential for writing efficient code and clearing technical screening rounds at product companies.',
    resources: [
      { label: 'Striver A2Z DSA Sheet', platform: 'TakeUForward (Free)' },
      { label: 'Data Structures & Algorithms', platform: 'GeeksforGeeks Practice (Free)' }
    ],
    practiceActivity: 'Solve 3 array & hashing problems and write down time/space complexity for each.',
    completed: false
  },
  {
    id: 'sk-4',
    name: 'Modern Web Development (HTML, CSS, JS, React)',
    category: 'Technical',
    difficulty: 'Intermediate',
    importance: 'High',
    whyNeeded: 'Enables you to turn ideas into live, shareable web applications for hackathons and portfolios.',
    resources: [
      { label: 'Full Stack Open', platform: 'University of Helsinki (Free)' },
      { label: 'MDN Web Docs & React.dev', platform: 'Official Docs (Free)' }
    ],
    practiceActivity: 'Build a responsive Expense Tracker with filterable categories and summary charts.',
    completed: false
  },
  {
    id: 'sk-5',
    name: 'Structured Technical Communication',
    category: 'Soft Skill',
    difficulty: 'Beginner',
    importance: 'High',
    whyNeeded: 'Explaining your project architecture clearly in interviews and hackathon demos multiplies your impact.',
    resources: [
      { label: 'Technical Presentation & Pitching Guide', platform: 'Y Combinator Startup School (Free)' }
    ],
    practiceActivity: 'Record a 2-minute walkthrough explaining one of your projects without reading notes.',
    completed: false
  },
  {
    id: 'sk-6',
    name: 'System Design & API Architecture',
    category: 'Technical',
    difficulty: 'Advanced',
    importance: 'Bonus',
    whyNeeded: 'Helps you design scalable backends, caching, and database schemas for production applications.',
    resources: [
      { label: 'System Design Primer', platform: 'GitHub Open Source (Free)' }
    ],
    practiceActivity: 'Draw the architecture diagram for a URL Shortener or Campus Event Booking system.',
    completed: false
  }
];

const SAMPLE_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: 'opp-1',
    title: 'Smart India Hackathon (SIH) – Campus & National Track',
    organisation: 'Ministry of Education Innovation Cell (Illustrative Sample)',
    type: 'Hackathons',
    description: 'National 36-hour product innovation hackathon solving real problem statements from ministries and Indian industries.',
    eligibility: ['B.Tech / B.E. Student', 'Undergraduate (B.Sc / BCA / B.Com / BBA)', 'Diploma Student'],
    requiredSkills: ['Problem Solving', 'Web / App Dev', 'Teamwork', 'Prototyping'],
    deadlineLabel: 'Annual Cycle (Check Official Portal)',
    location: 'Hybrid / Nodal Centres Across India',
    portalLabel: 'sih.gov.in (Official Info Portal)',
    portalUrl: 'https://www.sih.gov.in'
  },
  {
    id: 'opp-2',
    title: 'NPTEL Summer / Winter Research & Tech Internship',
    organisation: 'IIT & IISc Faculty Mentorship Program (Illustrative Sample)',
    type: 'Internships',
    description: 'Research and development internships mentored by IIT professors for top-performing learners in NPTEL courses.',
    eligibility: ['B.Tech / B.E. Student', 'Undergraduate (B.Sc / BCA / B.Com / BBA)'],
    requiredSkills: ['Python', 'Core Domain Fundamentals', 'Academic Consistency'],
    deadlineLabel: 'Semester-End Window (Illustrative)',
    location: 'On-Campus IITs / Remote',
    portalLabel: 'nptel.ac.in (Official Portal)',
    portalUrl: 'https://nptel.ac.in'
  },
  {
    id: 'opp-3',
    title: 'Campus Buildathon: AI for Bharat Student Challenge',
    organisation: 'Indian Developer Ecosystem Community (Illustrative Sample)',
    type: 'Buildathons',
    description: 'Weekend rapid-prototyping buildathon focused on building multilingual education, agritech, or healthcare tools.',
    eligibility: ['Intermediate / Class 11 & 12', 'Diploma Student', 'B.Tech / B.E. Student', 'Undergraduate (B.Sc / BCA / B.Com / BBA)', 'Fresh Graduate'],
    requiredSkills: ['JavaScript / Python', 'APIs', 'UI/UX Thinking'],
    deadlineLabel: 'Rolling Monthly Cohorts (Sample)',
    location: 'Online (Pan-India)',
    portalLabel: 'unstop.com (Discovery Portal)',
    portalUrl: 'https://unstop.com'
  },
  {
    id: 'opp-4',
    title: 'AICTE Pragati & Saksham Merit-cum-Means Scholarship',
    organisation: 'All India Council for Technical Education (Illustrative Sample)',
    type: 'Scholarships',
    description: 'Financial support scheme encouraging technical education for eligible diploma and degree students across India.',
    eligibility: ['Diploma Student', 'B.Tech / B.E. Student'],
    requiredSkills: ['Academic Merit', 'AICTE Approved Institution'],
    deadlineLabel: 'National Scholarship Portal Cycle',
    location: 'Online Application (All India)',
    portalLabel: 'scholarships.gov.in (NSP Portal)',
    portalUrl: 'https://scholarships.gov.in'
  },
  {
    id: 'opp-5',
    title: 'National Coding League – DSA & Logic Sprint',
    organisation: 'Collegiate Programming Network (Illustrative Sample)',
    type: 'Coding Competitions',
    description: 'Two-round algorithmic contest designed to benchmark data structures, speed, and edge-case debugging.',
    eligibility: ['Class 10', 'Intermediate / Class 11 & 12', 'B.Tech / B.E. Student', 'Undergraduate (B.Sc / BCA / B.Com / BBA)', 'Fresh Graduate'],
    requiredSkills: ['C / C++ / Python / Java', 'Data Structures', 'Algorithms'],
    deadlineLabel: 'Bi-Weekly Saturday Contests (Sample)',
    location: 'Online',
    portalLabel: 'geeksforgeeks.org (Practice Portal)',
    portalUrl: 'https://www.geeksforgeeks.org'
  },
  {
    id: 'opp-6',
    title: 'Full-Stack Web & Cloud Deployment Hands-On Workshop',
    organisation: 'Open Source Student Developers India (Illustrative Sample)',
    type: 'Workshops',
    description: 'Live 2-day hands-on bootcamp covering Git workflows, React components, REST APIs, and cloud hosting.',
    eligibility: ['Class 10', 'Intermediate / Class 11 & 12', 'Diploma Student', 'B.Tech / B.E. Student', 'Undergraduate (B.Sc / BCA / B.Com / BBA)'],
    requiredSkills: ['HTML/CSS', 'Basic Programming'],
    deadlineLabel: 'Open Registration (Illustrative)',
    location: 'Online / Bengaluru & Hyderabad Chapters',
    portalLabel: 'freecodecamp.org (Learning Portal)',
    portalUrl: 'https://www.freecodecamp.org'
  },
  {
    id: 'opp-7',
    title: 'Young Innovators & Social Impact Fellowship',
    organisation: 'Civic Tech & Youth Foundation (Illustrative Sample)',
    type: 'Fellowships',
    description: '6-month part-time fellowship pairing student builders with non-profits to digitize grassroots workflows.',
    eligibility: ['Undergraduate (B.Sc / BCA / B.Com / BBA)', 'B.Tech / B.E. Student', 'Fresh Graduate'],
    requiredSkills: ['Communication', 'Web Dev or Data Analysis', 'Problem Solving'],
    deadlineLabel: 'Quarterly Intake (Illustrative)',
    location: 'Hybrid (India)',
    portalLabel: 'internshala.com (Opportunities Portal)',
    portalUrl: 'https://internshala.com'
  },
  {
    id: 'opp-8',
    title: 'Open-Source Campus ERP & Attendance Tracker Live Project',
    organisation: 'Student Open-Source Guild (Illustrative Sample)',
    type: 'Live Projects',
    description: 'Contribute real features, fix GitHub issues, and collaborate with student maintainers on an open campus tool.',
    eligibility: ['Intermediate / Class 11 & 12', 'Diploma Student', 'B.Tech / B.E. Student', 'Undergraduate (B.Sc / BCA / B.Com / BBA)', 'Fresh Graduate'],
    requiredSkills: ['Git & GitHub', 'React / TypeScript', 'SQL'],
    deadlineLabel: 'Always Open for Contributors',
    location: 'Remote (GitHub)',
    portalLabel: 'github.com (Open Source)',
    portalUrl: 'https://github.com'
  }
];

const DEFAULT_WEEKLY_PLAN: WeeklyTask[] = [
  { id: 'w-1', day: 'Monday', title: 'Learn C/Python functions, scope & modular code structure', category: 'Learning', duration: '1.5 hrs', completed: true },
  { id: 'w-2', day: 'Tuesday', title: 'Practise 5 beginner array & logic-building problems', category: 'Practice', duration: '1.5 hrs', completed: true },
  { id: 'w-3', day: 'Wednesday', title: 'Study 1D/2D arrays & string manipulation edge cases', category: 'Learning', duration: '1.5 hrs', completed: false },
  { id: 'w-4', day: 'Thursday', title: 'Build core CRUD module for Student Management System mini-project', category: 'Project', duration: '2 hrs', completed: false },
  { id: 'w-5', day: 'Friday', title: 'Practise debugging & test edge cases with invalid inputs', category: 'Practice', duration: '1 hr', completed: false },
  { id: 'w-6', day: 'Saturday', title: 'Refactor project code, write README & push to GitHub', category: 'Project', duration: '2 hrs', completed: false },
  { id: 'w-7', day: 'Sunday', title: 'Weekly progress review & shortlist 1 upcoming hackathon/workshop', category: 'Opportunity', duration: '1 hr', completed: false }
];

const INITIAL_CHAT: ChatMessage[] = [
  {
    id: 'msg-welcome',
    role: 'agent',
    text: "Namaste! I'm **CareerPilot Agent**, your personal AI career companion. I track your education background, selected career goal, roadmap milestones, and weekly tasks.\n\nAsk me anything like:\n• *\"I'm a 1st-year B.Tech CSE student, where should I start?\"*\n• *\"Which project should I build for my current skill level?\"*\n• *\"Identify my top 3 skill gaps right now.\"*",
    timestamp: 'Just now'
  }
];

const DEFAULT_APP_STATE: AppState = {
  profile: {
    name: 'Aarav Sharma',
    email: 'aarav.student@example.in',
    educationLevel: 'B.Tech / B.E. Student',
    stream: 'CSE / IT',
    cityState: 'Hyderabad, Telangana',
    weeklyHours: 12,
    existingSkills: ['Basic C', 'HTML/CSS', 'Problem Solving'],
    streakDays: 5,
    lastActiveDate: new Date().toISOString().split('T')[0],
    onboarded: false
  },
  assessment: {
    educationLevel: 'B.Tech / B.E. Student',
    stream: 'CSE / IT',
    favoriteSubjects: ['Computer Science', 'Mathematics'],
    interests: ['Software Building', 'Artificial Intelligence', 'Problem Solving'],
    enjoyedActivities: ['Coding & Debugging', 'Building Apps/Websites', 'Participating in Hackathons'],
    domainPreference: 'Technology',
    careerGoals: 'Become a skilled Software Engineer, build impactful projects, and crack a great product internship.',
    existingSkills: 'Basic C, HTML/CSS, Problem Solving'
  },
  recommendations: DEFAULT_RECOMMENDATIONS,
  selectedCareer: 'Software Developer (Full-Stack & Systems)',
  roadmap: DEFAULT_ROADMAP,
  skills: DEFAULT_SKILLS,
  bookmarkedOppIds: ['opp-1', 'opp-3'],
  oppStatuses: {
    'opp-1': 'Preparing',
    'opp-3': 'Saved'
  },
  weeklyPlan: DEFAULT_WEEKLY_PLAN,
  chatHistory: INITIAL_CHAT
};

// ============================================================================
// GEMINI API HELPER WITH EXPONENTIAL BACKOFF & STRUCTURED JSON SUPPORT
// ============================================================================
async function callGeminiAPI({
  prompt,
  systemInstruction,
  jsonSchema
}: {
  prompt: string;
  systemInstruction?: string;
  jsonSchema?: any;
}): Promise<string | null> {
  const apiKey = '';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  const payload: any = {
    contents: [{ parts: [{ text: prompt }] }],
    ...(systemInstruction
      ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
      : {}),
    ...(jsonSchema
      ? {
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: jsonSchema
          }
        }
      : {})
  };

  const delays = [1000, 2000, 4000];
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        if (attempt < delays.length) {
          await new Promise((r) => setTimeout(r, delays[attempt]));
          continue;
        }
        return null;
      }

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      return text || null;
    } catch {
      if (attempt < delays.length) {
        await new Promise((r) => setTimeout(r, delays[attempt]));
      } else {
        return null;
      }
    }
  }
  return null;
}

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activePage, setActivePage] = useState<PageId>('landing');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [state, setState] = useState<AppState>(DEFAULT_APP_STATE);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'saving' | 'local'>('local');

  // Toast helper (Never uses alert() or confirm())
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  // 1. Firebase Auth Setup (Mandatory Rule 3: Auth first)
  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.warn('Auth fallback to guest session:', err);
      } finally {
        setAuthReady(true);
      }
    };

    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // 2. Firestore Real-Time State Synchronization (Mandatory Rule 1 & Rule 2)
  useEffect(() => {
    if (!db || !user) return;

    const studentDocRef = doc(db, 'artifacts', appId, 'users', user.uid, 'careerPilot', 'state');

    const unsubscribe = onSnapshot(
      studentDocRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const remoteData = snapshot.data() as Partial<AppState>;
          setState((prev) => ({
            ...prev,
            ...remoteData,
            profile: { ...prev.profile, ...(remoteData.profile || {}) },
            assessment: { ...prev.assessment, ...(remoteData.assessment || {}) }
          }));
          setSyncStatus('synced');
        }
      },
      (error) => {
        console.warn('Firestore snapshot listener fallback:', error);
        setSyncStatus('local');
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Persist state helper
  const updateAndPersistState = async (updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      if (db && user) {
        setSyncStatus('saving');
        const studentDocRef = doc(db, 'artifacts', appId, 'users', user.uid, 'careerPilot', 'state');
        setDoc(studentDocRef, next, { merge: true })
          .then(() => setSyncStatus('synced'))
          .catch(() => setSyncStatus('local'));
      }
      return next;
    });
  };

  // Computed Progress Metrics
  const roadmapStats = useMemo(() => {
    const allMilestones = state.roadmap.flatMap((s) => s.milestones);
    const completed = allMilestones.filter((m) => m.completed).length;
    const total = allMilestones.length || 1;
    const percentage = Math.round((completed / total) * 100);
    return { completed, total, percentage };
  }, [state.roadmap]);

  const completedSkillsCount = useMemo(
    () => state.skills.filter((s) => s.completed).length,
    [state.skills]
  );

  const completedWeeklyCount = useMemo(
    () => state.weeklyPlan.filter((t) => t.completed).length,
    [state.weeklyPlan]
  );

  // Navigation items for authenticated workspace
  const navItems: { id: PageId; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'assessment', label: 'Career Discovery', icon: <Compass className="w-4 h-4" /> },
    { id: 'recommendations', label: 'Career Matches', icon: <Award className="w-4 h-4" />, badge: `${state.recommendations.length}` },
    { id: 'roadmap', label: 'Career Roadmap', icon: <Map className="w-4 h-4" />, badge: `${roadmapStats.percentage}%` },
    { id: 'learn', label: 'Learn & Upskill', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'opportunities', label: 'Opportunities', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'weekly', label: 'Weekly Action Plan', icon: <Calendar className="w-4 h-4" /> },
    { id: 'agent', label: 'CareerPilot Agent', icon: <Bot className="w-4 h-4" />, badge: 'AI' },
    { id: 'profile', label: 'Profile & Settings', icon: <Sliders className="w-4 h-4" /> }
  ];

  // Navigate helper
  const navigateTo = (page: PageId) => {
    setActivePage(page);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Render Landing Page or Profile Setup outside the main app shell
  if (activePage === 'landing') {
    return (
      <div className="min-h-screen bg-[#060918] text-slate-100 selection:bg-violet-600 selection:text-white">
        <ToastNotification message={toastMessage} />
        <LandingPage
          onGetStarted={() => navigateTo(state.profile.onboarded ? 'dashboard' : 'setup')}
          onExploreCareers={() => navigateTo('recommendations')}
          onOpenAgent={() => navigateTo('agent')}
        />
      </div>
    );
  }

  if (activePage === 'setup') {
    return (
      <div className="min-h-screen bg-[#060918] text-slate-100">
        <ToastNotification message={toastMessage} />
        <ProfileSetupPage
          profile={state.profile}
          onBackToLanding={() => navigateTo('landing')}
          onComplete={(updatedProfile) => {
            updateAndPersistState((prev) => ({
              ...prev,
              profile: { ...updatedProfile, onboarded: true },
              assessment: {
                ...prev.assessment,
                educationLevel: updatedProfile.educationLevel,
                stream: updatedProfile.stream,
                existingSkills: updatedProfile.existingSkills.join(', ')
              }
            }));
            showToast('Profile saved! Let’s discover your best career paths.');
            navigateTo('assessment');
          }}
        />
      </div>
    );
  }

  // Authenticated / Workspace App Shell
  return (
    <div className="min-h-screen bg-[#060918] text-slate-100 flex flex-col lg:flex-row selection:bg-violet-600 selection:text-white">
      <ToastNotification message={toastMessage} />

      {/* Desktop Left Navigation Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0B1126] border-r border-white/10 z-30">
        {/* Brand Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <button
            onClick={() => navigateTo('landing')}
            className="flex items-center gap-3 text-left group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-600/30 group-hover:scale-105 transition">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-white block leading-none">
                CareerPilot <span className="text-violet-400">AI</span>
              </span>
              <span className="text-[11px] text-slate-400 mt-1 block">Personal Career Companion</span>
            </div>
          </button>
        </div>

        {/* Active Student Pill */}
        <div className="px-4 pt-4">
          <div className="p-3.5 rounded-2xl bg-[#111936] border border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-violet-600/20 border border-violet-500/40 flex items-center justify-center font-bold text-violet-300 text-sm">
                {state.profile.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white truncate">{state.profile.name}</p>
                <p className="text-xs text-slate-400 truncate">{state.profile.educationLevel}</p>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between text-xs">
              <span className="text-slate-400">Goal:</span>
              <span className="text-violet-300 font-medium truncate max-w-[155px]">
                {state.selectedCareer}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-600/90 to-indigo-600/90 text-white shadow-md shadow-violet-600/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge && (
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.badge === 'AI'
                        ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                        : 'bg-white/5 text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sync Status & Quick Agent Footer */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span className="flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  syncStatus === 'synced'
                    ? 'bg-emerald-400'
                    : syncStatus === 'saving'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-violet-400'
                }`}
              />
              {syncStatus === 'synced'
                ? 'Cloud Synced'
                : syncStatus === 'saving'
                ? 'Saving...'
                : 'Session Active'}
            </span>
            <span className="flex items-center gap-1 text-amber-400 font-medium">
              <Flame className="w-3.5 h-3.5" /> {state.profile.streakDays}d streak
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#0B1126]/95 backdrop-blur-md border-b border-white/10 px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => navigateTo('landing')}
          className="flex items-center gap-2.5"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center">
            <Compass className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-base text-white">
            CareerPilot <span className="text-violet-400">AI</span>
          </span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigateTo('agent')}
            className="px-3 py-1.5 rounded-lg bg-violet-600/20 border border-violet-500/40 text-violet-300 text-xs font-semibold flex items-center gap-1.5"
          >
            <Bot className="w-3.5 h-3.5" /> Ask AI
          </button>
          <button
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="p-2 rounded-lg bg-white/5 text-slate-200 hover:bg-white/10"
            aria-label="Toggle Menu"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/70 backdrop-blur-sm" onClick={() => setMobileNavOpen(false)}>
          <div
            className="w-72 max-w-[85vw] h-full bg-[#0B1126] border-r border-white/10 p-5 flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <span className="font-bold text-white">Navigation</span>
                <button onClick={() => setMobileNavOpen(false)} className="p-1.5 text-slate-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                      activePage === item.id
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon}
                      {item.label}
                    </span>
                    {item.badge && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-white/10">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            </div>
            <button
              onClick={() => navigateTo('landing')}
              className="mt-6 w-full py-2.5 rounded-xl border border-white/10 text-xs text-slate-400 hover:text-white"
            >
              Back to Home Page
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-72 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activePage === 'dashboard' && (
            <DashboardPage
              state={state}
              roadmapStats={roadmapStats}
              completedSkillsCount={completedSkillsCount}
              completedWeeklyCount={completedWeeklyCount}
              onNavigate={navigateTo}
              onToggleWeeklyTask={(taskId) => {
                updateAndPersistState((prev) => ({
                  ...prev,
                  weeklyPlan: prev.weeklyPlan.map((t) =>
                    t.id === taskId ? { ...t, completed: !t.completed } : t
                  )
                }));
              }}
            />
          )}

          {activePage === 'assessment' && (
            <CareerAssessmentPage
              initialAnswers={state.assessment}
              onCompleteAssessment={(answers, generatedRecs) => {
                updateAndPersistState((prev) => ({
                  ...prev,
                  assessment: answers,
                  recommendations: generatedRecs,
                  selectedCareer: generatedRecs[0]?.title || prev.selectedCareer
                }));
                showToast('AI Career Analysis Complete! Explore your Top 5 matches.');
                navigateTo('recommendations');
              }}
            />
          )}

          {activePage === 'recommendations' && (
            <CareerRecommendationsPage
              recommendations={state.recommendations}
              selectedCareer={state.selectedCareer}
              onSelectCareer={async (careerTitle) => {
                showToast(`Updating roadmap & skills for ${careerTitle}...`);
                updateAndPersistState((prev) => ({
                  ...prev,
                  selectedCareer: careerTitle
                }));
                navigateTo('roadmap');
              }}
              onRetakeAssessment={() => navigateTo('assessment')}
            />
          )}

          {activePage === 'roadmap' && (
            <CareerRoadmapPage
              selectedCareer={state.selectedCareer}
              profile={state.profile}
              roadmap={state.roadmap}
              roadmapStats={roadmapStats}
              onUpdateRoadmap={(newRoadmap) => {
                updateAndPersistState((prev) => ({
                  ...prev,
                  roadmap: newRoadmap
                }));
              }}
              showToast={showToast}
            />
          )}

          {activePage === 'learn' && (
            <LearnUpskillPage
              selectedCareer={state.selectedCareer}
              profile={state.profile}
              skills={state.skills}
              onToggleSkill={(skillId) => {
                updateAndPersistState((prev) => ({
                  ...prev,
                  skills: prev.skills.map((s) =>
                    s.id === skillId ? { ...s, completed: !s.completed } : s
                  )
                }));
              }}
              onAddSkills={(newSkills) => {
                updateAndPersistState((prev) => ({
                  ...prev,
                  skills: [...newSkills, ...prev.skills]
                }));
              }}
              onGoToWeeklyPlan={() => navigateTo('weekly')}
              showToast={showToast}
            />
          )}

          {activePage === 'opportunities' && (
            <OpportunitiesExplorerPage
              profile={state.profile}
              opportunities={SAMPLE_OPPORTUNITIES}
              bookmarkedIds={state.bookmarkedOppIds}
              statuses={state.oppStatuses}
              onToggleBookmark={(id) => {
                updateAndPersistState((prev) => {
                  const exists = prev.bookmarkedOppIds.includes(id);
                  return {
                    ...prev,
                    bookmarkedOppIds: exists
                      ? prev.bookmarkedOppIds.filter((item) => item !== id)
                      : [...prev.bookmarkedOppIds, id]
                  };
                });
              }}
              onChangeStatus={(id, status) => {
                updateAndPersistState((prev) => ({
                  ...prev,
                  oppStatuses: { ...prev.oppStatuses, [id]: status }
                }));
                showToast(`Status updated to "${status}"`);
              }}
            />
          )}

          {activePage === 'weekly' && (
            <WeeklyActionPlanPage
              profile={state.profile}
              selectedCareer={state.selectedCareer}
              weeklyPlan={state.weeklyPlan}
              onUpdateWeeklyPlan={(newPlan) => {
                updateAndPersistState((prev) => ({
                  ...prev,
                  weeklyPlan: newPlan
                }));
              }}
              showToast={showToast}
            />
          )}

          {activePage === 'agent' && (
            <CareerPilotAgentPage
              state={state}
              roadmapStats={roadmapStats}
              onUpdateChat={(messages) => {
                updateAndPersistState((prev) => ({
                  ...prev,
                  chatHistory: messages
                }));
              }}
              onAddWeeklyTask={(title, category) => {
                const newTask: WeeklyTask = {
                  id: `w-${Date.now()}`,
                  day: 'Today',
                  title,
                  category,
                  duration: '1.5 hrs',
                  completed: false
                };
                updateAndPersistState((prev) => ({
                  ...prev,
                  weeklyPlan: [newTask, ...prev.weeklyPlan]
                }));
                showToast('Added to your Weekly Action Plan!');
              }}
              onNavigate={navigateTo}
            />
          )}

          {activePage === 'profile' && (
            <ProfileSettingsPage
              state={state}
              roadmapStats={roadmapStats}
              onUpdateProfile={(updated) => {
                updateAndPersistState((prev) => ({
                  ...prev,
                  profile: updated
                }));
                showToast('Student profile updated!');
              }}
              onSwitchCareer={(career) => {
                updateAndPersistState((prev) => ({
                  ...prev,
                  selectedCareer: career
                }));
                showToast(`Primary goal switched to ${career}`);
              }}
              onResetProgress={() => {
                updateAndPersistState(() => DEFAULT_APP_STATE);
                showToast('Workspace reset to fresh starter profile.');
                navigateTo('setup');
              }}
              onSignOut={async () => {
                if (auth) {
                  try {
                    await signOut(auth);
                  } catch {
                    // ignore
                  }
                }
                navigateTo('landing');
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}

// ============================================================================
// TOAST NOTIFICATION COMPONENT
// ============================================================================
function ToastNotification({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#111936] border border-violet-500/40 text-white px-4 py-3 rounded-2xl shadow-2xl shadow-violet-950/60 flex items-center gap-3 animate-fade-in">
      <div className="w-7 h-7 rounded-full bg-violet-600/30 flex items-center justify-center text-violet-300 shrink-0">
        <Sparkles className="w-4 h-4" />
      </div>
      <p className="text-sm font-medium leading-snug">{message}</p>
    </div>
  );
}

// ============================================================================
// PAGE 1: LANDING PAGE
// ============================================================================
function LandingPage({
  onGetStarted,
  onExploreCareers,
  onOpenAgent
}: {
  onGetStarted: () => void;
  onExploreCareers: () => void;
  onOpenAgent: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-[#060918]/85 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-600/30">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg text-white tracking-tight">
                CareerPilot <span className="text-violet-400">AI</span>
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm text-slate-300">
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#how-it-works" className="hover:text-white transition">How It Works</a>
            <a href="#agent-preview" className="hover:text-white transition">CareerPilot Agent</a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={onExploreCareers}
              className="hidden sm:inline-flex px-4 py-2 rounded-xl text-sm font-medium text-slate-200 hover:text-white hover:bg-white/5 transition"
            >
              Explore Careers
            </button>
            <button
              onClick={onGetStarted}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-lg shadow-violet-600/25 transition flex items-center gap-1.5"
            >
              Get Started <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-28">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[680px] h-[340px] bg-violet-600/20 blur-[130px] rounded-full" />
          <div className="absolute bottom-0 right-10 w-[400px] h-[260px] bg-indigo-600/15 blur-[110px] rounded-full" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-300 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Your Future. Your Skills. Your Roadmap.</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-[1.12]">
            Your Career Journey{' '}
            <span className="bg-gradient-to-r from-violet-400 via-indigo-400 to-purple-300 bg-clip-text text-transparent">
              Starts Here.
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Not another job board or static chatbot. CareerPilot AI is your personal career companion—built for Indian students from Class 10 to B.Tech & Fresh Graduates—to discover aligned paths, master high-leverage skills, and execute weekly action plans.
          </p>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={onGetStarted}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-base shadow-xl shadow-violet-600/30 transition flex items-center justify-center gap-2"
            >
              Get Started Free <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onExploreCareers}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-[#111936] hover:bg-[#162044] border border-white/15 text-slate-100 font-semibold text-base transition flex items-center justify-center gap-2"
            >
              <Compass className="w-4 h-4 text-violet-400" /> Explore Careers
            </button>
          </div>

          {/* Student Segment Badges */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
            <span className="text-slate-500 mr-1">Built for:</span>
            {['Class 10', 'Class 11 & 12 (MPC/BiPC/MEC)', 'Diploma', 'B.Tech / B.E.', 'BCA / B.Sc / B.Com', 'Fresh Graduates'].map((tag) => (
              <span key={tag} className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-slate-300">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* AI Career Agent Live Preview Section */}
      <section id="agent-preview" className="py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#0B1126] border border-white/10 p-6 sm:p-8 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center">
                  <Bot className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    CareerPilot Agent Preview
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Context-Aware Mentor
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">Actionable engineering & career guidance tailored to your semester and skills</p>
                </div>
              </div>
              <button
                onClick={onOpenAgent}
                className="px-4 py-2 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/40 text-violet-300 text-xs font-semibold transition self-start sm:self-auto"
              >
                Chat with CareerPilot Agent →
              </button>
            </div>

            <div className="mt-6 space-y-4">
              {/* Sample Turn 1 */}
              <div className="flex justify-end">
                <div className="max-w-lg rounded-2xl rounded-tr-sm bg-violet-600 text-white px-4 py-3 text-sm shadow-md">
                  I am a first-year B.Tech CSE student. I don&apos;t know where to start.
                </div>
              </div>
              <div className="flex justify-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4 text-violet-300" />
                </div>
                <div className="max-w-2xl rounded-2xl rounded-tl-sm bg-[#111936] border border-white/10 text-slate-200 px-4 py-3.5 text-sm leading-relaxed">
                  Let&apos;s start with <strong className="text-white">programming fundamentals</strong>. First, understand C programming syntax & memory basics, practise 20–30 logic-building problems on arrays and loops, and complete one small console project. I have initialized your 5-stage Software Developer roadmap for your current level.
                </div>
              </div>

              {/* Sample Turn 2 */}
              <div className="flex justify-end">
                <div className="max-w-lg rounded-2xl rounded-tr-sm bg-violet-600 text-white px-4 py-3 text-sm shadow-md">
                  Which project should I build first?
                </div>
              </div>
              <div className="flex justify-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4 text-violet-300" />
                </div>
                <div className="max-w-2xl rounded-2xl rounded-tl-sm bg-[#111936] border border-white/10 text-slate-200 px-4 py-3.5 text-sm leading-relaxed">
                  I recommend starting with a <strong className="text-violet-300">Student Management System</strong> in C. It will help you practise <span className="text-white font-medium">structures, arrays, functions, and file handling</span>—and gives you your first real project to upload to GitHub.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Core Feature Cards */}
      <section id="features" className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Four Connected Career Modules</h2>
            <p className="mt-3 text-sm sm:text-base text-slate-400">
              Every module shares your profile, progress, and goals so your roadmap evolves as you grow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: <Compass className="w-6 h-6 text-violet-400" />,
                title: 'AI Career Discovery',
                desc: '8-dimension interest, stream, and aptitude assessment analyzed by Gemini AI to surface your top 5 best-fit paths.'
              },
              {
                icon: <Map className="w-6 h-6 text-indigo-400" />,
                title: 'Personalised Roadmaps',
                desc: 'Step-by-step milestones from fundamentals to internships—editable by you or dynamically adapted by AI.'
              },
              {
                icon: <BookOpen className="w-6 h-6 text-emerald-400" />,
                title: 'AI Learning & Skill Hub',
                desc: 'Curated free Indian & global resources (NPTEL, CS50, freeCodeCamp), practice tasks, and skill-gap tracking.'
              },
              {
                icon: <Briefcase className="w-6 h-6 text-amber-400" />,
                title: 'Opportunities Explorer',
                desc: 'Discover hackathons, buildathons, internships, fellowships, and scholarships filtered by your education level.'
              }
            ].map((feat) => (
              <div
                key={feat.title}
                className="rounded-2xl bg-[#0B1126] border border-white/10 p-6 hover:border-violet-500/40 transition group"
              >
                <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mb-5 group-hover:scale-105 transition">
                  {feat.icon}
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{feat.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 border-t border-white/10 bg-[#0B1126]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">How CareerPilot AI Works</h2>
            <p className="mt-3 text-sm text-slate-400">From confusion to weekly execution in four clear steps.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Set Your Profile', desc: 'Select your class, stream (MPC, CSE, BCA, Diploma, etc.), and weekly study hours.' },
              { step: '02', title: 'Discover Your Fit', desc: 'Complete the AI discovery check to compare 5 realistic career pathways.' },
              { step: '03', title: 'Follow Your Roadmap', desc: 'Check off milestones, build beginner-to-capstone projects, and track skills.' },
              { step: '04', title: 'Execute Weekly Sprints', desc: 'Let CareerPilot Agent adapt your Monday–Sunday action plan and prep you for hackathons.' }
            ].map((item) => (
              <div key={item.step} className="rounded-2xl bg-[#111936] border border-white/10 p-6">
                <span className="text-xs font-bold tracking-wider uppercase text-violet-400">Step {item.step}</span>
                <h3 className="mt-2 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-white/10 py-10 bg-[#060918]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-violet-400" />
            <span className="font-bold text-white">CareerPilot AI</span>
            <span className="text-xs text-slate-500 hidden sm:inline">• Your Future. Your Skills. Your Roadmap.</span>
          </div>
          <p className="text-xs text-slate-500 text-center sm:text-right">
            Built to empower students with clarity, practical projects, and structured career growth.
          </p>
        </div>
      </footer>
    </div>
  );
}

// ============================================================================
// PAGE 2: STUDENT REGISTRATION / PROFILE SETUP
// ============================================================================
function ProfileSetupPage({
  profile,
  onBackToLanding,
  onComplete
}: {
  profile: StudentProfile;
  onBackToLanding: () => void;
  onComplete: (updated: StudentProfile) => void;
}) {
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [educationLevel, setEducationLevel] = useState(profile.educationLevel);
  const [stream, setStream] = useState(profile.stream);
  const [cityState, setCityState] = useState(profile.cityState);
  const [weeklyHours, setWeeklyHours] = useState(profile.weeklyHours);
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>(profile.existingSkills);

  const availableStreams = STREAMS_BY_LEVEL[educationLevel] || ['General'];

  const handleEducationChange = (level: string) => {
    setEducationLevel(level);
    const nextStreams = STREAMS_BY_LEVEL[level] || ['General'];
    setStream(nextStreams[0]);
  };

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills([...skills, trimmed]);
      setSkillInput('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete({
      ...profile,
      name: name.trim() || 'Student Explorer',
      email: email.trim() || 'student@careerpilot.in',
      educationLevel,
      stream,
      cityState: cityState.trim() || 'India',
      weeklyHours,
      existingSkills: skills.length > 0 ? skills : ['Beginner Curiosity']
    });
  };

  return (
    <div className="min-h-screen py-10 px-4 sm:px-6 lg:px-8 flex flex-col justify-center max-w-3xl mx-auto">
      <button
        onClick={onBackToLanding}
        className="text-xs text-slate-400 hover:text-white mb-6 inline-flex items-center gap-1.5 self-start"
      >
        ← Back to Home
      </button>

      <div className="rounded-3xl bg-[#0B1126] border border-white/10 p-6 sm:p-10 shadow-2xl">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center text-violet-300">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Student Profile Setup</h1>
            <p className="text-xs text-slate-400">Personalise CareerPilot AI to your academic stage and schedule</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Ananya Reddy"
                className="w-full px-4 py-3 rounded-xl bg-[#111936] border border-white/10 text-white text-sm focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ananya@college.ac.in"
                className="w-full px-4 py-3 rounded-xl bg-[#111936] border border-white/10 text-white text-sm focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Current Education Level
              </label>
              <select
                value={educationLevel}
                onChange={(e) => handleEducationChange(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#111936] border border-white/10 text-white text-sm focus:outline-none focus:border-violet-500"
              >
                {EDUCATION_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Course / Stream / Branch
              </label>
              <select
                value={stream}
                onChange={(e) => setStream(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#111936] border border-white/10 text-white text-sm focus:outline-none focus:border-violet-500"
              >
                {availableStreams.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                City & State
              </label>
              <input
                type="text"
                value={cityState}
                onChange={(e) => setCityState(e.target.value)}
                placeholder="e.g., Pune, Maharashtra"
                className="w-full px-4 py-3 rounded-xl bg-[#111936] border border-white/10 text-white text-sm focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Weekly Self-Study Availability: <span className="text-violet-400">{weeklyHours} hrs/week</span>
              </label>
              <input
                type="range"
                min={4}
                max={35}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                className="w-full accent-violet-500 mt-2.5"
              />
              <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                <span>4 hrs (Busy Exams)</span>
                <span>15 hrs (Balanced)</span>
                <span>35 hrs (Intensive)</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Skills You Already Have (Optional)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="Type a skill (e.g., Python, Excel, Canva, Public Speaking) & press Add"
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#111936] border border-white/10 text-white text-sm focus:outline-none focus:border-violet-500"
              />
              <button
                type="button"
                onClick={addSkill}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-medium"
              >
                Add
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {skills.map((sk) => (
                <span
                  key={sk}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-200 text-xs"
                >
                  {sk}
                  <button
                    type="button"
                    onClick={() => setSkills(skills.filter((s) => s !== sk))}
                    className="hover:text-white"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10">
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              Your profile automatically syncs to your workspace.
            </p>
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-violet-600/25 flex items-center justify-center gap-2"
            >
              Save & Start AI Discovery <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// PAGE 3: MODULE 1 - AI CAREER DISCOVERY (ASSESSMENT)
// ============================================================================
function CareerAssessmentPage({
  initialAnswers,
  onCompleteAssessment
}: {
  initialAnswers: AssessmentAnswers;
  onCompleteAssessment: (answers: AssessmentAnswers, recommendations: CareerRecommendation[]) => void;
}) {
  const [answers, setAnswers] = useState<AssessmentAnswers>(initialAnswers);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const subjectOptions = [
    'Mathematics',
    'Computer Science / Coding',
    'Physics',
    'Biology & Life Sciences',
    'Economics & Commerce',
    'English & Communication',
    'Art, Design & Media',
    'Electronics & Hardware'
  ];

  const interestOptions = [
    'Software Building',
    'Artificial Intelligence & Data',
    'UI/UX & Product Design',
    'Finance & FinTech',
    'Healthcare & Biotech',
    'Startups & Entrepreneurship',
    'Cybersecurity & Cloud',
    'Robotics & IoT'
  ];

  const activityOptions = [
    'Coding & Debugging',
    'Solving Logical Puzzles',
    'Designing Posters / Interfaces',
    'Leading College Events / Teams',
    'Analyzing Trends & Numbers',
    'Writing & Explaining Concepts',
    'Building Hardware / Circuits'
  ];

  const toggleMulti = (field: 'favoriteSubjects' | 'interests' | 'enjoyedActivities', value: string) => {
    setAnswers((prev) => {
      const list = prev[field];
      const next = list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
      return { ...prev, [field]: next };
    });
  };

  const handleAnalyzeWithAI = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAnalyzing(true);

    const prompt = `Analyze this Indian student's career discovery answers and return the Top 5 most suitable, realistic career paths:
- Education Level: ${answers.educationLevel}
- Course/Stream: ${answers.stream}
- Subjects Enjoyed: ${answers.favoriteSubjects.join(', ') || 'General'}
- Core Interests: ${answers.interests.join(', ') || 'Exploration'}
- Enjoyed Activities: ${answers.enjoyedActivities.join(', ') || 'Learning'}
- Preferred Domain: ${answers.domainPreference}
- Career Goals: ${answers.careerGoals}
- Existing Skills: ${answers.existingSkills}

Rules:
1. Tailor qualifications to Indian education pathways (Class 10/12, Diploma, B.Tech, BCA, B.Sc, B.Com, etc.).
2. Never claim guaranteed outcomes; frame as well-matched exploration options.
3. Provide concrete skills and realistic growth trajectories.`;

    const schema = {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          title: { type: 'STRING' },
          matchScore: { type: 'NUMBER' },
          tag: { type: 'STRING' },
          whyItMatches: { type: 'STRING' },
          requiredQualifications: { type: 'STRING' },
          importantSkills: { type: 'ARRAY', items: { type: 'STRING' } },
          growthPossibilities: { type: 'STRING' },
          alternativeOptions: { type: 'ARRAY', items: { type: 'STRING' } }
        },
        required: [
          'id',
          'title',
          'matchScore',
          'tag',
          'whyItMatches',
          'requiredQualifications',
          'importantSkills',
          'growthPossibilities',
          'alternativeOptions'
        ]
      }
    };

    const rawJson = await callGeminiAPI({
      prompt,
      systemInstruction:
        'You are CareerPilot AI, an expert Indian academic and career counselor. Return clean structured JSON.',
      jsonSchema: schema
    });

    setIsAnalyzing(false);

    if (rawJson) {
      try {
        const parsed = JSON.parse(rawJson) as CareerRecommendation[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          onCompleteAssessment(answers, parsed.slice(0, 5));
          return;
        }
      } catch {
        // fallback below
      }
    }

    // Intelligent Domain-Aware Fallback if API offline
    const fallbackSorted = [...DEFAULT_RECOMMENDATIONS].sort((a, b) => {
      if (answers.domainPreference === 'Creativity' && a.id === 'prod-ux') return -1;
      if (answers.domainPreference === 'Business' && a.id === 'tech-pm') return -1;
      if (answers.domainPreference === 'Science' && a.id === 'ai-ds') return -1;
      return b.matchScore - a.matchScore;
    });
    onCompleteAssessment(answers, fallbackSorted);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
            Module 1 • AI Career Discovery
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Interactive Career Discovery Assessment
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Answer 8 thoughtful questions so Gemini AI can map your strengths to 5 realistic career pathways.
          </p>
        </div>
      </div>

      {/* Ethical Transparency Banner */}
      <div className="rounded-2xl bg-indigo-950/50 border border-indigo-500/30 p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-indigo-300 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-indigo-200 leading-relaxed">
          <strong>Guided Exploration Note:</strong> Career assessments help clarify your strengths and options—they never lock you in or guarantee a specific future. You can freely explore, compare, and switch career goals anytime.
        </p>
      </div>

      <form onSubmit={handleAnalyzeWithAI} className="space-y-6">
        {/* Q1 & Q2 */}
        <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-semibold text-white mb-2">
              1. What is your current education level?
            </label>
            <select
              value={answers.educationLevel}
              onChange={(e) => {
                const lvl = e.target.value;
                setAnswers({
                  ...answers,
                  educationLevel: lvl,
                  stream: (STREAMS_BY_LEVEL[lvl] || ['General'])[0]
                });
              }}
              className="w-full px-4 py-3 rounded-xl bg-[#111936] border border-white/10 text-white text-sm"
            >
              {EDUCATION_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-white mb-2">
              2. What course or stream are you studying?
            </label>
            <input
              type="text"
              value={answers.stream}
              onChange={(e) => setAnswers({ ...answers, stream: e.target.value })}
              placeholder="e.g., B.Tech CSE, MPC, BCA, Diploma Mechanical"
              className="w-full px-4 py-3 rounded-xl bg-[#111936] border border-white/10 text-white text-sm"
            />
          </div>
        </div>

        {/* Q3: Subjects */}
        <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-6">
          <label className="block text-sm font-semibold text-white mb-3">
            3. Which subjects do you enjoy the most?
          </label>
          <div className="flex flex-wrap gap-2.5">
            {subjectOptions.map((sub) => {
              const active = answers.favoriteSubjects.includes(sub);
              return (
                <button
                  type="button"
                  key={sub}
                  onClick={() => toggleMulti('favoriteSubjects', sub)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
                    active
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-[#111936] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {sub}
                </button>
              );
            })}
          </div>
        </div>

        {/* Q4 & Q5: Interests & Activities */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-6">
            <label className="block text-sm font-semibold text-white mb-3">
              4. What are your core interests?
            </label>
            <div className="flex flex-wrap gap-2">
              {interestOptions.map((item) => {
                const active = answers.interests.includes(item);
                return (
                  <button
                    type="button"
                    key={item}
                    onClick={() => toggleMulti('interests', item)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition ${
                      active
                        ? 'bg-indigo-600 border-indigo-500 text-white'
                        : 'bg-[#111936] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-6">
            <label className="block text-sm font-semibold text-white mb-3">
              5. What activities do you genuinely enjoy?
            </label>
            <div className="flex flex-wrap gap-2">
              {activityOptions.map((act) => {
                const active = answers.enjoyedActivities.includes(act);
                return (
                  <button
                    type="button"
                    key={act}
                    onClick={() => toggleMulti('enjoyedActivities', act)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition ${
                      active
                        ? 'bg-violet-600 border-violet-500 text-white'
                        : 'bg-[#111936] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {act}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Q6: Domain Preference */}
        <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-6">
          <label className="block text-sm font-semibold text-white mb-3">
            6. Which broad domain appeals to you most right now?
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {(['Technology', 'Business', 'Creativity', 'Science', 'Management'] as const).map((dom) => (
              <button
                type="button"
                key={dom}
                onClick={() => setAnswers({ ...answers, domainPreference: dom })}
                className={`py-3 px-4 rounded-xl text-sm font-semibold border transition text-center ${
                  answers.domainPreference === dom
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 border-violet-400 text-white shadow-lg shadow-violet-600/20'
                    : 'bg-[#111936] border-white/10 text-slate-300 hover:bg-white/5'
                }`}
              >
                {dom}
              </button>
            ))}
          </div>
        </div>

        {/* Q7 & Q8: Goals & Existing Skills */}
        <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-semibold text-white mb-2">
              7. What are your career goals (short-term or long-term)?
            </label>
            <textarea
              rows={3}
              value={answers.careerGoals}
              onChange={(e) => setAnswers({ ...answers, careerGoals: e.target.value })}
              placeholder="e.g., Land an internship in 2nd year, build useful software, or prepare for higher studies..."
              className="w-full px-4 py-3 rounded-xl bg-[#111936] border border-white/10 text-white text-sm focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-white mb-2">
              8. What skills or tools do you already know?
            </label>
            <textarea
              rows={3}
              value={answers.existingSkills}
              onChange={(e) => setAnswers({ ...answers, existingSkills: e.target.value })}
              placeholder="e.g., Basic C, Python, MS Excel, Canva, Communication, None yet..."
              className="w-full px-4 py-3 rounded-xl bg-[#111936] border border-white/10 text-white text-sm focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isAnalyzing}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 text-white font-bold text-sm shadow-xl shadow-violet-600/30 transition flex items-center justify-center gap-2.5"
          >
            {isAnalyzing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" /> Gemini AI is Analyzing Your Profile...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> Discover My Top 5 Career Paths
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// PAGE 4: CAREER RECOMMENDATIONS
// ============================================================================
function CareerRecommendationsPage({
  recommendations,
  selectedCareer,
  onSelectCareer,
  onRetakeAssessment
}: {
  recommendations: CareerRecommendation[];
  selectedCareer: string;
  onSelectCareer: (careerTitle: string) => void;
  onRetakeAssessment: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
            AI Career Discovery Results
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Top 5 Recommended Career Paths
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Compare qualifications, core skills, and growth paths. Choose one to generate your personalised roadmap.
          </p>
        </div>
        <button
          onClick={onRetakeAssessment}
          className="px-4 py-2.5 rounded-xl bg-[#111936] hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 self-start sm:self-auto"
        >
          ↻ Refine Assessment
        </button>
      </div>

      <div className="space-y-5">
        {recommendations.map((rec, index) => {
          const isSelected = selectedCareer === rec.title;
          return (
            <div
              key={rec.id || index}
              className={`rounded-3xl bg-[#0B1126] border p-6 sm:p-7 transition ${
                isSelected
                  ? 'border-violet-500 shadow-xl shadow-violet-950/40'
                  : 'border-white/10 hover:border-white/20'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-white/10">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 mb-2">
                    <span className="px-2.5 py-1 rounded-lg bg-violet-600/20 text-violet-300 text-xs font-bold">
                      #{index + 1} Match • {rec.matchScore}% Fit
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-white/5 text-slate-300 text-xs">
                      {rec.tag}
                    </span>
                    {isSelected && (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold">
                        ✓ Active Career Goal
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white">{rec.title}</h2>
                </div>

                <button
                  onClick={() => onSelectCareer(rec.title)}
                  className={`px-5 py-3 rounded-xl text-sm font-semibold transition shrink-0 flex items-center justify-center gap-2 ${
                    isSelected
                      ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-lg shadow-violet-600/25'
                  }`}
                >
                  {isSelected ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Selected Goal (View Roadmap)
                    </>
                  ) : (
                    <>
                      Select This Career Path <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-violet-300 mb-1">
                      Why It Matches Your Interests
                    </h3>
                    <p className="text-slate-300 leading-relaxed">{rec.whyItMatches}</p>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-violet-300 mb-1">
                      Required Qualifications
                    </h3>
                    <p className="text-slate-300 leading-relaxed">{rec.requiredQualifications}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-violet-300 mb-1">
                      Career Growth Possibilities
                    </h3>
                    <p className="text-slate-300 leading-relaxed">{rec.growthPossibilities}</p>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-violet-300 mb-2">
                      Important Skills to Build
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {rec.importantSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-3 py-1 rounded-lg bg-[#111936] border border-white/10 text-slate-200 text-xs font-medium"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Alternative Career Options */}
              <div className="mt-5 pt-4 border-t border-white/5 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-400 font-medium">Alternative Related Options:</span>
                {rec.alternativeOptions.map((alt) => (
                  <button
                    key={alt}
                    onClick={() => onSelectCareer(alt)}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-violet-600/20 hover:text-violet-300 text-slate-300 transition"
                  >
                    {alt} →
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// PAGE 5: STUDENT DASHBOARD
// ============================================================================
function DashboardPage({
  state,
  roadmapStats,
  completedSkillsCount,
  completedWeeklyCount,
  onNavigate,
  onToggleWeeklyTask
}: {
  state: AppState;
  roadmapStats: { completed: number; total: number; percentage: number };
  completedSkillsCount: number;
  completedWeeklyCount: number;
  onNavigate: (page: PageId) => void;
  onToggleWeeklyTask: (id: string) => void;
}) {
  // Identify next uncompleted milestone
  const nextMilestone = useMemo(() => {
    for (const stage of state.roadmap) {
      const pending = stage.milestones.find((m) => !m.completed);
      if (pending) return { stageTitle: stage.title, milestone: pending };
    }
    return null;
  }, [state.roadmap]);

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#111936] via-[#151D3F] to-[#1D1542] border border-white/10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-300 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{state.profile.educationLevel} • {state.profile.stream}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Welcome back, {state.profile.name.split(' ')[0]}!
          </h1>
          <p className="text-sm text-slate-300 mt-1.5">
            Active Career Goal:{' '}
            <button
              onClick={() => onNavigate('recommendations')}
              className="text-violet-300 font-semibold underline decoration-violet-500/50 hover:text-white"
            >
              {state.selectedCareer}
            </button>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => onNavigate('agent')}
            className="px-5 py-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-violet-600/30 flex items-center gap-2"
          >
            <Bot className="w-4 h-4" /> Ask CareerPilot Agent
          </button>
          <button
            onClick={() => onNavigate('roadmap')}
            className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm flex items-center gap-2"
          >
            <Map className="w-4 h-4 text-violet-300" /> View Roadmap
          </button>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Overall Career Progress</span>
            <Target className="w-4 h-4 text-violet-400" />
          </div>
          <div className="mt-3 flex items-end justify-between">
            <span className="text-2xl font-bold text-white">{roadmapStats.percentage}%</span>
            <span className="text-xs text-slate-400">
              {roadmapStats.completed}/{roadmapStats.total} milestones
            </span>
          </div>
          <div className="mt-3 h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full transition-all"
              style={{ width: `${roadmapStats.percentage}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Learning Streak</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-3 flex items-end justify-between">
            <span className="text-2xl font-bold text-white">{state.profile.streakDays} Days</span>
            <span className="text-xs text-emerald-400 font-medium">Consistent Pace</span>
          </div>
          <p className="mt-3 text-xs text-slate-400">Target: {state.profile.weeklyHours} hrs/week</p>
        </div>

        <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Skills Mastered</span>
            <Zap className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-end justify-between">
            <span className="text-2xl font-bold text-white">
              {completedSkillsCount}/{state.skills.length}
            </span>
            <button
              onClick={() => onNavigate('learn')}
              className="text-xs text-violet-300 hover:underline"
            >
              Skill Hub →
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-400 truncate">
            Active: {state.skills.find((s) => !s.completed)?.name || 'All core skills done!'}
          </p>
        </div>

        <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Weekly Sprint</span>
            <Calendar className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-3 flex items-end justify-between">
            <span className="text-2xl font-bold text-white">
              {completedWeeklyCount}/{state.weeklyPlan.length}
            </span>
            <button
              onClick={() => onNavigate('weekly')}
              className="text-xs text-violet-300 hover:underline"
            >
              Full Plan →
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            {state.bookmarkedOppIds.length} opportunities bookmarked
          </p>
        </div>
      </div>

      {/* Main Dashboard 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Recommended Next Action + Weekly Action Plan Snapshot */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recommended Next Best Action */}
          <div className="rounded-2xl bg-[#0B1126] border border-violet-500/30 p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-violet-400 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4" /> AI Recommended Next Best Action
              </span>
              <span className="text-xs text-slate-400">High Impact</span>
            </div>

            {nextMilestone ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-400">{nextMilestone.stageTitle}</p>
                  <h3 className="text-lg font-bold text-white mt-0.5">{nextMilestone.milestone.title}</h3>
                  <p className="text-sm text-slate-300 mt-1">{nextMilestone.milestone.description}</p>
                </div>
                <button
                  onClick={() => onNavigate('roadmap')}
                  className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shrink-0"
                >
                  Open Milestone →
                </button>
              </div>
            ) : (
              <p className="text-sm text-emerald-300 font-medium">
                Amazing work! You have completed every milestone on your current roadmap. Ask CareerPilot Agent for an advanced specialization!
              </p>
            )}
          </div>

          {/* Weekly Action Plan Snapshot */}
          <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-white">This Week&apos;s Action Plan</h2>
                <p className="text-xs text-slate-400">Check off daily tasks as you complete them</p>
              </div>
              <button
                onClick={() => onNavigate('weekly')}
                className="text-xs font-semibold text-violet-300 hover:text-white"
              >
                Manage Full Week →
              </button>
            </div>

            <div className="space-y-2.5">
              {state.weeklyPlan.slice(0, 5).map((task) => (
                <div
                  key={task.id}
                  onClick={() => onToggleWeeklyTask(task.id)}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition ${
                    task.completed
                      ? 'bg-emerald-950/20 border-emerald-500/20 text-slate-400'
                      : 'bg-[#111936] border-white/10 hover:border-violet-500/40 text-white'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-500 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className={`text-sm font-medium truncate ${task.completed ? 'line-through' : ''}`}>
                        {task.title}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {task.day} • {task.category} • {task.duration}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Skills Being Developed & Upcoming Opportunities */}
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-white">Skills Being Developed</h2>
              <button
                onClick={() => onNavigate('learn')}
                className="text-xs text-violet-300 hover:underline"
              >
                All Skills
              </button>
            </div>
            <div className="space-y-3">
              {state.skills.slice(0, 4).map((sk) => (
                <div key={sk.id} className="p-3 rounded-xl bg-[#111936] border border-white/5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{sk.name}</p>
                    <p className="text-[11px] text-slate-400">{sk.difficulty} • {sk.importance}</p>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                      sk.completed
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {sk.completed ? 'Done' : 'In Progress'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-white">Tracked Opportunities</h2>
              <button
                onClick={() => onNavigate('opportunities')}
                className="text-xs text-violet-300 hover:underline"
              >
                Explore
              </button>
            </div>
            <div className="space-y-3">
              {SAMPLE_OPPORTUNITIES.filter((o) => state.bookmarkedOppIds.includes(o.id))
                .slice(0, 3)
                .map((opp) => (
                  <div key={opp.id} className="p-3 rounded-xl bg-[#111936] border border-white/5">
                    <span className="text-[10px] font-semibold text-violet-300 uppercase">{opp.type}</span>
                    <p className="text-xs font-semibold text-white mt-0.5 line-clamp-1">{opp.title}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{opp.deadlineLabel}</p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// PAGE 6: MODULE 2 - PERSONALISED CAREER ROADMAP
// ============================================================================
function CareerRoadmapPage({
  selectedCareer,
  profile,
  roadmap,
  roadmapStats,
  onUpdateRoadmap,
  showToast
}: {
  selectedCareer: string;
  profile: StudentProfile;
  roadmap: RoadmapStage[];
  roadmapStats: { completed: number; total: number; percentage: number };
  onUpdateRoadmap: (newRoadmap: RoadmapStage[]) => void;
  showToast: (msg: string) => void;
}) {
  const [aiPrompt, setAiPrompt] = useState('');
  const [isModifying, setIsModifying] = useState(false);
  const [addingToStageId, setAddingToStageId] = useState<string | null>(null);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDesc, setNewMilestoneDesc] = useState('');

  const toggleMilestone = (stageId: string, milestoneId: string) => {
    const next = roadmap.map((stage) => {
      if (stage.id !== stageId) return stage;
      return {
        ...stage,
        milestones: stage.milestones.map((m) =>
          m.id === milestoneId ? { ...m, completed: !m.completed } : m
        )
      };
    });
    onUpdateRoadmap(next);
  };

  const deleteMilestone = (stageId: string, milestoneId: string) => {
    const next = roadmap.map((stage) => {
      if (stage.id !== stageId) return stage;
      return {
        ...stage,
        milestones: stage.milestones.filter((m) => m.id !== milestoneId)
      };
    });
    onUpdateRoadmap(next);
    showToast('Milestone removed from roadmap.');
  };

  const addCustomMilestone = (stageId: string) => {
    if (!newMilestoneTitle.trim()) return;
    const next = roadmap.map((stage) => {
      if (stage.id !== stageId) return stage;
      return {
        ...stage,
        milestones: [
          ...stage.milestones,
          {
            id: `m-${Date.now()}`,
            title: newMilestoneTitle.trim(),
            description: newMilestoneDesc.trim() || 'Custom student milestone',
            completed: false
          }
        ]
      };
    });
    onUpdateRoadmap(next);
    setNewMilestoneTitle('');
    setNewMilestoneDesc('');
    setAddingToStageId(null);
    showToast('Custom milestone added!');
  };

  const handleAIModifyRoadmap = async (customInstruction?: string) => {
    const instruction = customInstruction || aiPrompt.trim();
    if (!instruction) return;
    setIsModifying(true);

    const prompt = `Customize a 5-stage career roadmap for a ${profile.educationLevel} (${profile.stream}) student aiming for "${selectedCareer}".
Student Request: "${instruction}"
Available study time: ${profile.weeklyHours} hrs/week.
Existing skills: ${profile.existingSkills.join(', ')}.

Create 5 clear stages (Fundamentals, Technical Skills, Practical Experience, Professional Development, Career Preparation) with 3 concrete, actionable milestones per stage.`;

    const schema = {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          stageNumber: { type: 'NUMBER' },
          title: { type: 'STRING' },
          duration: { type: 'STRING' },
          goalType: { type: 'STRING' },
          milestones: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                id: { type: 'STRING' },
                title: { type: 'STRING' },
                description: { type: 'STRING' },
                completed: { type: 'BOOLEAN' }
              },
              required: ['id', 'title', 'description', 'completed']
            }
          }
        },
        required: ['id', 'stageNumber', 'title', 'duration', 'goalType', 'milestones']
      }
    };

    const raw = await callGeminiAPI({
      prompt,
      systemInstruction: 'You are CareerPilot AI Roadmap Architect. Return valid JSON matching the schema.',
      jsonSchema: schema
    });

    setIsModifying(false);
    setAiPrompt('');

    if (raw) {
      try {
        const parsed = JSON.parse(raw) as RoadmapStage[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          onUpdateRoadmap(
            parsed.map((s, idx) => ({
              ...s,
              goalType: idx < 2 ? 'Short-term' : 'Long-term'
            }))
          );
          showToast('Career roadmap updated by Gemini AI!');
          return;
        }
      } catch {
        // fallback toast
      }
    }
    showToast('Could not reach AI right now—you can still edit milestones directly below.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
            Module 2 • Personalised Career Roadmap
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">{selectedCareer}</h1>
          <p className="text-sm text-slate-400 mt-1">
            Interactive step-by-step execution timeline. Check off milestones or ask AI to tailor your path.
          </p>
        </div>

        {/* Progress Card */}
        <div className="rounded-2xl bg-[#0B1126] border border-white/10 px-5 py-3.5 flex items-center gap-4">
          <div>
            <p className="text-xs text-slate-400">Completion</p>
            <p className="text-xl font-bold text-white">{roadmapStats.percentage}%</p>
          </div>
          <div className="w-28 h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all"
              style={{ width: `${roadmapStats.percentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* AI Roadmap Modification Bar */}
      <div className="rounded-2xl bg-[#0B1126] border border-violet-500/30 p-5">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Ask AI to adapt roadmap (e.g., 'Tailor for 2nd year internship prep' or 'Focus on Python & AI')..."
            className="flex-1 px-4 py-3 rounded-xl bg-[#111936] border border-white/10 text-white text-sm focus:outline-none focus:border-violet-500"
          />
          <button
            onClick={() => handleAIModifyRoadmap()}
            disabled={isModifying}
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 shrink-0"
          >
            {isModifying ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" /> Adapting...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> AI Modify Roadmap
              </>
            )}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span className="text-slate-400 py-1">Quick presets:</span>
          {[
            `Regenerate specifically for ${selectedCareer}`,
            'Fast-track 12-week internship sprint',
            'Beginner-friendly starting from zero coding'
          ].map((preset) => (
            <button
              key={preset}
              onClick={() => handleAIModifyRoadmap(preset)}
              className="px-3 py-1 rounded-lg bg-white/5 hover:bg-violet-600/20 text-slate-300 hover:text-violet-200 transition"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Timeline Stages */}
      <div className="space-y-6">
        {roadmap.map((stage) => {
          const stageDone = stage.milestones.filter((m) => m.completed).length;
          return (
            <div key={stage.id} className="rounded-3xl bg-[#0B1126] border border-white/10 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                        stage.goalType === 'Short-term'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                      }`}
                    >
                      {stage.goalType} Goal
                    </span>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Est. {stage.duration}
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-white">{stage.title}</h2>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-slate-300">
                    {stageDone}/{stage.milestones.length} Done
                  </span>
                  <button
                    onClick={() =>
                      setAddingToStageId(addingToStageId === stage.id ? null : stage.id)
                    }
                    className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-violet-300 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Step
                  </button>
                </div>
              </div>

              {/* Optional Add Custom Milestone Form */}
              {addingToStageId === stage.id && (
                <div className="mt-4 p-4 rounded-2xl bg-[#111936] border border-violet-500/30 space-y-3">
                  <input
                    type="text"
                    value={newMilestoneTitle}
                    onChange={(e) => setNewMilestoneTitle(e.target.value)}
                    placeholder="New milestone title..."
                    className="w-full px-3.5 py-2 rounded-xl bg-[#0B1126] border border-white/10 text-white text-sm"
                  />
                  <input
                    type="text"
                    value={newMilestoneDesc}
                    onChange={(e) => setNewMilestoneDesc(e.target.value)}
                    placeholder="Brief description or project deliverable..."
                    className="w-full px-3.5 py-2 rounded-xl bg-[#0B1126] border border-white/10 text-white text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setAddingToStageId(null)}
                      className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => addCustomMilestone(stage.id)}
                      className="px-4 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold"
                    >
                      Save Milestone
                    </button>
                  </div>
                </div>
              )}

              {/* Milestones List */}
              <div className="mt-4 space-y-3">
                {stage.milestones.map((m) => (
                  <div
                    key={m.id}
                    className={`p-4 rounded-2xl border transition flex items-start justify-between gap-4 ${
                      m.completed
                        ? 'bg-emerald-950/15 border-emerald-500/25'
                        : 'bg-[#111936] border-white/10 hover:border-violet-500/40'
                    }`}
                  >
                    <button
                      onClick={() => toggleMilestone(stage.id, m.id)}
                      className="flex items-start gap-3.5 text-left flex-1"
                    >
                      {m.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p
                          className={`text-sm font-semibold ${
                            m.completed ? 'text-slate-400 line-through' : 'text-white'
                          }`}
                        >
                          {m.title}
                        </p>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{m.description}</p>
                      </div>
                    </button>

                    <button
                      onClick={() => deleteMilestone(stage.id, m.id)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 transition"
                      title="Remove milestone"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// PAGE 7: MODULE 3 - LEARN AND UPSKILL
// ============================================================================
function LearnUpskillPage({
  selectedCareer,
  profile,
  skills,
  onToggleSkill,
  onAddSkills,
  onGoToWeeklyPlan,
  showToast
}: {
  selectedCareer: string;
  profile: StudentProfile;
  skills: SkillItem[];
  onToggleSkill: (id: string) => void;
  onAddSkills: (items: SkillItem[]) => void;
  onGoToWeeklyPlan: () => void;
  showToast: (msg: string) => void;
}) {
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Technical' | 'Soft Skill'>('All');
  const [isGeneratingSkills, setIsGeneratingSkills] = useState(false);

  const filteredSkills = skills.filter((s) => {
    const matchDiff = difficultyFilter === 'All' || s.difficulty === difficultyFilter;
    const matchCat = categoryFilter === 'All' || s.category === categoryFilter;
    return matchDiff && matchCat;
  });

  const generateCareerSkills = async () => {
    setIsGeneratingSkills(true);
    const prompt = `Suggest 3 essential skills (mix of Technical and Soft Skill) for a ${profile.educationLevel} student pursuing "${selectedCareer}". Include free learning resources (like NPTEL, freeCodeCamp, MDN, GeeksforGeeks, Coursera audit) and a concrete practice activity.`;

    const schema = {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          category: { type: 'STRING' },
          difficulty: { type: 'STRING' },
          importance: { type: 'STRING' },
          whyNeeded: { type: 'STRING' },
          resources: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                label: { type: 'STRING' },
                platform: { type: 'STRING' }
              },
              required: ['label', 'platform']
            }
          },
          practiceActivity: { type: 'STRING' }
        },
        required: ['name', 'category', 'difficulty', 'importance', 'whyNeeded', 'resources', 'practiceActivity']
      }
    };

    const raw = await callGeminiAPI({
      prompt,
      systemInstruction: 'You are CareerPilot AI Learning Architect. Output JSON.',
      jsonSchema: schema
    });
    setIsGeneratingSkills(false);

    if (raw) {
      try {
        const parsed = JSON.parse(raw) as any[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const formatted: SkillItem[] = parsed.map((item, idx) => ({
            id: `sk-ai-${Date.now()}-${idx}`,
            name: item.name,
            category: item.category === 'Soft Skill' ? 'Soft Skill' : 'Technical',
            difficulty:
              item.difficulty === 'Advanced'
                ? 'Advanced'
                : item.difficulty === 'Intermediate'
                ? 'Intermediate'
                : 'Beginner',
            importance: item.importance === 'Bonus' ? 'Bonus' : item.importance === 'High' ? 'High' : 'Core',
            whyNeeded: item.whyNeeded,
            resources: item.resources || [{ label: 'Free Documentation & Tutorials', platform: 'Web' }],
            practiceActivity: item.practiceActivity,
            completed: false
          }));
          onAddSkills(formatted);
          showToast(`Added ${formatted.length} tailored skills for ${selectedCareer}!`);
          return;
        }
      } catch {
        // fallback
      }
    }
    showToast('Showing curated skill modules for your track.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
            Module 3 • AI Learning & Skill Development
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">Learn & Upskill Hub</h1>
          <p className="text-sm text-slate-400 mt-1">
            Structured skills, free courses, and hands-on coding & project challenges for <strong className="text-slate-200">{selectedCareer}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={generateCareerSkills}
            disabled={isGeneratingSkills}
            className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold flex items-center gap-2"
          >
            {isGeneratingSkills ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Recommend More Skills
          </button>
          <button
            onClick={onGoToWeeklyPlan}
            className="px-4 py-2.5 rounded-xl bg-[#111936] hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200"
          >
            Open Weekly Plan →
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#0B1126] border border-white/10 p-4">
        <div className="flex flex-wrap gap-2">
          {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setDifficultyFilter(lvl)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                difficultyFilter === lvl
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#111936] text-slate-400 hover:text-white'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          {(['All', 'Technical', 'Soft Skill'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                categoryFilter === cat
                  ? 'bg-indigo-600 text-white'
                  : 'bg-[#111936] text-slate-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Skills Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredSkills.map((skill) => (
          <div
            key={skill.id}
            className={`rounded-3xl bg-[#0B1126] border p-6 flex flex-col justify-between transition ${
              skill.completed ? 'border-emerald-500/30' : 'border-white/10 hover:border-violet-500/40'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-violet-500/15 text-violet-300 text-xs font-semibold">
                    {skill.difficulty}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 text-slate-300 text-xs">
                    {skill.importance} Priority
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-300 text-xs">
                    {skill.category}
                  </span>
                </div>

                <button
                  onClick={() => onToggleSkill(skill.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shrink-0 ${
                    skill.completed
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                >
                  {skill.completed ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                    </>
                  ) : (
                    <>
                      <Circle className="w-3.5 h-3.5" /> Mark Done
                    </>
                  )}
                </button>
              </div>

              <h3 className="text-lg font-bold text-white mt-4">{skill.name}</h3>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                <span className="text-slate-400 font-medium">Why it is needed: </span>
                {skill.whyNeeded}
              </p>

              {/* Free Resources */}
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Free Learning Resources
                </p>
                <div className="space-y-1.5">
                  {skill.resources.map((res, i) => (
                    <div
                      key={i}
                      className="px-3 py-2 rounded-xl bg-[#111936] border border-white/5 flex items-center justify-between text-xs"
                    >
                      <span className="text-slate-200 font-medium">{res.label}</span>
                      <span className="text-violet-300">{res.platform}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Suggested Practice Activity */}
            <div className="mt-5 pt-4 border-t border-white/10">
              <p className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                <Code2 className="w-4 h-4" /> Suggested Practice Activity
              </p>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">{skill.practiceActivity}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// PAGE 8: MODULE 4 - OPPORTUNITIES EXPLORER
// ============================================================================
function OpportunitiesExplorerPage({
  profile,
  opportunities,
  bookmarkedIds,
  statuses,
  onToggleBookmark,
  onChangeStatus
}: {
  profile: StudentProfile;
  opportunities: OpportunityItem[];
  bookmarkedIds: string[];
  statuses: Record<string, 'Not Applied' | 'Saved' | 'Preparing' | 'Applied'>;
  onToggleBookmark: (id: string) => void;
  onChangeStatus: (id: string, status: 'Not Applied' | 'Saved' | 'Preparing' | 'Applied') => void;
}) {
  const [selectedType, setSelectedType] = useState<string>('All');
  const [selectedEdu, setSelectedEdu] = useState<string>('All');
  const [locationFilter, setLocationFilter] = useState<string>('All');
  const [skillQuery, setSkillQuery] = useState<string>('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);

  const types = [
    'All',
    'Hackathons',
    'Buildathons',
    'Internships',
    'Scholarships',
    'Coding Competitions',
    'Workshops',
    'Fellowships',
    'Live Projects'
  ];

  const filteredOpps = opportunities.filter((opp) => {
    const matchType = selectedType === 'All' || opp.type === selectedType;
    const matchEdu = selectedEdu === 'All' || opp.eligibility.includes(selectedEdu);
    const matchLoc =
      locationFilter === 'All' ||
      (locationFilter === 'Online' && opp.location.toLowerCase().includes('online')) ||
      (locationFilter === 'Hybrid / Campus' && !opp.location.toLowerCase().includes('online'));
    const matchSkill =
      !skillQuery.trim() ||
      opp.requiredSkills.some((s) => s.toLowerCase().includes(skillQuery.toLowerCase())) ||
      opp.title.toLowerCase().includes(skillQuery.toLowerCase());
    const matchBookmark = !onlyBookmarked || bookmarkedIds.includes(opp.id);
    return matchType && matchEdu && matchLoc && matchSkill && matchBookmark;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
            Module 4 • Opportunities Explorer
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Hackathons, Internships & Fellowships
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Filter opportunities suited for <strong className="text-slate-200">{profile.educationLevel}</strong>, bookmark favorites, and track application status.
          </p>
        </div>

        <button
          onClick={() => setOnlyBookmarked(!onlyBookmarked)}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-2 self-start lg:self-auto transition ${
            onlyBookmarked
              ? 'bg-violet-600 border-violet-500 text-white'
              : 'bg-[#0B1126] border-white/10 text-slate-300 hover:text-white'
          }`}
        >
          <Bookmark className="w-4 h-4" /> Bookmarked ({bookmarkedIds.length})
        </button>
      </div>

      {/* Clear Sample Notice */}
      <div className="rounded-2xl bg-amber-950/30 border border-amber-500/30 p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-200 leading-relaxed">
          <strong>Illustrative Sample Directory:</strong> The listings below represent recurring Indian student programs and sample templates to help you plan your preparation. Always verify exact dates on the linked official portals.
        </p>
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {types.map((t) => (
          <button
            key={t}
            onClick={() => setSelectedType(t)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              selectedType === t
                ? 'bg-violet-600 text-white'
                : 'bg-[#0B1126] border border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Multi-Filter Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl bg-[#0B1126] border border-white/10 p-4">
        <div>
          <label className="block text-[11px] font-semibold uppercase text-slate-400 mb-1.5">
            Education Eligibility
          </label>
          <select
            value={selectedEdu}
            onChange={(e) => setSelectedEdu(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#111936] border border-white/10 text-white text-xs"
          >
            <option value="All">All Education Levels</option>
            {EDUCATION_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase text-slate-400 mb-1.5">
            Location / Mode
          </label>
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#111936] border border-white/10 text-white text-xs"
          >
            <option value="All">All Locations</option>
            <option value="Online">Online / Remote</option>
            <option value="Hybrid / Campus">Hybrid / On-Campus India</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase text-slate-400 mb-1.5">
            Search by Skill or Keyword
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={skillQuery}
              onChange={(e) => setSkillQuery(e.target.value)}
              placeholder="e.g., Python, React, DSA..."
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#111936] border border-white/10 text-white text-xs"
            />
          </div>
        </div>
      </div>

      {/* Opportunities Grid */}
      {filteredOpps.length === 0 ? (
        <div className="rounded-2xl bg-[#0B1126] border border-white/10 p-10 text-center">
          <p className="text-sm text-slate-400">No sample opportunities match your current filter combination.</p>
          <button
            onClick={() => {
              setSelectedType('All');
              setSelectedEdu('All');
              setLocationFilter('All');
              setSkillQuery('');
              setOnlyBookmarked(false);
            }}
            className="mt-3 px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredOpps.map((opp) => {
            const isBookmarked = bookmarkedIds.includes(opp.id);
            const currentStatus = statuses[opp.id] || 'Not Applied';

            return (
              <div
                key={opp.id}
                className="rounded-3xl bg-[#0B1126] border border-white/10 p-6 flex flex-col justify-between hover:border-violet-500/40 transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="px-2.5 py-1 rounded-lg bg-violet-600/20 text-violet-300 text-xs font-semibold">
                        {opp.type}
                      </span>
                      <h3 className="text-lg font-bold text-white mt-2.5">{opp.title}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{opp.organisation}</p>
                    </div>

                    <button
                      onClick={() => onToggleBookmark(opp.id)}
                      className={`p-2.5 rounded-xl border transition ${
                        isBookmarked
                          ? 'bg-violet-600/20 border-violet-500 text-violet-300'
                          : 'bg-[#111936] border-white/10 text-slate-400 hover:text-white'
                      }`}
                      title="Bookmark opportunity"
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-sm text-slate-300 mt-3 leading-relaxed">{opp.description}</p>

                  <div className="mt-4 space-y-2 text-xs text-slate-300">
                    <div>
                      <span className="text-slate-400 font-semibold">Eligibility: </span>
                      {opp.eligibility.join(', ')}
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold">Timeline / Window: </span>
                      {opp.deadlineLabel}
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold">Mode / Location: </span>
                      {opp.location}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {opp.requiredSkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2.5 py-1 rounded-lg bg-[#111936] border border-white/5 text-[11px] text-slate-300"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Tracker & Official Portal Link */}
                <div className="mt-6 pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Status:</span>
                    <select
                      value={currentStatus}
                      onChange={(e) =>
                        onChangeStatus(
                          opp.id,
                          e.target.value as 'Not Applied' | 'Saved' | 'Preparing' | 'Applied'
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#111936] border border-white/10 text-xs text-white"
                    >
                      <option value="Not Applied">Not Applied</option>
                      <option value="Saved">Saved</option>
                      <option value="Preparing">Preparing</option>
                      <option value="Applied">Applied</option>
                    </select>
                  </div>

                  <a
                    href={opp.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 hover:text-white"
                  >
                    {opp.portalLabel} <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// PAGE 9: WEEKLY ACTION PLAN
// ============================================================================
function WeeklyActionPlanPage({
  profile,
  selectedCareer,
  weeklyPlan,
  onUpdateWeeklyPlan,
  showToast
}: {
  profile: StudentProfile;
  selectedCareer: string;
  weeklyPlan: WeeklyTask[];
  onUpdateWeeklyPlan: (plan: WeeklyTask[]) => void;
  showToast: (msg: string) => void;
}) {
  const [newDay, setNewDay] = useState('Monday');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<WeeklyTask['category']>('Learning');
  const [isRegenerating, setIsRegenerating] = useState(false);

  const pendingTasks = weeklyPlan.filter((t) => !t.completed);
  const completedTasks = weeklyPlan.filter((t) => t.completed);

  const toggleTask = (id: string) => {
    onUpdateWeeklyPlan(
      weeklyPlan.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: WeeklyTask = {
      id: `w-${Date.now()}`,
      day: newDay,
      title: newTitle.trim(),
      category: newCategory,
      duration: '1.5 hrs',
      completed: false
    };
    onUpdateWeeklyPlan([...weeklyPlan, item]);
    setNewTitle('');
    showToast('Task added to your weekly sprint!');
  };

  const regenerateWithAI = async () => {
    setIsRegenerating(true);
    const prompt = `Create a realistic 7-day Monday-to-Sunday weekly action plan for a ${profile.educationLevel} (${profile.stream}) student targeting "${selectedCareer}".
Available study time: ${profile.weeklyHours} hours total per week.
Existing skills: ${profile.existingSkills.join(', ')}.
Include daily learning, coding/skill practice, mini-project work, and Sunday review.`;

    const schema = {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          day: { type: 'STRING' },
          title: { type: 'STRING' },
          category: { type: 'STRING' },
          duration: { type: 'STRING' }
        },
        required: ['day', 'title', 'category', 'duration']
      }
    };

    const raw = await callGeminiAPI({
      prompt,
      systemInstruction: 'You are CareerPilot Agent. Generate a practical 7-day student action plan in JSON.',
      jsonSchema: schema
    });

    setIsRegenerating(false);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as any[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const next: WeeklyTask[] = parsed.map((item, idx) => ({
            id: `w-ai-${Date.now()}-${idx}`,
            day: item.day,
            title: item.title,
            category:
              item.category === 'Project' || item.category === 'Practice' || item.category === 'Opportunity'
                ? item.category
                : 'Learning',
            duration: item.duration || '1.5 hrs',
            completed: false
          }));
          onUpdateWeeklyPlan(next);
          showToast(`Generated fresh ${profile.weeklyHours}h/week plan with CareerPilot AI!`);
          return;
        }
      } catch {
        // fallback
      }
    }
    showToast('Plan refreshed!');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
            Execution Engine • {profile.weeklyHours} hrs/week Pace
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">Weekly Action Plan</h1>
          <p className="text-sm text-slate-400 mt-1">
            Structured Monday–Sunday sprint tailored to <strong className="text-slate-200">{selectedCareer}</strong>.
          </p>
        </div>

        <button
          onClick={regenerateWithAI}
          disabled={isRegenerating}
          className="px-5 py-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-2 self-start lg:self-auto shadow-lg shadow-violet-600/25"
        >
          {isRegenerating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Generate AI Weekly Plan
        </button>
      </div>

      {/* Add Custom Task Form */}
      <form
        onSubmit={addTask}
        className="rounded-2xl bg-[#0B1126] border border-white/10 p-4 grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <select
          value={newDay}
          onChange={(e) => setNewDay(e.target.value)}
          className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-[#111936] border border-white/10 text-white text-xs"
        >
          {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a custom study, coding, or project task..."
          className="sm:col-span-6 px-3.5 py-2.5 rounded-xl bg-[#111936] border border-white/10 text-white text-xs"
        />

        <select
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value as WeeklyTask['category'])}
          className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-[#111936] border border-white/10 text-white text-xs"
        >
          <option value="Learning">Learning</option>
          <option value="Practice">Practice</option>
          <option value="Project">Project</option>
          <option value="Opportunity">Opportunity</option>
        </select>

        <button
          type="submit"
          className="sm:col-span-2 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
        >
          + Add Task
        </button>
      </form>

      {/* Pending vs Completed Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Tasks */}
        <div className="rounded-3xl bg-[#0B1126] border border-white/10 p-6">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center justify-between">
            <span>Pending Tasks</span>
            <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300">
              {pendingTasks.length} Remaining
            </span>
          </h2>

          <div className="space-y-3">
            {pendingTasks.length === 0 ? (
              <p className="text-sm text-emerald-300 py-4">
                All weekly tasks completed! Generate a new week or add bonus stretch tasks.
              </p>
            ) : (
              pendingTasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => toggleTask(task.id)}
                  className="p-4 rounded-2xl bg-[#111936] border border-white/10 hover:border-violet-500/40 cursor-pointer transition flex items-start gap-3"
                >
                  <Circle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-violet-300">{task.day}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-white/5 text-slate-400">
                        {task.category} • {task.duration}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-white mt-1">{task.title}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Completed Tasks */}
        <div className="rounded-3xl bg-[#0B1126] border border-white/10 p-6">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center justify-between">
            <span>Completed Tasks</span>
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300">
              {completedTasks.length} Done
            </span>
          </h2>

          <div className="space-y-3">
            {completedTasks.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">
                Click any pending task on the left once completed to track your momentum.
              </p>
            ) : (
              completedTasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => toggleTask(task.id)}
                  className="p-4 rounded-2xl bg-emerald-950/15 border border-emerald-500/20 cursor-pointer transition flex items-start gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-emerald-300">{task.day}</span>
                      <span className="text-[11px] text-slate-400">{task.category}</span>
                    </div>
                    <p className="text-sm text-slate-400 line-through mt-1">{task.title}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// PAGE 10: PERSONAL AI CAREER AGENT ("CareerPilot Agent")
// ============================================================================
function CareerPilotAgentPage({
  state,
  roadmapStats,
  onUpdateChat,
  onAddWeeklyTask,
  onNavigate
}: {
  state: AppState;
  roadmapStats: { completed: number; total: number; percentage: number };
  onUpdateChat: (messages: ChatMessage[]) => void;
  onAddWeeklyTask: (title: string, category: WeeklyTask['category']) => void;
  onNavigate: (page: PageId) => void;
}) {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.chatHistory]);

  const quickPrompts = [
    'I am a 1st-year student and don’t know where to start.',
    'Which project should I build next for my skill level?',
    'Identify my top 3 skill gaps right now.',
    'Explain Data Structures & Algorithms in simple words.'
  ];

  const handleSendMessage = async (textOverride?: string) => {
    const userText = (textOverride || input).trim();
    if (!userText || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const nextHistory = [...state.chatHistory, userMsg];
    onUpdateChat(nextHistory);
    setInput('');
    setIsSending(true);

    const completedMilestones = state.roadmap
      .flatMap((s) => s.milestones)
      .filter((m) => m.completed)
      .map((m) => m.title);

    const systemInstruction = `You are "CareerPilot Agent", a personal AI career mentor for Indian students.
Student Context:
- Name: ${state.profile.name}
- Education: ${state.profile.educationLevel} (${state.profile.stream})
- Selected Career Goal: ${state.selectedCareer}
- Existing Skills: ${state.profile.existingSkills.join(', ')}
- Roadmap Progress: ${roadmapStats.percentage}% (${completedMilestones.length}/${roadmapStats.total} milestones completed)
- Weekly Study Capacity: ${state.profile.weeklyHours} hrs/week

Strict Coaching Rules:
1. NEVER give generic motivational fluff. Give concrete, step-by-step, actionable recommendations tailored to their exact education level and career goal.
2. When recommending projects, specify the exact project name, tech stack, and which concepts it practices (e.g., Student Management System in C practicing structs, arrays, functions, and file handling).
3. Keep explanations crisp, structured with bullet points, and encouraging.`;

    const recentConversation = nextHistory
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Student' : 'CareerPilot Agent'}: ${m.text}`)
      .join('\n\n');

    const aiReply = await callGeminiAPI({
      prompt: recentConversation,
      systemInstruction
    });

    const fallbackReply = `Based on your **${state.profile.educationLevel}** background and goal of **${state.selectedCareer}**, here is your concrete next step:\n\n1. **Focus Concept**: Master core programming logic (functions, arrays, and modular problem solving).\n2. **Recommended Project**: Build a **Student Management System**—it directly trains structures/objects, arrays, functions, and file handling.\n3. **Immediate Action**: Dedicate 90 minutes today to designing the data structure and basic menu loop.`;

    const agentMsg: ChatMessage = {
      id: `a-${Date.now()}`,
      role: 'agent',
      text: aiReply || fallbackReply,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      suggestedAction: {
        type: 'add_task',
        label: '+ Add Action Step to Weekly Plan',
        payload: `Build mini-project module for ${state.selectedCareer}`
      }
    };

    onUpdateChat([...nextHistory, agentMsg]);
    setIsSending(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-7.5rem)] max-h-[820px] rounded-3xl bg-[#0B1126] border border-white/10 overflow-hidden shadow-2xl">
      {/* Context-Aware Top Bar */}
      <div className="p-4 sm:px-6 bg-[#111936] border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-600/30">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              CareerPilot Agent
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Active Memory
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              Aware of: <span className="text-violet-300">{state.profile.educationLevel}</span> •{' '}
              <span className="text-indigo-300">{state.selectedCareer}</span> •{' '}
              <span>{roadmapStats.percentage}% Roadmap</span>
            </p>
          </div>
        </div>

        <button
          onClick={() => onUpdateChat(INITIAL_CHAT)}
          className="text-xs text-slate-400 hover:text-white self-start sm:self-auto"
        >
          Clear Chat
        </button>
      </div>

      {/* Chat Transcript */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
        {state.chatHistory.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start gap-3'}`}
          >
            {msg.role === 'agent' && (
              <div className="w-8 h-8 rounded-xl bg-violet-600/25 border border-violet-500/40 flex items-center justify-center shrink-0 mt-1">
                <Bot className="w-4 h-4 text-violet-300" />
              </div>
            )}

            <div
              className={`max-w-2xl rounded-2xl px-4 py-3.5 text-sm leading-relaxed whitespace-pre-line ${
                msg.role === 'user'
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-tr-sm shadow-md'
                  : 'bg-[#111936] border border-white/10 text-slate-200 rounded-tl-sm'
              }`}
            >
              {msg.text}

              {msg.role === 'agent' && msg.suggestedAction && (
                <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      onAddWeeklyTask(
                        msg.suggestedAction?.payload || 'Complete CareerPilot Agent practice task',
                        'Project'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-violet-600/25 hover:bg-violet-600/40 border border-violet-500/40 text-violet-200 text-xs font-semibold transition"
                  >
                    {msg.suggestedAction.label}
                  </button>
                  <button
                    onClick={() => onNavigate('roadmap')}
                    className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-medium"
                  >
                    View Roadmap →
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {isSending && (
          <div className="flex items-center gap-3 text-xs text-violet-300">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>CareerPilot Agent is crafting your actionable guidance...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Prompt Chips & Input Box */}
      <div className="p-4 bg-[#080D1F] border-t border-white/10 space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {quickPrompts.map((qp) => (
            <button
              key={qp}
              onClick={() => handleSendMessage(qp)}
              className="px-3 py-1.5 rounded-xl bg-[#111936] hover:bg-violet-600/20 border border-white/10 text-xs text-slate-300 hover:text-violet-200 whitespace-nowrap transition"
            >
              {qp}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask CareerPilot Agent about projects, skill gaps, roadmaps, or internships..."
            className="flex-1 px-4 py-3 rounded-xl bg-[#111936] border border-white/10 text-white text-sm focus:outline-none focus:border-violet-500"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center gap-2"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// PAGE 11: STUDENT PROFILE AND SETTINGS
// ============================================================================
function ProfileSettingsPage({
  state,
  roadmapStats,
  onUpdateProfile,
  onSwitchCareer,
  onResetProgress,
  onSignOut
}: {
  state: AppState;
  roadmapStats: { completed: number; total: number; percentage: number };
  onUpdateProfile: (profile: StudentProfile) => void;
  onSwitchCareer: (career: string) => void;
  onResetProgress: () => void;
  onSignOut: () => void;
}) {
  const [form, setForm] = useState<StudentProfile>(state.profile);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(form);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
          Student Account & Preferences
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">Profile & Settings</h1>
        <p className="text-sm text-slate-400 mt-1">
          Manage your academic profile, switch primary career goal, or reset workspace progress.
        </p>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSave} className="rounded-3xl bg-[#0B1126] border border-white/10 p-6 sm:p-8 space-y-5">
        <h2 className="text-lg font-bold text-white">Academic & Personal Details</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Full Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-[#111936] border border-white/10 text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-[#111936] border border-white/10 text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Education Level</label>
            <select
              value={form.educationLevel}
              onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-[#111936] border border-white/10 text-white text-sm"
            >
              {EDUCATION_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Course / Stream</label>
            <input
              type="text"
              value={form.stream}
              onChange={(e) => setForm({ ...form, stream: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-[#111936] border border-white/10 text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">City & State</label>
            <input
              type="text"
              value={form.cityState}
              onChange={(e) => setForm({ ...form, cityState: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-[#111936] border border-white/10 text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">
              Weekly Study Hours ({form.weeklyHours} hrs/week)
            </label>
            <input
              type="range"
              min={4}
              max={35}
              value={form.weeklyHours}
              onChange={(e) => setForm({ ...form, weeklyHours: Number(e.target.value) })}
              className="w-full accent-violet-500 mt-2"
            />
          </div>
        </div>

        <div className="pt-3 flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold shadow-lg shadow-violet-600/25"
          >
            Save Profile Changes
          </button>
        </div>
      </form>

      {/* Active Goal Switcher */}
      <div className="rounded-3xl bg-[#0B1126] border border-white/10 p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-bold text-white">Active Career Goal</h2>
        <p className="text-xs text-slate-400">
          Current Roadmap Progress: {roadmapStats.percentage}% ({roadmapStats.completed}/{roadmapStats.total} milestones)
        </p>
        <div className="flex flex-wrap gap-2.5">
          {state.recommendations.map((rec) => (
            <button
              key={rec.id}
              onClick={() => onSwitchCareer(rec.title)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                state.selectedCareer === rec.title
                  ? 'bg-violet-600 border-violet-500 text-white'
                  : 'bg-[#111936] border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {rec.title}
            </button>
          ))}
        </div>
      </div>

      {/* Workspace Controls */}
      <div className="rounded-3xl bg-[#0B1126] border border-white/10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-white">Session & Data Controls</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Reset starter progress or return to the welcome screen.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold"
            >
              Reset Progress
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setConfirmReset(false);
                  onResetProgress();
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
              >
                Confirm Reset
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-xl bg-white/10 text-slate-300 text-xs"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            onClick={onSignOut}
            className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Exit to Landing
          </button>
        </div>
      </div>
    </div>
  );
}