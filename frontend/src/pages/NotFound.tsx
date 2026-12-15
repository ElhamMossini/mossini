import { useEffect, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { easeOutExpo } from '../lib/motion'

type Lang = 'tr' | 'en'
const STORAGE_KEY = 'portfolio.lang' // same key as the main site, so the chosen language carries over

const copy = {
  tr: {
    title: 'Sayfa bulunamadı · Elham Mossini',
    label: 'Sayfa bulunamadı',
    heading: 'Burada bir şey yok.',
    body: 'Aradığın sayfa taşınmış, silinmiş ya da adres yanlış yazılmış olabilir.',
    path: 'İstenen adres',
    home: 'Ana sayfaya dön',
    work: 'Projelere bak',
    switchTo: 'Dil seç',
  },
  en: {
    title: 'Page not found · Elham Mossini',
    label: 'Page not found',
    heading: 'Nothing here.',
    body: 'The page you are looking for may have moved, been removed, or the address may be mistyped.',
    path: 'Requested address',
    home: 'Back to home',
    work: 'See projects',
    switchTo: 'Choose language',
  },
} satisfies Record<Lang, Record<string, string>>

function readLang(): Lang {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v === 'tr' || v === 'en') return v
  } catch {
    /* storage unavailable */
  }
  return 'tr'
}

export function NotFound() {
  const [lang, setLangState] = useState<Lang>(readLang)
  const t = copy[lang]
  const reduce = useReducedMotion()
  const path = typeof window !== 'undefined' ? decodeURI(window.location.pathname) : '/'

  const setLang = (l: Lang) => {
    setLangState(l)
    try {
      localStorage.setItem(STORAGE_KEY, l)
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = t.title
  }, [lang, t.title])

  // Soft pointer parallax: the digits and orbs lean slightly towards the cursor.
  const mx = useSpring(useMotionValue(0), { stiffness: 50, damping: 20 })
  const my = useSpring(useMotionValue(0), { stiffness: 50, damping: 20 })
  const k = reduce ? 0 : 1
  const shift = (v: number, d: number) => v * d * k
  const orbX = [useTransform(mx, (v) => shift(v, -30)), useTransform(mx, (v) => shift(v, 40)), useTransform(mx, (v) => shift(v, -20))]
  const orbY = [useTransform(my, (v) => shift(v, -30)), useTransform(my, (v) => shift(v, 40)), useTransform(my, (v) => shift(v, -20))]
  const digitX = [useTransform(mx, (v) => shift(v, -18)), useTransform(mx, () => 0), useTransform(mx, (v) => shift(v, 18))]
  const digitY = [useTransform(my, (v) => shift(v, 10)), useTransform(my, () => 0), useTransform(my, (v) => shift(v, -10))]

  const orbs = [
    { c: '#cdd7ff', cls: 'left-[-10%] top-[-8%] h-[46vmax] w-[46vmax]' },
    { c: '#ffd8c6', cls: 'right-[-12%] top-[18%] h-[38vmax] w-[38vmax]' },
    { c: '#d6efdb', cls: 'left-[18%] bottom-[-22%] h-[36vmax] w-[36vmax]' },
  ]
  const digits = ['4', '0', '4']

  return (
    <div
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-bg"
      onPointerMove={(e) => {
        mx.set(e.clientX / window.innerWidth - 0.5)
        my.set(e.clientY / window.innerHeight - 0.5)
      }}
    >
      {orbs.map((o, i) => (
        <motion.div
          key={i}
          aria-hidden="true"
          className={`pointer-events-none absolute -z-10 ${o.cls}`}
          style={{ x: orbX[i], y: orbY[i] }}
        >
          <motion.div
            className="h-full w-full rounded-full"
            style={{ background: `radial-gradient(circle, ${o.c} 0%, transparent 68%)`, animation: `drift ${14 + i * 4}s ease-in-out infinite` }}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.6, delay: 0.1 + i * 0.12, ease: easeOutExpo }}
          />
        </motion.div>
      ))}

      <header className="container-x flex h-[68px] items-center justify-between">
        <a href="/" className="text-[20px] font-extrabold tracking-[-0.04em]">
          elham<span className="text-blue">.</span>
        </a>
        <div role="group" aria-label={t.switchTo} className="flex items-center text-[14px] font-bold">
          {(['tr', 'en'] as Lang[]).map((l, i) => (
            <span key={l} className="flex items-center">
              {i > 0 && <span className="text-dim" aria-hidden="true">·</span>}
              <button
                type="button"
                aria-pressed={l === lang}
                lang={l}
                onClick={() => setLang(l)}
                className={`grid h-10 w-9 place-items-center transition-colors duration-200 ${l === lang ? 'text-blue' : 'text-dim hover:text-ink'}`}
              >
                {l.toUpperCase()}
              </button>
            </span>
          ))}
        </div>
      </header>

      <main className="container-x flex flex-1 flex-col items-center justify-center pb-20 pt-6 text-center">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.1, ease: easeOutExpo }}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-2 text-[14px] font-semibold text-mute backdrop-blur"
        >
          <span className="h-2 w-2 rounded-full bg-blue" />
          {t.label}
        </motion.p>

        <h1 className="sr-only">404 · {t.label}</h1>
        <div aria-hidden="true" className="mt-6 flex select-none items-end justify-center gap-[0.02em] text-[clamp(120px,26vw,320px)] font-extrabold leading-[0.85] tracking-[-0.07em]">
          {digits.map((d, i) => (
            <motion.span key={i} style={{ x: digitX[i], y: digitY[i] }} className={i === 1 ? 'text-blue' : 'text-ink'}>
              <motion.span
                className="inline-block"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: '40%' }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1.1, delay: 0.2 + i * 0.1, ease: easeOutExpo }}
              >
                {d}
              </motion.span>
            </motion.span>
          ))}
        </div>

        <motion.div
          key={lang}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: easeOutExpo }}
          className="mt-8 flex max-w-[560px] flex-col items-center"
        >
          <p className="text-[clamp(26px,3.4vw,40px)] font-extrabold leading-[1.1] tracking-[-0.04em] text-ink">{t.heading}</p>
          <p className="mt-4 text-[17px] leading-[1.6] text-mute">{t.body}</p>

          <p className="mt-6 inline-flex max-w-full items-center gap-2 rounded-xl border border-line bg-bg-2/80 px-3.5 py-2 text-[14px] text-mute">
            <span className="shrink-0 font-semibold">{t.path}:</span>
            <code className="truncate font-sans font-bold text-ink">{path}</code>
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <a
              href="/"
              className="group inline-flex h-13 items-center gap-2.5 rounded-full bg-ink px-7 text-[15px] font-semibold text-white transition-[background-color,transform] duration-300 hover:-translate-y-0.5 hover:bg-blue"
            >
              <ArrowLeft size={18} className="transition-transform duration-300 group-hover:-translate-x-0.5" aria-hidden="true" />
              {t.home}
            </a>
            <a
              href="/#work"
              className="group inline-flex h-13 items-center gap-2 rounded-full border border-line bg-white px-7 text-[15px] font-semibold text-ink transition-[border-color,color,transform] duration-300 hover:-translate-y-0.5 hover:border-ink"
            >
              {t.work}
              <ArrowUpRight size={18} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          </div>
        </motion.div>
      </main>
    </div>
  )
}
