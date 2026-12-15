import { useEffect, useState } from 'react'
import { api, type Site } from '../api'
import { Field, PageHeader, SaveBar, Section, SkeletonRows, useToast, useUnsavedGuard } from '../components/ui'

export function ProfilePage() {
  const [saved, setSaved] = useState<Site | null>(null)
  const [form, setForm] = useState<Site | null>(null)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<keyof Site, string>>>({})
  const toast = useToast()

  useEffect(() => {
    api<Site>('/admin/site').then((s) => { setSaved(s); setForm(s) }).catch((e) => toast('error', e.message))
  }, [toast])

  const dirty = !!form && JSON.stringify(form) !== JSON.stringify(saved)
  const guard = useUnsavedGuard(dirty)
  if (!form) return <><PageHeader title="Profil ve bağlantılar" /><SkeletonRows rows={3} /></>

  const set = (k: keyof Site, v: string) => {
    setForm({ ...form, [k]: v })
    if (errors[k]) setErrors({ ...errors, [k]: undefined })
  }
  const check = (k: keyof Site) => {
    const v = (form[k] ?? '').trim()
    let msg: string | undefined
    if ((k === 'name' || k === 'shortName') && !v) msg = 'Bu alan boş bırakılamaz.'
    if (k === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) msg = 'Geçerli bir e-posta adresi yaz, örneğin ad@alanadi.com.'
    if ((k === 'github' || k === 'linkedin') && v && !/^https?:\/\//.test(v)) msg = 'Bağlantı https:// ile başlamalı.'
    setErrors((e) => ({ ...e, [k]: msg }))
    return !msg
  }

  const save = async () => {
    const ok = (['name', 'shortName', 'email', 'github', 'linkedin'] as const).map(check).every(Boolean)
    if (!ok) return
    setSaving(true)
    try {
      const s = await api<Site>('/admin/site', { method: 'PUT', json: form })
      setSaved(s)
      setForm(s)
      toast('ok', 'Profil kaydedildi.')
    } catch (e) {
      toast('error', (e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const input = (k: keyof Site, props: Record<string, unknown> = {}) => (p: object) => (
    <input {...p} {...props} className="field" value={form[k] ?? ''} onChange={(e) => set(k, e.target.value)} onBlur={() => check(k)} />
  )

  return (
    <>
      {guard}
      <PageHeader title="Profil ve bağlantılar" description="Adın, e-posta adresin ve sosyal bağlantıların sitenin birçok yerinde kullanılır." />
      <div className="space-y-6">
        <Section title="Kimlik">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tam ad" hint="Sayfa altında ve başlıkta görünür." error={errors.name}>{input('name', { autoComplete: 'name' })}</Field>
            <Field label="Kısa ad" hint="Menüde ve logoda kullanılır." error={errors.shortName}>{input('shortName')}</Field>
          </div>
        </Section>
        <Section title="İletişim ve sosyal">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="E-posta" hint="İletişim bölümündeki adres." error={errors.email}>{input('email', { type: 'email', autoComplete: 'email', placeholder: 'ad@alanadi.com' })}</Field>
            <div className="hidden sm:block" />
            <Field label="GitHub" error={errors.github}>{input('github', { type: 'url', placeholder: 'https://github.com/kullanici' })}</Field>
            <Field label="LinkedIn" error={errors.linkedin}>{input('linkedin', { type: 'url', placeholder: 'https://www.linkedin.com/in/kullanici' })}</Field>
          </div>
        </Section>
      </div>
      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={() => { setForm(saved); setErrors({}) }} />
    </>
  )
}
