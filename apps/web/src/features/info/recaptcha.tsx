import { Loader2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { usePreferences } from "@/features/settings/preferences"

const SCRIPT_URL = "https://www.google.com/recaptcha/api.js?render=explicit"
/** The normal widget is 304px wide, which the dialog can't hold on the smallest phones. */
const COMPACT_BELOW_PX = 380

type Grecaptcha = {
    ready(callback: () => void): void
    render(
        container: HTMLElement,
        options: {
            sitekey: string
            theme: "light" | "dark"
            size: "normal" | "compact"
            callback: (token: string) => void
            "error-callback": () => void
        }
    ): number
}

declare global {
    interface Window {
        grecaptcha?: Grecaptcha
    }
}

let loading: Promise<Grecaptcha> | undefined

/** Contacts Google the first time that somebody asks for the address, and not before. */
function loadRecaptcha() {
    loading ??= new Promise<Grecaptcha>((resolve, reject) => {
        const script = document.createElement("script")
        script.src = SCRIPT_URL
        script.async = true
        script.onload = () => {
            const { grecaptcha } = window
            if (grecaptcha) grecaptcha.ready(() => resolve(grecaptcha))
            else reject(new Error("reCAPTCHA did not start"))
        }
        script.onerror = () => {
            script.remove()
            loading = undefined
            reject(new Error("reCAPTCHA could not be loaded"))
        }
        document.head.append(script)
    })
    return loading
}

/** The "I'm not a robot" checkbox. A solved one can't be used twice: remount it to start over. */
export function Recaptcha({
    siteKey,
    onSolved,
    onError
}: {
    siteKey: string
    onSolved(token: string): void
    onError(): void
}) {
    const { t } = useTranslation()
    const container = useRef<HTMLDivElement>(null)
    const handlers = useRef({ onSolved, onError })
    const [isReady, setIsReady] = useState(false)

    useEffect(() => {
        handlers.current = { onSolved, onError }
    })

    useEffect(() => {
        let isMounted = true
        loadRecaptcha()
            .then((grecaptcha) => {
                if (!isMounted || !container.current) return
                grecaptcha.render(container.current, {
                    sitekey: siteKey,
                    theme: usePreferences.getState().mode,
                    size: window.innerWidth < COMPACT_BELOW_PX ? "compact" : "normal",
                    callback: (token) => handlers.current.onSolved(token),
                    "error-callback": () => handlers.current.onError()
                })
                setIsReady(true)
            })
            .catch(() => isMounted && handlers.current.onError())
        return () => {
            isMounted = false
        }
    }, [siteKey])

    return (
        <div className="flex min-h-20 items-center justify-center">
            {/* Google puts the picture challenge next to the dialog, where a modal dialog
                switches pointer events off. */}
            <style>{'iframe[src*="/recaptcha/"] { pointer-events: auto }'}</style>
            {!isReady && (
                <p className="flex items-center gap-2 text-muted-foreground text-sm" role="status">
                    <Loader2 className="size-4 animate-spin" />
                    {t("loadingVerification")}
                </p>
            )}
            <div ref={container} />
        </div>
    )
}
