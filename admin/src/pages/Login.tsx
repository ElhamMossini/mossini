import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../auth'
import { Field } from '../components/ui'

export function LoginPage() {
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(username.trim(), password)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-svh place-items-center bg-white px-4">
      <main className="w-full max-w-[380px]">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-ink text-[15px] font-extrabold text-white">EM</span>
        <h1 className="mt-6 text-[30px] font-extrabold tracking-[-0.04em]">Yönetim paneline giriş</h1>
        <p className="mt-1.5 text-mute">Portfolyo içeriğini düzenlemek için giriş yap.</p>
        <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
          <Field label="Kullanıcı adı">
            {(p) => <input {...p} className="field" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />}
          </Field>
          <Field label="Şifre">
            {(p) => <input {...p} type="password" className="field" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />}
          </Field>
          {error && (
            <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[14px] font-semibold text-danger">
              {error}
            </p>
          )}
          <button type="submit" className="btn-primary h-11 w-full" disabled={busy || !username || !password}>
            {busy && <Loader2 size={16} className="animate-spin" />}
            Giriş yap
          </button>
        </form>
      </main>
    </div>
  )
}
