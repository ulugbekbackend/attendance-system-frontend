import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'

import { errorText } from '../../../shared/api/client'
import { login } from '../../../shared/auth/auth'
import { Button, Card, ErrorBox, Field, Input } from '../../../shared/ui/ui'

export function LoginPage() {
  const navigate = useNavigate()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(`+998${phone}`, password)
      navigate('/admin', { replace: true })
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-2xl bg-white text-3xl text-primary shadow">✓</div>
          <h1 className="text-2xl font-extrabold text-ink">Attendance</h1>
          <p className="text-sm text-muted">Boshqaruv paneli — menejer va adminlar uchun</p>
        </div>
        <Card>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Telefon raqami">
              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-info px-3 py-2.5 text-sm font-semibold text-primary">+998</span>
                <Input
                  inputMode="numeric"
                  placeholder="90 123 45 67"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 9))}
                  required
                />
              </div>
            </Field>
            <Field label="Parol">
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </Field>
            {error && <ErrorBox>{error}</ErrorBox>}
            <Button type="submit" className="w-full" disabled={busy || phone.length !== 9}>
              {busy ? 'Kirilmoqda...' : 'Kirish →'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
