import React, { useEffect, useState } from 'react'
import { dt, ppRequest } from './api'
import { PortalShell, PortalSkeleton, SubmitButton } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function AdminSettingsPage() {
  const { user, data, loading, error, reload } = usePortalData<any>('admin/settings')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const [couponPrefix, setCouponPrefix] = useState('')
  const [storeUrl, setStoreUrl] = useState('')
  const [returnDays, setReturnDays] = useState('')
  const [defaultPct, setDefaultPct] = useState('')
  const [notifyEmail, setNotifyEmail] = useState('')
  const [emailOrders, setEmailOrders] = useState(true)
  const [savingGen, setSavingGen] = useState(false)

  const [smtpUser, setSmtpUser] = useState('')
  const [smtpPass, setSmtpPass] = useState('')
  const [savingEmail, setSavingEmail] = useState(false)

  const [agreementText, setAgreementText] = useState('')
  const [savingAgr, setSavingAgr] = useState(false)

  useEffect(() => {
    const s = data?.settings
    if (!s) return
    setCouponPrefix(s.coupon_prefix || '')
    setStoreUrl(s.store_url || '')
    setReturnDays(s.return_days || '7')
    setDefaultPct(s.default_earning_pct || '0')
    setNotifyEmail(s.notify_email || '')
    setEmailOrders(s.email_partner_orders !== '0')
    setSmtpUser(s.smtp_user || '')
    setAgreementText(s.agreement_text || '')
  }, [data])

  const saveGeneral = async (e: React.FormEvent) => {
    e.preventDefault()
    if (savingGen) return
    setSavingGen(true)
    setMsg('')
    setErr('')
    const res = await ppRequest('admin/settings/general', {
      method: 'POST',
      body: {
        coupon_prefix: couponPrefix,
        store_url: storeUrl,
        return_days: returnDays,
        default_earning_pct: defaultPct,
        notify_email: notifyEmail,
        email_partner_orders: emailOrders ? '1' : '0',
      },
    })
    setSavingGen(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Settings saved.')
      reload()
    } else setErr(res.data?.message || 'Failed.')
  }

  const saveEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    if (savingEmail) return
    setSavingEmail(true)
    setMsg('')
    setErr('')
    const res = await ppRequest('admin/settings/email', {
      method: 'POST',
      body: { smtp_user: smtpUser, smtp_pass: smtpPass },
    })
    setSavingEmail(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Email settings saved.')
      setSmtpPass('')
      reload()
    } else setErr(res.data?.message || 'Failed.')
  }

  const saveAgreement = async (e: React.FormEvent) => {
    e.preventDefault()
    if (savingAgr) return
    setSavingAgr(true)
    setMsg('')
    setErr('')
    const res = await ppRequest('admin/settings/agreement', {
      method: 'POST',
      body: { agreement_text: agreementText },
    })
    setSavingAgr(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Agreement saved.')
      reload()
    } else setErr(res.data?.message || 'Failed.')
  }

  return (
    <PortalShell user={user} title='Settings' flash={msg} flashErr={err || error}>
      {loading ? (
        <PortalSkeleton />
      ) : (
        <>
          <div className='row'>
            <div className='col'>
              <div className='card'>
                <h2>General program settings</h2>
                <form onSubmit={saveGeneral}>
                  <label className='f'>
                    Coupon prefix
                    <input className='i' value={couponPrefix} onChange={(e) => setCouponPrefix(e.target.value)} />
                  </label>
                  <label className='f'>
                    Store URL
                    <input className='i' value={storeUrl} onChange={(e) => setStoreUrl(e.target.value)} />
                  </label>
                  <div className='grid2'>
                    <label className='f'>
                      Return window (days)
                      <input
                        className='i'
                        type='number'
                        value={returnDays}
                        onChange={(e) => setReturnDays(e.target.value)}
                      />
                    </label>
                    <label className='f'>
                      Default partner commission (%)
                      <input
                        className='i'
                        type='number'
                        value={defaultPct}
                        onChange={(e) => setDefaultPct(e.target.value)}
                      />
                    </label>
                  </div>
                  <label className='f'>
                    Lead alert email
                    <input className='i' value={notifyEmail} onChange={(e) => setNotifyEmail(e.target.value)} />
                  </label>
                  <label className='check' style={{ marginBottom: 14 }}>
                    <input
                      type='checkbox'
                      checked={emailOrders}
                      onChange={(e) => setEmailOrders(e.target.checked)}
                    />
                    <span>Email partner on new orders</span>
                  </label>
                  <SubmitButton label='Save general settings' busyLabel='Saving...' loading={savingGen} />
                </form>
              </div>
            </div>

            <div className='col'>
              <div className='card'>
                <h2>Email (SMTP) {data?.ready ? '· Connected' : '· Not configured'}</h2>
                <form onSubmit={saveEmail}>
                  <label className='f'>
                    SMTP Email / User
                    <input className='i' value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} />
                  </label>
                  <label className='f'>
                    App Password (leave blank to keep current)
                    <input
                      className='i'
                      type='password'
                      value={smtpPass}
                      onChange={(e) => setSmtpPass(e.target.value)}
                      placeholder='••••••••••••'
                    />
                  </label>
                  <SubmitButton label='Save &amp; test email' busyLabel='Saving...' loading={savingEmail} />
                </form>
              </div>

              <div className='card'>
                <h2>Partner agreement template (v{data?.settings?.agreement_version || 1})</h2>
                <form onSubmit={saveAgreement}>
                  <label className='f'>
                    Agreement text
                    <textarea
                      className='i'
                      rows={8}
                      value={agreementText}
                      onChange={(e) => setAgreementText(e.target.value)}
                    />
                  </label>
                  <SubmitButton label='Save agreement template' busyLabel='Saving...' loading={savingAgr} />
                </form>
              </div>
            </div>
          </div>

          <div className='card'>
            <h2>Recent email log</h2>
            <div className='tbox'>
              <table className='t'>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>To</th>
                    <th>Subject</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.mailLog || []).map((m: any) => (
                    <tr key={m.id}>
                      <td className='muted small'>{dt(m.sent_at)}</td>
                      <td>{m.to_email}</td>
                      <td>{m.subject}</td>
                      <td>{m.ok ? <span className='ok'>Sent</span> : <span className='no'>{m.error || 'Failed'}</span>}</td>
                    </tr>
                  ))}
                  {!(data?.mailLog || []).length && (
                    <tr>
                      <td colSpan={4} className='muted'>
                        No emails logged yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </PortalShell>
  )
}
