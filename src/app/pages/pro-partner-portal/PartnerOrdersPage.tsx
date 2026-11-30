import React from 'react'
import { dShort, inr, ORDER_STATUS_LABELS } from './api'
import { PortalShell } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function PartnerOrdersPage() {
  const { user, data, loading, error } = usePortalData<any>('partner/orders')

  return (
    <PortalShell user={user} title='Your coupon orders' flashErr={error}>
      {loading ? (
        <div className='card muted'>Loading orders...</div>
      ) : (
        <div className='tbox'>
          <table className='t'>
            <thead>
              <tr>
                <th>Date</th>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Order Total</th>
                <th>Commission</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {(data?.orders || []).map((o: any, i: number) => (
                <tr key={o.id || o._id || i}>
                  <td className='muted small'>{dShort(o.createdAt || o.order_date)}</td>
                  <td>
                    <b>{o.receipt_id || o.order_ref || o._id}</b>
                  </td>
                  <td>{o.customerName || 'Customer'}</td>
                  <td>{inr(o.netAmount ?? o.amount)}</td>
                  <td>
                    <b>{inr(o.commissionAmount ?? o.earning)}</b>
                  </td>
                  <td>
                    <span className='badge'>{ORDER_STATUS_LABELS[o.order_status] || o.status || '—'}</span>
                  </td>
                </tr>
              ))}
              {!(data?.orders || []).length && (
                <tr>
                  <td colSpan={6} className='muted'>
                    No orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </PortalShell>
  )
}
