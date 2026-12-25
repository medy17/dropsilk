import { Trans, useTranslation } from "react-i18next"
import { Card } from "@/components/ui/card"

export function TaglinePanel() {
    const { t } = useTranslation()
    return (
        <Card className="w-full max-w-[600px] gap-6 border border-brand-secondary/18 dark:border-brand-secondary/30 p-7 text-center sm:gap-11 lg:p-8 lg:pr-12 lg:text-left">
            {/* The tagline scales with the panel, so that its longest line always fits. */}
            <div className="@container">
                <h1 className="font-bold text-[min(17cqi,clamp(2.55rem,8vw,5.5rem))] text-brand leading-[1.1] tracking-[0.01em]">
                    <Trans i18nKey="tagline" />
                </h1>
            </div>
            <div className="mx-auto max-w-[430px] text-[0.95rem] text-muted-foreground leading-tight lg:mx-0 lg:text-[1.1rem]">
                <p>{t("taglineDescription")}</p>
                <p>
                    <Trans i18nKey="getStarted" />
                </p>
            </div>
        </Card>
    )
}
