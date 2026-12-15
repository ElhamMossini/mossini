import type { ReactNode } from 'react'
import { MaskWords } from './Reveal'

export function SectionHead({ label, title, id, children }: { label: string; title: string; id: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div>
        <p className="flex items-center gap-2.5 text-[14px] font-medium text-dim">
          <span className="h-1.5 w-1.5 rounded-full bg-blue" aria-hidden="true" />
          {label}
        </p>
        <h2 id={id} className="mt-5 max-w-[860px] text-[clamp(34px,4.6vw,60px)] font-semibold leading-[1.04] tracking-[-0.04em]">
          <MaskWords text={title} />
        </h2>
      </div>
      {children}
    </div>
  )
}
