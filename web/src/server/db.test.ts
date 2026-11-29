import { describe, expect, it, vi } from 'vitest'

await vi.hoisted(async () => {
  const { useTestEnvironment } = await import('@/test/env')
  useTestEnvironment()
})

/** A fresh copy of the db module = a second Passenger worker with its own client and memo. */
async function freshWorker() {
  vi.resetModules()
  return import('./db')
}

describe('ensureSchema additive columns', () => {
  it('tolerates another worker adding the same column first', async () => {
    const first = await freshWorker()
    await first.ensureSchema()

    // The second worker read table_info before the first one's ALTER landed, so it tries the
    // ALTER again and SQLite answers "duplicate column name". Startup must still succeed.
    const second = await freshWorker()
    const realQuery = second.prisma.$queryRawUnsafe.bind(second.prisma)
    const spy = vi
      .spyOn(second.prisma, '$queryRawUnsafe')
      .mockImplementation(((sql: string, ...values: unknown[]) =>
        sql.startsWith('PRAGMA table_info')
          ? Promise.resolve([])
          : realQuery(sql, ...values)) as never)
    await expect(second.ensureSchema()).resolves.toBeUndefined()
    spy.mockRestore()
  })

  it('still fails on any other ALTER error', async () => {
    const worker = await freshWorker()
    const realQuery = worker.prisma.$queryRawUnsafe.bind(worker.prisma)
    const realExec = worker.prisma.$executeRawUnsafe.bind(worker.prisma)
    vi.spyOn(worker.prisma, '$queryRawUnsafe').mockImplementation(((
      sql: string,
      ...values: unknown[]
    ) =>
      sql.startsWith('PRAGMA table_info')
        ? Promise.resolve([])
        : realQuery(sql, ...values)) as never)
    vi.spyOn(worker.prisma, '$executeRawUnsafe').mockImplementation(((
      sql: string,
      ...values: unknown[]
    ) =>
      sql.startsWith('ALTER TABLE')
        ? Promise.reject(new Error('disk I/O error'))
        : realExec(sql, ...values)) as never)
    await expect(worker.ensureSchema()).rejects.toThrow('disk I/O error')
    vi.restoreAllMocks()
  })
})
