import { useEffect, useRef } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { useI18n } from '../i18n'
import type { ProjectMeta } from '../config/site'
import { useContent } from '../content'
import { gsap, ScrollTrigger } from '../lib/smooth'
import { isFinePointer, prefersReducedMotion } from '../lib/motion'
import { ProjectPreview } from '../components/ProjectPreviews'
import { GithubIcon } from '../components/BrandIcons'
import { SectionHead } from '../components/SectionHead'

export function Work() {
  const { t, lang } = useI18n()
  const { projects } = useContent()
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!root.current || !track.current) return
    const mm = gsap.matchMedia()
    mm.add({ desktop: '(min-width: 1024px)', reduce: '(prefers-reduced-motion: reduce)' }, (c) => {
      const { desktop, reduce } = c.conditions as { desktop: boolean; reduce: boolean }
      if (!desktop || reduce) return
      const el = track.current!
      const distance = () => el.scrollWidth - window.innerWidth
      const tween = gsap.to(el, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: '[data-pin]',
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onUpdate: (self) => bar.current && (bar.current.style.transform = `scaleX(${self.progress})`),
        },
      })
      // Depth inside each panel while it travels across the screen
      gsap.utils.toArray<HTMLElement>('[data-stage]').forEach((stage) => {
        gsap.fromTo(stage, { scale: 0.88 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: stage, containerAnimation: tween, start: 'left right', end: 'center center', scrub: true } })
      })
    })
    // Mobile / tablet: simple scale-in on vertical scroll
    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.utils.toArray<HTMLElement>('[data-stage]').forEach((stage) => {
        gsap.fromTo(stage, { scale: 0.92, opacity: 0.4 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: stage, start: 'top bottom', end: 'top 45%', scrub: true } })
      })
    })
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 400)
    return () => {
      window.clearTimeout(id)
      mm.revert()
    }
  }, [lang, projects])

  return (
    <section ref={root} id="work" aria-labelledby="work-title" className="relative">
      <div data-pin className="relative lg:flex lg:h-[100svh] lg:flex-col lg:overflow-hidden">
        <div className="container-x pb-10 pt-28 sm:pt-36 lg:pb-8 lg:pt-28">
          <SectionHead label={t.work.label} title={t.work.title} id="work-title">
            <div className="hidden w-[260px] lg:block">
              <p className="mb-3 text-right text-[13px] font-semibold text-dim">{t.work.hint} →</p>
              <span className="block h-px w-full bg-line">
                <span ref={bar} className="block h-px w-full origin-left scale-x-0 bg-blue" />
              </span>
            </div>
          </SectionHead>
        </div>

        <div className="lg:flex-1 lg:min-h-0">
          <div ref={track} className="flex flex-col gap-24 px-[clamp(20px,5vw,56px)] pb-28 lg:h-full lg:w-max lg:flex-row lg:items-stretch lg:gap-[6vw] lg:pb-12 lg:pr-[10vw] lg:will-change-transform">
            {projects.map((p) => (
              <ProjectPanel key={p.id} p={p} />
            ))}
            <MorePanel />
          </div>
        </div>
      </div>
    </section>
  )
}

function ProjectPanel({ p }: { p: ProjectMeta }) {
  const { t } = useI18n()
  const copy = t.work.items[p.id] ?? { name: p.id, kind: '', description: '' }
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const srx = useSpring(rx, { stiffness: 150, damping: 18 })
  const sry = useSpring(ry, { stiffness: 150, damping: 18 })
  const shine = useTransform([srx, sry] as const, ([a, b]: number[]) => `radial-gradient(500px circle at ${50 + b * 6}% ${50 - a * 6}%, rgba(255,255,255,0.55), transparent 60%)`)

  return (
    <article className="group grid w-full gap-8 lg:w-[min(1080px,78vw)] lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-center lg:gap-14" aria-labelledby={`p-${p.id}`}>
      <a
        href={p.demo ?? p.github ?? '#'}
        target="_blank"
        rel="noreferrer"
        data-cursor="view"
        data-cursor-label={t.work.demo}
        aria-label={`${copy.name}: ${t.work.demo}`}
        className="block [perspective:1200px]"
        onPointerMove={(e) => {
          if (!isFinePointer() || prefersReducedMotion()) return
          const r = e.currentTarget.getBoundingClientRect()
          ry.set(((e.clientX - r.left) / r.width - 0.5) * 10)
          rx.set(-((e.clientY - r.top) / r.height - 0.5) * 10)
        }}
        onPointerLeave={() => { rx.set(0); ry.set(0) }}
      >
        <motion.div
          data-stage
          className="relative aspect-[16/11] overflow-hidden rounded-[24px] lg:aspect-auto lg:h-[min(58svh,580px)]"
          style={{ rotateX: srx, rotateY: sry, transformStyle: 'preserve-3d', background: p.soft }}
        >
          <motion.div aria-hidden="true" className="absolute inset-0" style={{ background: shine }} />
          <div data-inner className="absolute inset-[9%] transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]">
            <ProjectPreview id={p.id} image={p.image} alt={copy.name} />
          </div>
        </motion.div>
      </a>

      <div className="flex flex-col">
        <h3 id={`p-${p.id}`} className="text-[clamp(34px,3.6vw,52px)] font-semibold leading-[1] tracking-[-0.045em]">
          {copy.name}
        </h3>
        <p className="mt-3 text-[16px] font-semibold text-blue">{copy.kind}</p>
        <p className="mt-5 max-w-[440px] text-[17px] leading-[1.7] text-mute">{copy.description}</p>
        <ul className="mt-7 flex flex-wrap gap-2 text-[13px] font-semibold" aria-label="Tech">
          {p.stack.map((s) => (
            <li key={s} className="rounded-full bg-bg-2 px-3 py-1.5 text-mute">{s}</li>
          ))}
        </ul>
        <div className="mt-9 flex flex-wrap gap-3">
          {p.github && (
            <a href={p.github} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl border border-line px-4 text-[14px] font-bold transition-colors duration-200 hover:border-ink">
              <GithubIcon width={16} height={16} /> {t.work.github}
            </a>
          )}
          {p.demo && (
            <a href={p.demo} target="_blank" rel="noreferrer" className="group/l inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-4 text-[14px] font-bold text-white transition-colors duration-200 hover:bg-blue">
              {t.work.demo}
              <ArrowUpRight size={16} className="transition-transform duration-500 group-hover/l:-translate-y-0.5 group-hover/l:translate-x-0.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  )
}

function MorePanel() {
  const { t } = useI18n()
  const { site } = useContent()
  return (
    <div className="flex flex-col justify-center border-t border-line pt-14 lg:w-[min(520px,40vw)] lg:border-l lg:border-t-0 lg:pl-[5vw] lg:pt-0">
      <p className="text-[clamp(32px,3.4vw,48px)] font-semibold leading-[1.05] tracking-[-0.045em]">{t.work.more}</p>
      <p className="mt-6 max-w-[360px] text-[17px] leading-[1.65] text-mute">{t.work.moreBody}</p>
      {site.github && <a href={site.github} target="_blank" rel="noreferrer" className="group mt-8 inline-flex items-center gap-3 self-start border-b-2 border-line pb-1 text-[16px] font-bold transition-colors hover:border-blue hover:text-blue">
        <GithubIcon /> GitHub
        <ArrowUpRight size={16} className="transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </a>}
    </div>
  )
}
