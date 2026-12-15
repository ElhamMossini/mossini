import { motion, useReducedMotion } from 'motion/react'
import { useI18n } from '../i18n'
import { useContent } from '../content'
import { easeOutExpo } from '../lib/motion'
import { SectionHead } from '../components/SectionHead'

/** Grouped technologies as large, quiet typography rows. */
export function Stack() {
  const { t } = useI18n()
  const { stack } = useContent()
  const reduce = useReducedMotion()
  return (
    <section id="stack" aria-labelledby="stack-title" data-sheet className="relative bg-bg-2 py-28 sm:py-40">
      <div className="container-x">
        <SectionHead label={t.stack.label} title={t.stack.title} id="stack-title" />

        <div className="mt-16 border-t border-line">
          {stack.map((g, gi) => (
            <div key={g.id} className="group grid gap-4 border-b border-line py-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
              <h3 className="pt-1 text-[15px] font-bold text-dim transition-colors duration-300 group-hover:text-blue">{t.stack.groups[g.id] ?? g.id}</h3>
              <ul className="flex flex-wrap items-center gap-x-5 gap-y-1">
                {g.items.map((it, i) => (
                  <motion.li
                    key={it}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: '60%' }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '0px 0px -8% 0px' }}
                    transition={{ duration: 0.8, delay: gi * 0.03 + i * 0.04, ease: easeOutExpo }}
                    className="text-[clamp(24px,3vw,40px)] font-semibold leading-[1.2] tracking-[-0.04em] text-ink/85 transition-colors duration-200 hover:text-blue"
                  >
                    {it}
                  </motion.li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
