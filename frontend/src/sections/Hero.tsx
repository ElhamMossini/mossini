import { useEffect, useRef } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react'
import { ArrowDown } from 'lucide-react'
import { useI18n } from '../i18n'
import { gsap, useScrollTo } from '../lib/smooth'
import { easeOutExpo } from '../lib/motion'
import { MaskWords } from '../components/Reveal'
import { useContent } from '../content'

/**
 * Signature opening: a calm headline surrounded by floating pieces at different depths.
 * On scroll the scene is pinned, the pieces drift apart at their own speeds and a soft
 * window in the middle opens up to fill the screen, carrying you into the page.
 */
export function Hero() {
  const { t, lang } = useI18n()
  const { site } = useContent()
  const scrollTo = useScrollTo()
  const reduce = useReducedMotion()
  const root = useRef<HTMLElement>(null)

  const px = useSpring(useMotionValue(0), { stiffness: 40, damping: 18 })
  const py = useSpring(useMotionValue(0), { stiffness: 40, damping: 18 })

  useEffect(() => {
    if (!root.current) return
    const mm = gsap.matchMedia()
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root.current, start: 'top top', end: '+=130%', pin: true, scrub: 1, anticipatePin: 1 },
      })
      tl.to('[data-h="title"]', { yPercent: -40, opacity: 0, scale: 0.92, duration: 0.5 }, 0)
        .to('[data-h="meta"]', { y: -80, opacity: 0, duration: 0.35 }, 0)
        .fromTo('[data-h="portal"]', { opacity: 0 }, { opacity: 1, duration: 0.15 }, 0.08)
        .fromTo('[data-h="portal"]', { width: '12vw', height: '8vw', borderRadius: 48 }, { width: '100vw', height: '100vh', borderRadius: 0, duration: 1 }, 0.08)
        .fromTo('[data-h="portal-img"]', { scale: 1.6 }, { scale: 1, duration: 1 }, 0)
        .fromTo('[data-h="portal-text"]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.3 }, 0.65)
      gsap.utils.toArray<HTMLElement>('[data-depth]').forEach((el) => {
        const d = Number(el.dataset.depth)
        const dx = Number(el.dataset.dx)
        const dy = Number(el.dataset.dy)
        tl.to(el, { x: dx * d * 9, y: dy * d * 9, opacity: 0, duration: 0.8 }, 0)
      })
    })
    return () => mm.revert()
  }, [lang])

  // Soft colour orbs drift in the corners; small labels float at different depths.
  const pieces = [
    { kind: 'orb' as const, color: '#cdd7ff', cls: 'left-[-6%] top-[8%] h-[34vw] w-[34vw]', depth: 1.5, dx: -1, dy: -0.6 },
    { kind: 'orb' as const, color: '#ffd8c6', cls: 'right-[-8%] top-[-6%] h-[30vw] w-[30vw]', depth: 2, dx: 1, dy: -0.7 },
    { kind: 'orb' as const, color: '#d6efdb', cls: 'right-[2%] bottom-[-14%] h-[28vw] w-[28vw]', depth: 1.5, dx: 1, dy: 0.8 },
    { kind: 'chip' as const, text: 'AI Agents', cls: 'left-[12%] bottom-[22%]', depth: 5, dx: -1, dy: -0.2 },
    { kind: 'chip' as const, text: 'Full-Stack', cls: 'left-[18%] top-[20%]', depth: 2, dx: -0.4, dy: -1 },
    { kind: 'chip' as const, text: 'SaaS', cls: 'right-[14%] bottom-[24%]', depth: 3.5, dx: 0.4, dy: 1 },
    { kind: 'chip' as const, text: 'PlusClouds', cls: 'left-[26%] bottom-[9%]', depth: 2, dx: -1, dy: 1 },
    { kind: 'chip' as const, text: 'Bilvera Software', cls: 'right-[9%] top-[14%]', depth: 6, dx: 0.8, dy: -0.3 },
  ]


  return (
    <section
      ref={root}
      id="top"
      aria-labelledby="hero-title"
      className="relative isolate min-h-[100svh] overflow-hidden bg-bg min-[900px]:h-[100svh] min-[900px]:min-h-[600px]"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        px.set((e.clientX - r.left) / r.width - 0.5)
        py.set((e.clientY - r.top) / r.height - 0.5)
      }}
    >
      {/* Soft colour wash for small screens */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 min-[900px]:hidden" style={{ background: 'radial-gradient(70% 40% at 10% 10%, #e3e8ff, transparent 70%), radial-gradient(60% 40% at 100% 90%, #ffe4d6, transparent 70%)' }} />

      {/* Floating pieces, desktop only */}
      <div className="pointer-events-none absolute inset-0 hidden min-[900px]:block">
        {pieces.map((p, i) => (
          <div key={i} data-depth={p.depth} data-dx={p.dx} data-dy={p.dy} className={`absolute ${p.cls}`}>
            <Float px={px} py={py} depth={p.depth} delay={0.4 + i * 0.07} reduce={!!reduce} fill={p.kind === 'orb'}>
              {p.kind === 'orb' ? (
                <div className="h-full w-full rounded-full" style={{ background: `radial-gradient(circle, ${p.color} 0%, transparent 68%)` }} />
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/90 px-4 py-2 text-[14px] font-semibold text-ink shadow-[0_12px_30px_-16px_rgba(30,40,90,0.3)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue" />
                  {p.text}
                </span>
              )}
            </Float>
          </div>
        ))}
      </div>

      {/* Portal that opens up into the page */}
      <div className="pointer-events-none absolute inset-0 z-[1] hidden place-items-center min-[900px]:grid">
        <div data-h="portal" className="relative overflow-hidden" style={{ width: '12vw', height: '8vw', borderRadius: 48, opacity: 0 }}>
          <div data-h="portal-img" className="absolute inset-0" style={{ background: 'radial-gradient(60% 70% at 20% 20%, #cfd8ff 0%, transparent 70%), radial-gradient(60% 70% at 85% 80%, #ffd9c4 0%, transparent 70%), radial-gradient(50% 60% at 70% 20%, #d7f0dc 0%, transparent 70%), #f3f4fb' }} />
          <div data-h="portal-text" className="absolute inset-0 grid place-items-center opacity-0">
            <p className="px-8 text-center text-[clamp(56px,9vw,150px)] font-semibold leading-[0.95] tracking-[-0.06em] text-ink">
              {t.hero.hello} <span className="text-blue">Elham.</span>
            </p>
          </div>
        </div>
      </div>

      {/* Headline */}
      <div className="relative z-[2] flex min-h-[100svh] flex-col items-center justify-center px-5 pb-24 pt-28 text-center min-[900px]:h-full min-[900px]:min-h-0 min-[900px]:p-0 min-[900px]:px-5">
        <div data-h="meta">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.1, ease: easeOutExpo }}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-2 text-[14px] font-semibold text-mute backdrop-blur"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="hidden sm:inline">{site.name} · </span>{t.hero.status}
          </motion.p>
        </div>
        <div data-h="title" className="mt-8 min-[900px]:mt-10">
          <h1 id="hero-title" key={lang} className="mx-auto max-w-[880px] text-[clamp(46px,6.4vw,100px)] font-semibold leading-[0.98] tracking-[-0.055em]">
            {t.hero.titleLines.map((line, i) => (
              <span key={i} className={i === t.hero.accentLine ? 'text-blue' : ''}>
                <MaskWords text={line} animateOnMount delay={0.2 + i * 0.1} stagger={0.06} />{' '}
              </span>
            ))}
          </h1>
          <motion.p
            key={`s-${lang}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.75, ease: easeOutExpo }}
            className="mx-auto mt-7 max-w-[640px] text-[18px] leading-relaxed text-mute sm:text-[20px]"
          >
            <strong className="font-bold text-ink">{t.hero.hello} {site.name}.</strong> {t.hero.intro}
          </motion.p>
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.9, ease: easeOutExpo }}
            className="mt-9 flex flex-wrap items-center justify-center gap-2"
          >
            <a href="#work" onClick={(e) => { e.preventDefault(); scrollTo('#work') }} className="inline-flex h-13 items-center rounded-full bg-ink px-7 text-[15px] font-semibold text-white transition-[background-color,transform] duration-300 hover:-translate-y-0.5 hover:bg-blue">
              {t.hero.ctaWork}
            </a>
            <a href="#contact" onClick={(e) => { e.preventDefault(); scrollTo('#contact') }} className="inline-flex h-13 items-center rounded-full border border-line bg-white px-7 text-[15px] font-semibold transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-ink">
              {t.hero.ctaContact}
            </a>
          </motion.div>
        </div>


        <motion.button
          type="button"
          onClick={() => scrollTo('#about')}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.3, duration: 1 }}
          className="absolute bottom-7 left-1/2 hidden h-11 -translate-x-1/2 items-center gap-2 text-[13px] font-semibold text-dim hover:text-ink min-[900px]:flex"
          data-h="meta"
        >
          {t.hero.scroll}
          <ArrowDown size={14} className="motion-safe:animate-bounce" />
        </motion.button>
      </div>
    </section>
  )
}

function Float({ px, py, depth, delay, reduce, fill, children }: { px: MotionValue<number>; py: MotionValue<number>; depth: number; delay: number; reduce: boolean; fill?: boolean; children: React.ReactNode }) {
  const full = fill ? 'h-full w-full' : undefined
  const x = useTransform(px, (v) => v * depth * -14)
  const y = useTransform(py, (v) => v * depth * -10)
  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 1.4, delay, ease: easeOutExpo }}
      className={full}
    >
      <motion.div style={reduce ? undefined : { x, y }} className={full}>
        <motion.div
          className={full}
          animate={reduce ? undefined : { y: [0, -8, 0] }}
          transition={{ duration: 6 + depth, repeat: Infinity, ease: 'easeInOut' }}
        >
          {children}
        </motion.div>
      </motion.div>
    </motion.div>
  )
}
