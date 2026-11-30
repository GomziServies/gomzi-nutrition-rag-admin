import React, { useState } from 'react'
import { ppRequest } from './api'
import { ConfirmButton, CopyButton, FormDropdown, PortalShell, PortalSkeleton, SubmitButton } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function AdminTeamPage() {
  const { user, data, loading, error, reload } = usePortalData<any>('admin/team')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [refCode, setRefCode] = useState('')
  const [role, setRole] = useState('sales')
  const [adding, setAdding] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (adding) return
    setAdding(true)
    setMsg('')
    setErr('')
    const res = await ppRequest('admin/team/add', {
      method: 'POST',
      body: { name, email, phone, ref_code: refCode, role },
    })
    setAdding(false)
    if (res.ok) {
      setMsg(res.data?.message || 'Team member added.')
      setName('')
      setEmail('')
      setPhone('')
      setRefCode('')
      reload()
    } else {
      setErr(res.data?.message || 'Could not add team member.')
    }
  }

  const toggleMember = async (id: number) => {
    setMsg('')
    setErr('')
    const res = await ppRequest(`admin/team/${id}/toggle`, { method: 'POST' })
    if (res.ok) {
      setMsg(res.data?.message || 'Updated.')
      reload()
    } else setErr(res.data?.message || 'Failed.')
  }

  const resetMember = async (id: number) => {
    setMsg('')
    setErr('')
    const res = await ppRequest(`admin/team/${id}/reset`, { method: 'POST' })
    if (res.ok) setMsg(res.data?.message || 'Reset email sent.')
    else setErr(res.data?.message || 'Failed.')
  }

  return (
    <PortalShell user={user} title='Sales &amp; admin team' flash={msg} flashErr={err || error}>
      {loading ? (
        <PortalSkeleton />
      ) : (
        <div className='row'>
          <div className='col-2'>
            <div className='tbox'>
              <table className='t'>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Ref link</th>
                    <th>Leads</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(data?.team || []).map((m: any) => {
                    const refLink = m.ref_code ? `${data.refPrefix || ''}${m.ref_code}` : ''
                    return (
                      <tr key={m.id}>
                        <td>
                          <b>{m.name}</b>
                          <div className='muted small'>
                            {m.email} {m.phone ? `· ${m.phone}` : ''}
                          </div>
                        </td>
                        <td>{m.role}</td>
                        <td>
                          {refLink ? (
                            <div className='row' style={{ gap: 6, alignItems: 'center' }}>
                              <code>{m.ref_code}</code>
                              <CopyButton text={refLink} />
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>{m.via_link ?? m.leads ?? 0}</td>
                        <td>
                          {m.active ? (
                            <span className='badge b-live'>Active</span>
                          ) : (
                            <span className='badge b-rejected'>Disabled</span>
                          )}
                        </td>
                        <td>
                          <div className='row' style={{ gap: 6 }}>
                            <ConfirmButton
                              label={m.active ? 'Disable' : 'Enable'}
                              ask={`${m.active ? 'Disable' : 'Enable'} ${m.name}?`}
                              className={m.active ? 'btn danger sm' : 'btn sm'}
                              onConfirm={() => toggleMember(m.id)}
                            />
                            <ConfirmButton
                              label='Reset PW'
                              ask={`Send password reset to ${m.email}?`}
                              className='btn ghost sm'
                              onConfirm={() => resetMember(m.id)}
                            />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className='col'>
            <div className='card'>
              <h2>Add team member</h2>
              <form onSubmit={handleAdd}>
                <label className='f'>
                  Full name
                  <input className='i' required value={name} onChange={(e) => setName(e.target.value)} />
                </label>
                <label className='f'>
                  Email
                  <input className='i' type='email' required value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
                <label className='f'>
                  Phone
                  <input className='i' value={phone} onChange={(e) => setPhone(e.target.value)} />
                </label>
                <label className='f'>
                  Referral link name (optional)
                  <input
                    className='i'
                    value={refCode}
                    onChange={(e) => setRefCode(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    placeholder='Auto-generated if blank'
                  />
                </label>
                <label className='f'>
                  Role
                  <FormDropdown
                    value={role}
                    ariaLabel='Role'
                    onChange={setRole}
                    options={[
                      { value: 'sales', label: 'Sales' },
                      { value: 'owner', label: 'Owner' },
                    ]}
                  />
                </label>
                <SubmitButton label='Add &amp; email login' busyLabel='Adding...' loading={adding} />
              </form>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  )
}
