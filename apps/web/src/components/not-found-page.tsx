import { Link } from "@tanstack/react-router"
import { Send } from "lucide-react"
import { useTranslation } from "react-i18next"
import { SiteFooter } from "./layout/site-footer"
import { SiteHeader } from "./layout/site-header"
import { Button } from "./ui/button"
import { Card } from "./ui/card"

export function NotFoundPage() {
    const { t } = useTranslation()
    return (
        <div className="flex min-h-dvh flex-col">
            <SiteHeader />
            <main className="flex flex-1 items-center justify-center p-4">
                <Card className="w-full max-w-lg items-center gap-6 px-6 py-12 text-center">
                    <Send
                        aria-hidden="true"
                        className="size-16 animate-wobble text-brand-secondary"
                        strokeWidth={1.5}
                    />
                    <div className="space-y-2">
                        <p className="font-bold font-mono text-9xl text-brand/30">404</p>
                        <h1 className="font-bold text-3xl text-destructive">
                            {t("flightNotFound")}
                        </h1>
                        <p className="mx-auto max-w-sm text-balance text-muted-foreground">
                            {t("pageNotFoundDescription")}
                        </p>
                    </div>
                    <Button asChild size="lg">
                        <Link to="/">{t("returnToHangar")}</Link>
                    </Button>
                </Card>
            </main>
            <SiteFooter />
        </div>
    )
}
