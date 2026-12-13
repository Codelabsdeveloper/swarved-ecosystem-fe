import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/auth/AuthProvider'
import { ApiError } from '@/domain/errors'
import type { SessionUser } from '@/domain/types'
import { useToast } from '@/components/feedback'

export function useApiQuery<T>(key: unknown[], fn: (user: SessionUser) => Promise<T>, enabled = true) {
  const { user } = useAuth()
  return useQuery({
    queryKey: [user?.id, ...key],
    enabled: Boolean(user) && enabled,
    queryFn: () => fn(user as SessionUser),
    placeholderData: keepPreviousData,
  })
}

export function useApiCommand<T>(fn: (user: SessionUser, input: T) => Promise<unknown>, success?: string) {
  const { user } = useAuth()
  const client = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: (input: T) => fn(user as SessionUser, input),
    onSuccess: async () => {
      if (success) toast.success(success)
      await client.invalidateQueries()
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'conflict') return
      toast.error(error instanceof Error ? error.message : 'Request failed')
    },
  })
}
