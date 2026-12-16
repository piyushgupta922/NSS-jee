import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import './Auth.css'

function Auth({ onClose, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode)
  useEffect(() => setMode(initialMode), [initialMode])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const changeMode = (nextMode) => { setMode(nextMode); setNotice(''); setError('') }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    if (!isSupabaseConfigured || !supabase) {
      setError('Authentication is not connected yet. Add the Supabase project URL and publishable key to .env.local, then restart the development server.')
      return
    }
    if (mode !== 'reset' && mode !== 'update-password' && password.length < 8) { setError('Use a password with at least 8 characters.'); return }
    if (mode === 'update-password' && newPassword.length < 8) { setError('Use a new password with at least 8 characters.'); return }
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: name.trim() } } })
        if (authError) throw authError
        setNotice(data.session ? 'Your account has been created. You are now signed in.' : 'Account created. Check your email for the confirmation link before signing in.')
      } else if (mode === 'update-password') {
        if (newPassword.length < 8) throw new Error('Use a password with at least 8 characters.')
        const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })
        if (updateError) throw updateError
        setNotice('Your password has been updated. You can continue using your account.')
        setMode('login')
        setPassword('')
        setNewPassword('')
      } else if (mode === 'reset') {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin })
        if (authError) throw authError
        setNotice('If an account exists for this email, a password reset link has been sent.')
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (authError) throw authError
        onClose()
      }
    } catch (authError) { setError(authError.message || 'Something went wrong. Please try again.') }
    finally { setBusy(false) }
  }

  const title = mode === 'signup' ? 'Create your account' : mode === 'reset' ? 'Reset your password' : mode === 'update-password' ? 'Choose a new password' : 'Welcome back'
  const description = mode === 'signup' ? 'Create an account to access practice tests and keep track of your attempts.' : mode === 'reset' ? 'Enter your registered email and we will send a reset link.' : mode === 'update-password' ? 'Choose a new password for your NSS JEE account.' : 'Sign in to continue to your JEE practice dashboard.'

  return <div className="auth-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="auth-panel" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <button className="auth-close" type="button" onClick={onClose} aria-label="Close authentication">×</button>
      <div className="auth-brand"><span className="brand-mark"><span>N</span></span><span><b>NSS JEE CELL</b><small>IIT ROORKEE</small></span></div>
      <span className="auth-kicker">STUDENT ACCOUNT</span>
      <h1 id="auth-title">{title}</h1><p className="auth-description">{description}</p>
      <form className="auth-form" onSubmit={handleSubmit}>
        {mode === 'signup' && <label>Full name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your full name" required /></label>}
        <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
        {mode !== 'reset' && mode !== 'update-password' && <label>Password<input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" minLength={8} required /></label>}
        {mode === 'update-password' && <label>New password<input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="At least 8 characters" minLength={8} required /></label>}
        {error && <p className="auth-message auth-error" role="alert">{error}</p>}
        {notice && <p className="auth-message auth-success" role="status">{notice}</p>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset link' : 'Sign in'} <span>→</span></button>
      </form>
      {mode === 'login' && <button className="auth-text-button auth-forgot" type="button" onClick={() => changeMode('reset')}>Forgot password?</button>}
      <div className="auth-switch">{mode === 'signup' ? <>Already registered? <button type="button" onClick={() => changeMode('login')}>Sign in</button></> : mode === 'reset' || mode === 'update-password' ? <>Back to account? <button type="button" onClick={() => changeMode('login')}>Sign in</button></> : <>New to NSS JEE? <button type="button" onClick={() => changeMode('signup')}>Create an account</button></>}</div>
      <p className="auth-footnote">Your account is managed securely through Supabase authentication.</p>
    </section>
  </div>
}
export default Auth
