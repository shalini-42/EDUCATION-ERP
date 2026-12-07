/**
 * Demo persistence adapter. Same async shape a REST adapter would expose,
 * so modules can swap to Axios later without touching components.
 * Data lives in localStorage and is seeded on first use.
 */
export interface Entity { id: string }

export interface Repository<T extends Entity> {
  key: string
  list(): Promise<T[]>
  get(id: string): Promise<T | undefined>
  create(input: Omit<T, 'id'> & { id?: string }): Promise<T>
  update(id: string, patch: Partial<T>): Promise<T>
  remove(ids: string[]): Promise<void>
  /** Insert or replace records by id (used for keyed records such as a day's attendance sheet). */
  upsertMany(records: T[]): Promise<void>
  reset(): Promise<void>
}

export function createLocalRepository<T extends Entity>(key: string, seed: () => T[], idPrefix: string): Repository<T> {
  const storageKey = `educore.demo.${key}`
  const read = (): T[] => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        // Damaged storage (wrong shape or records without ids) falls back to the sample data.
        if (Array.isArray(parsed) && parsed.every((r) => r && typeof r === 'object' && typeof (r as { id?: unknown }).id === 'string')) return parsed as T[]
      }
    } catch { /* fall through to seed */ }
    const data = seed()
    write(data)
    return data
  }
  const write = (data: T[]) => {
    try { localStorage.setItem(storageKey, JSON.stringify(data)) } catch { /* storage full or unavailable */ }
  }
  const nextId = (data: T[]) => {
    const max = data.reduce((m, r) => Math.max(m, Number(r.id.replace(/\D/g, '')) || 0), 0)
    return `${idPrefix}${max + 1}`
  }

  return {
    key,
    async list() { return read() },
    async get(id) { return read().find((r) => r.id === id) },
    async create(input) {
      const data = read()
      const record = { ...input, id: input.id ?? nextId(data) } as T
      write([record, ...data])
      return record
    },
    async update(id, patch) {
      const data = read()
      const i = data.findIndex((r) => r.id === id)
      if (i < 0) throw new Error('Record not found')
      const updated = { ...data[i], ...patch } as T
      data[i] = updated
      write(data)
      return updated
    },
    async upsertMany(records) {
      const data = read()
      const byId = new Map(data.map((r) => [r.id, r]))
      records.forEach((r) => byId.set(r.id, r))
      write([...byId.values()])
    },
    async remove(ids) { write(read().filter((r) => !ids.includes(r.id))) },
    async reset() { try { localStorage.removeItem(storageKey) } catch { /* ignore */ } },
  }
}
