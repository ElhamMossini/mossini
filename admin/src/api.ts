export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

let onUnauthorized: () => void = () => {}
export const setUnauthorizedHandler = (fn: () => void) => (onUnauthorized = fn)

function detail(body: unknown, fallback: string): string {
  const d = (body as { detail?: unknown })?.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d) && d[0]?.msg) {
    const loc = Array.isArray(d[0].loc) ? d[0].loc.filter((x: unknown) => x !== 'body').join('.') : ''
    return `${loc ? loc + ': ' : ''}${String(d[0].msg).replace(/^Value error, /, '')}`
  }
  return fallback
}

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      credentials: 'same-origin',
      ...rest,
      headers: {
        'X-Requested-With': 'admin',
        ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    })
  } catch {
    throw new ApiError(0, 'Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.')
  }
  if (res.status === 401 && !path.startsWith('/auth/login')) onUnauthorized()
  if (res.status === 204) return undefined as T
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, detail(body, 'Bir şeyler ters gitti. Tekrar dene.'))
  return body as T
}

// ---- types mirrored from the backend ----
export interface Site {
  name: string
  shortName: string
  email: string
  github: string | null
  linkedin: string | null
}

export interface Project {
  id: number
  slug: string
  position: number
  visible: boolean
  name_tr: string
  name_en: string
  kind_tr: string
  kind_en: string
  description_tr: string
  description_en: string
  stack: string[]
  github: string | null
  demo: string | null
  image_id: number | null
  tint: string
  soft: string
}
export type ProjectInput = Omit<Project, 'id' | 'position'>

export interface StackGroup {
  id: number
  slug: string
  position: number
  label_tr: string
  label_en: string
  items: string[]
}

export interface Message {
  id: number
  name: string
  email: string
  subject: string
  body: string
  lang: string
  is_read: boolean
  created_at: string
}

export interface Media {
  id: number
  filename: string
  url: string
  width: number
  height: number
  size: number
}

export interface Stats {
  projects: number
  visible_projects: number
  stack_groups: number
  messages: number
  unread: number
  latest_messages: Message[]
}

export type Json = string | number | boolean | null | Json[] | { [k: string]: Json }
export type Texts = { [k: string]: Json }
