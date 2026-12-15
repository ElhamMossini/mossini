import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Inbox, Mail, MailOpen, Reply, Trash2 } from 'lucide-react'
import { api, type Message } from '../api'
import { ConfirmDialog, PageHeader, SkeletonRows, formatDate, useToast } from '../components/ui'

export function MessagesPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const [items, setItems] = useState<Message[] | null>(null)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [del, setDel] = useState<Message | null>(null)

  useEffect(() => {
    api<Message[]>('/admin/messages').then(setItems).catch((e) => toast('error', e.message))
  }, [toast])

  const selected = items?.find((m) => String(m.id) === id) ?? null

  const setRead = async (m: Message, is_read: boolean) => {
    try {
      const u = await api<Message>(`/admin/messages/${m.id}`, { method: 'PATCH', json: { is_read } })
      setItems((xs) => xs && xs.map((x) => (x.id === u.id ? u : x)))
    } catch (e) {
      toast('error', (e as Error).message)
    }
  }

  useEffect(() => {
    if (selected && !selected.is_read) setRead(selected, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id])

  const list = items?.filter((m) => filter === 'all' || !m.is_read) ?? []

  return (
    <>
      <PageHeader title="Mesajlar" description="Sitedeki iletişim formundan gelen mesajlar." />
      {!items ? (
        <SkeletonRows />
      ) : items.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <Inbox size={28} className="text-dim" />
          <h2 className="mt-4 text-[18px] font-bold">Gelen kutun boş</h2>
          <p className="mt-1 max-w-[380px] text-mute">Biri sitedeki form üzerinden yazdığında mesaj burada görünecek.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
          <div className={selected ? 'hidden lg:block' : ''}>
            <div role="radiogroup" aria-label="Filtre" className="mb-3 inline-flex rounded-xl bg-white p-1 shadow-[inset_0_0_0_1px_var(--color-line)]">
              {(['all', 'unread'] as const).map((f) => (
                <button key={f} role="radio" type="button" aria-checked={filter === f} onClick={() => setFilter(f)} className={`h-8 rounded-lg px-3 text-[13px] font-bold ${filter === f ? 'bg-ink text-white' : 'text-mute hover:text-ink'}`}>
                  {f === 'all' ? `Tümü (${items.length})` : `Okunmamış (${items.filter((m) => !m.is_read).length})`}
                </button>
              ))}
            </div>
            {list.length === 0 ? (
              <p className="card px-4 py-8 text-center text-[14px] text-mute">Okunmamış mesaj yok.</p>
            ) : (
              <ul className="card divide-y divide-line overflow-hidden">
                {list.map((m) => (
                  <li key={m.id}>
                    <Link to={`/messages/${m.id}`} aria-current={selected?.id === m.id ? 'true' : undefined} className={`flex gap-3 px-4 py-3.5 transition-colors ${selected?.id === m.id ? 'bg-blue-soft' : 'hover:bg-bg-2'}`}>
                      <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${m.is_read ? '' : 'bg-blue'}`} />
                      <span className="min-w-0 flex-1">
                        <span className="flex justify-between gap-2">
                          <span className={`truncate ${m.is_read ? 'font-semibold' : 'font-extrabold'}`}>{m.name}</span>
                          <span className="shrink-0 text-[12px] font-semibold text-dim">{formatDate(m.created_at)}</span>
                        </span>
                        <span className="line-clamp-2 text-[14px] text-mute">{m.subject ? `${m.subject} · ` : ''}{m.body}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className={selected ? '' : 'hidden lg:block'}>
            {selected ? (
              <article className="card p-5 sm:p-6">
                <Link to="/messages" className="mb-4 inline-flex items-center gap-1.5 text-[14px] font-bold text-mute hover:text-ink lg:hidden"><ArrowLeft size={16} /> Mesajlar</Link>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-[20px] font-bold tracking-[-0.02em]">{selected.subject || `${selected.name} yazdı`}</h2>
                    <p className="mt-1 text-[14px] text-mute">
                      <span className="font-semibold text-ink">{selected.name}</span> · <a href={`mailto:${selected.email}`} className="hover:text-blue">{selected.email}</a>
                    </p>
                    <p className="mt-0.5 text-[13px] text-dim">{formatDate(selected.created_at)} · {selected.lang === 'en' ? 'İngilizce sayfadan' : 'Türkçe sayfadan'}</p>
                  </div>
                  <div className="flex">
                    <button type="button" className="icon-btn" title={selected.is_read ? 'Okunmadı olarak işaretle' : 'Okundu olarak işaretle'} aria-label={selected.is_read ? 'Okunmadı olarak işaretle' : 'Okundu olarak işaretle'} onClick={() => setRead(selected, !selected.is_read)}>
                      {selected.is_read ? <Mail size={17} /> : <MailOpen size={17} />}
                    </button>
                    <button type="button" className="icon-btn hover:!text-danger" title="Sil" aria-label="Mesajı sil" onClick={() => setDel(selected)}><Trash2 size={17} /></button>
                  </div>
                </div>
                <p className="mt-6 whitespace-pre-wrap text-[15px] leading-[1.75]">{selected.body}</p>
                <a href={`mailto:${selected.email}?subject=${encodeURIComponent('Re: ' + (selected.subject || 'Portfolyo mesajın'))}`} className="btn-primary mt-8">
                  <Reply size={16} /> E-postayla yanıtla
                </a>
              </article>
            ) : (
              <div className="card grid h-full min-h-[240px] place-items-center text-[14px] text-mute">Okumak için soldan bir mesaj seç.</div>
            )}
          </div>
        </div>
      )}
      <ConfirmDialog
        open={!!del}
        title="Mesaj silinsin mi?"
        body={del ? `${del.name} kişisinden gelen mesaj kalıcı olarak silinir.` : undefined}
        confirmLabel="Mesajı sil"
        onClose={() => setDel(null)}
        onConfirm={async () => {
          if (!del) return
          try {
            await api(`/admin/messages/${del.id}`, { method: 'DELETE' })
            setItems((xs) => xs && xs.filter((x) => x.id !== del.id))
            nav('/messages', { replace: true })
            toast('ok', 'Mesaj silindi.')
          } catch (e) {
            toast('error', (e as Error).message)
          }
        }}
      />
    </>
  )
}
