import React, { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { buildCameThroughOptions, dt, exportUrl, getCameThroughValue, parseCameThroughPayload, ppRequest, STAGES } from './api'
import { ConfirmButton, FormDropdown, PortalShell, PortalSkeleton, StageBadge, Stat } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function SalesLeadsPage() {
  const { pathname } = useLocation()
  const isAdminView = pathname.startsWith('/admin')
  const basePath = isAdminView ? '/admin/applications' : '/sales'
  const leadPath = (leadId: number) => (isAdminView ? `/admin/applications/${leadId}` : `/sales/lead/${leadId}`)
  const productsPath = (partnerId: number) => (isAdminView ? `/admin/partners/${partnerId}/products` : `/sales/partner/${partnerId}/products`)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const stage = params.get('stage') || ''
  const via = params.get('via') || ''
  const from = params.get('from') || ''
  const to = params.get('to') || ''
  const q = params.get('q') || ''

  const [searchInput, setSearchInput] = useState(q)
  const [stageInput, setStageInput] = useState(stage)
  const [viaInput, setViaInput] = useState(via)
  const [fromInput, setFromInput] = useState(from)
  const [toInput, setToInput] = useState(to)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [editingLeadId, setEditingLeadId] = useState<number | null>(null)
  const [cameThroughVal, setCameThroughVal] = useState('src:direct')
  const [savingCameThrough, setSavingCameThrough] = useState(false)

  const qs = new URLSearchParams()
  if (stage) qs.set('stage', stage)
  if (via) qs.set('via', via)
  if (from) qs.set('from', from)
  if (to) qs.set('to', to)
  if (q) qs.set('q', q)

  const endpoint = `sales/leads${qs.toString() ? `?${qs.toString()}` : ''}`
  const { user, data, loading, error, reload } = usePortalData<any>(endpoint, [stage, via, from, to, q])
  const stats = data?.stats || {}
  const leads = data?.leads || []
  const bySource = data?.bySource || []
  const cameThroughUsers = data?.cameThroughUsers || []
  const stageCounts = stats.stageCounts || {}
  const total = stats.total ?? 0
  const referred = stats.referred ?? 0

  const applyFilter = (e: React.FormEvent) => {
    e.preventDefault()
    const next = new URLSearchParams()
    if (searchInput.trim()) next.set('q', searchInput.trim())
    if (stageInput) next.set('stage', stageInput)
    if (viaInput) next.set('via', viaInput)
    if (fromInput) next.set('from', fromInput)
    if (toInput) next.set('to', toInput)
    setParams(next)
  }

  const clearFilters = () => {
    setSearchInput('')
    setStageInput('')
    setViaInput('')
    setFromInput('')
    setToInput('')
    setParams(new URLSearchParams())
  }

  const createAccount = async (leadId: number) => {
    setMsg('')
    setErr('')
    const res = await ppRequest(`sales/leads/${leadId}/create-account`, { method: 'POST' })
    if (res.ok) {
      setMsg(res.data?.message || 'Partner account created.')
      reload()
    } else setErr(res.data?.message || 'Could not create partner account.')
  }

  const startEditCameThrough = (lead: any) => {
    setEditingLeadId(lead.id)
    setCameThroughVal(getCameThroughValue(lead, cameThroughUsers))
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

  const srcName = (s: any) => {
    if (s.uid) {
      const prefix = s.urole === 'partner' ? 'Partner: ' : s.urole === 'owner' ? 'Owner: ' : 'Sales: '
      return prefix + s.uname
    }
    const raw = String(s.source || 'direct')
    return 'Source: ' + raw.charAt(0).toUpperCase() + raw.slice(1)
  }

  const hasFilter = Boolean(q || stage || via || from || to)

  return (
    <PortalShell user={user} flash={msg} flashErr={err || error}>
      <div className='row' style={{ justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 14 }}>
        <div>
          <h1 className='pt'>Applications</h1>
          <p className='sub' style={{ margin: 0 }}>
            {isAdminView || user?.role === 'owner'
              ? 'Every trainer who filled the form.'
              : 'Applications received through your personal referral link.'}
          </p>
        </div>
        <a className='btn ghost' href={exportUrl(`sales/export-csv${stage ? `?stage=${stage}` : ''}`)}>
          Download CSV
        </a>
      </div>

      {loading ? (
        <PortalSkeleton variant='overview' />
      ) : (
        <>
          <div className='stats'>
            <Stat label='Today' value={stats.today ?? 0} />
            <Stat label='This week' value={stats.week ?? 0} />
            <Stat label='This month' value={stats.month ?? 0} />
            <Stat label='All time' value={total} sub={`${referred} via a person · ${total - referred} direct`} />
            <Stat label='Waiting for call' value={stageCounts.new || 0} sub='New, not called yet' />
            <Stat label='Live partners' value={stageCounts.live || 0} dark />
          </div>

          <div className='row'>
            <div className='col-2'>
              <form className='filters' onSubmit={applyFilter}>
                <label className='f'>
                  Search
                  <input
                    className='i'
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder='Name, phone, email, city, Instagram'
                  />
                </label>
                <label className='f'>
                  Stage
                  <FormDropdown
                    compact
                    value={stageInput}
                    ariaLabel='Filter applications by stage'
                    onChange={setStageInput}
                    options={[
                      { value: '', label: 'All stages' },
                      ...Object.entries(STAGES).map(([value, info]) => ({
                        value,
                        label: `${info.label} (${stageCounts[value] || 0})`,
                      })),
                    ]}
                  />
                </label>
                <label className='f'>
                  Came through
                  <FormDropdown
                    value={viaInput}
                    ariaLabel='Filter applications by source'
                    onChange={setViaInput}
                    options={[
                      { value: '', label: 'Everyone' },
                      { value: 'referred', label: 'Through a person (sales / partner)' },
                      { value: 'direct', label: 'Not through anyone (direct, ads, social)' },
                      ...bySource.map((s: any) => ({
                        value: s.uid ? String(s.uid) : `src:${s.source}`,
                        label: srcName(s),
                      })),
                    ]}
                  />
                </label>
                <label className='f'>
                  From
                  <input className='i' type='date' value={fromInput} onChange={(e) => setFromInput(e.target.value)} />
                </label>
                <label className='f'>
                  To
                  <input className='i' type='date' value={toInput} onChange={(e) => setToInput(e.target.value)} />
                </label>
                <button className='btn' type='submit'>
                  Filter
                </button>
                {hasFilter && (
                  <button type='button' className='btn ghost' onClick={clearFilters}>
                    Clear
                  </button>
                )}
              </form>

              <p className='small muted' style={{ margin: '0 0 8px' }}>
                {leads.length} application{leads.length === 1 ? '' : 's'} shown
              </p>

              <div className='tbox'>
                <table className='t'>
                  <thead>
                    <tr>
                      <th>Applied</th>
                      <th>Name</th>
                      <th>City</th>
                      <th>Clients</th>
                      <th>Came through</th>
                      <th>Stage</th>
                      <th>Accepted by</th>
                      <th>Partner account</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!leads.length && (
                      <tr>
                        <td colSpan={9} className='muted'>
                          No applications match these filters yet.
                        </td>
                      </tr>
                    )}
                    {leads.map((l: any) => (
                      <tr
                        key={l.id}
                        className='click'
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest('a, button, input, select, textarea, form')) return
                          navigate(leadPath(l.id))
                        }}
                      >
                        <td className='small'>{dt(l.created_at)}</td>
                        <td>
                          <Link to={leadPath(l.id)}>
                            <strong>{l.name}</strong>
                          </Link>
                          <div className='small muted'>
                            {l.phone} · {l.instagram}
                          </div>
                        </td>
                        <td>{l.city}</td>
                        <td>{l.clients_range}</td>
                        <td className='small' onClick={user?.role === 'owner' ? (e) => e.stopPropagation() : undefined}>
                          {user?.role === 'owner' && editingLeadId === l.id ? (
                            <div className='came-through-editor'>
                              <FormDropdown
                                compact
                                value={cameThroughVal}
                                ariaLabel={`Came through for ${l.name}`}
                                onChange={setCameThroughVal}
                                options={buildCameThroughOptions(cameThroughUsers)}
                              />
                              <button
                                type='button'
                                className='btn sm'
                                disabled={savingCameThrough}
                                onClick={() => saveCameThrough(l.id)}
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
                              <span>{l.source_label || l.source || 'Direct'}</span>
                              {user?.role === 'owner' && (
                                <button
                                  type='button'
                                  className='came-through-edit-btn'
                                  title='Change Came through'
                                  aria-label={`Change Came through for ${l.name}`}
                                  onClick={() => startEditCameThrough(l)}
                                >
                                  <svg viewBox='0 0 24 24' aria-hidden='true'>
                                    <path d='M12 20h9M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z' />
                                  </svg>
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                        <td>
                          <StageBadge stage={l.stage} />
                        </td>
                        <td className='small'>{l.accepted_by_name || '—'}</td>
                        <td className='small'>
                          {l.partner_user_id ? (
                            <span className='ok'>✓ Created</span>
                          ) : ['agreement_sent', 'live'].includes(l.stage) ? (
                            <ConfirmButton
                              label='Create account'
                              ask={`Create a partner login, temporary password and coupon for ${l.name}, then email the details to ${l.email}?`}
                              className='btn sm'
                              onConfirm={() => createAccount(l.id)}
                            />
                          ) : (
                            <span className='muted'>Send agreement first</span>
                          )}
                        </td>
                        <td>
                          <div className='action-icons'>
                            {l.partner_user_id && (
                              <Link
                                className='icon-btn green'
                                to={productsPath(l.partner_user_id)}
                                title='Manage coupon products'
                                aria-label='Manage coupon products'
                              >
                                <svg viewBox='0 0 24 24' aria-hidden='true'>
                                  <path d='M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M17 8v6M14 11h6' />
                                </svg>
                              </Link>
                            )}
                            <Link
                              className='icon-btn brown'
                              to={leadPath(l.id)}
                              title='View application and coupon'
                              aria-label='View application and coupon'
                            >
                              <svg viewBox='0 0 24 24' aria-hidden='true'>
                                <path d='M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z' />
                                <circle cx='12' cy='12' r='3' />
                              </svg>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className='col'>
              <div className='card'>
                <h2>Where applications came from</h2>
                <div className='tbox'>
                  <table className='t'>
                    <thead>
                      <tr>
                        <th>Through</th>
                        <th>Applied</th>
                        <th>Live</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!bySource.length && (
                        <tr>
                          <td colSpan={3} className='muted'>
                            No data yet.
                          </td>
                        </tr>
                      )}
                      {bySource.map((s: any) => (
                        <tr key={`${s.gk}_${s.gs}`}>
                          <td>
                            {s.uid
                              ? srcName(s)
                              : String(s.source || 'direct').charAt(0).toUpperCase() +
                                String(s.source || 'direct').slice(1)}
                          </td>
                          <td>
                            <strong>{s.n}</strong>
                          </td>
                          <td>{s.live}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className='card'>
                <h2>Pipeline</h2>
                {Object.keys(STAGES).map((k) => {
                  const n = stageCounts[k] || 0
                  return (
                    <div key={k}>
                      <div
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '6px 0' }}
                      >
                        <Link to={`${basePath}?stage=${k}`} style={{ textDecoration: 'none' }}>
                          <StageBadge stage={k} />
                        </Link>
                        <strong>{n}</strong>
                      </div>
                      <div className='bar' style={{ marginBottom: 8 }}>
                        <span style={{ width: (total ? Math.round((n / total) * 100) : 0) + '%' }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </PortalShell>
  )
}
