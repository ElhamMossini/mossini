import { useEffect, useRef } from 'react'
import { useI18n } from '../i18n'
import { gsap } from '../lib/smooth'
import { prefersReducedMotion } from '../lib/motion'
import { Reveal } from '../components/Reveal'

export function About() {
  const { t, lang } = useI18n()
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    if (prefersReducedMotion() || !root.current) return
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-word]', { opacity: 0.18 }, { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: '[data-lead]', start: 'top 80%', end: 'bottom 50%', scrub: true } })
      // Photo: the frame opens up while the image inside eases back
      gsap.fromTo('[data-photo]', { clipPath: 'inset(12% 10% 12% 10% round 24px)' }, { clipPath: 'inset(0% 0% 0% 0% round 24px)', ease: 'none', scrollTrigger: { trigger: '[data-photo]', start: 'top 90%', end: 'center 55%', scrub: true } })
      gsap.fromTo('[data-photo-inner]', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '[data-photo]', start: 'top bottom', end: 'bottom top', scrub: true } })
    }, root)
    return () => ctx.revert()
  }, [lang])

  const leadWords = t.about.lead.split(' ')
  const accentWords = t.about.leadAccent.split(' ')

  return (
    <section ref={root} id="about" aria-labelledby="about-title" className="relative py-28 sm:py-40">
      <div className="container-x">
        <p className="flex items-center gap-2.5 text-[14px] font-medium text-dim">
          <span className="h-1.5 w-1.5 rounded-full bg-blue" aria-hidden="true" />
          {t.about.label}
        </p>
        <h2 id="about-title" data-lead key={lang} className="mt-6 max-w-[1080px] text-[clamp(32px,4.4vw,60px)] font-semibold leading-[1.08] tracking-[-0.045em]">
          {leadWords.map((w, i) => <span key={`a${i}`} data-word>{w} </span>)}
          {accentWords.map((w, i) => <span key={`b${i}`} data-word className="text-blue">{w} </span>)}
        </h2>

        <div className="mt-20 grid gap-14 lg:grid-cols-12 lg:gap-12">
          {/* Photo slot: replace the inner block with <img src="..."/> */}
          <div className="lg:col-span-5">
            <div data-photo className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-bg-2">
              <div data-photo-inner className="absolute inset-0 grid place-items-center" style={{ background: 'radial-gradient(60% 60% at 25% 20%, #cfd8ff, transparent 70%), radial-gradient(60% 60% at 80% 85%, #ffd9c4, transparent 70%), #f1f2f8' }}>
                <span className="text-[min(40vw,200px)] font-semibold leading-none tracking-[-0.08em] text-white">EM</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-14 lg:col-span-6 lg:col-start-7">
            <div className="grid gap-6 text-[18px] leading-[1.75] text-mute">
              {t.about.paragraphs.map((p, i) => (
                <Reveal key={`${lang}-${i}`} delay={i * 0.06}>
                  <p>{p}</p>
                </Reveal>
              ))}
            </div>
            <dl className="border-t border-line">
              {t.about.facts.map((f, i) => (
                <Reveal key={`${lang}-${f.k}`} delay={i * 0.05}>
                  <div className="grid gap-1 border-b border-line py-5 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-6">
                    <dt className="text-[14px] font-semibold text-dim">{f.k}</dt>
                    <dd className="text-[17px] font-semibold">{f.v}</dd>
                  </div>
                </Reveal>
              ))}
              {t.about.languages.length > 0 && (
                <Reveal delay={t.about.facts.length * 0.05}>
                  <div className="grid gap-2 border-b border-line py-5 sm:grid-cols-[150px_minmax(0,1fr)] sm:items-center sm:gap-6">
                    <dt className="text-[14px] font-semibold text-dim">{t.about.languagesLabel}</dt>
                    <dd className="flex flex-wrap gap-2">
                      {t.about.languages.map((l) => (
                        <span key={l} className="inline-flex h-9 items-center rounded-full border border-line bg-white px-3.5 text-[15px] font-semibold">
                          {l}
                        </span>
                      ))}
                    </dd>
                  </div>
                </Reveal>
              )}
            </dl>
          </div>
        </div>
      </div>
    </section>
  )
}
