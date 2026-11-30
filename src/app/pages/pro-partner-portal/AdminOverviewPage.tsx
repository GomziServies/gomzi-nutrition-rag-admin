import React from 'react'
import { Link } from 'react-router-dom'
import { dShort, inr } from './api'
import { PortalShell, PortalSkeleton, Stat } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function AdminOverviewPage() {
  const { user, data, loading, error } = usePortalData<any>('admin/overview')
  const stats = data?.stats || {}

  return (
    <PortalShell user={user} title='Business overview' flashErr={error}>
      {loading ? (
        <PortalSkeleton variant='overview' />
      ) : data ? (
        <>
          <p className='sub'>
            Everything happening in the Pro Partner Program.{' '}
            {!data.emailOk && (
              <span>
                Email not configured — <Link to='/admin/settings'>connect Gmail in Settings</Link>.
              </span>
            )}
          </p>

          <div className='stats'>
            <Stat label='Applications (this month)' value={stats.applicationsMonth ?? 0} />
            <Stat
              label='Waiting for first call'
              value={stats.waitingCount ?? 0}
              sub={
                (stats.waitingCount ?? 0) > 0 ? (
                  <Link to='/admin/applications?stage=new'>Call them →</Link>
                ) : (
                  'All caught up'
                )
              }
            />
            <Stat label='Waiting to sign' value={stats.unsignedCount ?? 0} />
            <Stat label='Live partners' value={stats.livePartners ?? 0} />
            <Stat label='Partner sales (month)' value={inr(stats.monthSales)} />
            <Stat
              label='Commission owed now'
              value={inr(stats.owed)}
              dark
              sub={
                Number(stats.owed || 0) > 0 ? (
                  <Link to='/admin/payouts' style={{ color: '#E2C9AF' }}>
                    Pay out →
                  </Link>
                ) : (
                  'All settled'
                )
              }
            />
            <Stat label='In return window' value={inr(stats.pending)} />
          </div>

          <div className='row'>
            <div className='col'>
              <div className='card'>
                <h2>Waiting for first call</h2>
                {(data.waiting || []).length === 0 ? (
                  <p className='muted'>No one waiting.</p>
                ) : (
                  <div className='tbox'>
                    <table className='t'>
                      <thead>
                        <tr>
                          <th>Applicant</th>
                          <th>City</th>
                          <th>Waiting</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {data.waiting.map((w: any) => (
                          <tr key={w.id}>
                            <td>
                              <b>{w.name}</b>
                            </td>
                            <td>{w.city || '—'}</td>
                            <td>
                              {w.hrs >= 24 ? (
                                <span style={{ color: '#A12828', fontWeight: 700 }}>
                                  {Math.round(w.hrs)}h
                                </span>
                              ) : (
                                `${Math.round(w.hrs)}h`
                              )}
                            </td>
                            <td>
                              <Link className='btn sm' to={`/admin/applications/${w.id}`}>
                                Open
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className='card'>
                <h2>Agreements awaiting signature</h2>
                {(data.unsigned || []).length === 0 ? (
                  <p className='muted'>None pending.</p>
                ) : (
                  <div className='tbox'>
                    <table className='t'>
                      <thead>
                        <tr>
                          <th>Applicant</th>
                          <th>Sent on</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {data.unsigned.map((u: any) => (
                          <tr key={u.id}>
                            <td>
                              <b>{u.name}</b>
                            </td>
                            <td className='muted small'>{dShort(u.sent_at)}</td>
                            <td>
                              <Link className='btn ghost sm' to={`/admin/applications/${u.id}`}>
                                View
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className='col'>
              <div className='card'>
                <h2>Top earning partners</h2>
                {(data.top || []).length === 0 ? (
                  <p className='muted'>No orders yet.</p>
                ) : (
                  <div className='tbox'>
                    <table className='t'>
                      <thead>
                        <tr>
                          <th>Partner</th>
                          <th>Coupon</th>
                          <th>Orders</th>
                          <th>Sales</th>
                          <th>Commission</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.top.map((p: any) => (
                          <tr key={p.id}>
                            <td>
                              <b>{p.name}</b>
                              <div className='muted small'>{p.city || ''}</div>
                            </td>
                            <td>
                              <code>{p.coupon || '—'}</code>
                            </td>
                            <td>{p.orders}</td>
                            <td>{inr(p.sales)}</td>
                            <td>
                              <b>{inr(p.earned)}</b>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className='card'>
                <h2>Sales team activity</h2>
                {(data.team || []).length === 0 ? (
                  <p className='muted'>No team members yet.</p>
                ) : (
                  <div className='tbox'>
                    <table className='t'>
                      <thead>
                        <tr>
                          <th>Member</th>
                          <th>Leads</th>
                          <th>Active partners</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.team.map((m: any) => (
                          <tr key={m.id}>
                            <td>
                              <b>{m.name}</b>
                            </td>
                            <td>{m.leads}</td>
                            <td>{m.active}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </PortalShell>
  )
}
