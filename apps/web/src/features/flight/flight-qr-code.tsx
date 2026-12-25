import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

type Modules = { size: number; path: string }

async function encode(text: string): Promise<Modules> {
    const { create } = await import("qrcode")
    const { modules } = create(text, { errorCorrectionLevel: "M" })
    let path = ""
    modules.data.forEach((isDark, index) => {
        if (isDark) path += `M${index % modules.size} ${Math.floor(index / modules.size)}h1v1h-1z`
    })
    return { size: modules.size, path }
}

const QUIET_ZONE = 2

/**
 * In the palette's primary. Light mode darkens it, because most of the palettes are too pale for
 * a camera to tell them from white.
 */
export function FlightQrCode({ link }: { link: string }) {
    const { t } = useTranslation()
    const [modules, setModules] = useState<Modules | null>(null)

    useEffect(() => {
        let isCurrent = true
        encode(link)
            .then((result) => isCurrent && setModules(result))
            .catch((error) => console.error("[invite] Could not draw the QR code", error))
        return () => {
            isCurrent = false
        }
    }, [link])

    return (
        <div className="size-50 rounded-lg bg-card text-[color-mix(in_oklab,var(--primary)_62%,black)] dark:text-brand">
            {modules && (
                <svg
                    role="img"
                    aria-label={t("flightQrCode")}
                    viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${modules.size + 2 * QUIET_ZONE} ${modules.size + 2 * QUIET_ZONE}`}
                    shapeRendering="crispEdges"
                    className="size-full"
                >
                    <path d={modules.path} fill="currentColor" />
                </svg>
            )}
        </div>
    )
}
