import { Loader2 } from "lucide-react"
import { useTranslation } from "react-i18next"

export function BoardingView({ code }: { code: string }) {
    const { t } = useTranslation()
    return (
        <div
            role="status"
            className="fade-in-0 slide-in-from-bottom-5 flex flex-1 animate-in flex-col items-center justify-center gap-2 px-4 py-16 text-center duration-400"
        >
            <Loader2 className="mb-4 size-12 animate-spin text-brand" />
            <h1 className="font-bold text-3xl text-brand">{t("boardingFlight")}</h1>
            <p className="text-muted-foreground">
                {t("connectingToFlight")}{" "}
                <span className="font-bold font-mono text-brand-secondary tracking-widest">
                    {code}
                </span>
            </p>
        </div>
    )
}
