import React, { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { buildCameThroughOptions, dt, getCameThroughValue, inr, parseCameThroughPayload, ppRequest } from './api'
import { ConfirmButton, FormDropdown, PortalShell, PortalSkeleton } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function AdminPartnersPage() {
  const [params, setParams] = useSearchParams()
  const search = params.get('search') || ''
  const [searchInput, setSearchInput] = useState(search)
  const endpoint = `admin/partners${search ? `?search=${encodeURIComponent(search)}` : ''}`
  const { user, data, loading, error, reload } = usePortalData<any>(endpoint, [search])
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [editingLeadId, setEditingLeadId] = useState<number | null>(null)
  const [cameThroughVal, setCameThroughVal] = useState('src:direct')
  const [savingCameThrough, setSavingCameThrough] = useState(false)

  const startEditCameThrough = (p: any) => {
    if (!p.lead_id) return
    setEditingLeadId(p.lead_id)
    setCameThroughVal(getCameThroughValue(p, cameThroughUsers))
  }

  const saveCameThrough = async (leadId: number) => {
    if (savingCameThrough || !cameThroughVal) return
    setSavingCameThrough(true)
    setMsg('')
    setErr('')
    const res = await ppRequest(`sales/leads/${leadId}/came-through`, {
      method: 'POST',
      body: parseCameThroughPayload(cameThroughVal),
    })
    setSavingCameThrough(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Came through updated.')
      setEditingLeadId(null)
      reload()
    } else {
      setErr(res.data?.message || 'Failed to update Came through.')
    }
  }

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
  const cameThroughUsers = data?.cameThroughUsers || []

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
                  <th>Came through</th>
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
                    <td colSpan={10} className='muted'>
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
                      <td className='small'>
                        {editingLeadId === p.lead_id && p.lead_id ? (
                          <div className='came-through-editor'>
                            <FormDropdown
                              compact
                              value={cameThroughVal}
                              ariaLabel={`Came through for ${p.name}`}
                              onChange={setCameThroughVal}
                              options={buildCameThroughOptions(cameThroughUsers)}
                            />
                            <button
                              type='button'
                              className='btn sm'
                              disabled={savingCameThrough}
                              onClick={() => saveCameThrough(p.lead_id)}
                            >
                              {savingCameThrough ? 'Saving...' : 'Save'}
                            </button>
                            <button
                              type='button'
                              className='btn sm ghost'
                              disabled={savingCameThrough}
                              onClick={() => setEditingLeadId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className='came-through-cell'>
                            <span>{p.source_label || 'Direct'}</span>
                            {p.lead_id && (
                              <button
                                type='button'
                                className='came-through-edit-btn'
                                title='Change Came through'
                                aria-label={`Change Came through for ${p.name}`}
                                onClick={() => startEditCameThrough(p)}
                              >
                                <svg viewBox='0 0 24 24' aria-hidden='true'>
                                  <path d='M12 20h9M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z' />
                                </svg>
                              </button>
                            )}
                          </div>
                        )}
                      </td>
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
