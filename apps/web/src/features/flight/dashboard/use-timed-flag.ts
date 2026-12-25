import { useCallback, useEffect, useRef, useState } from "react"

/** A flag that switches itself off again, for feedback such as "Copied!". */
export function useTimedFlag(durationMs: number) {
    const [isOn, setIsOn] = useState(false)
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

    useEffect(() => () => clearTimeout(timer.current), [])

    const raise = useCallback(() => {
        clearTimeout(timer.current)
        setIsOn(true)
        timer.current = setTimeout(() => setIsOn(false), durationMs)
    }, [durationMs])

    return [isOn, raise] as const
}
