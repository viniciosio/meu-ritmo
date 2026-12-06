import { useCallback, useRef, useState } from 'react'
import { useToast } from '@/components/ui/Toast'

interface RunOptions {
  success?: string
  successDescription?: string
  errorTitle?: string
}

/**
 * Wraps an async action with pending state and toast feedback.
 * Returns the action's result, or `undefined` when it failed (the error is shown to the user).
 */
export function useAsyncAction() {
  const toast = useToast()
  const [pending, setPending] = useState(false)
  const inFlight = useRef(false)
  const run = useCallback(
    async <T,>(fn: () => Promise<T>, opts: RunOptions = {}): Promise<T | undefined> => {
      if (inFlight.current) return undefined
      inFlight.current = true
      setPending(true)
      try {
        const result = await fn()
        if (opts.success) toast.success(opts.success, opts.successDescription)
        return result
      } catch (err) {
        toast.error(opts.errorTitle ?? 'Não foi possível concluir', err instanceof Error ? err.message : String(err))
        return undefined
      } finally {
        inFlight.current = false
        setPending(false)
      }
    },
    [toast],
  )
  return { run, pending }
}
