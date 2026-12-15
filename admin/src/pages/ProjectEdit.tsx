import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { api, type Media, type Project, type ProjectInput } from '../api'
import { ChipInput, Field, PageHeader, SaveBar, Section, SkeletonRows, useToast, useUnsavedGuard } from '../components/ui'

const BACKGROUNDS = [
  { label: 'Mavi', value: 'linear-gradient(140deg,#dfe5ff 0%,#b9c6ff 100%)' },
  { label: 'Şeftali', value: 'linear-gradient(140deg,#ffe9da 0%,#ffc9a8 100%)' },
  { label: 'Adaçayı', value: 'linear-gradient(140deg,#e6f0e2 0%,#bfd9b8 100%)' },
  { label: 'Lavanta', value: 'linear-gradient(140deg,#ece4ff 0%,#cdbdff 100%)' },
  { label: 'Kum', value: 'linear-gradient(140deg,#f6f0e4 0%,#e5d6b8 100%)' },
  { label: 'Gri', value: 'linear-gradient(140deg,#f2f2f0 0%,#dcdcd8 100%)' },
]

const EMPTY: ProjectInput = {
  slug: '', visible: true, name_tr: '', name_en: '', kind_tr: '', kind_en: '', description_tr: '', description_en: '',
  stack: [], github: '', demo: '', image_id: null, tint: '#3a5bff', soft: BACKGROUNDS[0].value,
}

const slugify = (s: string) =>
  s.toLowerCase().replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 63)

type Errors = Partial<Record<keyof ProjectInput, string>>

export function ProjectEditPage() {
  const { id } = useParams()
  const isNew = id === 'new'
  const nav = useNavigate()
  const toast = useToast()
  const [saved, setSaved] = useState<ProjectInput | null>(isNew ? EMPTY : null)
  const [form, setForm] = useState<ProjectInput | null>(isNew ? EMPTY : null)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isNew) return
    api<Project[]>('/admin/projects')
      .then((all) => {
        const p = all.find((x) => String(x.id) === id)
        if (!p) { toast('error', 'Proje bulunamadı.'); nav('/projects', { replace: true }); return }
        const { id: _i, position: _p, ...rest } = p
        const v = { ...rest, github: rest.github ?? '', demo: rest.demo ?? '' }
        setSaved(v)
        setForm(v)
      })
      .catch((e) => toast('error', e.message))
  }, [id, isNew, nav, toast])

  const dirty = !!form && JSON.stringify(form) !== JSON.stringify(saved)
  const guard = useUnsavedGuard(dirty && !saving)
  if (!form) return <SkeletonRows rows={5} />

  const set = <K extends keyof ProjectInput>(k: K, v: ProjectInput[K]) => {
    setForm((f) => {
      if (!f) return f
      const next = { ...f, [k]: v }
      if (k === 'name_tr' && !slugTouched) next.slug = slugify(String(v))
      return next
    })
    if (k === 'slug') setSlugTouched(true)
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const validate = (k: keyof ProjectInput, f = form): string | undefined => {
    const v = String(f[k] ?? '').trim()
    if (k === 'name_tr' && !v) return 'Proje adı boş bırakılamaz.'
    if (k === 'slug' && !/^[a-z0-9][a-z0-9-]*$/.test(v)) return 'Yalnızca küçük harf, rakam ve tire kullan; örneğin examguard-ai.'
    if ((k === 'github' || k === 'demo') && v && !/^https?:\/\//.test(v)) return 'Bağlantı https:// ile başlamalı.'
    return undefined
  }
  const blur = (k: keyof ProjectInput) => setErrors((e) => ({ ...e, [k]: validate(k) }))

  const upload = async (file: File) => {
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const m = await api<Media>('/admin/media', { method: 'POST', body: fd })
      set('image_id', m.id)
    } catch (e) {
      toast('error', (e as Error).message)
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const save = async () => {
    const errs: Errors = {}
    ;(['name_tr', 'slug', 'github', 'demo'] as const).forEach((k) => (errs[k] = validate(k)))
    setErrors(errs)
    if (Object.values(errs).some(Boolean)) {
      toast('error', 'Kaydetmeden önce işaretli alanları düzelt.')
      return
    }
    setSaving(true)
    try {
      const body = { ...form, github: form.github || null, demo: form.demo || null }
      const p = await api<Project>(isNew ? '/admin/projects' : `/admin/projects/${id}`, { method: isNew ? 'POST' : 'PUT', json: body })
      const { id: pid, position: _p, ...rest } = p
      const v = { ...rest, github: rest.github ?? '', demo: rest.demo ?? '' }
      setSaved(v)
      setForm(v)
      toast('ok', isNew ? 'Proje eklendi.' : 'Proje kaydedildi.')
      if (isNew) nav(`/projects/${pid}`, { replace: true })
    } catch (e) {
      toast('error', (e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const text = (k: keyof ProjectInput, label: string, opts: { area?: boolean; hint?: string; placeholder?: string; lang?: 'tr' | 'en' } = {}) => (
    <Field label={label} hint={opts.hint} error={errors[k]}>
      {(p) =>
        opts.area ? (
          <textarea {...p} rows={5} className="field resize-y leading-relaxed" value={String(form[k] ?? '')} onChange={(e) => set(k, e.target.value as never)} onBlur={() => blur(k)} />
        ) : (
          <input {...p} className="field" placeholder={opts.placeholder} value={String(form[k] ?? '')} onChange={(e) => set(k, e.target.value as never)} onBlur={() => blur(k)} />
        )
      }
    </Field>
  )
  const pair = (base: 'name' | 'kind' | 'description', label: string, area = false) => (
    <div className="grid gap-4 md:grid-cols-2">
      {(['tr', 'en'] as const).map((l) => (
        <div key={l}>{text(`${base}_${l}` as keyof ProjectInput, `${label} · ${l.toUpperCase()}`, { area, hint: l === 'en' ? 'Boş bırakırsan Türkçesi gösterilir.' : undefined })}</div>
      ))}
    </div>
  )

  return (
    <>
      {guard}
      <Link to="/projects" className="mb-4 inline-flex items-center gap-1.5 text-[14px] font-bold text-mute hover:text-ink"><ArrowLeft size={16} /> Projeler</Link>
      <PageHeader title={isNew ? 'Yeni proje' : form.name_tr || 'Projeyi düzenle'} />
      <div className="space-y-6">
        <Section title="Proje bilgileri" description="Ziyaretçinin seçtiği dile göre TR veya EN metin gösterilir.">
          <div className="space-y-4">
            {pair('name', 'Ad')}
            {pair('kind', 'Kısa tür', false)}
            {pair('description', 'Açıklama', true)}
          </div>
        </Section>

        <Section title="Teknolojiler ve bağlantılar">
          <div className="space-y-4">
            <Field label="Kullanılan teknolojiler" hint="Yazıp Enter'a bas. Virgülle birden fazla ekleyebilirsin.">
              {(p) => <ChipInput id={p.id} value={form.stack} onChange={(v) => set('stack', v)} placeholder="Python, FastAPI, React" />}
            </Field>
            <div className="grid gap-4 md:grid-cols-2">
              {text('github', 'GitHub bağlantısı', { placeholder: 'https://github.com/kullanici/proje' })}
              {text('demo', 'Canlı demo bağlantısı', { placeholder: 'https://...', hint: 'Boş bırakırsan "Canlı demo" butonu gösterilmez.' })}
            </div>
          </div>
        </Section>

        <Section title="Görünüm" description="Görsel yüklersen projenin çizimli önizlemesinin yerine ekran görüntün gösterilir.">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <span className="label">Önizleme</span>
              <div className="relative aspect-[16/11] overflow-hidden rounded-2xl" style={{ background: form.soft }}>
                {form.image_id ? (
                  <img src={`/api/media/${form.image_id}`} alt="Proje görseli" className="absolute inset-[9%] h-[82%] w-[82%] rounded-md object-cover shadow-[0_30px_70px_-30px_rgba(20,30,80,0.35)]" />
                ) : (
                  <p className="absolute inset-0 grid place-items-center px-8 text-center text-[14px] font-semibold text-ink/50">
                    {['examguard', 'taskagent'].includes(form.slug) ? 'Sitedeki çizimli önizleme kullanılıyor' : 'Görsel yok: yalnızca arka plan rengi gösterilir'}
                  </p>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" id="img-upload" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
                <label htmlFor="img-upload" className="btn-secondary">
                  {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
                  {form.image_id ? 'Görseli değiştir' : 'Görsel yükle'}
                </label>
                {form.image_id && (
                  <button type="button" className="btn-ghost" onClick={() => set('image_id', null)}><Trash2 size={16} /> Görseli kaldır</button>
                )}
              </div>
              <p className="mt-2 text-[13px] text-dim">PNG, JPEG, WEBP veya GIF; en fazla 5 MB. En iyi sonuç için 1600×1100 civarı.</p>
            </div>
            <div className="space-y-5">
              <fieldset>
                <legend className="label">Arka plan</legend>
                <div className="grid grid-cols-3 gap-2">
                  {BACKGROUNDS.map((b) => (
                    <button key={b.value} type="button" aria-pressed={form.soft === b.value} onClick={() => set('soft', b.value)} className={`flex h-14 items-end rounded-xl p-2 text-[12px] font-bold text-ink/70 ring-offset-2 transition ${form.soft === b.value ? 'ring-2 ring-ink' : 'hover:ring-2 hover:ring-line'}`} style={{ background: b.value }}>
                      {b.label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <Field label="Vurgu rengi" hint="Çizimli önizlemelerde kullanılan renk.">
                {(p) => (
                  <div className="flex items-center gap-2">
                    <input type="color" aria-label="Renk seç" value={/^#[0-9a-f]{6}$/i.test(form.tint) ? form.tint : '#3a5bff'} onChange={(e) => set('tint', e.target.value)} className="h-[46px] w-14 shrink-0 cursor-pointer rounded-xl border border-line bg-white p-1" />
                    <input {...p} className="field font-mono" value={form.tint} onChange={(e) => set('tint', e.target.value)} />
                  </div>
                )}
              </Field>
            </div>
          </div>
        </Section>

        <Section title="Yayın">
          <div className="grid gap-4 md:grid-cols-2">
            {text('slug', 'Kısa ad (adres kimliği)', { hint: 'Sitede bölüm kimliği olarak kullanılır; addan otomatik oluşur.' })}
            <div>
              <span className="label">Durum</span>
              <label className="flex h-[46px] cursor-pointer items-center gap-3 rounded-xl border border-line bg-white px-3.5">
                <input type="checkbox" className="h-4 w-4 accent-[#3a5bff]" checked={form.visible} onChange={(e) => set('visible', e.target.checked)} />
                <span className="text-[15px] font-semibold">Sitede göster</span>
              </label>
            </div>
          </div>
        </Section>
      </div>
      <SaveBar dirty={dirty || isNew} saving={saving} onSave={save} onReset={isNew ? undefined : () => { setForm(saved); setErrors({}) }} />
    </>
  )
}
