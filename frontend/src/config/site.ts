// Built-in, language-independent site data. When VITE_API_URL is set, the content managed
// in the admin panel replaces this at runtime (see src/content); this stays as the fallback.
export const site = {
  name: 'Mohammad Elham Mossini',
  shortName: 'Elham Mossini',
  email: 'hello@example.com', // TODO: your email
  github: 'https://github.com/your-username', // TODO
  linkedin: 'https://www.linkedin.com/in/your-username', // TODO
}

/** Project slug. The built-in illustrations exist for 'examguard' and 'taskagent'. */
export type ProjectId = string

export interface ProjectMeta {
  id: ProjectId
  stack: string[]
  github?: string | null
  demo?: string | null
  /** Screenshot URL; replaces the illustration when set */
  image?: string | null
  /** Accent used by the project's preview illustration */
  tint: string
  /** Soft background behind the preview */
  soft: string
}

export const projects: ProjectMeta[] = [
  {
    id: 'examguard',
    stack: ['Python', 'OpenCV', 'FastAPI', 'React', 'TypeScript'],
    github: 'https://github.com/your-username/examguard-ai', // TODO
    demo: '#', // TODO
    tint: '#ff7b5c',
    soft: 'linear-gradient(140deg,#dfe5ff 0%,#b9c6ff 100%)',
  },
  {
    id: 'taskagent',
    stack: ['Python', 'LLM APIs', 'Tool calling', 'FastAPI', 'PostgreSQL'],
    github: 'https://github.com/your-username/ai-task-agent', // TODO
    demo: '#', // TODO
    tint: '#2b50ff',
    soft: 'linear-gradient(140deg,#ffe9da 0%,#ffc9a8 100%)',
  },
]

export const stack: { id: StackGroup; items: string[] }[] = [
  { id: 'languages', items: ['TypeScript', 'JavaScript', 'Python', 'Java', 'C#', 'SQL'] },
  { id: 'frontend', items: ['React', 'Next.js', 'Tailwind CSS', 'Motion', 'GSAP', 'HTML & CSS'] },
  { id: 'backend', items: ['Node.js', 'FastAPI', 'REST APIs', 'PostgreSQL', 'MongoDB', 'Redis'] },
  { id: 'ai', items: ['LLM APIs', 'AI Agents', 'Tool calling', 'RAG', 'LangChain', 'OpenCV'] },
  { id: 'tools', items: ['Git', 'Docker', 'Linux', 'Vercel', 'Postman', 'CI/CD'] },
]

/** Stack group slug, e.g. 'languages', 'frontend', 'backend', 'ai', 'tools' */
export type StackGroup = string
