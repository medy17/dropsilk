import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { InvitePulse } from "@/features/onboarding/pulse"
import { vibrate } from "@/lib/platform"
import { cn, copyToClipboard } from "@/lib/utils"
import { useFlight } from "../flight-store"
import { useTimedFlag } from "./use-timed-flag"

const COPIED_FEEDBACK_MS = 1200
const MAX_LARGE_LABEL = 8

/** The flight code, which copies itself when pressed. */
export function FlightCode() {
    const { t } = useTranslation()
    const code = useFlight(({ room }) => room?.code ?? "")
    const [isCopied, showCopied] = useTimedFlag(COPIED_FEEDBACK_MS)

    // Some languages need more room than the code leaves them.
    const isLongLabel = t("copied").length > MAX_LARGE_LABEL

    const copy = async () => {
        vibrate([50, 40, 15])
        if (await copyToClipboard(code)) showCopied()
        else toast.error(t("copyFailed"))
    }

    return (
        <div className="flex items-center gap-4">
            <span className="font-extrabold text-2xl text-brand">{t("flight")}</span>
            <InvitePulse>
                <Button
                    className={cn(
                        "relative overflow-hidden px-4 text-2xl transition-[scale,color,border-color,background-color,box-shadow] duration-200",
                        isCopied
                            ? "border-success bg-none! bg-success/18! text-success ring-2 ring-success/20"
                            : "border-brand-secondary"
                    )}
                    title={t("copyCodeToClipboard")}
                    aria-label={`${code}. ${t("copyCodeToClipboard")}`}
                    onClick={copy}
                >
                    <span className="-mr-[0.15em] font-bold font-mono tracking-[0.15em]">
                        {code}
                    </span>
                    {/* Covers the code. The button cuts off whatever is wider than itself. */}
                    <span
                        aria-hidden="true"
                        className={cn(
                            "absolute top-1/2 left-1/2 flex h-9.5 min-w-full -translate-1/2 items-center justify-center rounded-md bg-white/95 px-[0.8em] font-bold font-mono text-[0.95em] transition-opacity duration-200 ease-[ease] dark:bg-background",
                            isLongLabel ? "text-sm" : "tracking-[0.15em]",
                            !isCopied && "opacity-0"
                        )}
                    >
                        {t("copied")}
                    </span>
                    <span role="status" className="sr-only">
                        {isCopied && t("copied")}
                    </span>
                </Button>
            </InvitePulse>
        </div>
    )
}
