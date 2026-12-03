import React, { useState } from 'react'
import { dt, exportUrl, inr, ppRequest } from './api'
import { ConfirmButton, PortalShell, PortalSkeleton } from './PortalShell'
import { usePortalData } from './usePortalData'

function PayRow({ p, onPaid }: { p: any; onPaid: (msg: string, isErr?: boolean) => void }) {
  const [ref, setRef] = useState('')
  const [busy, setBusy] = useState(false)

  const handlePay = async () => {
    if (busy || !ref.trim()) return
    setBusy(true)
    const res = await ppRequest('admin/payouts/pay', {
      method: 'POST',
      body: { partner_id: p.id, reference: ref.trim() },
    })
    setBusy(false)
    if (res.ok) onPaid(res.data?.message || 'Payout recorded.', false)
    else onPaid(res.data?.message || 'Could not record payout.', true)
  }

  return (
    <tr>
      <td>
        <strong>{p.name}</strong>
        <div className='small muted'>{p.ref_code}</div>
      </td>
      <td>{p.n}</td>
      <td>
        <strong>{inr(p.due)}</strong>
      </td>
      <td className='small'>
        {p.bank_account && (
          <>
            {p.bank_holder}
            <br />
            A/c {p.bank_account} · {p.bank_ifsc}
            <br />
            {p.bank_name}
          </>
        )}
        {p.upi_id && (
          <>
            <br />
            UPI {p.upi_id}
          </>
        )}
        {p.pan && (
          <>
            <br />
            PAN {p.pan}
          </>
        )}
      </td>
      <td>
        <div className='filters' style={{ margin: 0 }}>
          <label className='f' style={{ minWidth: 160 }}>
            UTR / reference
            <input className='i' value={ref} onChange={(e) => setRef(e.target.value)} required />
          </label>
          <ConfirmButton
            label='Mark paid'
            ask={`Mark ${inr(p.due)} as paid to ${p.name}?`}
            className='btn sm'
            loading={busy}
            onConfirm={handlePay}
          />
        </div>
      </td>
    </tr>
  )
}

export default function AdminPayoutsPage() {
  const { user, data, loading, error, reload } = usePortalData<any>('admin/payouts')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const onPaid = (m: string, isErr?: boolean) => {
    if (isErr) {
      setErr(m)
      setMsg('')
    } else {
      setMsg(m)
      setErr('')
      reload()
    }
  }

  const due = data?.due || []
  const production = data?.production || { requests: [], transactions: [] }
  const history = data?.history || []

  return (
    <PortalShell user={user} title='Payouts' flash={msg} flashErr={err || error}>
      {loading ? (
        <PortalSkeleton />
      ) : (
        <>
          <div className='row' style={{ justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 14 }}>
            <p className='sub' style={{ margin: 0 }}>
              Approved commission waiting to be paid. Pay from your bank, then record the UTR here.
            </p>
            <a className='btn ghost' href={exportUrl('admin/payouts-csv')}>
              Download due list (CSV)
            </a>
          </div>

          <div className='tbox' style={{ marginBottom: 20 }}>
            <table className='t'>
              <thead>
                <tr>
                  <th>Partner</th>
                  <th>Orders</th>
                  <th>Amount due</th>
                  <th>Pay to</th>
                  <th>Record payout</th>
                </tr>
              </thead>
              <tbody>
                {!due.length && (
                  <tr>
                    <td colSpan={5} className='muted'>
                      Nothing due right now. Approve orders in Orders after the return window.
                    </td>
                  </tr>
                )}
                {due.map((d: any) => (
                  <PayRow key={d.id} p={d} onPaid={onPaid} />
                ))}
              </tbody>
            </table>
          </div>

          <div className='card' style={{ marginBottom: 20 }}>
            <h2>Pro Partner payment requests</h2>
            <p className='small muted'>Read-only requests from the production payment system.</p>
            <div className='tbox'>
              <table className='t'>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Partner</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {!(production.requests || []).length && (
                    <tr>
                      <td colSpan={6} className='muted'>
                        No Pro Partner payment requests in production.
                      </td>
                    </tr>
                  )}
                  {(production.requests || []).map((r: any) => (
                    <tr key={r.id}>
                      <td className='small'>{dt(r.date)}</td>
                      <td>{r.partner_name}</td>
                      <td>
                        <strong>{inr(r.amount)}</strong>
                      </td>
                      <td>{r.method}</td>
                      <td>{r.status}</td>
                      <td>{r.reference}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className='card' style={{ marginBottom: 20 }}>
            <h2>Pro Partner transactions</h2>
            <p className='small muted'>Production commissions and coupon-attributed order earnings.</p>
            <div className='tbox'>
              <table className='t'>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Partner</th>
                    <th>Transaction</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {!(production.transactions || []).length && (
                    <tr>
                      <td colSpan={6} className='muted'>
                        No Pro Partner transactions found in production.
                      </td>
                    </tr>
                  )}
                  {(production.transactions || []).map((t: any) => (
                    <tr key={t.id}>
                      <td className='small'>{dt(t.date)}</td>
                      <td>{t.partner_name}</td>
                      <td>{t.description}</td>
                      <td>
                        <strong>{inr(t.amount)}</strong>
                      </td>
                      <td>{t.status}</td>
                      <td>{t.reference}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className='card'>
            <h2>Payout history</h2>
            <div className='tbox'>
              <table className='t'>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Partner</th>
                    <th>Amount</th>
                    <th>Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {!history.length && (
                    <tr>
                      <td colSpan={4} className='muted'>
                        No payouts yet.
                      </td>
                    </tr>
                  )}
                  {history.map((h: any) => (
                    <tr key={h.id}>
                      <td className='small'>{dt(h.paid_at)}</td>
                      <td>
                        {h.name} · {h.ref_code}
                      </td>
                      <td>
                        <strong>{inr(h.amount)}</strong>
                      </td>
                      <td className='small'>{h.reference}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </PortalShell>
  )
}
