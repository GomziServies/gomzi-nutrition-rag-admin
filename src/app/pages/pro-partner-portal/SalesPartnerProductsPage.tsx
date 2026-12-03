import React from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { PortalShell, PortalSkeleton, ProductCouponTable } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function SalesPartnerProductsPage() {
  const { pathname } = useLocation()
  const isAdminView = pathname.startsWith('/admin')
  const { id } = useParams<{ id: string }>()
  const { user, data, loading, error, reload } = usePortalData<any>(`sales/partners/${id}/products`, [id])

  return (
    <PortalShell
      user={user}
      title={data?.partner ? `${data.partner.name} — Coupon & Products` : 'Coupon & Products'}
      flashErr={error}
    >
      <div style={{ marginBottom: 14 }}>
        <Link className='btn ghost sm' to={isAdminView ? '/admin/partners' : '/sales/partners'}>
          {isAdminView ? '← Back to Partners' : '← Back to Live partners'}
        </Link>
      </div>
      {loading ? (
        <PortalSkeleton />
      ) : data?.partner ? (
        <ProductCouponTable
          partnerId={Number(id)}
          partner={data.partner}
          coupon={data.coupon}
          products={data.products || []}
          companies={data.companies || []}
          selectedProducts={data.selectedProducts || []}
          productDiscounts={data.productDiscounts || []}
          onSaved={(_m, isErr) => {
            if (!isErr) reload()
          }}
        />
      ) : null}
    </PortalShell>
  )
}
