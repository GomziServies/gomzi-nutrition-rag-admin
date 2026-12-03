import React, { useEffect, useState } from 'react'
import { dt, ppRequest } from './api'
import { PortalShell, PortalSkeleton, SubmitButton } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function PartnerProfilePage() {
  const { user, data, loading, error, reload } = usePortalData<any>('partner/profile')
  const [bankHolder, setBankHolder] = useState('')
  const [bankName, setBankName] = useState('')
  const [bankAccount, setBankAccount] = useState('')
  const [bankIfsc, setBankIfsc] = useState('')
  const [upiId, setUpiId] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    const l = data?.lead
    if (!l) return
    setBankHolder(l.bank_holder || '')
    setBankName(l.bank_name || '')
    setBankAccount(l.bank_account || '')
    setBankIfsc(l.bank_ifsc || '')
    setUpiId(l.upi_id || '')
  }, [data])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    setMsg('')
    setErr('')
    const res = await ppRequest('partner/profile/payout', {
      method: 'POST',
      body: {
        bank_holder: bankHolder,
        bank_name: bankName,
        bank_account: bankAccount,
        bank_ifsc: bankIfsc,
        upi_id: upiId,
      },
    })
    setSaving(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Payout details updated.')
      reload()
    } else setErr(res.data?.message || 'Could not update payout details.')
  }

  return (
    <PortalShell user={user} title='Your profile &amp; KYC' flash={msg} flashErr={err || error}>
      {loading ? (
        <PortalSkeleton />
      ) : data ? (
        <div className='row'>
          <div className='col'>
            <div className='card'>
              <h2>Account details</h2>
              <dl className='kv'>
                <dt>Name</dt>
                <dd>{data.user?.name || user?.name}</dd>
                <dt>Email</dt>
                <dd>{data.user?.email || user?.email}</dd>
                <dt>City</dt>
                <dd>{data.lead?.city || '—'}</dd>
                <dt>Coupon</dt>
                <dd>
                  <code>{data.user?.ref_code || '—'}</code>
                </dd>
              </dl>
              {data.agr && (
                <p className='muted small' style={{ marginTop: 12 }}>
                  Agreement v{data.agr.version} signed on {dt(data.agr.signed_at)}
                </p>
              )}
            </div>
          </div>

          <div className='col'>
            <div className='card'>
              <h2>Bank &amp; UPI payout details</h2>
              <form onSubmit={handleSave}>
                <label className='f'>
                  Account holder name
                  <input className='i' value={bankHolder} onChange={(e) => setBankHolder(e.target.value)} />
                </label>
                <label className='f'>
                  Bank name
                  <input className='i' value={bankName} onChange={(e) => setBankName(e.target.value)} />
                </label>
                <label className='f'>
                  Account number
                  <input className='i' value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} />
                </label>
                <label className='f'>
                  IFSC code
                  <input className='i' value={bankIfsc} onChange={(e) => setBankIfsc(e.target.value)} />
                </label>
                <label className='f'>
                  UPI ID (optional)
                  <input className='i' value={upiId} onChange={(e) => setUpiId(e.target.value)} />
                </label>
                <SubmitButton label='Save payout details' busyLabel='Saving...' loading={saving} />
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </PortalShell>
  )
}
