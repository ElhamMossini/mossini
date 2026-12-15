import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { api, type Json, type Texts } from '../api'
import { LangTag, PageHeader, SaveBar, SkeletonRows, useToast, useUnsavedGuard } from '../components/ui'

type Lang = 'tr' | 'en'
type Path = (string | number)[]

/* Friendly names for the keys in the site's copy. Unknown keys fall back to the raw key. */
const SECTIONS: { key: string; label: string; hint: string }[] = [
  { key: 'hero', label: 'Giriş', hint: 'Sayfanın en üstündeki karşılama alanı.' },
  { key: 'about', label: 'Hakkımda', hint: 'Kısa tanıtım, paragraflar ve öne çıkan bilgiler.' },
  { key: 'experience', label: 'Yolculuğum', hint: 'Zaman çizelgesi: eğitim, girişim, iş deneyimi ve projeler (eskiden yeniye). Dönemi "Devam ediyor" olan iş ve girişim adımları "Şu anda" olarak işaretlenir. Odak alanları son "work" adımının altında görünür.' },
  { key: 'work', label: 'Projeler bölümü', hint: 'Bölüm başlıkları. Projelerin kendisi Projeler sayfasından düzenlenir.' },
  { key: 'stack', label: 'Teknolojiler bölümü', hint: 'Bölüm başlıkları. Gruplar Teknolojiler sayfasından düzenlenir.' },
  { key: 'contact', label: 'İletişim', hint: 'Kapanış bölümü ve alt bilgi.' },
  { key: 'nav', label: 'Menü', hint: 'Üst menü ve erişilebilirlik etiketleri.' },
  { key: 'meta', label: 'SEO', hint: 'Tarayıcı sekmesi başlığı ve arama motoru açıklaması.' },
]

const LABELS: Record<string, string> = {
  title: 'Başlık', description: 'Açıklama', eyebrow: 'Üst satır', titleLines: 'Başlık satırları', accentLine: 'Mavi vurgulu satır (0 = ilk satır)',
  intro: 'Tanıtım ("Selamlama + adın" satırından sonra gelen cümle)', role: 'Rol', location: 'Konum', ctaWork: 'Projeler butonu', ctaContact: 'İletişim butonu', scroll: 'Kaydır yazısı',
  status: 'Durum rozeti', hello: 'Selamlama', label: 'Bölüm etiketi', lead: 'Giriş cümlesi', leadAccent: 'Giriş cümlesi (vurgulu kısım)',
  paragraphs: 'Paragraflar', languagesLabel: 'Diller başlığı', languages: 'Konuştuğum diller', facts: 'Öne çıkan bilgiler', k: 'Başlık', v: 'Değer', company: 'Şirket', period: 'Dönem', summary: 'Özet',
  focus: 'Odak alanları', body: 'Metin', hint: 'İpucu', github: 'GitHub butonu', demo: 'Demo butonu', more: '"Daha fazlası" başlığı',
  moreBody: '"Daha fazlası" metni', titleA: 'Başlık (1. satır)', titleB: 'Başlık (2. satır, mavi)', cta: 'Ana buton', copy: 'Kopyala butonu',
  copied: 'Kopyalandı mesajı', email: 'E-posta etiketi', footer: 'Alt bilgi', top: 'Başa dön', about: 'Hakkımda', experience: 'Deneyim',
  work: 'Projeler', stack: 'Teknolojiler', contact: 'İletişim', menu: 'Menüyü aç etiketi', close: 'Menüyü kapat etiketi',
  switchTo: 'Dil değiştir etiketi', skip: '"İçeriğe geç" bağlantısı',
  current: '"Şu anda" rozeti', types: 'Adım türü etiketleri', education: 'Eğitim', project: 'Proje',
  journey: 'Yolculuk adımları', type: 'Tür (education, work, company veya project)', ongoing: '"Devam ediyor" kelimesi (bu kelimeyi içeren iş/girişim adımları "Şu anda" olarak işaretlenir)', org: 'Kurum / alt başlık', focusTitle: 'Odak alanları başlığı',
  cards: 'Giriş kartları', open: '"Projeyi gör" bağlantısı', examguard: 'ExamGuard AI kartı', taskagent: 'AI Task Agent kartı', bilvera: 'Bilvera kartı',
  live: 'Oturum satırı', alert: 'Uyarı', who: 'Uyarı detayı', ok: 'Durum satırı', ask: 'Kullanıcı mesajı', reply: 'Agent cevabı', tasks: 'Görevler',
  headline: 'Site başlığı', score: 'Skor',
}
const LONG = new Set(['description', 'intro', 'summary', 'body', 'moreBody', 'paragraphs', 'lead', 'leadAccent', 'reply'])
const HIDDEN = new Set(['items', 'groups'])
const ITEM_NAMES: Record<string, string> = { titleLines: 'Satır', paragraphs: 'Paragraf', facts: 'Bilgi', languages: 'Dil', focus: 'Odak alanı', journey: 'Adım', tasks: 'Görev' }

const getAt = (obj: Json, path: Path): Json =>
  path.reduce<Json>((o, k) => (o && typeof o === 'object' ? ((o as Record<string, Json>)[k as string] ?? null) : null), obj)

function setAt(obj: Texts, path: Path, value: Json): Texts {
  const copy = structuredClone(obj)
  let o: Record<string | number, Json> = copy
  path.slice(0, -1).forEach((k) => (o = o[k] as Record<string | number, Json>))
  o[path[path.length - 1]] = value
  return copy
}

function blankLike(v: Json): Json {
  if (typeof v === 'string') return ''
  if (typeof v === 'number') return 0
  if (Array.isArray(v)) return []
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blankLike(x)]))
  return v
}

export function TextsPage() {
  const [saved, setSaved] = useState<Record<Lang, Texts> | null>(null)
  const [data, setData] = useState<Record<Lang, Texts> | null>(null)
  const [tab, setTab] = useState('hero')
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  useEffect(() => {
    Promise.all([api<Texts>('/admin/texts/tr'), api<Texts>('/admin/texts/en')])
      .then(([tr, en]) => { setSaved({ tr, en }); setData({ tr, en }) })
      .catch((e) => toast('error', e.message))
  }, [toast])

  const dirtyTabs = useMemo(() => {
    if (!data || !saved) return new Set<string>()
    return new Set(SECTIONS.filter((s) => (['tr', 'en'] as Lang[]).some((l) => JSON.stringify(data[l][s.key]) !== JSON.stringify(saved[l][s.key]))).map((s) => s.key))
  }, [data, saved])
  const dirty = dirtyTabs.size > 0
  const guard = useUnsavedGuard(dirty)

  if (!data) return <><PageHeader title="Site metinleri" /><SkeletonRows rows={5} /></>

  const update = (lang: Lang, path: Path, value: Json) => setData((d) => d && { ...d, [lang]: setAt(d[lang], path, value) })
  const updateBoth = (path: Path, fn: (arr: Json[], lang: Lang) => Json[]) =>
    setData((d) => d && { tr: setAt(d.tr, path, fn([...((getAt(d.tr, path) as Json[]) ?? [])], 'tr')), en: setAt(d.en, path, fn([...((getAt(d.en, path) as Json[]) ?? [])], 'en')) })

  const save = async () => {
    setSaving(true)
    try {
      const [tr, en] = await Promise.all((['tr', 'en'] as Lang[]).map((l) => api<Texts>(`/admin/texts/${l}`, { method: 'PUT', json: data[l] })))
      setSaved({ tr, en })
      setData({ tr, en })
      toast('ok', 'Metinler kaydedildi.')
    } catch (e) {
      toast('error', (e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const empty = (s: Json) => typeof s === 'string' && !s.trim()

  function leaf(path: Path, label: string, key: string, actions?: ReactNode) {
    const tr = getAt(data!.tr, path)
    const en = getAt(data!.en, path)
    const numeric = typeof tr === 'number'
    const long = LONG.has(key) || (typeof tr === 'string' && tr.length > 70)
    const id = path.join('-')
    return (
      <div key={id} className="grid gap-x-4 gap-y-2 py-3 md:grid-cols-2">
        <div className="flex items-center justify-between md:col-span-2">
          <span className="text-[13px] font-bold text-mute">{label}</span>
          {actions}
        </div>
        {(['tr', 'en'] as Lang[]).map((l) => {
          const v = l === 'tr' ? tr : en
          const props = {
            id: `${id}-${l}`,
            'aria-label': `${label} (${l.toUpperCase()})`,
            className: `field ${l === 'en' && empty(v) && !empty(tr) ? '!border-[#f3c98b]' : ''}`,
          }
          return (
            <div key={l} className="relative">
              <span className="pointer-events-none absolute right-2.5 top-2.5 z-[1]"><LangTag lang={l} /></span>
              {numeric ? (
                <input {...props} type="number" min={0} value={Number(v ?? 0)} onChange={(e) => update(l, path, Number(e.target.value))} />
              ) : long ? (
                <textarea {...props} rows={3} className={`${props.className} min-h-[88px] resize-y pr-12 leading-relaxed`} value={String(v ?? '')} onChange={(e) => update(l, path, e.target.value)} />
              ) : (
                <input {...props} className={`${props.className} pr-12`} value={String(v ?? '')} onChange={(e) => update(l, path, e.target.value)} />
              )}
            </div>
          )
        })}
      </div>
    )
  }

  function listControls(path: Path, i: number, len: number, name: string) {
    const move = (d: number) => updateBoth(path, (a) => { const [x] = a.splice(i, 1); a.splice(i + d, 0, x); return a })
    return (
      <span className="flex items-center gap-0.5">
        <button type="button" className="icon-btn !h-8 !w-8" aria-label={`${name} ${i + 1}: yukarı taşı`} title="Yukarı taşı" disabled={i === 0} onClick={() => move(-1)}><ArrowUp size={15} /></button>
        <button type="button" className="icon-btn !h-8 !w-8" aria-label={`${name} ${i + 1}: aşağı taşı`} title="Aşağı taşı" disabled={i === len - 1} onClick={() => move(1)}><ArrowDown size={15} /></button>
        <button type="button" className="icon-btn !h-8 !w-8 hover:!text-danger" aria-label={`${name} ${i + 1}: sil`} title="Sil" onClick={() => updateBoth(path, (a) => a.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
      </span>
    )
  }

  function node(path: Path, key: string): ReactNode {
    const tr = getAt(data!.tr, path)
    const label = LABELS[key] ?? key
    if (Array.isArray(tr)) {
      const en = (getAt(data!.en, path) as Json[]) ?? []
      const len = Math.max(tr.length, en.length)
      const name = ITEM_NAMES[key] ?? 'Öğe'
      const objectItems = tr[0] && typeof tr[0] === 'object'
      return (
        <fieldset key={path.join('-')} className="py-3">
          <legend className="pt-3 text-[14px] font-extrabold">{label}</legend>
          <div className={objectItems ? 'mt-3 space-y-3' : 'mt-1 divide-y divide-line'}>
            {Array.from({ length: len }, (_, i) =>
              objectItems ? (
                <div key={i} className="rounded-xl border border-line p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-dim">{name} {i + 1}</span>
                    {listControls(path, i, len, name)}
                  </div>
                  <div className="divide-y divide-line">{Object.keys(tr[0] as object).map((k) => leaf([...path, i, k], LABELS[k] ?? k, k))}</div>
                </div>
              ) : (
                leaf([...path, i], `${name} ${i + 1}`, key, listControls(path, i, len, name))
              ),
            )}
          </div>
          <button type="button" className="btn-secondary mt-3 !h-9" onClick={() => updateBoth(path, (a) => [...a, blankLike(tr[0] ?? '')])}>
            <Plus size={16} /> {name} ekle
          </button>
        </fieldset>
      )
    }
    if (tr && typeof tr === 'object') {
      return (
        <div key={path.join('-')} className="divide-y divide-line">
          {Object.keys(tr).filter((k) => !HIDDEN.has(k)).map((k) => node([...path, k], k))}
        </div>
      )
    }
    return leaf(path, label, key)
  }

  const current = SECTIONS.find((s) => s.key === tab)!
  return (
    <>
      {guard}
      <PageHeader title="Site metinleri" description="Her metnin Türkçe ve İngilizce hali yan yana. İngilizce alanı boş kalan metinler turuncu kenarlıkla işaretlenir." />
      <div className="lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-6">
        <div role="tablist" aria-label="Bölümler" className="-mx-4 mb-4 flex gap-1 overflow-x-auto px-4 pb-1 lg:sticky lg:top-6 lg:mx-0 lg:mb-0 lg:flex-col lg:self-start lg:overflow-visible lg:px-0">
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              role="tab"
              type="button"
              aria-selected={tab === s.key}
              onClick={() => setTab(s.key)}
              className={`flex h-10 shrink-0 items-center justify-between gap-2 rounded-xl px-3 text-left text-[14px] font-semibold transition-colors ${tab === s.key ? 'bg-white text-ink shadow-[inset_0_0_0_1px_var(--color-line)]' : 'text-mute hover:text-ink'}`}
            >
              {s.label}
              {dirtyTabs.has(s.key) && <span className="h-1.5 w-1.5 rounded-full bg-blue" aria-label="değişti" />}
            </button>
          ))}
        </div>
        <section role="tabpanel" aria-label={current.label} className="card p-5 sm:p-6">
          <h2 className="text-[17px] font-bold">{current.label}</h2>
          <p className="mb-2 text-[14px] text-mute">{current.hint}</p>
          {node([tab], tab)}
        </section>
      </div>
      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={() => setData(saved)} />
    </>
  )
}
