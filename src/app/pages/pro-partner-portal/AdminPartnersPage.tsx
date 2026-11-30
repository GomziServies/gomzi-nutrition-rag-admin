import React, { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { dt, inr, ppRequest } from './api'
import { ConfirmButton, PortalShell, PortalSkeleton } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function AdminPartnersPage() {
  const [params, setParams] = useSearchParams()
  const search = params.get('search') || ''
  const [searchInput, setSearchInput] = useState(search)
  const endpoint = `admin/partners${search ? `?search=${encodeURIComponent(search)}` : ''}`
  const { user, data, loading, error, reload } = usePortalData<any>(endpoint, [search])
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const next = new URLSearchParams()
    if (searchInput.trim()) next.set('search', searchInput.trim())
    setParams(next)
  }

  const togglePartner = async (id: number) => {
    setMsg('')
    setErr('')
    const res = await ppRequest(`admin/partners/${id}/toggle`, { method: 'POST' })
    if (res.ok) {
      setMsg(res.data?.message || 'Updated.')
      reload()
    } else {
      setErr(res.data?.message || 'Failed to update.')
    }
  }

  const resetPartner = async (id: number) => {
    setMsg('')
    setErr('')
    const res = await ppRequest(`admin/partners/${id}/reset`, { method: 'POST' })
    if (res.ok) setMsg(res.data?.message || 'Password reset email sent.')
    else setErr(res.data?.message || 'Failed to send reset.')
  }

  const partners = data?.partners || []

  return (
    <PortalShell user={user} title='Partners' flash={msg} flashErr={err || error}>
      <p className='sub'>
        Every trainer who accepted the agreement. <strong>Remember:</strong> create each new coupon code in your
        store&apos;s admin panel so clients can use it at checkout.
      </p>

      <form className='filters' onSubmit={handleSearch}>
        <label className='f' style={{ flex: '1 1 320px' }}>
          Search partners
          <input
            className='i'
            type='search'
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder='Name, email, phone, city, coupon or accepted by'
          />
        </label>
        <button className='btn' type='submit'>
          Search
        </button>
        {search && (
          <Link className='btn ghost' to='/admin/partners' onClick={() => setSearchInput('')}>
            Clear
          </Link>
        )}
      </form>

      {loading ? (
        <PortalSkeleton />
      ) : (
        <>
          <p className='small muted' style={{ margin: '0 0 8px' }}>
            {partners.length} partner{partners.length === 1 ? '' : 's'} shown
          </p>
          <div className='tbox'>
            <table className='t'>
              <thead>
                <tr>
                  <th>Partner</th>
                  <th>Coupon</th>
                  <th>City</th>
                  <th>Accepted by</th>
                  <th>Orders</th>
                  <th>Sales</th>
                  <th>Payout due</th>
                  <th>Last login</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {!partners.length && (
                  <tr>
                    <td colSpan={9} className='muted'>
                      {search ? 'No partners match your search.' : 'No partners yet.'}
                    </td>
                  </tr>
                )}
                {partners.map((p: any) => {
                  const code = p.coupon || p.ref_code
                  return (
                    <tr key={p.id}>
                      <td>
                        {p.lead_id ? (
                          <Link to={`/admin/applications/${p.lead_id}`}>
                            <strong>{p.name}</strong>
                          </Link>
                        ) : (
                          <strong>{p.name}</strong>
                        )}
                        {!p.active && (
                          <>
                            {' '}
                            <span className='badge b-rejected'>Suspended</span>
                          </>
                        )}
                        <div className='small muted'>{p.email}</div>
                      </td>
                      <td>
                        <strong>{code || '—'}</strong>
                      </td>
                      <td>{p.city || '—'}</td>
                      <td className='small'>{p.accepted_by_name || '—'}</td>
                      <td>{p.orders ?? 0}</td>
                      <td>{inr(p.sales)}</td>
                      <td>
                        <strong>{inr(p.due)}</strong>
                      </td>
                      <td className='small'>{dt(p.last_login)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <Link className='btn sm ghost' to={`/admin/partners/${p.id}/products`}>
                          Edit products
                        </Link>{' '}
                        <ConfirmButton
                          label='Reset password'
                          ask='Email a new temporary password?'
                          className='btn sm ghost'
                          onConfirm={() => resetPartner(p.id)}
                        />{' '}
                        <ConfirmButton
                          label={p.active ? 'Suspend' : 'Re-activate'}
                          ask='Are you sure?'
                          className={`btn sm${p.active ? ' danger' : ''}`}
                          onConfirm={() => togglePartner(p.id)}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </PortalShell>
  )
}
