import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ppRequest } from './api'
import { PortalShell, SubmitButton } from './PortalShell'

export default function ForgotPage() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setMsg('')
    setErr('')
    const res = await ppRequest('forgot', { method: 'POST', body: { email } })
    setBusy(false)
    if (res.ok) setMsg(res.data?.message || 'If that email is registered, a reset link has been sent.')
    else setErr(res.data?.message || res.data?.error || 'Could not process request.')
  }

  return (
    <PortalShell>
      <div className='authbox'>
        <h1>Forgot password</h1>
        <p className='sub'>Enter your registered email to receive a reset link.</p>
        {msg && <div className='flash flash-ok'>{msg}</div>}
        {err && <div className='flash flash-err'>{err}</div>}
        <form onSubmit={handleSubmit}>
          <label className='f'>
            Email
            <input className='i' type='email' required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <div className='row' style={{ justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
            <Link to='/login' className='small'>
              Back to sign in
            </Link>
            <SubmitButton label='Send reset link' busyLabel='Sending...' loading={busy} />
          </div>
        </form>
      </div>
    </PortalShell>
  )
}
