const isLocalHost =
	typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)

const fgGroupBaseUrl = isLocalHost ? 'http://localhost:3005' : 'https://api.ragnutrition.in'
const fwgBaseUrl = isLocalHost ? 'http://localhost:3005' : 'https://fg-app-dev-api.fggroup.in'
const gcsBaseUrl = isLocalHost ? 'http://localhost:3005' : 'https://dev-api.gcsconsultant.com'

export const PRO_PARTNER_PORTAL_URL = isLocalHost
	? 'http://localhost:3100'
	: (import.meta.env.VITE_PRO_PARTNER_URL || 'https://partner.ragnutrition.in').replace(/\/$/, '')

export const FG_GROUP_FILE_BASE_URL = 'https://files.fggroup.in'
export const FG_GROUP_BASE_URL = fgGroupBaseUrl
export const FWG_BASE_URL = fwgBaseUrl
export const GCS_BASE_URL = gcsBaseUrl
