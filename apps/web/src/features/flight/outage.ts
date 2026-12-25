import { toast } from "sonner"
import { i18n } from "@/i18n"
import { backend } from "@/lib/backend"

const TOAST_ID = "service-outage"
/** Short enough to explain a stuck button, long enough to ignore a changing network. */
const PATIENCE_MS = 10_000

/** Tells people when the backend can't be reached. Running transfers don't depend on it. */
export function watchForOutages(): () => void {
    let timer: ReturnType<typeof setTimeout> | undefined
    const announce = () =>
        toast.error(i18n.t("serviceOutage"), {
            id: TOAST_ID,
            description: i18n.t("serviceOutageDescription"),
            duration: Number.POSITIVE_INFINITY,
            action: {
                label: i18n.t("viewStatus"),
                onClick: () => window.open("/status", "_blank", "noopener")
            }
        })

    const check = (isConnected: boolean) => {
        if (isConnected) {
            clearTimeout(timer)
            timer = undefined
            toast.dismiss(TOAST_ID)
        } else {
            timer ??= setTimeout(announce, PATIENCE_MS)
        }
    }

    const { client } = backend()
    check(client.connectionState().isWebSocketConnected)
    const unsubscribe = client.subscribeToConnectionState((state) =>
        check(state.isWebSocketConnected)
    )
    return () => {
        clearTimeout(timer)
        unsubscribe()
    }
}
