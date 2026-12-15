import { useEffect } from 'react'
import { gsap, ScrollTrigger } from '../lib/smooth'
import { useI18n } from '../i18n'

/** Sections marked data-sheet open from a rounded, inset card to full width as they arrive. */
export function SoftTransitions() {
  const { lang } = useI18n()
  useEffect(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.utils.toArray<HTMLElement>('[data-sheet]').forEach((el) => {
        gsap.fromTo(
          el,
          { clipPath: 'inset(0% 4% 0% 4% round 48px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 25%', scrub: true } },
        )
      })
    })
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 300)
    return () => {
      window.clearTimeout(id)
      mm.revert()
    }
  }, [lang])
  return null
}
