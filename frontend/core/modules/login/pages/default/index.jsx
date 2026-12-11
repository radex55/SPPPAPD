import { useState } from 'react'

export default function LoginPage({ onLogin, notice, ErrorSummary }) {
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const errors = error?.errors && typeof error.errors === 'object' ? error.errors : {}
  const messages = (field) => (Array.isArray(errors[field]) ? errors[field] : errors[field] ? [errors[field]] : []).filter((message) => typeof message === 'string').join(' ')
  const usernameError = messages('username')
  const passwordError = messages('password')
  const otherErrors = Object.fromEntries(Object.entries(errors).filter(([field]) => !['username', 'password'].includes(field)))
  const hasFieldErrors = Boolean(usernameError || passwordError)
  const summary = error && (!hasFieldErrors || Object.keys(otherErrors).length)
    ? { message: error.message, errors: otherErrors }
    : null

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try { await onLogin(form) } catch (submitError) { setError(submitError) } finally { setBusy(false) }
  }

  return <main className="login-shell">
    <section className="login-card">
      <div className="brand-mark large">S</div>
      <p className="eyebrow">DISKOMINFO · ADMIN PANEL</p>
      <h1>Masuk ke SPPPAPD</h1>
      <p className="muted-text">Kelola permintaan pengembangan aplikasi perangkat daerah.</p>
      {notice && <div className="alert alert-info">{notice}</div>}
      <form className="stack-form" onSubmit={submit}>
        <label className="form-field">Username
          <input autoFocus autoComplete="username" required value={form.username} aria-invalid={Boolean(usernameError)} aria-describedby={usernameError ? 'login-username-error' : undefined} onChange={(event) => setForm({ ...form, username: event.target.value })} />
          {usernameError && <span id="login-username-error" className="field-error">{usernameError}</span>}
        </label>
        <label className="form-field">Password
          <span className="password-input-wrap">
            <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={form.password} aria-invalid={Boolean(passwordError)} aria-describedby={passwordError ? 'login-password-error' : undefined} onChange={(event) => setForm({ ...form, password: event.target.value })} />
            <button className="password-toggle" type="button" aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
                <circle cx="12" cy="12" r="2.6" />
                {showPassword && <path d="m4 4 16 16" />}
              </svg>
            </button>
          </span>
          {passwordError && <span id="login-password-error" className="field-error">{passwordError}</span>}
        </label>
        <ErrorSummary error={summary} />
        <button className="button primary full" disabled={busy}>{busy ? 'Memeriksa akun…' : 'Masuk'}</button>
      </form>
      <div className="login-foot">Gunakan akun yang terdaftar pada sistem.</div>
    </section>
  </main>
}
