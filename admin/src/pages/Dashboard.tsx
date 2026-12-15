import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, FolderKanban, Inbox, Layers, Type, UserRound } from 'lucide-react'
import { api, type Stats } from '../api'
import { PageHeader, SkeletonRows, formatDate, useToast } from '../components/ui'

export function Dashboard() {
  const [s, setS] = useState<Stats | null>(null)
  const toast = useToast()
  useEffect(() => {
    api<Stats>('/admin/stats').then(setS).catch((e) => toast('error', e.message))
  }, [toast])

  const tiles = s && [
    { to: '/projects', label: 'Projeler', value: `${s.visible_projects}`, sub: s.projects !== s.visible_projects ? `${s.projects - s.visible_projects} gizli` : 'hepsi yayında', icon: FolderKanban },
    { to: '/stack', label: 'Teknoloji grubu', value: `${s.stack_groups}`, sub: 'sitede listeleniyor', icon: Layers },
    { to: '/messages', label: 'Okunmamış mesaj', value: `${s.unread}`, sub: `toplam ${s.messages} mesaj`, icon: Inbox },
  ]

  return (
    <>
      <PageHeader title="Genel bakış" description="Sitedeki her şeyi buradan düzenleyebilirsin. Kaydettiğin değişiklikler bir dakika içinde sitede görünür." />
      {!s ? (
        <SkeletonRows rows={3} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            {tiles!.map(({ to, label, value, sub, icon: Icon }) => (
              <Link key={to} to={to} className="card group p-5 transition-colors hover:border-ink">
                <div className="flex items-center justify-between text-mute">
                  <span className="text-[14px] font-bold">{label}</span>
                  <Icon size={18} />
                </div>
                <p className="mt-4 text-[36px] font-extrabold leading-none tracking-[-0.04em]">{value}</p>
                <p className="mt-2 text-[13px] font-semibold text-dim">{sub}</p>
              </Link>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <section className="card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-[17px] font-bold">Son mesajlar</h2>
                <Link to="/messages" className="text-[14px] font-bold text-blue hover:underline">Tümünü gör</Link>
              </div>
              {s.latest_messages.length === 0 ? (
                <p className="rounded-xl bg-bg-2 px-4 py-6 text-[14px] text-mute">
                  Henüz mesaj yok. Sitedeki iletişim formundan gelen mesajlar burada görünecek.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {s.latest_messages.map((m) => (
                    <li key={m.id}>
                      <Link to={`/messages/${m.id}`} className="flex items-start gap-3 py-3 hover:text-blue">
                        <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${m.is_read ? 'bg-transparent' : 'bg-blue'}`} aria-label={m.is_read ? undefined : 'Okunmamış'} />
                        <span className="min-w-0 flex-1">
                          <span className="flex justify-between gap-3">
                            <span className={`truncate ${m.is_read ? 'font-semibold' : 'font-extrabold'}`}>{m.name}</span>
                            <span className="shrink-0 text-[12px] font-semibold text-dim">{formatDate(m.created_at)}</span>
                          </span>
                          <span className="block truncate text-[14px] text-mute">{m.subject || m.body}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card p-5 sm:p-6">
              <h2 className="mb-3 text-[17px] font-bold">Hızlı erişim</h2>
              <ul className="space-y-1">
                {[
                  { to: '/profile', label: 'E-posta ve sosyal linkleri güncelle', icon: UserRound },
                  { to: '/texts', label: 'Hakkımda ve deneyim metinlerini düzenle', icon: Type },
                  { to: '/projects/new', label: 'Yeni proje ekle', icon: FolderKanban },
                ].map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <Link to={to} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold hover:bg-bg-2">
                      <Icon size={17} className="text-mute" />
                      <span className="flex-1">{label}</span>
                      <ArrowRight size={16} className="text-dim transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </>
  )
}
