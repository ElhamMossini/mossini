import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useBlocker } from 'react-router'
import { CheckCircle2, AlertCircle, X, Loader2 } from 'lucide-react'

/* ---------- toasts ---------- */
type Toast = { id: number; kind: 'ok' | 'error'; text: string }
const ToastCtx = createContext<(kind: Toast['kind'], text: string) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((kind: Toast['kind'], text: string) => {
    const id = Date.now() + Math.random()
    setItems((x) => [...x, { id, kind, text }])
    window.setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), kind === 'error' ? 7000 : 3200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
        {items.map((t) => (
          <div key={t.id} role={t.kind === 'error' ? 'alert' : 'status'} className="pointer-events-auto flex max-w-[480px] items-start gap-2.5 rounded-xl bg-ink px-4 py-3 text-[14px] font-semibold text-white shadow-lg">
            {t.kind === 'ok' ? <CheckCircle2 size={18} className="mt-px shrink-0 text-[#8fa3ff]" /> : <AlertCircle size={18} className="mt-px shrink-0 text-[#ff8a80]" />}
            <span className="flex-1">{t.text}</span>
            <button type="button" aria-label="Kapat" onClick={() => setItems((x) => x.filter((y) => y.id !== t.id))} className="-mr-1 text-white/60 hover:text-white">
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/* ---------- confirm dialog (focus trapped by <dialog>) ---------- */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
  danger = true,
}: {
  open: boolean
  title: string
  body?: ReactNode
  confirmLabel: string
  onConfirm: () => void | Promise<void>
  onClose: () => void
  danger?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(440px,calc(100vw-32px))] rounded-2xl bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/30"
    >
      <div className="p-6">
        <h2 className="text-[19px] font-bold tracking-[-0.02em]">{title}</h2>
        {body && <div className="mt-2 text-[15px] leading-relaxed text-mute">{body}</div>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose} autoFocus>
            Vazgeç
          </button>
          <button
            type="button"
            disabled={busy}
            className={danger ? 'btn-danger' : 'btn-primary'}
            onClick={async () => {
              setBusy(true)
              try {
                await onConfirm()
                onClose()
              } finally {
                setBusy(false)
              }
            }}
          >
            {busy && <Loader2 size={16} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}

/* ---------- layout helpers ---------- */
export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-[-0.035em]">{title}</h1>
        {description && <p className="mt-1 max-w-[620px] text-[15px] text-mute">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

export function Section({ title, description, children, aside }: { title: string; description?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-bold tracking-[-0.02em]">{title}</h2>
          {description && <p className="mt-0.5 text-[14px] text-mute">{description}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  )
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string
  children: (props: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => ReactNode
}) {
  const id = useId()
  const descId = hint || error ? `${id}-d` : undefined
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': descId })}
      {(error || hint) && (
        <p id={descId} className={`mt-1.5 text-[13px] ${error ? 'font-semibold text-danger' : 'text-dim'}`}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

export function LangTag({ lang }: { lang: 'tr' | 'en' }) {
  return <span className="ml-1.5 rounded-md bg-bg-2 px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-dim">{lang}</span>
}

export function Spinner({ label = 'Yükleniyor' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-16 text-mute" role="status">
      <Loader2 size={18} className="animate-spin" /> {label}
    </div>
  )
}

export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Yükleniyor">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-2xl bg-white" />
      ))}
    </div>
  )
}

export function SaveBar({ dirty, saving, onSave, onReset }: { dirty: boolean; saving: boolean; onSave: () => void; onReset?: () => void }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-8 border-t border-line bg-bg-2/90 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
      <div className="flex items-center justify-end gap-3">
        <span className="mr-auto text-[14px] font-semibold text-mute">{dirty ? 'Kaydedilmemiş değişiklikler var' : 'Tüm değişiklikler kaydedildi'}</span>
        {onReset && dirty && (
          <button type="button" className="btn-ghost" onClick={onReset} disabled={saving}>
            Değişiklikleri geri al
          </button>
        )}
        <button type="button" className="btn-primary" onClick={onSave} disabled={!dirty || saving}>
          {saving && <Loader2 size={16} className="animate-spin" />}
          Kaydet
        </button>
      </div>
    </div>
  )
}

/** Warns before leaving a page (in-app or tab close) with unsaved edits. */
export function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)
  return (
    <ConfirmDialog
      open={blocker.state === 'blocked'}
      title="Kaydetmeden çıkılsın mı?"
      body="Bu sayfadaki kaydedilmemiş değişiklikler kaybolacak."
      confirmLabel="Değişiklikleri at ve çık"
      onConfirm={() => blocker.proceed?.()}
      onClose={() => blocker.state === 'blocked' && blocker.reset?.()}
    />
  )
}

/* ---------- chip input for tech tags ---------- */
export function ChipInput({ id, value, onChange, placeholder }: { id?: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const parts = draft.split(',').map((s) => s.trim()).filter(Boolean)
    if (parts.length) onChange([...value, ...parts.filter((p) => !value.includes(p))])
    setDraft('')
  }
  return (
    <div className="field flex min-h-[46px] flex-wrap items-center gap-1.5 !py-1.5">
      {value.map((v, i) => (
        <span key={v} className="inline-flex items-center gap-1 rounded-full bg-bg-2 py-1 pl-3 pr-1 text-[13px] font-semibold">
          {v}
          <button type="button" aria-label={`${v} etiketini kaldır`} className="inline-flex h-5 w-5 items-center justify-center rounded-full text-dim hover:bg-white hover:text-ink" onClick={() => onChange(value.filter((_, j) => j !== i))}>
            <X size={12} />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            add()
          } else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1))
        }}
        onBlur={add}
        placeholder={value.length ? '' : placeholder}
        className="min-w-[120px] flex-1 bg-transparent py-1 text-[14px] outline-none placeholder:text-dim"
      />
    </div>
  )
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
