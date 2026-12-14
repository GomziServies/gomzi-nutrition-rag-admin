import React, { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { buildCameThroughOptions, DOC_KINDS, dt, getCameThroughValue, parseCameThroughPayload, ppRequest, STAGES } from './api'
import { ConfirmButton, CopyButton, DocUploadField, FormDropdown, PortalShell, StageBadge, SubmitButton } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function SalesLeadDetailPage() {
  const { pathname } = useLocation()
  const isAdminView = pathname.startsWith('/admin')
  const { id } = useParams<{ id: string }>()
  const { user, data, loading, error, reload } = usePortalData<any>(`sales/leads/${id}`, [id])
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const [noteBody, setNoteBody] = useState('')
  const [addingNote, setAddingNote] = useState(false)

  const [stage, setStage] = useState('new')
  const [savingStage, setSavingStage] = useState(false)

  const [cameThrough, setCameThrough] = useState('src:direct')
  const [savingCameThrough, setSavingCameThrough] = useState(false)

  const [bankHolder, setBankHolder] = useState('')
  const [bankName, setBankName] = useState('')
  const [bankAccount, setBankAccount] = useState('')
  const [bankIfsc, setBankIfsc] = useState('')
  const [panNumber, setPanNumber] = useState('')
  const [aadhaarLast4, setAadhaarLast4] = useState('')
  const [upiId, setUpiId] = useState('')
  const [earningPct, setEarningPct] = useState('0')
  const [savingDetails, setSavingDetails] = useState(false)
  const [sendingAgr, setSendingAgr] = useState(false)

  useEffect(() => {
    const l = data?.lead
    if (!l) return
    setStage(l.stage || 'new')
    setCameThrough(getCameThroughValue(l, data?.cameThroughUsers))
    setBankHolder(l.bank_holder || l.name || '')
    setBankName(l.bank_name || '')
    setBankAccount(l.bank_account || '')
    setBankIfsc(l.bank_ifsc || '')
    setPanNumber(l.pan || l.pan_number || '')
    setAadhaarLast4(l.aadhaar_last4 || '')
    setUpiId(l.upi_id || '')
    setEarningPct(String(l.earning_pct ?? 0))
  }, [data])

  const handleNote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (addingNote || !noteBody.trim()) return
    setAddingNote(true)
    setMsg('')
    setErr('')
    const res = await ppRequest(`sales/leads/${id}/note`, { method: 'POST', body: { body: noteBody } })
    setAddingNote(false)
    if (res.ok) {
      setNoteBody('')
      setMsg(res.data?.message || 'Note added.')
      reload()
    } else setErr(res.data?.message || 'Failed.')
  }

  const handleStage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (savingStage) return
    setSavingStage(true)
    setMsg('')
    setErr('')
    const res = await ppRequest(`sales/leads/${id}/stage`, { method: 'POST', body: { stage } })
    setSavingStage(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Stage updated.')
      reload()
    } else setErr(res.data?.message || 'Failed.')
  }

  const handleCameThrough = async (e: React.FormEvent) => {
    e.preventDefault()
    if (savingCameThrough || !cameThrough) return
    setSavingCameThrough(true)
    setMsg('')
    setErr('')
    const res = await ppRequest(`sales/leads/${id}/came-through`, {
      method: 'POST',
      body: parseCameThroughPayload(cameThrough),
    })
    setSavingCameThrough(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Came through updated.')
      reload()
    } else setErr(res.data?.message || 'Failed to update Came through.')
  }

  const handleDetails = async (e: React.FormEvent) => {
    e.preventDefault()
    if (savingDetails) return
    setSavingDetails(true)
    setMsg('')
    setErr('')
    const res = await ppRequest(`sales/leads/${id}/kyc`, {
      method: 'POST',
      body: {
        bank_holder: bankHolder,
        bank_name: bankName,
        bank_account: bankAccount,
        bank_ifsc: bankIfsc,
        upi_id: upiId,
        pan: panNumber,
        pan_number: panNumber,
        aadhaar_last4: aadhaarLast4,
        earning_pct: earningPct,
      },
    })
    setSavingDetails(false)
    if (res.ok) {
      setMsg(res.data?.message || 'KYC details saved.')
      reload()
    } else setErr(res.data?.message || 'Failed.')
  }

  const handleUpload = async (kind: string, file: File) => {
    setMsg('')
    setErr('')
    const fd = new FormData()
    fd.append('kind', kind)
    fd.append('file', file)
    const res = await ppRequest(`sales/leads/${id}/kyc`, { method: 'POST', body: fd, isFormData: true })
    if (res.ok) {
      setMsg(res.data?.message || 'Document uploaded.')
      reload()
    } else setErr(res.data?.message || 'Upload failed.')
  }

  const handleDeleteDoc = async (docId: number) => {
    setMsg('')
    setErr('')
    const res = await ppRequest(`sales/leads/${id}/documents/${docId}`, { method: 'DELETE' })
    if (res.ok) {
      setMsg(res.data?.message || 'Document deleted.')
      reload()
    } else setErr(res.data?.message || 'Delete failed.')
  }

  const handleSendAgreement = async () => {
    if (sendingAgr) return
    setSendingAgr(true)
    setMsg('')
    setErr('')
    const res = await ppRequest(`sales/leads/${id}/accept`, { method: 'POST' })
    setSendingAgr(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Agreement link sent.')
      reload()
    } else setErr(res.data?.message || 'Could not send agreement.')
  }

  const lead = data?.lead
  const docsByKind: Record<string, any> = {}
  // Docs arrive sorted newest-first, so preserve the first entry for each kind when replacing files.
  for (const d of data?.docs || []) {
    if (!docsByKind[d.kind]) docsByKind[d.kind] = d
  }

  return (
    <PortalShell user={user} title={lead ? lead.name : 'Application'} flash={msg} flashErr={err || error}>
      <div style={{ marginBottom: 14 }}>
        <Link className='btn ghost sm' to={isAdminView ? '/admin/applications' : '/sales'}>
          ← Back to Applications
        </Link>
      </div>
      {loading ? (
        <div className='card muted'>Loading application...</div>
      ) : lead ? (
        <>
          <div className='card'>
            <div className='row' style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ marginBottom: 6 }}>
                  {lead.name} <StageBadge stage={lead.stage} />
                </h2>
                <dl className='kv'>
                  <dt>Contact</dt>
                  <dd>
                    {lead.phone} · {lead.email}
                  </dd>
                  <dt>City &amp; Instagram</dt>
                  <dd>
                    {lead.city || '—'} · {lead.instagram || '—'}
                  </dd>
                  <dt>Profile</dt>
                  <dd>
                    Clients: {lead.clients_range || '—'} · Certified: {lead.certified || '—'}{' '}
                    {lead.institute ? `(${lead.institute})` : ''}
                  </dd>
                  <dt>Came through</dt>
                  <dd>
                    {user?.role === 'owner' ? (
                      <form onSubmit={handleCameThrough} className='row' style={{ gap: 8, alignItems: 'center' }}>
                        <FormDropdown
                          compact
                          value={cameThrough}
                          ariaLabel='Came through'
                          onChange={setCameThrough}
                          options={buildCameThroughOptions(data?.cameThroughUsers)}
                        />
                        <SubmitButton
                          label='Save'
                          busyLabel='Saving...'
                          loading={savingCameThrough}
                          className='btn sm ghost'
                        />
                      </form>
                    ) : (
                      <span>{lead.source_label || lead.source || 'Direct'}</span>
                    )}
                  </dd>
                </dl>
              </div>
              <form onSubmit={handleStage} className='row' style={{ gap: 8, alignItems: 'center' }}>
                <FormDropdown
                  compact
                  value={stage}
                  ariaLabel='Stage'
                  onChange={setStage}
                  options={Object.entries(STAGES).map(([k, v]) => ({ value: k, label: v.label }))}
                />
                <SubmitButton label='Update stage' busyLabel='Saving...' loading={savingStage} className='btn sm' />
              </form>
            </div>
          </div>

          <div className='row'>
            <div className='col'>
              <div className='card'>
                <h2>1. KYC &amp; Bank Details</h2>
                <form onSubmit={handleDetails}>
                  <label className='f'>
                    Account Holder Name
                    <input className='i' value={bankHolder} onChange={(e) => setBankHolder(e.target.value)} />
                  </label>
                  <div className='grid2'>
                    <label className='f'>
                      Bank Name
                      <input className='i' value={bankName} onChange={(e) => setBankName(e.target.value)} />
                    </label>
                    <label className='f'>
                      Account Number
                      <input className='i' value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} />
                    </label>
                  </div>
                  <div className='grid2'>
                    <label className='f'>
                      IFSC Code
                      <input className='i' value={bankIfsc} onChange={(e) => setBankIfsc(e.target.value)} />
                    </label>
                    <label className='f'>
                      PAN Number
                      <input className='i' value={panNumber} onChange={(e) => setPanNumber(e.target.value)} />
                    </label>
                  </div>
                  <div className='grid2'>
                    <label className='f'>
                      Aadhaar Last 4
                      <input
                        className='i'
                        maxLength={4}
                        value={aadhaarLast4}
                        onChange={(e) => setAadhaarLast4(e.target.value)}
                      />
                    </label>
                    <label className='f'>
                      Commission %
                      <input
                        className='i'
                        type='number'
                        step='0.5'
                        value={earningPct}
                        onChange={(e) => setEarningPct(e.target.value)}
                      />
                    </label>
                  </div>
                  <label className='f' style={{ maxWidth: 260 }}>
                    UPI ID (optional)
                    <input className='i' value={upiId} onChange={(e) => setUpiId(e.target.value)} />
                  </label>
                  <SubmitButton label='Save KYC details' busyLabel='Saving...' loading={savingDetails} />
                </form>
              </div>

              <div className='card'>
                <h2>2. Documents</h2>
                <div className='doc-grid'>
                  {Object.entries(DOC_KINDS).map(([k, label]) => (
                    <DocUploadField
                      key={k}
                      kind={k}
                      label={label}
                      doc={docsByKind[k]}
                      onUpload={handleUpload}
                      onDelete={handleDeleteDoc}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className='col'>
              <div className='card'>
                <h2>3. Send Partner Agreement</h2>
                {(data?.missing || []).length > 0 ? (
                  <div className='flash flash-err'>
                    Missing before sending agreement: {(data.missing || []).join(', ')}
                  </div>
                ) : (
                  <p className='muted small'>All required KYC fields and documents are complete.</p>
                )}
                <div className='row' style={{ gap: 8, alignItems: 'center' }}>
                  <ConfirmButton
                    label={data?.agr ? 'Re-send Agreement Email' : 'Send Agreement Email'}
                    ask={`Send partner agreement to ${lead.email}?`}
                    className='btn dark'
                    loading={sendingAgr}
                    onConfirm={handleSendAgreement}
                  />
                  {data?.agr?.url && <CopyButton text={data.agr.url} label='Copy Agreement Link' />}
                </div>
                {data?.agr && (
                  <p className='muted small' style={{ marginTop: 10 }}>
                    Sent: {dt(data.agr.sent_at)}
                    {data.agr.accepted_at ? ` · Accepted: ${dt(data.agr.accepted_at)}` : ' · Waiting for OTP acceptance'}
                  </p>
                )}
              </div>

              <div className='card'>
                <h2>Activity &amp; Notes</h2>
                <form onSubmit={handleNote} style={{ marginBottom: 16 }}>
                  <label className='f'>
                    Add note
                    <textarea
                      className='i'
                      rows={3}
                      placeholder='Add call note or follow-up...'
                      value={noteBody}
                      onChange={(e) => setNoteBody(e.target.value)}
                    />
                  </label>
                  <SubmitButton label='Add note' busyLabel='Adding...' loading={addingNote} className='btn sm' />
                </form>
                <ul className='timeline'>
                  {(data?.notes || []).map((n: any) => (
                    <li key={n.id}>
                      <div>{n.body}</div>
                      <div className='meta'>
                        {n.author_name || 'System'} · {dt(n.created_at)}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </PortalShell>
  )
}
