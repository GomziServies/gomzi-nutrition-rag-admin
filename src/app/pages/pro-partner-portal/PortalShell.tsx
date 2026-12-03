import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import './portal.css'
import { clearToken, fileUrl, inr, ppRequest, STAGES } from './api'

const NAV: Record<string, { label: string; to: string }[]> = {
  owner: [
    { label: 'Overview', to: '/admin' },
    { label: 'Applications', to: '/admin/applications' },
    { label: 'Partners', to: '/admin/partners' },
    { label: 'Orders', to: '/admin/orders' },
    { label: 'Payouts', to: '/admin/payouts' },
    { label: 'Sales team', to: '/admin/team' },
    { label: 'Settings', to: '/admin/settings' },
  ],
  sales: [
    { label: 'Applications', to: '/sales' },
    { label: 'Live partners', to: '/sales/partners' },
    { label: 'My link', to: '/sales/links' },
  ],
  partner: [
    { label: 'Dashboard', to: '/partner' },
    { label: 'My coupons', to: '/partner/coupons' },
    { label: 'Orders', to: '/partner/orders' },
    { label: 'Commissions', to: '/partner/commissions' },
    { label: 'Settings', to: '/partner/profile' },
  ],
}

export interface PortalPanel {
  key: 'owner' | 'sales' | 'partner' | 'old_admin'
  label: string
  path: string
}

export interface PortalUser {
  id: number
  name: string
  email: string
  role: 'owner' | 'sales' | 'partner'
  ref_code?: string
  rag_admin_id?: string
  panels?: PortalPanel[]
}

export function PortalShell({
  user,
  title,
  flash,
  flashErr,
  children,
}: {
  user?: PortalUser | null
  title?: string
  flash?: string | null
  flashErr?: string | null
  children: React.ReactNode
}) {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)
  const [panelMenuOpen, setPanelMenuOpen] = useState(false)
  const panelMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (panelMenuRef.current && !panelMenuRef.current.contains(e.target as Node)) {
        setPanelMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const panels = user?.panels || []
  const activeKey: 'owner' | 'sales' | 'partner' = pathname.startsWith('/admin')
    ? 'owner'
    : pathname.startsWith('/sales')
    ? 'sales'
    : pathname.startsWith('/partner')
    ? 'partner'
    : user?.role || 'partner'

  const nav = user ? NAV[activeKey] || NAV[user.role] || [] : []
  const isPublicSelfRoute =
    pathname === '/apply' ||
    pathname.startsWith('/apply/') ||
    pathname.startsWith('/agreement/') ||
    (pathname === '/' && search.includes('ref='))
  const home = !user
    ? isPublicSelfRoute
      ? `${pathname}${search}`
      : '/login'
    : activeKey === 'owner'
    ? '/admin'
    : activeKey === 'sales'
    ? '/sales'
    : '/partner'
  const roleLabel = activeKey === 'owner' ? 'Owner Admin' : activeKey === 'sales' ? 'Sales Portal' : 'Pro Partner'
  const currentPanel = panels.find((p) => p.key === activeKey) || panels[0]

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await ppRequest('logout', { method: 'POST' })
    } catch {}
    clearToken()
    setLoggingOut(false)
    navigate('/login', { replace: true })
  }

  return (
    <div className='pp-root' style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className='topbar'>
        <div className='wrap topbar-in'>
          <Link to={home} className='brand'>
            <img src='/img/logo.svg' alt='RAG' />
            <span>
              <strong>RAG Pro Partner</strong>
              <small>{user ? roleLabel : ''}</small>
            </span>
          </Link>
          {nav.length > 0 && (
            <nav className='nav'>
              {nav.map((n) => (
                <Link key={n.to} to={n.to} className={pathname === n.to ? 'on' : ''}>
                  {n.label}
                </Link>
              ))}
            </nav>
          )}
          {user && (
            <div className='who'>
              {panels.length > 1 && (
                <div className='panel-switch' ref={panelMenuRef}>
                  <button
                    type='button'
                    className='panel-switch-btn'
                    aria-expanded={panelMenuOpen}
                    onClick={() => setPanelMenuOpen((v) => !v)}
                  >
                    <span>{currentPanel?.label || 'Switch Panel'}</span>
                    <span aria-hidden='true'>▾</span>
                  </button>
                  {panelMenuOpen && (
                    <div className='panel-switch-menu'>
                      {panels.map((p) => (
                        <button
                          key={p.key}
                          type='button'
                          className={p.key === activeKey ? 'active' : ''}
                          onClick={() => {
                            setPanelMenuOpen(false)
                            if (p.key === 'old_admin') {
                              const hasOldAuth = Boolean(localStorage.getItem('auth_fg_group'))
                              window.location.href = hasOldAuth ? p.path : '/login-old'
                              return
                            }
                            navigate(p.path)
                          }}
                        >
                          <span>{p.label}</span>
                          {p.key === activeKey && <span>✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <span>{user.name}</span>
              <Link to='/password'>Password</Link>
              <button
                type='button'
                className='btn ghost sm'
                disabled={loggingOut}
                onClick={handleLogout}
              >
                {loggingOut ? 'Logging out...' : 'Log out'}
              </button>
            </div>
          )}
        </div>
      </header>
      <main className='wrap main' style={{ flex: 1 }}>
        {title && (
          <h1 className='pt' style={{ marginBottom: 12 }}>
            {title}
          </h1>
        )}
        {flash && <div className='flash flash-ok'>{flash}</div>}
        {flashErr && <div className='flash flash-err'>{flashErr}</div>}
        {children}
      </main>
      <footer className='wrap foot'>RAG Pro Partner Portal · ragnutrition.in</footer>
    </div>
  )
}

export function Stat({
  label,
  value,
  sub,
  dark,
}: {
  label: string
  value: React.ReactNode
  sub?: React.ReactNode
  dark?: boolean
}) {
  return (
    <div className={`stat ${dark ? 'dark' : ''}`}>
      <div className='stat-l'>{label}</div>
      <div className='stat-v'>{value}</div>
      {sub && <div className='stat-s'>{sub}</div>}
    </div>
  )
}

export function PortalSkeleton({ variant = 'table' }: { variant?: 'overview' | 'table' }) {
  if (variant === 'overview') {
    return (
      <div aria-busy='true' aria-label='Loading overview'>
        <div className='skel skel-line w60' style={{ marginBottom: 20, height: 16 }} />
        <div className='stats'>
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className={`stat ${i === 5 ? 'dark' : ''}`}>
              <div className='skel skel-line w80' style={i === 5 ? { opacity: 0.25 } : undefined} />
              <div className='skel skel-lg' style={i === 5 ? { opacity: 0.35 } : undefined} />
              <div className='skel skel-line w40' style={i === 5 ? { opacity: 0.2 } : undefined} />
            </div>
          ))}
        </div>
        <div className='row'>
          {[0, 1].map((col) => (
            <div key={col} className='col'>
              {[0, 1].map((card) => (
                <div key={card} className='card'>
                  <div className='skel skel-line w40' style={{ height: 18, marginBottom: 14 }} />
                  {[0, 1, 2, 3].map((r) => (
                    <div key={r} className='skel-row'>
                      <div className='skel skel-line w60' />
                      <div className='skel skel-line w40' style={{ maxWidth: 80 }} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className='card' aria-busy='true' aria-label='Loading'>
      <div className='skel skel-line w40' style={{ height: 18, marginBottom: 16 }} />
      {Array.from({ length: 6 }).map((_, r) => (
        <div key={r} className='skel-row'>
          <div className='skel skel-line w60' />
          <div className='skel skel-line w40' style={{ maxWidth: 110 }} />
        </div>
      ))}
    </div>
  )
}

export function StageBadge({ stage }: { stage: string }) {
  const s = STAGES[stage] || STAGES.new
  return <span className={`badge b-${stage}`}>{s.label}</span>
}

export function CopyButton({ text, label = 'Copy', className = 'btn sm' }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type='button'
      className={className}
      onClick={() => {
        navigator.clipboard?.writeText(text)
        setDone(true)
        setTimeout(() => setDone(false), 1600)
      }}
    >
      {done ? 'Copied' : label}
    </button>
  )
}

export function SubmitButton({
  label,
  busyLabel,
  loading,
  className = 'btn',
  disabled,
}: {
  label: string
  busyLabel?: string
  loading?: boolean
  className?: string
  disabled?: boolean
}) {
  return (
    <button className={className} type='submit' disabled={loading || disabled}>
      {loading ? busyLabel || 'Please wait...' : label}
    </button>
  )
}

export function ConfirmButton({
  label,
  ask,
  onConfirm,
  className = 'btn danger sm',
  loading,
}: {
  label: string
  ask?: string
  onConfirm: () => Promise<void> | void
  className?: string
  loading?: boolean
}) {
  const [busy, setBusy] = useState(false)
  const isBusy = busy || loading
  return (
    <button
      type='button'
      className={className}
      disabled={isBusy}
      onClick={async () => {
        if (ask && !window.confirm(ask)) return
        setBusy(true)
        try {
          await onConfirm()
        } finally {
          setBusy(false)
        }
      }}
    >
      {isBusy ? 'Please wait...' : label}
    </button>
  )
}

export function DocUploadField({
  kind,
  label,
  doc,
  onUpload,
  onDelete,
}: {
  kind: string
  label: string
  doc?: any
  onUpload: (kind: string, file: File) => Promise<void>
  onDelete: (fileId: number) => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    try {
      await onUpload(kind, file)
    } finally {
      setBusy(false)
      e.target.value = ''
    }
  }
  const isImg = doc && /\.(jpe?g|png|webp)$/i.test(doc.original_name || '')
  return (
    <div className='doc-box'>
      <div className='doc-box-head'>
        <b>{label}</b>
        {doc ? <span className='badge b-live'>Uploaded</span> : <span className='badge'>Missing</span>}
      </div>
      {doc ? (
        <div className='doc-box-preview'>
          {isImg && <img src={fileUrl(doc.id)} alt={label} />}
          <div className='doc-box-meta'>
            <div className='small' style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {doc.original_name}
            </div>
            <div className='muted small'>{Math.round((doc.size_bytes || 0) / 1024)} KB</div>
          </div>
        </div>
      ) : (
        <div className='muted small'>Not uploaded yet</div>
      )}
      <div className='doc-box-actions'>
        {doc && (
          <>
            <a className='btn ghost sm' href={fileUrl(doc.id)} target='_blank' rel='noreferrer'>
              View
            </a>
            <ConfirmButton
              label='Delete'
              ask={`Delete ${label}?`}
              className='btn danger sm'
              onConfirm={() => onDelete(doc.id)}
            />
          </>
        )}
        <label className='btn sm' style={{ margin: 0, cursor: busy ? 'not-allowed' : 'pointer' }}>
          {busy ? 'Uploading...' : doc ? 'Replace' : 'Upload'}
          <input type='file' accept='.jpg,.jpeg,.png,.webp,.pdf' hidden disabled={busy} onChange={handleFile} />
        </label>
      </div>
    </div>
  )
}

export function FormDropdown({
  value,
  options,
  onChange,
  ariaLabel,
  compact = false,
}: {
  value: string
  options: { value: string; label: string }[]
  onChange: (next: string) => void
  ariaLabel?: string
  compact?: boolean
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const selected = options.find((o) => String(o.value ?? '') === String(value ?? '')) || options[0]
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  return (
    <div className={`form-dropdown${compact ? ' compact' : ''}`} ref={root}>
      <button
        type='button'
        className='form-dropdown-button'
        aria-label={ariaLabel}
        aria-haspopup='listbox'
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{selected?.label}</span>
        <span className='form-dropdown-chevron'>⌄</span>
      </button>
      {open && (
        <div className='form-dropdown-menu' role='listbox'>
          {options.map((option) => {
            const val = String(option.value ?? '')
            const isSelected = val === String(value ?? '')
            return (
              <button
                type='button'
                role='option'
                aria-selected={isSelected}
                className={isSelected ? 'selected' : ''}
                key={val}
                onClick={() => {
                  onChange(val)
                  setOpen(false)
                }}
              >
                {option.label}
                {isSelected && <span>✓</span>}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function DiscountTypeSelect({
  value,
  productName,
  onChange,
}: {
  value: 'percent' | 'flat'
  productName: string
  onChange: (next: 'percent' | 'flat') => void
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  return (
    <div className='discount-select' ref={root}>
      <button
        type='button'
        className='discount-select-button'
        aria-label={`${productName} discount type`}
        aria-haspopup='listbox'
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{value === 'flat' ? 'Flat amount' : 'Percentage'}</span>
        <span className='discount-chevron'>⌄</span>
      </button>
      {open && (
        <div className='discount-select-menu' role='listbox'>
          <button
            type='button'
            role='option'
            aria-selected={value === 'percent'}
            className={value === 'percent' ? 'selected' : ''}
            onClick={() => {
              onChange('percent')
              setOpen(false)
            }}
          >
            Percentage <small>%</small>
          </button>
          <button
            type='button'
            role='option'
            aria-selected={value === 'flat'}
            className={value === 'flat' ? 'selected' : ''}
            onClick={() => {
              onChange('flat')
              setOpen(false)
            }}
          >
            Flat amount <small>₹</small>
          </button>
        </div>
      )}
    </div>
  )
}

export function ProductCouponTable({
  partnerId,
  partner,
  coupon,
  products,
  companies,
  selectedProducts,
  productDiscounts,
  onSaved,
}: {
  partnerId: number
  partner: any
  coupon?: any
  products: any[]
  companies: any[]
  selectedProducts: string[]
  productDiscounts: any[]
  onSaved?: (msg: string, isErr?: boolean) => void
}) {
  const defaultExpiry = useMemo(() => {
    if (coupon?.expired_at) return String(coupon.expired_at).slice(0, 10)
    return new Date(Date.now() + 183 * 86400000).toISOString().slice(0, 10)
  }, [coupon])

  const [couponCode, setCouponCode] = useState(coupon?.coupon_code || partner?.ref_code || '')
  const [title, setTitle] = useState(coupon?.title || 'RAG Pro Partner Discount')
  const [discountType, setDiscountType] = useState<'percent' | 'flat'>(coupon?.discount_type === 'flat' ? 'flat' : 'percent')
  const [discount, setDiscount] = useState(String(coupon?.discount ?? 0))
  const [maxUsage, setMaxUsage] = useState(String(coupon?.max_usage_count || 1000))
  const [expiredAt, setExpiredAt] = useState(defaultExpiry)
  const [scope, setScope] = useState<'ALL' | 'SPECIFIC_PRODUCTS'>(
    coupon?.scope === 'ALL' ? 'ALL' : 'SPECIFIC_PRODUCTS'
  )
  const [isActive, setIsActive] = useState(coupon ? coupon.is_active !== false : true)

  const [selected, setSelected] = useState<Set<string>>(() => new Set((selectedProducts || []).map(String)))
  const [discMap, setDiscMap] = useState<Record<string, { discount_type: 'percent' | 'flat'; discount: string }>>(() => {
    const m: Record<string, { discount_type: 'percent' | 'flat'; discount: string }> = {}
    for (const entry of productDiscounts || []) {
      m[String(entry.product_id)] = {
        discount_type: entry.discount_type === 'flat' ? 'flat' : 'percent',
        discount: String(entry.discount ?? ''),
      }
    }
    return m
  })

  const [companyFilter, setCompanyFilter] = useState(() =>
    (companies || []).some((item) => item.name === 'Gomzi Nutrition') ? 'Gomzi Nutrition' : 'ALL'
  )
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const visible = useMemo(() => {
    if (companyFilter === 'ALL') return products || []
    return (products || []).filter((p) => (p.company || 'Other') === companyFilter)
  }, [products, companyFilter])

  const toggleProduct = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleSave = async () => {
    if (saving) return
    setSaving(true)
    setMsg('')
    setErr('')
    const selectedIds = Array.from(selected)
    const productDiscountsPayload = selectedIds.map((id) => ({
      product_id: id,
      discount_type: discMap[id]?.discount_type || discountType,
      discount: Number(discMap[id]?.discount !== undefined && discMap[id]?.discount !== '' ? discMap[id].discount : discount || 0),
    }))
    const res = await ppRequest(`sales/partners/${partnerId}/products`, {
      method: 'POST',
      body: {
        coupon_code: couponCode.trim().toUpperCase(),
        title: title.trim(),
        discount_type: discountType,
        discount: Number(discount || 0),
        max_usage_count: Number(maxUsage || 1000),
        expired_at: expiredAt,
        scope,
        is_active: isActive,
        products: selectedIds,
        product_discounts: productDiscountsPayload,
      },
    })
    setSaving(false)
    if (res.ok) {
      const m = res.data.message || 'Partner coupon saved.'
      setMsg(m)
      onSaved?.(m, false)
    } else {
      const e = res.data.message || res.data.error || 'Could not save the coupon.'
      setErr(e)
      onSaved?.(e, true)
    }
  }

  return (
    <div className='card coupon-editor'>
      {msg && <div className='flash flash-ok'>{msg}</div>}
      {err && <div className='flash flash-err'>{err}</div>}
      <div className='coupon-section-head'>
        <div>
          <h2>Coupon details</h2>
          <p>Configure the partner coupon, validity and eligible products.</p>
        </div>
        <span className={`coupon-status ${isActive ? '' : 'off'}`}>{isActive ? 'Active coupon' : 'Inactive'}</span>
      </div>

      <div className='coupon-details-grid'>
        <label className='f'>
          Coupon code
          <input
            className='i'
            required
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
          />
        </label>
        <label className='f'>
          Title
          <input className='i' required value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className='f'>
          Discount type
          <FormDropdown
            value={discountType}
            ariaLabel='Discount type'
            onChange={(v) => setDiscountType(v === 'flat' ? 'flat' : 'percent')}
            options={[
              { value: 'percent', label: 'Percentage' },
              { value: 'flat', label: 'Flat amount' },
            ]}
          />
        </label>
        <label className='f'>
          Discount
          <input className='i' type='number' min='0' step='0.01' required value={discount} onChange={(e) => setDiscount(e.target.value)} />
        </label>
        <label className='f'>
          Maximum usage
          <input className='i' type='number' min='1' required value={maxUsage} onChange={(e) => setMaxUsage(e.target.value)} />
        </label>
        <label className='f'>
          Coupon expiry date
          <input className='i' type='date' required value={expiredAt} onChange={(e) => setExpiredAt(e.target.value)} />
        </label>
        <label className='f'>
          Product scope
          <FormDropdown
            value={scope}
            ariaLabel='Product scope'
            onChange={(v) => setScope(v === 'SPECIFIC_PRODUCTS' ? 'SPECIFIC_PRODUCTS' : 'ALL')}
            options={[
              { value: 'ALL', label: 'All active products' },
              { value: 'SPECIFIC_PRODUCTS', label: 'Only selected products' },
            ]}
          />
        </label>
        <label className='coupon-active'>
          <input type='checkbox' checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          <span>
            <strong>Coupon active</strong>
            <small>Customers can apply this coupon at checkout.</small>
          </span>
        </label>
      </div>

      <div className='product-section-head'>
        <div>
          <h2>Eligible products</h2>
          <p>Choose the products and set their individual coupon discounts.</p>
        </div>
      </div>

      <div className='product-toolbar'>
        <label className='f'>
          Filter by company
          <FormDropdown
            value={companyFilter}
            ariaLabel='Filter by company'
            onChange={setCompanyFilter}
            options={[
              { value: 'ALL', label: 'All companies' },
              ...(companies || []).map((item) => ({
                value: item.name,
                label: `${item.name} (${(products || []).filter((p) => p.company === item.name).length})`,
              })),
            ]}
          />
        </label>
        <span className='product-count'>
          Showing <strong>{visible.length}</strong> of {(products || []).length} products
        </span>
      </div>

      <div className='tbox'>
        <table className='t product-table'>
          <thead>
            <tr>
              <th>Select</th>
              <th>Image</th>
              <th>Product</th>
              <th>Company</th>
              <th>Category</th>
              <th>Price</th>
              <th>Discount type</th>
              <th>Discount</th>
            </tr>
          </thead>
          <tbody>
            {!(products || []).length && (
              <tr>
                <td colSpan={8} className='muted'>
                  No active products were found in the database.
                </td>
              </tr>
            )}
            {visible.map((p) => {
              const pid = String(p.id)
              const isChecked = selected.has(pid)
              const entry = discMap[pid] || { discount_type: 'percent' as const, discount: String(discount ?? 0) }
              return (
                <tr key={pid}>
                  <td>
                    <input
                      className='product-check'
                      type='checkbox'
                      checked={isChecked}
                      onChange={() => toggleProduct(pid)}
                      aria-label={`Select ${p.name}`}
                    />
                  </td>
                  <td>
                    <span className='product-thumb'>
                      <img src={p.imageUrl || p.image} alt={p.name} loading='lazy' />
                    </span>
                  </td>
                  <td className='product-name'>
                    <strong>{p.name}</strong>
                  </td>
                  <td>{p.company || 'Other'}</td>
                  <td>{p.category || '—'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{inr(p.price)}</td>
                  <td>
                    <DiscountTypeSelect
                      value={entry.discount_type}
                      productName={p.name}
                      onChange={(next) =>
                        setDiscMap((prev) => ({
                          ...prev,
                          [pid]: {
                            discount_type: next,
                            discount: prev[pid]?.discount ?? String(discount ?? 0),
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
                      step='0.01'
                      value={entry.discount}
                      aria-label={`${p.name} discount`}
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
                  </td>
                </tr>
              )
            })}
            {!!(products || []).length && visible.length === 0 && (
              <tr>
                <td colSpan={8} className='muted'>
                  No products found for this company.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className='coupon-savebar'>
        <p>Gomzi Nutrition products are selected by default. Product selections are ignored when the scope is &ldquo;All active products&rdquo;.</p>
        <button type='button' className='btn' disabled={saving} onClick={handleSave}>
          {saving ? 'Saving...' : 'Save partner coupon'}
        </button>
      </div>
    </div>
  )
}
