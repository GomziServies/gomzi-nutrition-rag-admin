import React from 'react'
import { dt, inr, ORDER_LABELS } from './api'
import { PortalShell, PortalSkeleton, Stat } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function PartnerCommissionsPage() {
  const { user, data, loading, error } = usePortalData<any>('partner/commissions')
  const totals = data?.totals || {}

  return (
    <PortalShell user={user} title='Commissions &amp; Payouts' flashErr={error}>
      {loading ? (
        <PortalSkeleton />
      ) : data ? (
        <>
          <div className='stats'>
            <Stat label='Approved / Earned' value={inr(totals.approved)} dark />
            <Stat label='Paid out' value={inr(totals.paid)} />
            <Stat label='In return window' value={inr(totals.pending)} />
          </div>

          {data.payoutDestination && (
            <div className='card'>
              <h2>Payout destination</h2>
              <p className='muted' style={{ margin: 0 }}>
                {data.payoutDestination}
              </p>
            </div>
          )}

          <div className='card'>
            <h2>Commission orders</h2>
            {(data.orders || []).length === 0 ? (
              <p className='muted'>No commission orders yet.</p>
            ) : (
              <div className='tbox'>
                <table className='t'>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Order Ref</th>
                      <th>Amount</th>
                      <th>Commission</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.orders.map((o: any, i: number) => (
                      <tr key={o.id || o.order_ref || i}>
                        <td className='muted small'>{dt(o.order_date)}</td>
                        <td>
                          <b>{o.order_ref}</b>
                        </td>
                        <td>{inr(o.amount)}</td>
                        <td>
                          <b>{inr(o.earning)}</b>
                        </td>
                        <td>
                          <span className={`badge b-${o.status}`}>{ORDER_LABELS[o.status] || o.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className='card'>
            <h2>Payout history</h2>
            {(data.payouts || []).length === 0 ? (
              <p className='muted'>No payouts received yet.</p>
            ) : (
              <div className='tbox'>
                <table className='t'>
                  <thead>
                    <tr>
                      <th>Paid on</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Reference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.payouts.map((p: any) => (
                      <tr key={p.id}>
                        <td className='muted small'>{dt(p.paid_at)}</td>
                        <td>
                          <b>{inr(p.amount)}</b>
                        </td>
                        <td>{p.method}</td>
                        <td>
                          <code>{p.reference}</code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </PortalShell>
  )
}
