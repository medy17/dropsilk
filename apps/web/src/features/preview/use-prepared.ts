import { useEffect, useState } from "react"

/**
 * Runs `prepare` on the file and returns its result, or null while it is still working.
 * Failures are thrown during rendering, so that the dialog's error boundary shows them.
 * `prepare` has to be a stable function. Its signal aborts when the preview closes.
 */
export function usePrepared<T>(
    blob: Blob,
    prepare: (blob: Blob, signal: AbortSignal) => Promise<T>
): T | null {
    const [result, setResult] = useState<{ value: T } | { error: unknown } | null>(null)

    useEffect(() => {
        const controller = new AbortController()
        const { signal } = controller
        setResult(null)
        prepare(blob, signal).then(
            (value) => {
                if (!signal.aborted) setResult({ value })
            },
            (error) => {
                if (!signal.aborted) setResult({ error })
            }
        )
        return () => controller.abort()
    }, [blob, prepare])

    if (result && "error" in result) throw result.error
    return result ? result.value : null
}
