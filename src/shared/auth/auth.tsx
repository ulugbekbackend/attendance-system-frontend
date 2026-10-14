import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'

import { api, setSessionExpiredHandler, tokens, unwrap } from '../api/client'
import type { Profile } from '../api/types'

export async function login(phone: string, password: string) {
  const data = await unwrap(api.POST('/api/v1/auth/login/', { body: { phone, password } }))
  tokens.save(data.access, data.refresh)
}

/** Joriy foydalanuvchi (panel profili). Token bo'lmasa — so'rov yuborilmaydi. */
export function useAuth() {
  const queryClient = useQueryClient()
  const [hasToken, setHasToken] = useState(() => tokens.access !== null)

  const logout = useCallback(async () => {
    const refresh = tokens.refresh
    if (refresh) {
      // Server'ga yetib bo'lmasa ham lokal sessiya tozalanadi.
      await api.POST('/api/v1/auth/logout/', { body: { refresh } }).catch(() => undefined)
    }
    tokens.clear()
    queryClient.clear()
    setHasToken(false)
  }, [queryClient])

  useEffect(() => {
    setSessionExpiredHandler(() => {
      queryClient.clear()
      setHasToken(false)
    })
  }, [queryClient])

  const profile = useQuery<Profile>({
    queryKey: ['profile'],
    queryFn: () => unwrap(api.GET('/api/v1/manage/profile/')),
    enabled: hasToken,
    retry: false,
    staleTime: 5 * 60_000,
  })

  return { hasToken, setHasToken, profile, logout }
}
