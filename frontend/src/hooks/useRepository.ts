import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Entity, Repository } from '@/services/adapters/localRepository'

export function useRepository<T extends Entity>(repo: Repository<T>) {
  const qc = useQueryClient()
  const query = useQuery({ queryKey: [repo.key], queryFn: () => repo.list() })
  const invalidate = () => qc.invalidateQueries({ queryKey: [repo.key] })
  const create = useMutation({ mutationFn: (v: Omit<T, 'id'> & { id?: string }) => repo.create(v), onSuccess: invalidate })
  const update = useMutation({ mutationFn: ({ id, patch }: { id: string; patch: Partial<T> }) => repo.update(id, patch), onSuccess: invalidate })
  const remove = useMutation({ mutationFn: (ids: string[]) => repo.remove(ids), onSuccess: invalidate })
  const upsert = useMutation({ mutationFn: (rs: T[]) => repo.upsertMany(rs), onSuccess: invalidate })
  return { upsert, records: query.data ?? [], isLoading: query.isLoading, isError: query.isError, refetch: query.refetch, create, update, remove }
}
