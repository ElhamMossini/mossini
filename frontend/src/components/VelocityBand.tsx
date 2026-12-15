import { useRef } from 'react'
import { motion, useAnimationFrame, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'motion/react'

const wrap = (min: number, max: number, v: number) => {
  const r = max - min
  return ((((v - min) % r) + r) % r) + min
}

/** A large, quiet line of words that drifts on its own and speeds up with the scroll. */
export function VelocityBand({ words, speed = 2 }: { words: string[]; speed?: number }) {
  const reduce = useReducedMotion()
  const base = useMotionValue(0)
  const { scrollY } = useScroll()
  const vel = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 300 })
  const factor = useTransform(vel, [-1500, 0, 1500], [-4, 0, 4], { clamp: false })
  const x = useTransform(base, (v) => `${wrap(-50, 0, v)}%`)
  const dir = useRef(1)

  useAnimationFrame((_, delta) => {
    if (reduce) return
    let move = dir.current * speed * (delta / 1000)
    const f = factor.get()
    if (f < 0) dir.current = -1
    else if (f > 0) dir.current = 1
    move += dir.current * move * Math.abs(f)
    base.set(base.get() - move)
  })

  const line = [...words, ...words]
  return (
    <div aria-hidden="true" className="overflow-hidden py-10 sm:py-14">
      <motion.div className="flex w-max whitespace-nowrap" style={{ x }}>
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0 items-center">
            {line.map((w, i) => (
              <span key={i} className="flex items-center text-[clamp(56px,10vw,160px)] font-semibold leading-none tracking-[-0.06em]">
                <span className={i % 2 ? 'text-transparent [-webkit-text-stroke:1.5px_#d6d6da]' : 'text-ink'}>{w}</span>
                <span className="mx-[0.35em] inline-block h-[0.18em] w-[0.18em] rounded-full bg-blue" />
              </span>
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  )
}
