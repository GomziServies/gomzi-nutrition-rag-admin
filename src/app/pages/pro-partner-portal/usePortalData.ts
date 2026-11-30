import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { clearToken, getToken, ppRequest } from './api'
import type { PortalUser } from './PortalShell'

export function usePortalData<T = any>(endpoint: string, deps: any[] = []) {
  const navigate = useNavigate()
  const [user, setUser] = useState<PortalUser | null>(null)
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!getToken()) {
      navigate('/login', { replace: true })
      return
    }
    setLoading(true)
    setError('')
    const [meRes, dataRes] = await Promise.all([
      endpoint === 'me' ? Promise.resolve(null) : ppRequest<{ user: PortalUser }>('me'),
      ppRequest<T>(endpoint),
    ])
    setLoading(false)
    if (dataRes.status === 401 || meRes?.status === 401) {
      clearToken()
      navigate('/login', { replace: true })
      return
    }
    if (meRes?.ok && meRes.data?.user) {
      setUser(meRes.data.user)
    } else if (endpoint === 'me' && dataRes.ok && (dataRes.data as any)?.user) {
      setUser((dataRes.data as any).user)
    }
    if (!dataRes.ok) {
      setError(dataRes.data?.message || dataRes.data?.error || 'Failed to load data.')
      return
    }
    setData(dataRes.data)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint, navigate, ...deps])

  useEffect(() => {
    load()
  }, [load])

  return { user, data, loading, error, reload: load }
}
