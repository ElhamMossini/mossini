import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { ExternalLink, FolderKanban, Home, Inbox, Layers, LogOut, Menu, Settings, Type, UserRound, X } from 'lucide-react'
import { useAuth } from '../auth'
import { api, type Stats } from '../api'
import { LoginPage } from '../pages/Login'
import { Spinner } from './ui'

const SITE_URL = import.meta.env.VITE_SITE_URL as string | undefined

const NAV = [
  { to: '/', label: 'Genel bakış', icon: Home, end: true },
  { to: '/profile', label: 'Profil ve bağlantılar', icon: UserRound },
  { to: '/texts', label: 'Site metinleri', icon: Type },
  { to: '/projects', label: 'Projeler', icon: FolderKanban },
  { to: '/stack', label: 'Teknolojiler', icon: Layers },
  { to: '/messages', label: 'Mesajlar', icon: Inbox, badge: true },
  { to: '/settings', label: 'Ayarlar', icon: Settings },
]

export function Layout() {
  const { user, ready, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const loc = useLocation()

  useEffect(() => setOpen(false), [loc.pathname])
  useEffect(() => {
    if (!user) return
    api<Stats>('/admin/stats').then((s) => setUnread(s.unread)).catch(() => {})
  }, [user, loc.pathname])

  if (!ready) return <div className="grid min-h-svh place-items-center"><Spinner /></div>
  if (!user) return <LoginPage />

  const nav = (
    <nav aria-label="Ana menü" className="flex flex-1 flex-col gap-0.5">
      {NAV.map(({ to, label, icon: Icon, end, badge }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex h-10 items-center gap-3 rounded-xl px-3 text-[14px] font-semibold transition-colors ${isActive ? 'bg-ink text-white' : 'text-mute hover:bg-bg-2 hover:text-ink'}`
          }
        >
          <Icon size={17} aria-hidden="true" />
          <span className="flex-1">{label}</span>
          {badge && unread > 0 && (
            <span className="rounded-full bg-blue px-2 py-0.5 text-[11px] font-extrabold text-white" aria-label={`${unread} okunmamış`}>
              {unread}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  )

  const footer = (
    <div className="mt-6 space-y-1 border-t border-line pt-4">
      {SITE_URL && (
        <a href={SITE_URL} target="_blank" rel="noreferrer" className="flex h-10 items-center gap-3 rounded-xl px-3 text-[14px] font-semibold text-mute hover:bg-bg-2 hover:text-ink">
          <ExternalLink size={17} /> Siteyi aç
        </a>
      )}
      <button type="button" onClick={logout} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[14px] font-semibold text-mute hover:bg-bg-2 hover:text-ink">
        <LogOut size={17} /> Çıkış yap
      </button>
      <p className="px-3 pt-2 text-[12px] font-semibold text-dim">{user} olarak giriş yapıldı</p>
    </div>
  )

  const brand = (
    <div className="flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-[13px] font-extrabold text-white">EM</span>
      <span className="text-[15px] font-extrabold tracking-[-0.02em]">Yönetim paneli</span>
    </div>
  )

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">
        İçeriğe geç
      </a>
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-svh flex-col border-r border-line bg-white p-4 lg:flex">
        <div className="mb-6 px-1 pt-1">{brand}</div>
        {nav}
        {footer}
      </aside>

      {/* mobile top bar + drawer */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
        {brand}
        <button type="button" className="icon-btn" aria-label="Menüyü aç" aria-expanded={open} onClick={() => setOpen(true)}>
          <Menu size={20} />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menü">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[min(300px,85vw)] flex-col bg-white p-4">
            <div className="mb-6 flex items-center justify-between">
              {brand}
              <button type="button" className="icon-btn" aria-label="Menüyü kapat" onClick={() => setOpen(false)} autoFocus>
                <X size={20} />
              </button>
            </div>
            {nav}
            {footer}
          </div>
        </div>
      )}

      <main id="content" className="mx-auto w-full max-w-[1080px] px-4 pt-8 sm:px-8 sm:pt-10">
        <Outlet />
        <div className="h-16" />
      </main>
    </div>
  )
}
