import { useCallback, useEffect, useRef, useState } from "react"

/** Becomes true when `wake` hasn't been called for a while. */
export function useIdle(delayMs: number) {
    const [isIdle, setIsIdle] = useState(false)
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

    const wake = useCallback(() => {
        setIsIdle(false)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setIsIdle(true), delayMs)
    }, [delayMs])

    useEffect(() => {
        wake()
        return () => clearTimeout(timer.current)
    }, [wake])

    return [isIdle, wake] as const
}
