import { useEffect, useRef } from 'react'
import { Briefcase, FolderGit2, GraduationCap, Rocket } from 'lucide-react'
import { useI18n } from '../i18n'
import { gsap } from '../lib/smooth'
import { prefersReducedMotion } from '../lib/motion'
import { Reveal } from '../components/Reveal'
import { SectionHead } from '../components/SectionHead'

const ICONS = { education: GraduationCap, work: Briefcase, company: Rocket, project: FolderGit2 } as const
type Kind = keyof typeof ICONS
const kindOf = (v: string): Kind => (v === 'education' || v === 'work' || v === 'company' ? v : 'project')

/** "My journey": education, projects and work on one timeline that draws itself as you scroll. */
export function Experience() {
  const { t, lang } = useI18n()
  const root = useRef<HTMLElement>(null)
  const e = t.experience
  const items = e.journey ?? []
  // Ongoing work and company entries get the "current" badge; the latest work entry also carries the focus areas
  const isCurrent = (x: { type: string; period: string }) =>
    (kindOf(x.type) === 'work' || kindOf(x.type) === 'company') && !!e.ongoing && x.period.toLocaleLowerCase(lang).includes(e.ongoing.toLocaleLowerCase(lang))
  const focusIdx = items.map((x) => kindOf(x.type)).lastIndexOf('work')

  useEffect(() => {
    if (prefersReducedMotion() || !root.current) return
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-line]', { scaleY: 0 }, { scaleY: 1, ease: 'none', transformOrigin: 'top', scrollTrigger: { trigger: '[data-list]', start: 'top 65%', end: 'bottom 60%', scrub: true } })
      gsap.utils.toArray<HTMLElement>('[data-node]').forEach((el) => {
        gsap.fromTo(el, { backgroundColor: '#ffffff', color: '#9a9aa0', borderColor: '#e4e4e4' }, { backgroundColor: '#3a5bff', color: '#ffffff', borderColor: '#3a5bff', duration: 0.35, scrollTrigger: { trigger: el, start: 'top 62%', toggleActions: 'play none none reverse' } })
      })
      gsap.utils.toArray<HTMLElement>('[data-entry]').forEach((el) => {
        gsap.fromTo(el, { y: 50 }, { y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 60%', scrub: true } })
      })
    }, root)
    return () => ctx.revert()
  }, [lang])

  return (
    <section ref={root} id="experience" aria-labelledby="exp-title" data-sheet className="relative bg-bg-2 py-28 sm:py-40">
      <div className="container-x">
        <SectionHead label={e.label} title={e.title} id="exp-title" />

        <ol data-list className="relative mt-20">
          <span aria-hidden="true" className="absolute bottom-6 left-[21px] top-6 w-[2px] rounded bg-line md:left-[221px]" />
          <span aria-hidden="true" data-line className="absolute bottom-6 left-[21px] top-6 w-[2px] rounded bg-blue md:left-[221px]" />
          {items.map((it, i) => {
            const kind = kindOf(it.type)
            const Icon = ICONS[kind]
            const current = isCurrent(it)
            const showFocus = i === focusIdx
            return (
              <li key={`${lang}-${i}`} className="relative grid grid-cols-[44px_minmax(0,1fr)] gap-x-5 pb-10 last:pb-0 md:grid-cols-[180px_44px_minmax(0,1fr)] md:gap-x-5">
                <Reveal className="col-start-2 row-start-1 mb-3 md:col-start-1 md:mb-0 md:pt-3 md:text-right">
                  <p className="text-[15px] font-semibold text-ink">{it.period}</p>
                  <p className="text-[13px] font-medium text-dim">{e.types[kind]}</p>
                </Reveal>
                <div className="col-start-1 row-span-2 row-start-1 md:col-start-2 md:row-span-1">
                  <span data-node className="relative z-[1] grid h-11 w-11 place-items-center rounded-full border-2 border-line bg-white text-dim">
                    <Icon size={18} strokeWidth={2} aria-hidden="true" />
                  </span>
                </div>
                <div data-entry className="col-start-2 md:col-start-3 md:row-start-1">
                  <Reveal>
                    <article className={`rounded-[24px] bg-white p-6 shadow-[0_1px_0_rgba(0,0,0,0.03)] transition-shadow duration-500 hover:shadow-[0_24px_60px_-30px_rgba(30,40,90,0.25)] sm:p-8 ${current ? 'ring-1 ring-blue/25' : ''}`}>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <h3 className="text-[clamp(22px,2.2vw,28px)] font-semibold leading-tight tracking-[-0.03em]">{it.title}</h3>
                        {current && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-soft px-2.5 py-1 text-[12px] font-bold text-blue">
                            <span className="h-1.5 w-1.5 rounded-full bg-blue motion-safe:animate-pulse" />
                            {e.current}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[16px] font-semibold text-blue">{it.org}</p>
                      <p className="mt-4 max-w-[640px] text-[16px] leading-[1.75] text-mute sm:text-[17px]">{it.body}</p>

                      {showFocus && e.focus.length > 0 && (
                        <div className="mt-7 border-t border-line pt-6">
                          <p className="text-[13px] font-bold text-dim">{e.focusTitle}</p>
                          <ul className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                            {e.focus.map((f) => (
                              <li key={f.title} className="group">
                                <p className="flex items-center gap-2 text-[15px] font-semibold">
                                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue transition-transform duration-300 group-hover:scale-150" />
                                  {f.title}
                                </p>
                                <p className="mt-1 pl-3.5 text-[14px] leading-[1.65] text-mute">{f.body}</p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </article>
                  </Reveal>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
