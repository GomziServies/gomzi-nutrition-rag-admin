import React, { useState } from 'react'
import { ppRequest } from './api'
import { PortalShell, SubmitButton } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function PasswordPage() {
  const { user, loading, error } = usePortalData<{ user: any }>('me')
  const [current, setCurrent] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setMsg('')
    setErr('')
    const res = await ppRequest('password', {
      method: 'POST',
      body: { current, newPassword, repeatPassword },
    })
    setBusy(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Password updated.')
      setCurrent('')
      setNewPassword('')
      setRepeatPassword('')
    } else {
      setErr(res.data?.message || res.data?.error || 'Could not update password.')
    }
  }

  return (
    <PortalShell user={user} title='Change password' flash={msg} flashErr={err || error}>
      {loading ? (
        <div className='card muted'>Loading...</div>
      ) : (
        <div className='card' style={{ maxWidth: 460 }}>
          <form onSubmit={handleSubmit}>
            <label className='f'>
              Current password
              <input className='i' type='password' required value={current} onChange={(e) => setCurrent(e.target.value)} />
            </label>
            <label className='f'>
              New password (min 8 chars)
              <input
                className='i'
                type='password'
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </label>
            <label className='f'>
              Repeat new password
              <input
                className='i'
                type='password'
                required
                minLength={8}
                value={repeatPassword}
                onChange={(e) => setRepeatPassword(e.target.value)}
              />
            </label>
            <SubmitButton label='Update password' busyLabel='Updating...' loading={busy} />
          </form>
        </div>
      )}
    </PortalShell>
  )
}
