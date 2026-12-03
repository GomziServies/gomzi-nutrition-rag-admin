import React, { useEffect, useMemo, useState } from 'react'
import { dShort, inr, ppRequest } from './api'
import { CopyButton, DiscountTypeSelect, PortalShell, PortalSkeleton } from './PortalShell'
import { usePortalData } from './usePortalData'

type DiscEntry = { discount_type: 'percent' | 'flat'; discount: string }

export default function PartnerCouponsPage() {
  const { user, data, loading, error, reload } = usePortalData<any>('partner/coupons')
  const [search, setSearch] = useState('')
  const [discMap, setDiscMap] = useState<Record<string, DiscEntry>>({})
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const c = data?.coupon

  useEffect(() => {
    if (!data?.assignedProducts) return
    const saved: Record<string, DiscEntry> = {}
    for (const d of c?.product_discounts || []) {
      const pid = String(d.product_id?._id || d.product_id)
      saved[pid] = {
        discount_type: d.discount_type === 'flat' ? 'flat' : 'percent',
        discount: String(d.discount ?? 0),
      }
    }
    const next: Record<string, DiscEntry> = {}
    const defType: 'percent' | 'flat' = c?.discount_type === 'flat' ? 'flat' : 'percent'
    const defVal = String(c?.discount ?? 0)
    for (const p of data.assignedProducts || []) {
      const pid = String(p.id)
      next[pid] = saved[pid] || { discount_type: defType, discount: defVal }
    }
    setDiscMap(next)
  }, [data, c])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (data?.assignedProducts || []).filter((p: any) => {
      if (!q) return true
      return `${p.name} ${p.company || ''}`.toLowerCase().includes(q)
    })
  }, [data, search])

  const getProductValidation = (p: any, entry: DiscEntry) => {
    const price = Number(p.price || 0)
    const maxPct = Number(p.max_discount_pct || 0)
    const maxFlat = Number(p.margin || 0)
    const val = Number(entry.discount)
    const isInvalidNum = entry.discount === '' || !Number.isFinite(val) || val < 0
    const maxAllowed = entry.discount_type === 'flat' ? maxFlat : maxPct
    const exceedsMargin = !isInvalidNum && val > maxAllowed
    const discountRs = isInvalidNum
      ? 0
      : entry.discount_type === 'flat'
      ? val
      : Number(((price * val) / 100).toFixed(2))
    const clientPrice = Math.max(0, Number((price - discountRs).toFixed(2)))
    return { isInvalidNum, exceedsMargin, maxAllowed, maxPct, maxFlat, clientPrice }
  }

  const handleSave = async () => {
    if (saving || !data?.assignedProducts) return
    setMsg('')
    setErr('')
    const payload: { product_id: string; discount_type: 'percent' | 'flat'; discount: number }[] = []
    for (const p of data.assignedProducts || []) {
      const pid = String(p.id)
      const entry = discMap[pid] || { discount_type: 'percent', discount: '0' }
      const v = getProductValidation(p, entry)
      if (v.isInvalidNum) {
        setErr(`Enter a valid discount for ${p.name}.`)
        return
      }
      if (v.exceedsMargin) {
        setErr(
          entry.discount_type === 'flat'
            ? `Discount for ${p.name} (₹${entry.discount}) cannot exceed your margin of ₹${v.maxFlat}.`
            : `Discount for ${p.name} (${entry.discount}%) cannot exceed your max margin of ${v.maxPct}% (₹${v.maxFlat}).`
        )
        return
      }
      payload.push({
        product_id: pid,
        discount_type: entry.discount_type,
        discount: Number(entry.discount),
      })
    }

    setSaving(true)
    const res = await ppRequest('partner/coupons', {
      method: 'POST',
      body: { product_discounts: payload },
    })
    setSaving(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Your product discounts have been saved.')
      reload()
    } else {
      setErr(res.data?.message || 'Could not save your discounts.')
    }
  }

  return (
    <PortalShell user={user} title='Coupon &amp; Assigned Products' flash={msg} flashErr={err || error}>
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
                    Default Discount:{' '}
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
                  <th>MRP</th>
                  <th>Trainer Price</th>
                  <th>Your Margin (Max)</th>
                  <th>Discount Type</th>
                  <th>Your Discount</th>
                  <th>Client Price</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p: any) => {
                  const pid = String(p.id)
                  const entry = discMap[pid] || { discount_type: 'percent' as const, discount: String(c?.discount ?? 0) }
                  const v = getProductValidation(p, entry)
                  return (
                    <tr key={pid}>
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
                      <td>{inr(p.price)}</td>
                      <td>{p.trainer_price != null ? inr(p.trainer_price) : '—'}</td>
                      <td>
                        {p.trainer_price != null ? (
                          <div>
                            <b>{inr(p.margin)}</b>
                            <div className='muted small'>Max {p.max_discount_pct}%</div>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <DiscountTypeSelect
                          value={entry.discount_type}
                          productName={p.name}
                          onChange={(next) =>
                            setDiscMap((prev) => ({
                              ...prev,
                              [pid]: {
                                discount_type: next,
                                discount: prev[pid]?.discount ?? '0',
                              },
                            }))
                          }
                        />
                      </td>
                      <td>
                        <input
                          className='i discount-value'
                          type='number'
                          min='0'
                          max={v.maxAllowed}
                          step='0.01'
                          value={entry.discount}
                          aria-label={`${p.name} discount`}
                          style={v.exceedsMargin || v.isInvalidNum ? { borderColor: '#A12828' } : undefined}
                          onChange={(e) =>
                            setDiscMap((prev) => ({
                              ...prev,
                              [pid]: {
                                discount_type: prev[pid]?.discount_type || 'percent',
                                discount: e.target.value,
                              },
                            }))
                          }
                        />
                        {v.exceedsMargin && (
                          <div style={{ color: '#A12828', fontSize: 11, fontWeight: 600, marginTop: 3 }}>
                            Max {entry.discount_type === 'flat' ? `₹${v.maxFlat}` : `${v.maxPct}%`}
                          </div>
                        )}
                      </td>
                      <td>
                        <b>{inr(v.clientPrice)}</b>
                      </td>
                    </tr>
                  )
                })}
                {!visible.length && (
                  <tr>
                    <td colSpan={7} className='muted'>
                      {c?.scope === 'ALL'
                        ? 'Your coupon applies to all store products.'
                        : 'No specific products assigned yet.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {!!(data.assignedProducts || []).length && (
            <div className='coupon-savebar'>
              <p>You can set any discount from 0 up to your maximum margin per product. Discounts above your margin are not allowed.</p>
              <button type='button' className='btn' disabled={saving} onClick={handleSave}>
                {saving ? 'Saving...' : 'Save discounts'}
              </button>
            </div>
          )}
        </div>
      ) : null}
    </PortalShell>
  )
}
