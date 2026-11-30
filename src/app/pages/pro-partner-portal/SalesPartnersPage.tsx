import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { dShort, dt, inr } from './api'
import { PortalShell, PortalSkeleton } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function SalesPartnersPage() {
  const navigate = useNavigate()
  const { user, data, loading, error } = usePortalData<any>('sales/partners')
  const partners = data?.partners || []

  return (
    <PortalShell user={user} title='Live partners' flashErr={error}>
      <p className='sub'>Trainers who accepted the agreement. Orders and sales come from Owner Admin › Orders.</p>
      {loading ? (
        <PortalSkeleton />
      ) : (
        <div className='tbox'>
          <table className='t'>
            <thead>
              <tr>
                <th>Partner</th>
                <th>City</th>
                <th>Coupon</th>
                <th>Products</th>
                <th>Accepted by</th>
                <th>Live since</th>
                <th>Orders</th>
                <th>Sales</th>
                <th>Last login</th>
              </tr>
            </thead>
            <tbody>
              {!partners.length && (
                <tr>
                  <td colSpan={9} className='muted'>
                    No live partners yet. They appear here as soon as they accept the agreement.
                  </td>
                </tr>
              )}
              {partners.map((p: any) => (
                <tr
                  key={p.id}
                  className={p.lead_id ? 'click' : undefined}
                  onClick={(e) => {
                    if (!p.lead_id) return
                    if ((e.target as HTMLElement).closest('a, button, input, select, textarea, form')) return
                    navigate(`/sales/lead/${p.lead_id}`)
                  }}
                >
                  <td>
                    <strong>{p.name}</strong>
                    {!p.active && (
                      <>
                        {' '}
                        <span className='badge b-rejected'>Suspended</span>
                      </>
                    )}
                    <div className='small muted'>{p.email}</div>
                  </td>
                  <td>{p.city || '—'}</td>
                  <td>
                    <strong>{p.coupon || p.ref_code || '—'}</strong>
                  </td>
                  <td>
                    <Link className='btn sm ghost' to={`/sales/partner/${p.id}/products`}>
                      Manage products
                    </Link>
                  </td>
                  <td className='small'>{p.accepted_by || '—'}</td>
                  <td className='small'>{dShort(p.signed_at)}</td>
                  <td>{p.orders ?? 0}</td>
                  <td>{inr(p.sales)}</td>
                  <td className='small'>{dt(p.last_login)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PortalShell>
  )
}
