import React, { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ppRequest } from './api'
import { PortalShell, SubmitButton } from './PortalShell'

export default function ResetPage() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy || !token) return
    setBusy(true)
    setErr('')
    const res = await ppRequest('reset', { method: 'POST', body: { token, password } })
    setBusy(false)
    if (res.ok) {
      navigate('/login?msg=' + encodeURIComponent(res.data?.message || 'Password updated. Sign in now.'), {
        replace: true,
      })
    } else {
      setErr(res.data?.message || res.data?.error || 'Could not reset password.')
    }
  }

  return (
    <PortalShell>
      <div className='authbox'>
        <h1>Set new password</h1>
        <p className='sub'>Minimum 8 characters.</p>
        {err && <div className='flash flash-err'>{err}</div>}
        <form onSubmit={handleSubmit}>
          <label className='f'>
            New password
            <input
              className='i'
              type='password'
              required
              minLength={8}
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <div className='row' style={{ justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
            <Link to='/login' className='small'>
              Back to sign in
            </Link>
            <SubmitButton label='Update password' busyLabel='Saving...' loading={busy} />
          </div>
        </form>
      </div>
    </PortalShell>
  )
}
