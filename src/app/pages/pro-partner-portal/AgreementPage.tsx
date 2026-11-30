import React, { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { dt, ppRequest } from './api'
import { PortalShell } from './PortalShell'

export default function AgreementPage() {
  const { token } = useParams<{ token: string }>()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [otp, setOtp] = useState('')
  const [agree, setAgree] = useState(false)
  const [sendingOtp, setSendingOtp] = useState(false)
  const [accepting, setAccepting] = useState(false)

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    const res = await ppRequest(`agreement/${encodeURIComponent(token)}`)
    setLoading(false)
    if (!res.ok) {
      setErr(res.data?.message || res.data?.error || 'This agreement link is invalid or expired.')
    } else {
      setData(res.data)
    }
  }, [token])

  useEffect(() => {
    load()
  }, [load])

  const handleSendOtp = async () => {
    if (sendingOtp || !token) return
    setSendingOtp(true)
    setMsg('')
    setErr('')
    const res = await ppRequest(`agreement/${encodeURIComponent(token)}/send-otp`, {
      method: 'POST',
      body: {},
    })
    setSendingOtp(false)
    if (res.ok) setMsg(res.data?.message || 'OTP sent.')
    else setErr(res.data?.message || res.data?.error || 'Could not send OTP.')
  }

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault()
    if (accepting || !token) return
    setAccepting(true)
    setMsg('')
    setErr('')
    const res = await ppRequest(`agreement/${encodeURIComponent(token)}/verify`, {
      method: 'POST',
      body: { otp, agree },
    })
    setAccepting(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Agreement accepted!')
      load()
    } else {
      setErr(res.data?.message || res.data?.error || 'Could not verify OTP.')
    }
  }

  return (
    <PortalShell flash={msg} flashErr={err}>
      <div style={{ maxWidth: 820, margin: '0 auto' }}>
        {loading && <div className='card muted'>Loading agreement...</div>}
        {!loading && err && !data && (
          <div className='card'>
            <h1>Link unavailable</h1>
            <p className='muted'>{err}</p>
          </div>
        )}

        {data && (
          <div className='card'>
            <h1 className='pt'>RAG Pro Partner Agreement</h1>
            <p className='sub'>
              Prepared for <b>{data.lead?.name}</b> ({data.lead?.email}) · Commission:{' '}
              <b>{data.lead?.commission_pct}%</b> · Customer Discount: <b>{data.lead?.discount_pct}%</b>
            </p>

            {data.accepted ? (
              <div className='flash flash-ok'>
                Accepted on <b>{dt(data.acceptedAt)}</b>. Your portal credentials have been emailed to{' '}
                <b>{data.lead?.email}</b>.
              </div>
            ) : (
              <>
                <div className='agr-body' dangerouslySetInnerHTML={{ __html: data.agreementHtml || '' }} />
                <div className='row' style={{ alignItems: 'center', marginBottom: 16 }}>
                  <button type='button' className='btn ghost' disabled={sendingOtp} onClick={handleSendOtp}>
                    {sendingOtp ? 'Sending OTP...' : 'Send 6-digit OTP to my email'}
                  </button>
                  <span className='muted small'>Valid for 10 minutes.</span>
                </div>
                <form onSubmit={handleAccept}>
                  <label className='f' style={{ maxWidth: 240 }}>
                    Enter 6-digit OTP
                    <input
                      className='i'
                      required
                      maxLength={6}
                      placeholder='000000'
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                    />
                  </label>
                  <label className='check' style={{ marginBottom: 14 }}>
                    <input type='checkbox' checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                    <span>I have read and accept the RAG Pro Partner Agreement.</span>
                  </label>
                  <button type='submit' className='btn dark' disabled={accepting}>
                    {accepting ? 'Activating...' : 'Accept & Activate Account'}
                  </button>
                </form>
              </>
            )}
          </div>
        )}
      </div>
    </PortalShell>
  )
}
