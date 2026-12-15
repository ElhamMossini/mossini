import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowDown, ArrowUp, Eye, EyeOff, FolderKanban, Pencil, Plus, Trash2 } from 'lucide-react'
import { api, type Project } from '../api'
import { ConfirmDialog, PageHeader, SkeletonRows, useToast } from '../components/ui'

export function ProjectsPage() {
  const [items, setItems] = useState<Project[] | null>(null)
  const [del, setDel] = useState<Project | null>(null)
  const toast = useToast()

  useEffect(() => {
    api<Project[]>('/admin/projects').then(setItems).catch((e) => toast('error', e.message))
  }, [toast])

  const move = async (i: number, d: number) => {
    if (!items) return
    const next = [...items]
    const [x] = next.splice(i, 1)
    next.splice(i + d, 0, x)
    setItems(next)
    try {
      setItems(await api<Project[]>('/admin/projects/reorder', { method: 'POST', json: { ids: next.map((p) => p.id) } }))
    } catch (e) {
      toast('error', (e as Error).message)
      setItems(items)
    }
  }

  const toggle = async (p: Project) => {
    try {
      const { id: _id, position: _pos, ...body } = p
      const u = await api<Project>(`/admin/projects/${p.id}`, { method: 'PUT', json: { ...body, visible: !p.visible } })
      setItems((xs) => xs && xs.map((x) => (x.id === u.id ? u : x)))
      toast('ok', u.visible ? `${u.name_tr} artık sitede görünüyor.` : `${u.name_tr} siteden gizlendi.`)
    } catch (e) {
      toast('error', (e as Error).message)
    }
  }

  return (
    <>
      <PageHeader
        title="Projeler"
        description="Sitede bu sırayla gösterilir. Giriş bölümündeki kartlar ilk üç projeyi kullanır."
        actions={<Link to="/projects/new" className="btn-primary"><Plus size={16} /> Proje ekle</Link>}
      />
      {!items ? (
        <SkeletonRows />
      ) : items.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <FolderKanban size={28} className="text-dim" />
          <h2 className="mt-4 text-[18px] font-bold">Henüz proje yok</h2>
          <p className="mt-1 max-w-[360px] text-mute">İlk projeni ekle; adı, açıklaması, kullandığın teknolojiler ve bağlantılarıyla sitede görünsün.</p>
          <Link to="/projects/new" className="btn-primary mt-6"><Plus size={16} /> İlk projeyi ekle</Link>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {items.map((p, i) => (
            <li key={p.id} className={`card flex flex-wrap items-center gap-x-4 gap-y-1 p-3 pr-2 ${p.visible ? '' : 'opacity-60'}`}>
              <div className="h-12 w-16 shrink-0 overflow-hidden rounded-xl sm:h-16 sm:w-24" style={{ background: p.soft }}>
                {p.image_id && <img src={`/api/media/${p.image_id}`} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <Link to={`/projects/${p.id}`} className="block truncate text-[16px] font-bold hover:text-blue">{p.name_tr}</Link>
                <p className="truncate text-[14px] text-mute">{p.kind_tr || 'Tür belirtilmemiş'}</p>
                {!p.visible && <span className="mt-1 inline-block rounded-md bg-bg-2 px-1.5 py-0.5 text-[11px] font-bold text-mute">Gizli</span>}
              </div>
              <div className="-mr-1 flex w-full shrink-0 items-center justify-end border-t border-line pt-1 sm:mr-0 sm:w-auto sm:border-0 sm:pt-0">
                <button type="button" className="icon-btn" title="Yukarı taşı" aria-label={`${p.name_tr}: yukarı taşı`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={17} /></button>
                <button type="button" className="icon-btn" title="Aşağı taşı" aria-label={`${p.name_tr}: aşağı taşı`} disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown size={17} /></button>
                <button type="button" className="icon-btn" title={p.visible ? 'Siteden gizle' : 'Sitede göster'} aria-label={`${p.name_tr}: ${p.visible ? 'siteden gizle' : 'sitede göster'}`} onClick={() => toggle(p)}>{p.visible ? <Eye size={17} /> : <EyeOff size={17} />}</button>
                <Link to={`/projects/${p.id}`} className="icon-btn" title="Düzenle" aria-label={`${p.name_tr}: düzenle`}><Pencil size={17} /></Link>
                <button type="button" className="icon-btn hover:!text-danger" title="Sil" aria-label={`${p.name_tr}: sil`} onClick={() => setDel(p)}><Trash2 size={17} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={!!del}
        title={`"${del?.name_tr}" silinsin mi?`}
        body="Proje siteden ve panelden kalıcı olarak kaldırılır. Sadece geçici olarak saklamak istiyorsan göz simgesiyle gizleyebilirsin."
        confirmLabel="Projeyi sil"
        onClose={() => setDel(null)}
        onConfirm={async () => {
          if (!del) return
          try {
            await api(`/admin/projects/${del.id}`, { method: 'DELETE' })
            setItems((xs) => xs && xs.filter((x) => x.id !== del.id))
            toast('ok', `${del.name_tr} silindi.`)
          } catch (e) {
            toast('error', (e as Error).message)
          }
        }}
      />
    </>
  )
}
