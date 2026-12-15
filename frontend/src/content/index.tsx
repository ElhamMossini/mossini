import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { site as defaultSite, projects as defaultProjects, stack as defaultStack, type ProjectMeta, type StackGroup } from '../config/site'
import type { Dictionary, Lang } from '../i18n/types'
import { tr } from '../i18n/tr'
import { en } from '../i18n/en'

/**
 * Site content. The files in src/config and src/i18n are the built-in fallback; when
 * VITE_API_URL is set ("/" = same domain), the live content managed in the admin panel replaces them.
 */
export interface SiteInfo {
  name: string
  shortName: string
  email: string
  github?: string | null
  linkedin?: string | null
}

export interface Content {
  site: SiteInfo
  projects: ProjectMeta[]
  stack: { id: StackGroup; items: string[] }[]
  i18n: Record<Lang, Dictionary>
}

// Not set in a production build (Vercel) → "/" = same domain: vercel.json forwards /api to the backend.
// Set it to an empty value to always use the built-in content.
const RAW_API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? (import.meta.env.PROD ? '/' : '')).trim()
/** True when the site should load live content. */
export const API_ENABLED = RAW_API_URL !== ''
/** Prefix for API calls: "" for the same domain, otherwise e.g. "http://localhost:8000". */
export const API_URL = RAW_API_URL.replace(/\/+$/, '')
const CACHE_KEY = 'portfolio.content.v1'
/** How long the first visit waits for the API before showing the built-in content. */
const FIRST_LOAD_TIMEOUT = 2500

const fallback: Content = { site: defaultSite, projects: defaultProjects, stack: defaultStack, i18n: { tr, en } }

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)

/** Live values win; anything missing or of the wrong type falls back to the built-in copy, so the UI never breaks. */
function merge<T>(base: T, live: unknown): T {
  if (Array.isArray(base)) return (Array.isArray(live) ? live : base) as T
  if (isObj(base)) {
    if (!isObj(live)) return base
    const out: Obj = { ...live }
    for (const k of Object.keys(base)) out[k] = merge((base as Obj)[k], live[k])
    return out as T
  }
  return (typeof live === typeof base ? live : base) as T
}

function normalize(raw: unknown): Content | null {
  if (!isObj(raw) || !isObj(raw.i18n) || !Array.isArray(raw.projects)) return null
  const live = raw as unknown as Content
  return {
    site: merge(fallback.site, live.site),
    projects: live.projects.map((p) => ({ ...p, image: p.image && p.image.startsWith('/') ? `${API_URL}${p.image}` : p.image })),
    stack: Array.isArray(live.stack) ? live.stack : fallback.stack,
    i18n: {
      tr: { ...merge(fallback.i18n.tr, live.i18n.tr), work: { ...merge(fallback.i18n.tr.work, live.i18n.tr?.work), items: live.i18n.tr?.work?.items ?? {} } },
      en: { ...merge(fallback.i18n.en, live.i18n.en), work: { ...merge(fallback.i18n.en.work, live.i18n.en?.work), items: live.i18n.en?.work?.items ?? {} } },
    },
  }
}

function readCache(): Content | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    return raw ? normalize(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

const ContentContext = createContext<Content>(fallback)

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<Content | null>(() => (API_ENABLED ? readCache() : fallback))

  useEffect(() => {
    if (!API_ENABLED) return
    const ctrl = new AbortController()
    const giveUp = window.setTimeout(() => setContent((c) => c ?? fallback), FIRST_LOAD_TIMEOUT)
    fetch(`${API_URL}/api/content`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((raw) => {
        const c = normalize(raw)
        if (!c) throw new Error('Unexpected content shape')
        setContent(c)
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(raw))
        } catch {
          /* storage full or unavailable */
        }
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return
        console.warn('[content] Using built-in content:', err)
        setContent((c) => c ?? fallback)
      })
      .finally(() => window.clearTimeout(giveUp))
    return () => {
      ctrl.abort()
      window.clearTimeout(giveUp)
    }
  }, [])

  // Until the first content is known the page stays blank (same white as the background).
  if (!content) return null
  return <ContentContext.Provider value={content}>{children}</ContentContext.Provider>
}

export const useContent = () => useContext(ContentContext)

/** Sends a contact-form message to the admin panel's inbox. Resolves on success, throws with the API's message otherwise. */
export async function sendMessage(msg: { name: string; email: string; subject?: string; body: string; lang: Lang; website?: string }) {
  if (!API_ENABLED) throw new Error('VITE_API_URL is not set')
  const r = await fetch(`${API_URL}/api/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(msg) })
  if (!r.ok) {
    const body = await r.json().catch(() => null)
    throw new Error(typeof body?.detail === 'string' ? body.detail : `HTTP ${r.status}`)
  }
}
