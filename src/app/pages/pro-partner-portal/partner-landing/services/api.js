/**
 * Integrated Pro-Partner Landing API service inside RAG Admin SPA.
 * Reuses FG_GROUP_BASE_URL and mirrors C:\gomzi-partner-landing\src\services\api.js
 * so Email OTP verification and referral attribution (?ref=...) go to both Old Admin and New RAG Admin.
 */
import { FG_GROUP_BASE_URL } from '../../../../constants/base_URL'

const DEFAULT_TIMEOUT_MS = 20000

export function getApiBaseUrl() {
  return String(FG_GROUP_BASE_URL || 'http://localhost:3005').replace(/\/+$/, '')
}

export function normalizePhoneInput(raw) {
  let digits = String(raw || '').replace(/\D+/g, '')
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2)
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1)
  return digits
}

/**
 * Resolves a sales/partner referral code (?ref=...) and optional external landing redirect URL.
 */
export async function fetchApplyMeta(refCode, options = {}) {
  const cleanRef = String(refCode || '').trim()
  const apiBase = (options.apiBaseUrl || getApiBaseUrl()).replace(/\/+$/, '')
  const query = cleanRef ? `?ref=${encodeURIComponent(cleanRef)}` : ''

  try {
    const res = await fetch(`${apiBase}/pro-partner/v1/apply${query}`)
    if (!res.ok) return { referrer: null, redirect_url: null }
    const json = await res.json()
    return {
      referrer: json?.referrer || null,
      redirect_url: json?.redirect_url || null,
    }
  } catch {
    return { referrer: null, redirect_url: null }
  }
}

export async function fetchReferrer(refCode, options = {}) {
  if (!String(refCode || '').trim()) return null
  const meta = await fetchApplyMeta(refCode, options)
  return meta.referrer
}

export async function sendInquiryOtp({ email, name }, options = {}) {
  const apiBase = (options.apiBaseUrl || getApiBaseUrl()).replace(/\/+$/, '')
  const res = await fetch(`${apiBase}/public/v1/inquiry-otp/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: String(email || '').trim().toLowerCase(),
      name: String(name || '').trim() || 'Applicant',
    }),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || Number(json?.status) >= 400) {
    throw new Error(json?.message || `Failed to send verification OTP (HTTP ${res.status})`)
  }
  const data = json?.data || json || {}
  return {
    verification_id: data.verification_id || '',
    dev_otp: data.dev_otp || '',
    message: json?.message || '',
  }
}

export async function verifyInquiryOtp({ verification_id, otp }, options = {}) {
  const apiBase = (options.apiBaseUrl || getApiBaseUrl()).replace(/\/+$/, '')
  const res = await fetch(`${apiBase}/public/v1/inquiry-otp/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      verification_id: String(verification_id || '').trim(),
      otp: String(otp || '').trim(),
    }),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || Number(json?.status) >= 400) {
    throw new Error(json?.message || 'Invalid or expired OTP. Please try again.')
  }
  return json
}

export async function submitApplication(formInput, options = {}) {
  const apiBase = (options.apiBaseUrl || getApiBaseUrl()).replace(/\/+$/, '')
  const timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS

  const readField = (key, fallbackKey) => {
    if (formInput instanceof FormData) {
      return (
        formInput.get(key)?.toString() ||
        (fallbackKey ? formInput.get(fallbackKey)?.toString() : '') ||
        ''
      ).trim()
    }
    return String(formInput?.[key] ?? (fallbackKey ? formInput?.[fallbackKey] : '') ?? '').trim()
  }

  const verificationId = readField('verification_id')
  const emailVerifiedRaw =
    formInput instanceof FormData ? formInput.get('email_verified') : formInput?.email_verified

  const payload = {
    name: readField('name', 'fullName'),
    phone: normalizePhoneInput(readField('phone', 'mobile')),
    email: readField('email').toLowerCase(),
    city: readField('city'),
    instagram: readField('instagram'),
    clients_range: readField('clients_range', 'activeClients'),
    certified: readField('certified') || 'Yes',
    institute: readField('institute', 'certifyingInstitute'),
    ref: readField('ref', 'ref_code') || undefined,
    source: readField('source') || undefined,
    verification_id: verificationId || undefined,
    email_verified: Boolean(emailVerifiedRaw || verificationId),
    applied_from: 'gomzi-partner-landing',
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(`${apiBase}/pro-partner/v1/apply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    const data = await res.json().catch(() => ({}))
    if (!res.ok || data?.ok === false) {
      const message = data?.message || data?.error || `Application submission failed (HTTP ${res.status})`
      const error = new Error(message)
      error.status = res.status
      error.payload = data
      throw error
    }

    return data
  } catch (err) {
    clearTimeout(timeoutId)
    if (err.name === 'AbortError') {
      const timeoutError = new Error(
        'Request timed out. The server is taking too long to respond. Please check your connection and try again.'
      )
      timeoutError.isTimeout = true
      throw timeoutError
    }
    throw err
  }
}
