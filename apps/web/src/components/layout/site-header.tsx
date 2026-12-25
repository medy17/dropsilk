import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { openDialog } from "@/features/dialogs/dialog-store"
import { preloadLinkedDialogs } from "@/features/dialogs/linked-dialogs"
import { GithubIcon, KofiIcon } from "./brand-icons"
import { HEADER_LINKS } from "./site-links"
import { SiteMenu } from "./site-menu"
import { ThemeToggle } from "./theme-toggle"

export function SiteHeader() {
    const { t } = useTranslation()
    return (
        <header className="flex items-center justify-between gap-2 px-5 pt-safe-offset-5 pb-5 md:px-8 md:pt-safe-offset-6 md:pb-6">
            <Link
                to="/"
                className="flex items-center gap-2 rounded-md font-bold text-[clamp(1rem,4vw,2rem)] text-brand leading-none outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:gap-3"
            >
                <img
                    src="/logo.webp"
                    alt=""
                    width={464}
                    height={563}
                    fetchPriority="high"
                    className="h-9 w-auto md:h-11"
                />
                <span className="max-[350px]:sr-only">DropSilk</span>
            </Link>
            <nav
                aria-label={t("mainNavigation")}
                className="flex items-center gap-2 text-muted-foreground md:gap-6"
                onPointerEnter={preloadLinkedDialogs}
            >
                {HEADER_LINKS.map((link) => (
                    <Button
                        key={link}
                        variant="ghost"
                        className="hidden h-10 px-2 text-[0.95rem] lg:inline-flex"
                        onClick={() => openDialog({ id: link })}
                    >
                        {t(link)}
                    </Button>
                ))}
                {/* On wide screens, this link is in the footer. */}
                <Button
                    variant="ghost"
                    size="icon"
                    className="lg:hidden"
                    aria-label={t("donate")}
                    onClick={() => openDialog({ id: "donate" })}
                >
                    <KofiIcon className="size-7" />
                </Button>
                <ThemeToggle />
                <Button asChild variant="ghost" size="icon" aria-label={t("githubProfile")}>
                    <a
                        href="https://github.com/medy17/dropsilk"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <GithubIcon className="size-5.5" />
                    </a>
                </Button>
                <SiteMenu />
            </nav>
        </header>
    )
}
