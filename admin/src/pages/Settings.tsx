import { useRef, useState, type FormEvent } from 'react'
import { Download, Loader2, Upload } from 'lucide-react'
import { api, type Json } from '../api'
import { ConfirmDialog, Field, PageHeader, Section, useToast } from '../components/ui'

export function SettingsPage() {
  const toast = useToast()
  const [cur, setCur] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [err, setErr] = useState<{ next?: string; again?: string }>({})
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<Json | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const changePw = async (e: FormEvent) => {
    e.preventDefault()
    const errs = {
      next: next.length < 10 ? 'Yeni şifre en az 10 karakter olmalı.' : undefined,
      again: next !== again ? 'İki şifre aynı değil.' : undefined,
    }
    setErr(errs)
    if (errs.next || errs.again) return
    setBusy(true)
    try {
      await api('/auth/password', { method: 'POST', json: { current_password: cur, new_password: next } })
      setCur(''); setNext(''); setAgain('')
      toast('ok', 'Şifre değişti. Diğer cihazlardaki oturumlar kapatıldı.')
    } catch (e) {
      toast('error', (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const exportBackup = async () => {
    try {
      const doc = await api('/admin/export')
      const url = URL.createObjectURL(new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }))
      const a = Object.assign(document.createElement('a'), { href: url, download: `portfolio-yedek-${new Date().toISOString().slice(0, 10)}.json` })
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      toast('error', (e as Error).message)
    }
  }

  const pickFile = async (f: File) => {
    try {
      setPending(JSON.parse(await f.text()))
    } catch {
      toast('error', 'Bu dosya okunamadı. Panelden indirdiğin .json yedeğini seç.')
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <>
      <PageHeader title="Ayarlar" />
      <div className="space-y-6">
        <Section title="Şifre değiştir">
          <form onSubmit={changePw} className="grid max-w-[520px] gap-4" noValidate>
            <Field label="Mevcut şifre">{(p) => <input {...p} type="password" autoComplete="current-password" className="field" value={cur} onChange={(e) => setCur(e.target.value)} />}</Field>
            <Field label="Yeni şifre" hint="En az 10 karakter." error={err.next}>{(p) => <input {...p} type="password" autoComplete="new-password" className="field" value={next} onChange={(e) => { setNext(e.target.value); setErr({}) }} />}</Field>
            <Field label="Yeni şifre (tekrar)" error={err.again}>{(p) => <input {...p} type="password" autoComplete="new-password" className="field" value={again} onChange={(e) => { setAgain(e.target.value); setErr({}) }} />}</Field>
            <div>
              <button type="submit" className="btn-primary" disabled={busy || !cur || !next}>
                {busy && <Loader2 size={16} className="animate-spin" />} Şifreyi değiştir
              </button>
            </div>
          </form>
        </Section>

        <Section title="Yedekleme" description="Tüm site içeriğini (profil, metinler, projeler, teknolojiler) tek bir dosya olarak indir ya da geri yükle. Görseller ve mesajlar yedeğe dahil değildir.">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={exportBackup}><Download size={16} /> Yedeği indir</button>
            <input ref={fileRef} id="import-file" type="file" accept="application/json,.json" className="sr-only" onChange={(e) => e.target.files?.[0] && pickFile(e.target.files[0])} />
            <label htmlFor="import-file" className="btn-secondary"><Upload size={16} /> Yedekten geri yükle</label>
          </div>
        </Section>
      </div>
      <ConfirmDialog
        open={pending !== null}
        title="İçerik yedekten geri yüklensin mi?"
        body="Şu anki profil, metinler, projeler ve teknolojiler bu dosyadakilerle değiştirilir. Önce mevcut hâlin yedeğini indirmeni öneririm."
        confirmLabel="Yedeği geri yükle"
        onClose={() => setPending(null)}
        onConfirm={async () => {
          try {
            await api('/admin/import', { method: 'POST', json: pending })
            toast('ok', 'Yedek geri yüklendi.')
          } catch (e) {
            toast('error', (e as Error).message)
          }
        }}
      />
    </>
  )
}
