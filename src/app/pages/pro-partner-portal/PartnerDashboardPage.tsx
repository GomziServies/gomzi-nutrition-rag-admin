import React from 'react'
import { Link } from 'react-router-dom'
import { dShort, inr, ORDER_STATUS_LABELS } from './api'
import { CopyButton, PortalShell, PortalSkeleton, Stat } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function PartnerDashboardPage() {
  const { user, data, loading, error } = usePortalData<any>('partner/dashboard')
  const stats = data?.stats || {}

  return (
    <PortalShell user={user} title={user ? `Welcome, ${user.name}` : 'Dashboard'} flashErr={error}>
      {loading ? (
        <PortalSkeleton variant='overview' />
      ) : data ? (
        <>
          <div className='card'>
            <div className='codebox'>
              <div>
                <div className='muted small'>Your website coupon code</div>
                <code>{data.code || 'Pending'}</code>
              </div>
              <div className='row' style={{ gap: 8 }}>
                {data.code && <CopyButton text={data.code} label='Copy Coupon' />}
                {data.link && <CopyButton text={data.link} label='Copy Store Link' />}
                {data.link && (
                  <a className='btn sm' href={data.link} target='_blank' rel='noreferrer'>
                    Visit Store →
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className='stats'>
            <Stat label='Total orders' value={stats.orders ?? 0} />
            <Stat label='Month sales' value={inr(stats.monthSales)} />
            <Stat label='Month earned' value={inr(stats.monthEarn)} dark />
            <Stat label='Approved total' value={inr(stats.approved)} />
            <Stat label='Customers' value={stats.clients ?? 0} />
          </div>

          <div className='card'>
            <div className='row' style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0 }}>Recent orders</h2>
              <Link className='btn ghost sm' to='/partner/orders'>
                View all orders →
              </Link>
            </div>
            {(data.recentOrders || []).length === 0 ? (
              <p className='muted'>No orders with your coupon yet.</p>
            ) : (
              <div className='tbox'>
                <table className='t'>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Amount</th>
                      <th>Your Commission</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentOrders.map((o: any, i: number) => (
                      <tr key={o.id || o._id || i}>
                        <td className='muted small'>{dShort(o.createdAt || o.order_date)}</td>
                        <td>
                          <b>{o.receipt_id || o.order_ref || o._id}</b>
                        </td>
                        <td>{o.customer_name || o.customerName || 'Customer'}</td>
                        <td>{inr(o.netAmount ?? o.amount)}</td>
                        <td>
                          <b>{inr(o.commissionAmount ?? o.earning)}</b>
                        </td>
                        <td>
                          <span className='badge'>{ORDER_STATUS_LABELS[o.order_status] || o.status || '—'}</span>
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
