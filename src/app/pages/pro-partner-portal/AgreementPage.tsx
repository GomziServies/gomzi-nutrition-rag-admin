import React, { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { dt, PP_API_BASE, ppRequest } from './api'
import { PortalShell, PortalSkeleton } from './PortalShell'

interface AgreementData {
  ok?: boolean
  state?: 'open' | 'signed' | 'expired' | 'replaced' | 'missing'
  otpPending?: boolean
  agr?: {
    title?: string
    version?: string | number
    body?: string
    sent_at?: string
    expires_at?: string
    signed_at?: string
    signed_name?: string
    signed_email?: string
  } | null
  lead?: {
    name?: string
    email?: string
    masked_email?: string
  } | null
}

function renderPolicyBody(text: string) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n')
  return lines.map((line, index) => {
    const trimmed = line.trim()
    if (!trimmed) {
      return <div key={index} style={{ height: 8 }} />
    }
    if (trimmed === 'Pro Partner Program Agreement' || trimmed === 'PRO PARTNER PROGRAM AGREEMENT') {
      return (
        <h3 key={index} className='agr-body-title'>
          {trimmed}
        </h3>
      )
    }
    if (/^\d+\.\s+[A-Za-z]/.test(trimmed)) {
      return (
        <h4 key={index} className='agr-sec-title'>
          {trimmed}
        </h4>
      )
    }
    return (
      <p key={index} className='agr-para'>
        {trimmed}
      </p>
    )
  })
}

export default function AgreementPage() {
  const { token } = useParams<{ token: string }>()
  const [data, setData] = useState<AgreementData | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')

  const [acceptedName, setAcceptedName] = useState('')
  const [agree, setAgree] = useState(false)
  const [sendingOtp, setSendingOtp] = useState(false)

  const [modalOpen, setModalOpen] = useState(false)
  const [otp, setOtp] = useState('')
  const [modalMsg, setModalMsg] = useState('')
  const [modalErr, setModalErr] = useState('')
  const [resendIn, setResendIn] = useState(0)
  const [accepting, setAccepting] = useState(false)

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false)
      setErr('This agreement link is invalid.')
      return
    }
    setLoading(true)
    const res = await ppRequest<AgreementData>(`agreement/${encodeURIComponent(token)}`)
    setLoading(false)
    if (!res.ok) {
      setErr(res.data?.message || res.data?.error || 'This agreement link is invalid or expired.')
      return
    }
    setData(res.data)
    setAcceptedName((prev) => prev || res.data?.lead?.name || '')
  }, [token])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (resendIn <= 0) return
    const timer = window.setInterval(() => {
      setResendIn((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendIn])

  useEffect(() => {
    if (!modalOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modalOpen])

  const requestOtp = async (fromModal = false) => {
    if (sendingOtp || !token) return
    if (!fromModal) {
      setMsg('')
      setErr('')
    } else {
      setModalErr('')
      setModalMsg('Sending a new code...')
    }
    if (!acceptedName.trim()) {
      const text = 'Please enter your full name as it should appear on the agreement.'
      if (fromModal) setModalErr(text)
      else setErr(text)
      return
    }
    if (!agree) {
      const text = 'Please tick the box below to accept the Pro Partner Program Agreement first.'
      if (fromModal) setModalErr(text)
      else setErr(text)
      return
    }

    setSendingOtp(true)
    const res = await ppRequest(`agreement/${encodeURIComponent(token)}/send-otp`, {
      method: 'POST',
      body: {
        agree: true,
        accepted_name: acceptedName.trim(),
      },
    })
    setSendingOtp(false)

    if (!res.ok) {
      const errText = res.data?.message || res.data?.error || 'Could not send OTP.'
      if (fromModal) {
        setModalMsg('')
        setModalErr(errText)
      } else {
        setErr(errText)
      }
      return
    }

    setResendIn(30)
    setModalOpen(true)
    if (res.data?.dev_otp) {
      setOtp(String(res.data.dev_otp))
      setModalErr('')
      setModalMsg(`[Dev Mode] Verification code auto-filled: ${res.data.dev_otp}`)
    } else {
      setModalErr('')
      setModalMsg(res.data?.message || `Verification code sent to ${data?.lead?.email || 'your email'}.`)
    }
  }

  const handleAcceptSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await requestOtp(false)
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (accepting || !token) return
    const cleanOtp = otp.replace(/\D/g, '')
    if (!/^\d{6}$/.test(cleanOtp)) {
      setModalErr('Please enter a valid 6-digit verification code.')
      return
    }
    setAccepting(true)
    setModalErr('')
    setModalMsg('')
    const res = await ppRequest(`agreement/${encodeURIComponent(token)}/verify`, {
      method: 'POST',
      body: {
        otp: cleanOtp,
        agree: true,
        accepted_name: acceptedName.trim(),
      },
    })
    setAccepting(false)
    if (!res.ok) {
      setModalErr(res.data?.message || res.data?.error || 'Could not verify OTP.')
      return
    }
    setModalOpen(false)
    setMsg(res.data?.message || 'Agreement accepted! Your signed PDF and login credentials have been emailed.')
    await load()
  }

  const state = data?.state
  const agr = data?.agr
  const lead = data?.lead
  const isSigned = state === 'signed'
  const isOpen = state === 'open' && Boolean(agr)
  const isUnavailable = Boolean(data && !isSigned && !isOpen)
  const pdfHref = token ? `${PP_API_BASE}/agreement/${encodeURIComponent(token)}/pdf` : '#'

  const unavailableMessage =
    state === 'replaced'
      ? 'A newer agreement link was sent to your email. Please open the most recent email from RAG Strength & Nutrition.'
      : state === 'expired'
      ? 'This agreement link has expired. Please ask your RAG onboarding manager to send a fresh link.'
      : 'This agreement link is invalid or no longer available.'

  return (
    <PortalShell flash={msg} flashErr={err}>
      <div style={{ maxWidth: 840, margin: '0 auto' }}>
        {loading && (
          <div className='card agr-card'>
            <PortalSkeleton />
          </div>
        )}

        {!loading && err && !data && (
          <div className='card agr-card'>
            <h1 className='pt'>Agreement Link Unavailable</h1>
            <p className='muted'>{err}</p>
          </div>
        )}

        {!loading && isUnavailable && (
          <div className='card agr-card'>
            <div className='agr-eyebrow'>RAG STRENGTH AND NUTRITION</div>
            <h1 className='pt'>Agreement Link Unavailable</h1>
            <p className='muted' style={{ marginTop: 8 }}>
              {unavailableMessage}
            </p>
          </div>
        )}

        {!loading && (isOpen || isSigned) && agr && (
          <div className='card agr-card'>
            <div className='agr-eyebrow'>RAG STRENGTH AND NUTRITION</div>
            <h1 className='pt'>{agr.title || 'Pro Partner Program Agreement'}</h1>
            <div className='agr-meta'>
              {lead?.name && (
                <span>
                  Prepared for <b>{lead.name}</b> ({lead.email})
                </span>
              )}
              <span>
                Policy version: <b>{agr.version || 'rag-pro-partner-agreement-v1'}</b>
              </span>
            </div>

            <div className='agr-notice'>
              <strong>Official Program Terms:</strong> Please carefully review the terms below. Electronic acceptance
              verified via email OTP is legally binding under the Information Technology Act, 2000.
            </div>

            {isSigned && (
              <div className='flash flash-ok' style={{ marginBottom: 18 }}>
                Accepted by <b>{agr.signed_name || lead?.name}</b> on <b>{dt(agr.signed_at)}</b>. Your signed agreement
                PDF and Pro Partner portal credentials have been emailed to <b>{agr.signed_email || lead?.email}</b>.
              </div>
            )}

            <div className='agr-body' aria-label='Pro Partner Program Agreement Policy Text'>
              {renderPolicyBody(agr.body || '')}
            </div>

            {isSigned ? (
              <div className='agr-actions'>
                <a className='agr-pdf-btn' href={pdfHref} target='_blank' rel='noreferrer'>
                  Download Signed Agreement (PDF)
                </a>
                <a className='btn ghost' href='/login'>
                  Go to Partner Login →
                </a>
              </div>
            ) : (
              <form onSubmit={handleAcceptSubmit}>
                <label className='f' style={{ maxWidth: 420 }}>
                  Your full name
                  <input
                    className='i'
                    required
                    maxLength={200}
                    placeholder='Enter your full legal name'
                    value={acceptedName}
                    onChange={(e) => setAcceptedName(e.target.value)}
                  />
                </label>

                <label className='agr-consent'>
                  <input type='checkbox' checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                  <span>
                    I have read and agree to the Pro Partner Program Agreement and consent to electronic execution under
                    the Information Technology Act, 2000.
                  </span>
                </label>

                <div className='agr-actions'>
                  <button type='submit' className='btn dark' disabled={sendingOtp}>
                    {sendingOtp ? 'Sending 6-Digit OTP...' : 'I Accept & Send 6-Digit OTP'}
                  </button>
                  {data?.otpPending && (
                    <button type='button' className='btn ghost' onClick={() => setModalOpen(true)}>
                      Already have OTP? Enter Code
                    </button>
                  )}
                  <a className='btn ghost' href={pdfHref} target='_blank' rel='noreferrer'>
                    Preview Agreement PDF
                  </a>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {modalOpen && isOpen && (
        <div className='agr-modal-overlay' role='dialog' aria-modal='true' aria-labelledby='agr-otp-modal-title'>
          <div className='agr-modal-card'>
            <button
              type='button'
              className='agr-modal-close'
              aria-label='Close OTP verification dialog'
              onClick={() => setModalOpen(false)}
            >
              &times;
            </button>
            <div className='agr-modal-icon' aria-hidden='true'>
              &#9993;
            </div>
            <h2 id='agr-otp-modal-title' style={{ margin: '0 0 8px', fontSize: 20, color: '#2E1C12' }}>
              Verify Your Email
            </h2>
            <p className='muted small' style={{ margin: '0 0 8px', lineHeight: 1.55 }}>
              We sent a 6-digit verification code to <b>{lead?.masked_email || lead?.email || 'your email'}</b>. Enter
              the code below to execute and approve the agreement.
            </p>

            <form onSubmit={handleVerifyOtp}>
              <input
                type='text'
                inputMode='numeric'
                autoComplete='one-time-code'
                maxLength={6}
                placeholder='000000'
                className='agr-otp-input'
                aria-label='6-digit verification code'
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                autoFocus
              />

              {modalErr && <div className='flash flash-err'>{modalErr}</div>}
              {!modalErr && modalMsg && <div className='flash flash-ok'>{modalMsg}</div>}

              <button type='submit' className='btn dark' style={{ width: '100%', justifyContent: 'center' }} disabled={accepting}>
                {accepting ? 'Verifying & Activating...' : 'Verify & Approve Agreement'}
              </button>

              <div className='agr-resend'>
                <span>Didn&apos;t receive the code?</span>
                <button
                  type='button'
                  className='agr-resend-btn'
                  disabled={sendingOtp || resendIn > 0}
                  onClick={() => requestOtp(true)}
                >
                  {resendIn > 0 ? `Resend Code (${resendIn}s)` : 'Resend Code'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  )
}
