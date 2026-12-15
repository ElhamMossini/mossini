import { useState } from 'react'
import { ArrowUp, ArrowUpRight, Check, Copy } from 'lucide-react'
import { useI18n } from '../i18n'
import { useContent } from '../content'
import { useScrollTo } from '../lib/smooth'
import { MaskWords, Reveal } from '../components/Reveal'
import { GithubIcon, LinkedinIcon } from '../components/BrandIcons'

export function Contact() {
  const { t, lang } = useI18n()
  const { site } = useContent()
  const scrollTo = useScrollTo()
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.email)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard unavailable; the address stays visible */
    }
  }

  const socials = [
    { label: 'GitHub', href: site.github, icon: <GithubIcon width={17} height={17} /> },
    { label: 'LinkedIn', href: site.linkedin, icon: <LinkedinIcon width={17} height={17} /> },
  ].filter((s): s is typeof s & { href: string } => !!s.href)

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative isolate overflow-hidden">
      {/* Slow, soft colour behind the closing words */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-[10%] top-[5%] h-[50vmax] w-[50vmax] rounded-full opacity-70 blur-3xl" style={{ background: 'radial-gradient(circle, #dfe5ff, transparent 65%)', animation: 'drift 20s ease-in-out infinite' }} />
        <div className="absolute -left-[15%] bottom-[-20%] h-[40vmax] w-[40vmax] rounded-full opacity-60 blur-3xl" style={{ background: 'radial-gradient(circle, #ffe9da, transparent 65%)', animation: 'drift 26s ease-in-out infinite reverse' }} />
      </div>

      <div className="container-x pb-8 pt-28 sm:pt-40">
        <p className="flex items-center gap-2.5 text-[14px] font-medium text-dim">
          <span className="h-1.5 w-1.5 rounded-full bg-blue" aria-hidden="true" />
          {t.contact.label}
        </p>
        <h2 id="contact-title" key={lang} className="mt-6 max-w-[1100px] text-[clamp(44px,7.6vw,116px)] font-semibold leading-[0.98] tracking-[-0.055em]">
          <span className="block"><MaskWords text={t.contact.titleA} /></span>
          <span className="block text-blue"><MaskWords text={t.contact.titleB} delay={0.15} /></span>
        </h2>

        <div className="mt-16 grid gap-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <Reveal>
            <p className="max-w-[500px] text-[18px] leading-[1.75] text-mute sm:text-[20px]">{t.contact.body}</p>
            <div className="mt-10">
              <p className="text-[14px] font-semibold text-dim">{t.contact.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <a href={`mailto:${site.email}`} className="break-all border-b-2 border-ink/15 pb-1 text-[clamp(24px,3vw,38px)] font-semibold tracking-[-0.03em] transition-colors duration-200 hover:border-blue hover:text-blue">
                  {site.email}
                </a>
                <button type="button" onClick={copy} aria-live="polite" className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-3.5 text-[13px] font-bold text-mute transition-colors hover:border-ink hover:text-ink">
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? t.contact.copied : t.contact.copy}
                </button>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="flex flex-wrap gap-2 lg:justify-end">
            <a href={`mailto:${site.email}`} className="group inline-flex h-13 items-center gap-2.5 rounded-xl bg-ink px-6 text-[15px] font-bold text-white transition-colors duration-200 hover:bg-blue">
              {t.contact.cta}
              <ArrowUpRight size={17} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
            {socials.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="inline-flex h-13 items-center gap-2 rounded-xl border border-line bg-white px-5 text-[15px] font-bold transition-colors duration-200 hover:border-ink">
                {s.icon}
                {s.label}
              </a>
            ))}
          </Reveal>
        </div>

        <footer className="mt-28 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5 text-[14px] font-semibold text-dim">
          <span>© {new Date().getFullYear()} {site.name}. {t.contact.footer}</span>
          <button type="button" onClick={() => scrollTo(0)} className="inline-flex h-11 items-center gap-2 hover:text-ink">
            {t.contact.top} <ArrowUp size={14} />
          </button>
        </footer>
      </div>
    </section>
  )
}
