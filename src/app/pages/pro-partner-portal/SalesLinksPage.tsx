import React from 'react'
import { CopyButton, PortalShell, PortalSkeleton, Stat } from './PortalShell'
import { usePortalData } from './usePortalData'

export default function SalesLinksPage() {
  const { user, data, loading, error } = usePortalData<any>('sales/links')
  const counts = data?.counts || {}
  const totalApplied = Object.values(counts).reduce((a: number, b: any) => a + Number(b || 0), 0)

  return (
    <PortalShell user={user} title='My link' flashErr={error}>
      <p className='sub'>Share this link with trainers. Every application from it is marked as coming through you.</p>
      {loading ? (
        <PortalSkeleton />
      ) : (
        <>
          {data?.link ? (
            <div className='card'>
              <div className='codebox'>
                <code>{data.link}</code>
                <div className='row' style={{ gap: 8 }}>
                  <CopyButton text={data.link} label='Copy link' />
                  <a className='btn ghost sm' href={data.link} target='_blank' rel='noreferrer'>
                    Open link →
                  </a>
                </div>
              </div>
              <p className='small muted' style={{ margin: '10px 0 0' }}>
                Tip: add your link to your WhatsApp status and Instagram bio.
              </p>
            </div>
          ) : (
            <div className='flash flash-info'>
              You don&apos;t have a personal link yet. Ask the owner to set one in Owner Admin › Sales team.
            </div>
          )}

          <div className='stats'>
            <Stat label='Applied through my link' value={totalApplied} />
            <Stat label='Became live partners' value={counts.live || 0} />
            <Stat label='Accepted by me (all)' value={data?.accepted ?? 0} />
            <Stat label='Accepted by me → live' value={data?.acceptedLive ?? 0} dark />
          </div>
        </>
      )}
    </PortalShell>
  )
}
