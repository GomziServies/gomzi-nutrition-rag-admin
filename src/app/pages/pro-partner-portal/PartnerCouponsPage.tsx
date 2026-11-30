import React, { useMemo, useState } from 'react'
import { dShort, inr } from './api'
import { CopyButton, PortalShell, PortalSkeleton } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function PartnerCouponsPage() {
  const { user, data, loading, error } = usePortalData<any>('partner/coupons')
  const [search, setSearch] = useState('')

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (data?.assignedProducts || []).filter((p: any) => {
      if (!q) return true
      return `${p.name} ${p.company || ''}`.toLowerCase().includes(q)
    })
  }, [data, search])

  const c = data?.coupon
  const prodDiscounts = useMemo(() => {
    const m: Record<string, { discount_type: string; discount: number }> = {}
    for (const d of c?.product_discounts || []) {
      m[String(d.product_id?._id || d.product_id)] = d
    }
    return m
  }, [c])

  return (
    <PortalShell user={user} title='Coupon &amp; Assigned Products' flashErr={error}>
      {loading ? (
        <PortalSkeleton />
      ) : data ? (
        <div className='card coupon-editor'>
          <div className='coupon-section-head'>
            <div>
              <h2>Active Coupon Code: {data.code || 'Not assigned yet'}</h2>
              <p>
                {c ? (
                  <>
                    Discount:{' '}
                    <b>{c.discount_type === 'flat' ? `₹${c.discount}` : `${c.discount}%`}</b> · Scope:{' '}
                    <b>{c.scope === 'SPECIFIC_PRODUCTS' ? 'Selected Products' : 'All Products'}</b>
                    {c.expired_at ? ` · Expires: ${dShort(c.expired_at)}` : ''}
                  </>
                ) : (
                  'Your coupon details will appear here once assigned.'
                )}
              </p>
            </div>
            <div className='row' style={{ gap: 8, alignItems: 'center' }}>
              <span className={`coupon-status ${data.couponActive ? '' : 'off'}`}>
                {data.couponActive ? 'Active' : 'Inactive'}
              </span>
              {data.code && <CopyButton text={data.code} label='Copy Code' />}
              {data.link && <CopyButton text={data.link} label='Copy Store Link' />}
            </div>
          </div>

          <div className='product-toolbar'>
            <label className='f'>
              Search assigned products
              <input
                className='i'
                placeholder='Search product...'
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <div className='product-count'>
              Showing {visible.length} of {(data.assignedProducts || []).length}
            </div>
          </div>

          <div className='tbox'>
            <table className='t product-table'>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Brand</th>
                  <th>Price</th>
                  <th>Coupon Discount</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p: any) => {
                  const custom = prodDiscounts[String(p.id)]
                  const dType = custom ? custom.discount_type : c?.discount_type || 'percent'
                  const dVal = custom ? custom.discount : c?.discount ?? 0
                  return (
                    <tr key={p.id}>
                      <td className='product-name'>
                        <div className='row' style={{ gap: 10, alignItems: 'center', flexWrap: 'nowrap' }}>
                          {p.imageUrl && (
                            <div className='product-thumb'>
                              <img src={p.imageUrl} alt={p.name} />
                            </div>
                          )}
                          <div>
                            <b>{p.name}</b>
                            {p.category && <div className='muted small'>{p.category}</div>}
                          </div>
                        </div>
                      </td>
                      <td className='muted'>{p.company || '—'}</td>
                      <td>{inr(p.price)}</td>
                      <td>
                        <b>{dType === 'flat' ? `₹${dVal} off` : `${dVal}% off`}</b>
                        {custom && <span className='muted small'> (custom)</span>}
                      </td>
                    </tr>
                  )
                })}
                {!visible.length && (
                  <tr>
                    <td colSpan={4} className='muted'>
                      {c?.scope === 'ALL'
                        ? 'Your coupon applies to all store products.'
                        : 'No specific products assigned yet.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </PortalShell>
  )
}
