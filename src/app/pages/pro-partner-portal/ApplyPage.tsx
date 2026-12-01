import React, { Suspense, lazy, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ppRequest } from './api'

const GomziPartnerLanding = lazy(() => import('./partner-landing/GomziPartnerLanding'))

function buildExternalLandingRedirect(targetBase: string, refCode: string, sourceParam: string): string | null {
  const trimmed = String(targetBase || '').trim()
  if (!trimmed || typeof window === 'undefined') return null
  try {
    const dest = new URL(trimmed)
    if (!['http:', 'https:'].includes(dest.protocol) || dest.origin === window.location.origin) {
      return null
    }
    if (refCode && !dest.searchParams.get('ref')) dest.searchParams.set('ref', refCode)
    if (sourceParam && !dest.searchParams.get('source')) dest.searchParams.set('source', sourceParam)
    return dest.href
  } catch {
    return null
  }
}

export default function ApplyPage() {
  const [params] = useSearchParams()
  const refCode = (params.get('ref') || params.get('ref_code') || '').trim()
  const sourceParam = (params.get('source') || '').trim()
  const [referrer, setReferrer] = useState<{ name: string; role?: string; ref_code?: string } | null>(null)

  const configuredExternalUrl =
    typeof process !== 'undefined' && process.env?.VITE_PARTNER_LANDING_URL
      ? String(process.env.VITE_PARTNER_LANDING_URL)
      : ''
  const immediateRedirect = buildExternalLandingRedirect(configuredExternalUrl, refCode, sourceParam)

  useEffect(() => {
    if (immediateRedirect && typeof window !== 'undefined') {
      window.location.replace(immediateRedirect)
      return
    }
    let cancelled = false
    const query = refCode ? `apply?ref=${encodeURIComponent(refCode)}` : 'apply'
    ppRequest(query).then((res) => {
      if (cancelled || !res.ok) return
      const externalUrl = buildExternalLandingRedirect(res.data?.redirect_url || '', refCode, sourceParam)
      if (externalUrl && typeof window !== 'undefined') {
        window.location.replace(externalUrl)
        return
      }
      setReferrer(res.data?.referrer || null)
    })
    return () => {
      cancelled = true
    }
  }, [immediateRedirect, refCode, sourceParam])

  if (immediateRedirect) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontFamily: 'sans-serif' }}>
        Redirecting to RAG Pro Partner application page...
      </div>
    )
  }

  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            fontFamily: 'system-ui, sans-serif',
            color: '#5b2c1e',
            background: '#fbf8f6',
          }}
        >
          Loading RAG Pro Partner application page...
        </div>
      }
    >
      <GomziPartnerLanding refCode={refCode} sourceParam={sourceParam} initialReferrer={referrer} />
    </Suspense>
  )
}
