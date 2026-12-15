import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { easeOutExpo } from '../lib/motion'

/** Fades and lifts its children in once they enter the viewport. */
export function Reveal({ children, delay = 0, y = 28, className, as = 'div' }: { children: ReactNode; delay?: number; y?: number; className?: string; as?: 'div' | 'li' | 'p' | 'span' }) {
  const reduce = useReducedMotion()
  const Tag = motion[as]
  return (
    <Tag
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: reduce ? 0.3 : 1.1, delay, ease: easeOutExpo }}
    >
      {children}
    </Tag>
  )
}

/** Splits text into words that rise out of a mask, staggered. Keyed by text so it replays on language change. */
export function MaskWords({ text, className, delay = 0, stagger = 0.06, animateOnMount = false }: { text: string; className?: string; delay?: number; stagger?: number; animateOnMount?: boolean }) {
  const reduce = useReducedMotion()
  const words = text.split(' ')
  const trigger = animateOnMount ? { animate: 'show' } : { whileInView: 'show', viewport: { once: true, margin: '0px 0px -10% 0px' } }
  return (
    <motion.span key={text} className={className} initial="hide" {...trigger} aria-label={text} role="text">
      {words.map((w, i) => (
        <span key={i} aria-hidden="true" className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom">
          <motion.span
            className="inline-block will-change-transform"
            variants={{
              hide: reduce ? { opacity: 0 } : { y: '110%', rotate: 4 },
              show: reduce ? { opacity: 1 } : { y: '0%', rotate: 0 },
            }}
            transition={{ duration: reduce ? 0.3 : 1.15, delay: delay + i * stagger, ease: easeOutExpo }}
          >
            {w}
            {i < words.length - 1 ? ' ' : ''}
          </motion.span>
        </span>
      ))}
    </motion.span>
  )
}
