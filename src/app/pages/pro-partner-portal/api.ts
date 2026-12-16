import { FG_GROUP_BASE_URL } from '../../constants/base_URL'

export const PP_API_BASE = `${FG_GROUP_BASE_URL}/pro-partner/v1`
const TOKEN_KEY = 'ragpp_token'

export function getToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setToken(token: string) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {}
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {}
}

export function fileUrl(id: number | string) {
  const t = getToken()
  return `${PP_API_BASE}/file/${id}${t ? `?token=${encodeURIComponent(t)}` : ''}`
}

export function exportUrl(path: string) {
  const t = getToken()
  const sep = path.includes('?') ? '&' : '?'
  return `${PP_API_BASE}/${path.replace(/^\/+/, '')}${t ? `${sep}token=${encodeURIComponent(t)}` : ''}`
}

export async function ppRequest<T = any>(
  path: string,
  options: {
    method?: string
    body?: any
    isFormData?: boolean
  } = {}
): Promise<{ ok: boolean; status: number; data: T & { ok?: boolean; message?: string; error?: string } }> {
  const method = (options.method || 'GET').toUpperCase()
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers['Authorization'] = `Bearer ${token}`

  let body: BodyInit | undefined
  if (options.body !== undefined) {
    if (options.isFormData || options.body instanceof FormData) {
      body = options.body
    } else {
      headers['Content-Type'] = 'application/json'
      body = JSON.stringify(options.body)
    }
  }

  const res = await fetch(`${PP_API_BASE}/${path.replace(/^\/+/, '')}`, {
    method,
    headers,
    body,
  })

  if (
    res.status === 401 &&
    !path.startsWith('login') &&
    !path.startsWith('forgot') &&
    !path.startsWith('reset') &&
    !path.startsWith('agreement') &&
    !path.startsWith('apply')
  ) {
    clearToken()
  }

  let data: any = {}
  try {
    data = await res.json()
  } catch {
    data = { ok: false, message: `HTTP ${res.status}` }
  }

  return {
    ok: res.ok && data?.ok !== false,
    status: res.status,
    data,
  }
}

export const STAGES: Record<string, { label: string; bg: string; fg: string }> = {
  new: { label: 'New', bg: '#E8F0FE', fg: '#1A4B9C' },
  contacted: { label: 'Called', bg: '#FFF4D6', fg: '#7A5300' },
  under_review: { label: 'Under review', bg: '#F1E8FB', fg: '#5B2C91' },
  agreement_sent: { label: 'Agreement sent', bg: '#F3ECE6', fg: '#2E1C12' },
  live: { label: 'Live partner', bg: '#E3F4E8', fg: '#1D6B37' },
  on_hold: { label: 'On hold', bg: '#EEE', fg: '#555' },
  rejected: { label: 'Rejected', bg: '#FDE8E8', fg: '#A12828' },
}

export const DOC_KINDS: Record<string, string> = {
  certificate: 'Certificate',
  aadhaar: 'Aadhaar card',
  bank_proof: 'Bank proof (cheque / passbook)',
  photo: 'Photo',
  pan: 'PAN card',
  other: 'Other',
}

export const ORDER_LABELS: Record<string, string> = {
  pending: 'In return window',
  approved: 'Ready for payout',
  paid: 'Paid',
  cancelled: 'Cancelled / returned',
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PLACED: 'Placed',
  PROCESSING: 'Processing',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  RETURNED: 'Returned',
}

export function inr(n: any) {
  return '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN')
}

export function dt(s: any) {
  if (!s) return '—'
  return new Date(s).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  })
}

export function dShort(s: any) {
  if (!s) return '—'
  return new Date(s).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
}

export function getCameThroughValue(
  item: { ref_user_id?: any; lead_ref_user_id?: any; source?: string; lead_source?: string },
  users: any[] = []
) {
  const salesUsers = (users || []).filter((u: any) => u.role === 'sales')
  const uid = Number(item?.ref_user_id ?? item?.lead_ref_user_id) || 0
  if (uid && salesUsers.some((u: any) => Number(u.id) === uid)) {
    return `user:${uid}`
  }
  return salesUsers.length ? `user:${salesUsers[0].id}` : ''
}

export function buildCameThroughOptions(users: any[] = []) {
  const salesOptions = (users || [])
    .filter((u: any) => u.role === 'sales')
    .map((u: any) => ({
      value: `user:${u.id}`,
      label: `Sales: ${u.name}${u.ref_code ? ` (${u.ref_code})` : ''}`,
    }))
  return salesOptions.length ? salesOptions : [{ value: '', label: 'No active sales persons' }]
}

export function parseCameThroughPayload(val: string) {
  if (val.startsWith('user:')) {
    return { ref_user_id: Number(val.slice(5)), source: 'referral' }
  }
  return { ref_user_id: null, source: val.startsWith('src:') ? val.slice(4) : 'direct' }
}
