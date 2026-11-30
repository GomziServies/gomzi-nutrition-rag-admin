import React, { useState } from 'react'
import { dShort, inr, ORDER_LABELS, ppRequest } from './api'
import { ConfirmButton, FormDropdown, PortalShell, PortalSkeleton, SubmitButton } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function AdminOrdersPage() {
  const { user, data, loading, error, reload } = usePortalData<any>('admin/orders')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const [partnerId, setPartnerId] = useState('')
  const [orderRef, setOrderRef] = useState('')
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [amount, setAmount] = useState('')
  const [adding, setAdding] = useState(false)

  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)

  const handleAddOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (adding) return
    setAdding(true)
    setMsg('')
    setErr('')
    const res = await ppRequest('admin/orders/add', {
      method: 'POST',
      body: { partner_id: partnerId, order_ref: orderRef, order_date: orderDate, amount },
    })
    setAdding(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Order added.')
      setOrderRef('')
      setAmount('')
      reload()
    } else {
      setErr(res.data?.message || 'Could not add order.')
    }
  }

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (importing || !csvFile) return
    setImporting(true)
    setMsg('')
    setErr('')
    const fd = new FormData()
    fd.append('csv', csvFile)
    const res = await ppRequest('admin/orders/import', { method: 'POST', body: fd, isFormData: true })
    setImporting(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Orders imported.')
      setCsvFile(null)
      reload()
    } else {
      setErr(res.data?.message || 'Could not import CSV.')
    }
  }

  const handleApproveOld = async () => {
    setMsg('')
    setErr('')
    const res = await ppRequest('admin/orders/approve-old', { method: 'POST' })
    if (res.ok) {
      setMsg(res.data?.message || 'Approved.')
      reload()
    } else setErr(res.data?.message || 'Failed.')
  }

  const handleStatus = async (id: number, status: string) => {
    setMsg('')
    setErr('')
    const res = await ppRequest(`admin/orders/${id}/status`, { method: 'POST', body: { status } })
    if (res.ok) {
      setMsg(res.data?.message || 'Updated.')
      reload()
    } else setErr(res.data?.message || 'Failed.')
  }

  return (
    <PortalShell user={user} title='Partner orders' flash={msg} flashErr={err || error}>
      {loading ? (
        <PortalSkeleton />
      ) : (
        <>
          <div className='row' style={{ marginBottom: 16 }}>
            <div className='col'>
              <div className='card'>
                <h2>Add order manually</h2>
                <form onSubmit={handleAddOrder}>
                  <label className='f'>
                    Partner
                    <FormDropdown
                      value={partnerId}
                      ariaLabel='Select partner'
                      onChange={setPartnerId}
                      options={[
                        { value: '', label: 'Select partner...' },
                        ...(data?.partners || []).map((p: any) => ({
                          value: String(p.id),
                          label: `${p.name} (${p.coupon || p.ref_code || 'no coupon'})`,
                        })),
                      ]}
                    />
                  </label>
                  <label className='f'>
                    Order Ref
                    <input
                      className='i'
                      required
                      placeholder='e.g. ORD-1001'
                      value={orderRef}
                      onChange={(e) => setOrderRef(e.target.value)}
                    />
                  </label>
                  <div className='grid2'>
                    <label className='f'>
                      Date
                      <input
                        className='i'
                        type='date'
                        required
                        value={orderDate}
                        onChange={(e) => setOrderDate(e.target.value)}
                      />
                    </label>
                    <label className='f'>
                      Net Amount (₹)
                      <input
                        className='i'
                        type='number'
                        step='0.01'
                        required
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                      />
                    </label>
                  </div>
                  <SubmitButton label='Add order' busyLabel='Adding...' loading={adding} />
                </form>
              </div>
            </div>

            <div className='col'>
              <div className='card'>
                <h2>Import CSV &amp; Approve</h2>
                <form onSubmit={handleImport} style={{ marginBottom: 16 }}>
                  <label className='f'>
                    CSV file (coupon, order_ref, date, amount)
                    <input
                      className='i'
                      type='file'
                      accept='.csv,text/csv'
                      onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  <SubmitButton label='Import CSV' busyLabel='Importing...' loading={importing} disabled={!csvFile} />
                </form>
                <hr style={{ border: 0, borderTop: '1px solid #ECE6E0', margin: '14px 0' }} />
                <p className='muted small' style={{ marginBottom: 8 }}>
                  Approve pending orders older than {data?.days ?? 7} days for payout:
                </p>
                <ConfirmButton
                  label={`Approve orders > ${data?.days ?? 7}d`}
                  ask='Approve all pending orders past the return window?'
                  className='btn ghost'
                  onConfirm={handleApproveOld}
                />
              </div>
            </div>
          </div>

          <div className='tbox'>
            <table className='t'>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Order Ref</th>
                  <th>Partner</th>
                  <th>Coupon</th>
                  <th>Amount</th>
                  <th>Commission</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {(data?.orders || []).map((o: any) => (
                  <tr key={o.id}>
                    <td>{dShort(o.order_date)}</td>
                    <td>
                      <b>{o.order_ref}</b>
                    </td>
                    <td>{o.partner_name}</td>
                    <td>
                      <code>{o.coupon}</code>
                    </td>
                    <td>{inr(o.amount)}</td>
                    <td>
                      <b>{inr(o.earning)}</b> <span className='muted small'>({o.pct}%)</span>
                    </td>
                    <td>
                      <span className={`badge b-${o.status}`}>{ORDER_LABELS[o.status] || o.status}</span>
                    </td>
                    <td>
                      {o.status === 'pending' && (
                        <div className='row' style={{ gap: 6 }}>
                          <ConfirmButton
                            label='Approve'
                            className='btn sm'
                            onConfirm={() => handleStatus(o.id, 'approved')}
                          />
                          <ConfirmButton
                            label='Cancel'
                            ask={`Cancel order ${o.order_ref}?`}
                            className='btn danger sm'
                            onConfirm={() => handleStatus(o.id, 'cancelled')}
                          />
                        </div>
                      )}
                      {o.status === 'approved' && (
                        <ConfirmButton
                          label='Cancel'
                          ask={`Cancel approved order ${o.order_ref}?`}
                          className='btn danger sm'
                          onConfirm={() => handleStatus(o.id, 'cancelled')}
                        />
                      )}
                    </td>
                  </tr>
                ))}
                {!(data?.orders || []).length && (
                  <tr>
                    <td colSpan={8} className='muted'>
                      No orders recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </PortalShell>
  )
}
