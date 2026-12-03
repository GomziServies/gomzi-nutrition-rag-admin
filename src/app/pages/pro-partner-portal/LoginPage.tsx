import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { clearToken, getToken, ppRequest, setToken } from './api'
import { PortalShell, SubmitButton } from './PortalShell'

function roleHome(role?: string) {
  if (role === 'owner') return '/admin'
  if (role === 'sales') return '/sales'
  return '/partner'
}

export default function LoginPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(params.get('err') || '')
  const msg = params.get('msg') || ''

  useEffect(() => {
    const t = getToken()
    if (!t) return
    ppRequest('me').then((r) => {
      if (r.ok && r.data?.user) {
        navigate(roleHome(r.data.user.role), { replace: true })
      } else {
        clearToken()
      }
    })
  }, [navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setErr('')
    const res = await ppRequest('login', {
      method: 'POST',
      body: { email, password },
    })
    setBusy(false)
    if (!res.ok) {
      setErr(res.data?.message || res.data?.error || 'Email or password is incorrect.')
      return
    }
    if (res.data?.token) setToken(res.data.token)
    navigate(res.data?.redirectTo || roleHome(res.data?.user?.role), { replace: true })
  }

  return (
    <PortalShell>
      <div className='authbox'>
        <h1>Sign in</h1>
        <p className='sub'>Partners, sales team &amp; owner admin.</p>
        {msg && <div className='flash flash-ok'>{msg}</div>}
        {err && <div className='flash flash-err'>{err}</div>}
        <form onSubmit={handleSubmit}>
          <label className='f'>
            Email
            <input
              className='i'
              type='email'
              required
              autoFocus
              autoComplete='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className='f'>
            Password
            <div className='pw-wrap'>
              <input
                className='i'
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete='current-password'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type='button'
                className='pw-eye'
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? (
                  <svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                    <path d='M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94' />
                    <path d='M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19' />
                    <line x1='1' y1='1' x2='23' y2='23' />
                  </svg>
                ) : (
                  <svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                    <path d='M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z' />
                    <circle cx='12' cy='12' r='3' />
                  </svg>
                )}
              </button>
            </div>
          </label>
          <div className='row' style={{ justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
            <Link to='/forgot' className='small'>
              Forgot password?
            </Link>
            <SubmitButton label='Sign in' busyLabel='Signing in...' loading={busy} />
          </div>
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--line)', textAlign: 'center' }}>
            <span className='small muted'>Want to become a Pro Partner? </span>
            <Link to='/apply' className='small'>
              Apply here
            </Link>
          </div>
        </form>
      </div>
    </PortalShell>
  )
}
