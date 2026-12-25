import { useEffect, useState } from "react"

/** An object URL that lives as long as the component. Null on the first render. */
export function useObjectUrl(blob: Blob | null) {
    const [url, setUrl] = useState<string | null>(null)

    useEffect(() => {
        if (!blob) return
        const created = URL.createObjectURL(blob)
        setUrl(created)
        return () => URL.revokeObjectURL(created)
    }, [blob])

    return url
}
