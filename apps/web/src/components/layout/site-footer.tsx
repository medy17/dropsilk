import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { openDialog } from "@/features/dialogs/dialog-store"
import { preloadLinkedDialogs } from "@/features/dialogs/linked-dialogs"
import { FOOTER_LINKS } from "./site-links"

/** Preview builds name their branch and commit, so that nobody mistakes them for a release. */
function VersionTag() {
    const version = `v${__APP_VERSION__}`
    if (!__BUILD_LABEL__) return <span className="font-mono opacity-70">{version}</span>
    return (
        <Badge
            variant="outline"
            className="tint-primary max-w-full border-brand font-mono text-brand"
            title={`${version} ${__BUILD_LABEL__}`}
        >
            <span>{version}</span>
            <span className="truncate">{__BUILD_LABEL__}</span>
        </Badge>
    )
}

export function SiteFooter() {
    const { t } = useTranslation()
    return (
        <footer className="border-foreground/10 border-t bg-card px-5 pt-5 pb-safe-offset-5 text-muted-foreground text-xs sm:text-sm md:px-8 lg:pt-5.5 lg:pb-safe-offset-5.5 dark:bg-muted">
            <div className="mx-auto flex max-w-[1200px] items-center justify-center gap-4 lg:min-h-9 lg:justify-between">
                <div className="flex min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center">
                    <span>{t("copyright")}</span>
                    <VersionTag />
                </div>
                {/* On narrow screens, these links are in the header's menu. */}
                <nav
                    aria-label={t("footerNavigation")}
                    className="hidden shrink-0 gap-1.5 lg:flex"
                    onPointerEnter={preloadLinkedDialogs}
                >
                    {[...FOOTER_LINKS, "donate" as const].map((link) => (
                        <Button
                            key={link}
                            variant="ghost"
                            size="sm"
                            className="px-2 font-medium"
                            onClick={() => openDialog({ id: link })}
                        >
                            {t(link)}
                        </Button>
                    ))}
                </nav>
            </div>
        </footer>
    )
}
