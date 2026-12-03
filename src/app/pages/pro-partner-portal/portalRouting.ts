export const PRO_PARTNER_ROOT_SEGMENTS = new Set([
  'admin',
  'sales',
  'partner',
  'forgot',
  'reset',
  'password',
  'agreement',
  'login',
  'apply',
])

/**
 * Returns true when the URL points to the public Pro Partner application page,
 * including referral links on the root or `/pro-partner` path (`/?ref=CODE`).
 */
export function isProPartnerApplyLocation(pathname: string, search: string): boolean {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/'
  if (
    cleanPath === '/apply' ||
    cleanPath.startsWith('/apply/') ||
    cleanPath === '/pro-partner/apply' ||
    cleanPath === '/rag/pro-partner/apply'
  ) {
    return true
  }
  if (cleanPath === '/' || cleanPath === '/pro-partner') {
    const params = new URLSearchParams(search || '')
    return params.has('ref') || Boolean((params.get('ref_code') || '').trim())
  }
  return false
}

/**
 * Returns true for any route owned by the standalone Pro-Partner Portal flow.
 */
export function isProPartnerPortalLocation(pathname: string, search: string): boolean {
  if (isProPartnerApplyLocation(pathname, search)) return true
  const firstSegment = (pathname || '/').split('/')[1] || ''
  return PRO_PARTNER_ROOT_SEGMENTS.has(firstSegment)
}
