import { readPixxiConfig } from '../domain/pixxi'

let leadTimer: ReturnType<typeof setInterval> | null = null
let syncTimer: ReturnType<typeof setInterval> | null = null

/**
 * Starts the Pixxi lead delivery retry worker. Uses a lazy import so `bootstrap.ts` can
 * invoke this without introducing a static circular dependency with `leads.ts` / `sync.ts`.
 */
export function startPixxiLeadWorker(intervalMs = 60_000) {
  const config = readPixxiConfig()
  if (
    leadTimer ||
    !config.enabled ||
    !config.forms.general.formId ||
    process.env.NODE_ENV === 'test'
  ) {
    return
  }
  leadTimer = setInterval(() => {
    void import('./leads')
      .then(({ processPixxiLeadOutbox }) => processPixxiLeadOutbox())
      .catch((err) => console.error('[pixxi] lead worker failed', err))
  }, intervalMs)
  leadTimer.unref?.()
}

export function startPixxiSyncWorker() {
  const config = readPixxiConfig()
  if (syncTimer || !config.enabled || process.env.NODE_ENV === 'test') return
  syncTimer = setInterval(() => {
    void import('./sync')
      .then(({ syncPixxiCatalog }) => syncPixxiCatalog({ trigger: 'SCHEDULED' }))
      .catch((err) => console.error('[pixxi] scheduled sync failed', err))
  }, config.syncIntervalMinutes * 60_000)
  syncTimer.unref?.()
}

/** Starts background Pixxi CRM workers once per process when PIXXI_API_TOKEN is set. */
export function startPixxiWorkers() {
  startPixxiLeadWorker()
  startPixxiSyncWorker()
}
