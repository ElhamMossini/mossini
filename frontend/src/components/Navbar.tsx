import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { Menu, X } from 'lucide-react'
import { useI18n } from '../i18n'
import { useScrollTo } from '../lib/smooth'
import { easeOutExpo } from '../lib/motion'
import { LangSwitch } from './LangSwitch'

const SECTIONS = ['about', 'experience', 'work', 'stack', 'contact'] as const

export function Navbar() {
  const { t } = useI18n()
  const scrollTo = useScrollTo()
  const { scrollY } = useScroll()
  const [hidden, setHidden] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<string>('')

  useMotionValueEvent(scrollY, 'change', (v) => {
    const prev = scrollY.getPrevious() ?? 0
    setHidden(v > prev && v > 240 && !open)
    setScrolled(v > 24)
  })

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    SECTIONS.forEach((id) => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = (id: string) => {
    setOpen(false)
    scrollTo(`#${id}`)
  }

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        {t.nav.skip}
      </a>
      <motion.header
        className="fixed inset-x-0 top-0 z-50"
        animate={{ y: hidden ? '-110%' : '0%' }}
        transition={{ duration: 0.6, ease: easeOutExpo }}
      >
        <div
          className={`transition-[background-color,border-color,backdrop-filter] duration-500 border-b ${
            scrolled ? 'bg-bg/85 backdrop-blur-md border-line' : 'bg-transparent border-transparent'
          }`}
        >
          <nav aria-label="Primary" className="container-x flex h-[68px] items-center justify-between gap-6">
            <button type="button" onClick={() => scrollTo(0)} className="text-[20px] font-extrabold tracking-[-0.04em]">
              elham<span className="text-blue">.</span>
            </button>

            <ul className="hidden items-center gap-1 md:flex">
              {SECTIONS.map((id) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    onClick={(e) => {
                      e.preventDefault()
                      go(id)
                    }}
                    aria-current={active === id ? 'true' : undefined}
                    className={`relative px-3.5 py-2 text-[14px] font-semibold transition-colors duration-200 ${active === id ? 'text-ink' : 'text-mute hover:text-ink'}`}
                  >
                    {t.nav[id]}
                    {active === id && <motion.span layoutId="nav-dot" className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-blue" />}
                  </a>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-2">
              <LangSwitch />
              <button
                type="button"
                className="grid h-11 w-11 place-items-center rounded-full border border-line md:hidden"
                aria-label={open ? t.nav.close : t.nav.menu}
                aria-expanded={open}
                aria-controls="mobile-menu"
                onClick={() => setOpen((o) => !o)}
              >
                {open ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </nav>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 z-40 flex flex-col justify-end bg-bg px-6 pb-12 pt-24 md:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          >
            <ul className="flex flex-col gap-1">
              {SECTIONS.map((id, i) => (
                <motion.li
                  key={id}
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.25 + i * 0.06, duration: 0.8, ease: easeOutExpo }}
                >
                  <a
                    href={`#${id}`}
                    onClick={(e) => {
                      e.preventDefault()
                      go(id)
                    }}
                    className="block py-2 text-[40px] font-extrabold leading-[1.1] tracking-[-0.04em]"
                  >
                    {t.nav[id]}
                  </a>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
