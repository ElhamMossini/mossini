import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react'
import { isFinePointer, prefersReducedMotion } from '../lib/motion'

/** A small label that follows the pointer, shown only over project previews (data-cursor="view"). */
export function Cursor() {
  const [label, setLabel] = useState<string | null>(null)
  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const sx = useSpring(x, { stiffness: 500, damping: 40 })
  const sy = useSpring(y, { stiffness: 500, damping: 40 })

  useEffect(() => {
    if (!isFinePointer() || prefersReducedMotion()) return
    document.documentElement.classList.add('has-custom-cursor')
    const move = (e: PointerEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
      const el = (e.target as Element | null)?.closest?.('[data-cursor="view"]') as HTMLElement | null
      setLabel(el ? el.dataset.cursorLabel ?? '' : null)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.classList.remove('has-custom-cursor')
    }
  }, [x, y])

  return (
    <motion.div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[100]" style={{ x: sx, y: sy }}>
      <AnimatePresence>
        {label !== null && (
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.18 }}
            className="block -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-blue px-3.5 py-2 text-[13px] font-bold text-white"
          >
            {label} ↗
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
