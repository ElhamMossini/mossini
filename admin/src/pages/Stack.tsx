import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Layers, Loader2, Plus, Trash2 } from 'lucide-react'
import { api, type StackGroup } from '../api'
import { ChipInput, ConfirmDialog, Field, PageHeader, SkeletonRows, useToast, useUnsavedGuard } from '../components/ui'

type Draft = Omit<StackGroup, 'id' | 'position'> & { id?: number; key: string }
const toDraft = (g: StackGroup): Draft => ({ ...g, key: String(g.id) })
const strip = ({ key: _k, id: _i, ...rest }: Draft) => rest

export function StackPage() {
  const [saved, setSaved] = useState<Draft[] | null>(null)
  const [items, setItems] = useState<Draft[] | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [del, setDel] = useState<Draft | null>(null)
  const toast = useToast()

  useEffect(() => {
    api<StackGroup[]>('/admin/stack').then((g) => { setSaved(g.map(toDraft)); setItems(g.map(toDraft)) }).catch((e) => toast('error', e.message))
  }, [toast])

  const isDirty = (d: Draft) => !d.id || JSON.stringify(d) !== JSON.stringify(saved?.find((s) => s.key === d.key))
  const guard = useUnsavedGuard(!!items?.some(isDirty))

  if (!items) return <><PageHeader title="Teknolojiler" /><SkeletonRows /></>

  const set = (key: string, patch: Partial<Draft>) => setItems((xs) => xs && xs.map((x) => (x.key === key ? { ...x, ...patch } : x)))

  const saveOne = async (d: Draft) => {
    if (!d.label_tr.trim()) return toast('error', 'Grup adı (TR) boş bırakılamaz.')
    const slug = d.slug || d.label_en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `group-${Date.now()}`
    setBusy(d.key)
    try {
      const g = await api<StackGroup>(d.id ? `/admin/stack/${d.id}` : '/admin/stack', { method: d.id ? 'PUT' : 'POST', json: { ...strip(d), slug } })
      const nd = toDraft(g)
      setItems((xs) => xs && xs.map((x) => (x.key === d.key ? nd : x)))
      setSaved((xs) => [...(xs ?? []).filter((x) => x.key !== nd.key), nd])
      toast('ok', `${g.label_tr} kaydedildi.`)
    } catch (e) {
      toast('error', (e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const move = async (i: number, d: number) => {
    const next = [...items]
    const [x] = next.splice(i, 1)
    next.splice(i + d, 0, x)
    setItems(next)
    const ids = next.filter((g) => g.id).map((g) => g.id!)
    if (ids.length !== next.length) return // unsaved new group: order is saved with it later
    try {
      await api('/admin/stack/reorder', { method: 'POST', json: { ids } })
    } catch (e) {
      toast('error', (e as Error).message)
    }
  }

  return (
    <>
      {guard}
      <PageHeader
        title="Teknolojiler"
        description="Teknolojiler bölümündeki gruplar ve içindeki etiketler. Her grubu ayrı kaydedebilirsin."
        actions={
          <button type="button" className="btn-primary" onClick={() => setItems([...items, { key: `new-${Date.now()}`, slug: '', label_tr: '', label_en: '', items: [] }])}>
            <Plus size={16} /> Grup ekle
          </button>
        }
      />
      {items.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <Layers size={28} className="text-dim" />
          <h2 className="mt-4 text-[18px] font-bold">Henüz teknoloji grubu yok</h2>
          <p className="mt-1 max-w-[360px] text-mute">Örneğin "Programlama dilleri" grubu ekleyip içine Python, TypeScript yazabilirsin.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((g, i) => (
            <li key={g.key} className="card p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="truncate text-[16px] font-bold">{g.label_tr || 'Yeni grup'}</h2>
                <div className="flex items-center">
                  <button type="button" className="icon-btn" title="Yukarı taşı" aria-label={`${g.label_tr}: yukarı taşı`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={17} /></button>
                  <button type="button" className="icon-btn" title="Aşağı taşı" aria-label={`${g.label_tr}: aşağı taşı`} disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown size={17} /></button>
                  <button type="button" className="icon-btn hover:!text-danger" title="Sil" aria-label={`${g.label_tr || 'Yeni grup'}: sil`} onClick={() => (g.id ? setDel(g) : setItems(items.filter((x) => x.key !== g.key)))}><Trash2 size={17} /></button>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Grup adı · TR">{(p) => <input {...p} className="field" value={g.label_tr} onChange={(e) => set(g.key, { label_tr: e.target.value })} />}</Field>
                <Field label="Grup adı · EN">{(p) => <input {...p} className="field" value={g.label_en} onChange={(e) => set(g.key, { label_en: e.target.value })} />}</Field>
                <div className="md:col-span-2">
                  <Field label="Teknolojiler" hint="Yazıp Enter'a bas. Sıralama sitede aynen görünür.">
                    {(p) => <ChipInput id={p.id} value={g.items} onChange={(v) => set(g.key, { items: v })} placeholder="Python, TypeScript" />}
                  </Field>
                </div>
              </div>
              {isDirty(g) && (
                <div className="mt-4 flex justify-end">
                  <button type="button" className="btn-primary" disabled={busy === g.key} onClick={() => saveOne(g)}>
                    {busy === g.key && <Loader2 size={16} className="animate-spin" />}
                    {g.id ? 'Grubu kaydet' : 'Grubu ekle'}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={!!del}
        title={`"${del?.label_tr}" grubu silinsin mi?`}
        body="Grup ve içindeki tüm teknolojiler siteden kaldırılır."
        confirmLabel="Grubu sil"
        onClose={() => setDel(null)}
        onConfirm={async () => {
          if (!del?.id) return
          try {
            await api(`/admin/stack/${del.id}`, { method: 'DELETE' })
            setItems((xs) => xs && xs.filter((x) => x.key !== del.key))
            setSaved((xs) => xs && xs.filter((x) => x.key !== del.key))
            toast('ok', `${del.label_tr} silindi.`)
          } catch (e) {
            toast('error', (e as Error).message)
          }
        }}
      />
    </>
  )
}
