import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from './motion'

gsap.registerPlugin(ScrollTrigger)

type ScrollTo = (target: string | number, opts?: { offset?: number }) => void
const SmoothContext = createContext<ScrollTo>(() => {})

/** Lenis smooth scrolling wired into GSAP's ticker so ScrollTrigger stays in sync. */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null)

  useEffect(() => {
    if (prefersReducedMotion()) return
    const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) })
    lenisRef.current = lenis
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  const scrollTo: ScrollTo = (target, opts) => {
    const offset = opts?.offset ?? 0
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset, duration: 1.4 })
      return
    }
    const el = typeof target === 'string' ? document.querySelector(target) : null
    const top = typeof target === 'number' ? target : el ? el.getBoundingClientRect().top + window.scrollY + offset : 0
    window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  return <SmoothContext.Provider value={scrollTo}>{children}</SmoothContext.Provider>
}

export const useScrollTo = () => useContext(SmoothContext)
export { gsap, ScrollTrigger }
