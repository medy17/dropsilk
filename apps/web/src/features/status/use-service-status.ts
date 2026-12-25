import { useCallback, useEffect, useState } from "react"
import { checkServices, type StatusReport } from "./service-checks"

const REFRESH_INTERVAL_MS = 60_000

/** Checks every service now and once a minute. The last report stays up during a check. */
export function useServiceStatus() {
    const [report, setReport] = useState<StatusReport | null>(null)
    const [isChecking, setIsChecking] = useState(true)

    const refresh = useCallback(async () => {
        setIsChecking(true)
        setReport(await checkServices())
        setIsChecking(false)
    }, [])

    useEffect(() => {
        void refresh()
        const timer = setInterval(refresh, REFRESH_INTERVAL_MS)
        return () => clearInterval(timer)
    }, [refresh])

    return { report, isChecking, refresh }
}
