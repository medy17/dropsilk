import { Menu } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger
} from "@/components/ui/sheet"
import { openDialog, useDialogs } from "@/features/dialogs/dialog-store"
import { preloadLinkedDialogs } from "@/features/dialogs/linked-dialogs"
import { FOOTER_LINKS, HEADER_LINKS, type SiteLink } from "./site-links"

/** The links of the header and the footer, for screens that are too narrow to show them. */
export function SiteMenu() {
    const { t } = useTranslation()

    const renderLink = (link: SiteLink) => (
        <SheetClose key={link} asChild>
            <Button
                variant="ghost"
                className="h-12 justify-start px-4 text-base text-muted-foreground"
                onClick={() => openDialog({ id: link })}
            >
                {t(link)}
            </Button>
        </SheetClose>
    )

    return (
        <Sheet onOpenChange={(isOpen) => isOpen && preloadLinkedDialogs()}>
            <SheetTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="lg:hidden"
                    aria-label={t("openMenu")}
                >
                    <Menu className="size-7" strokeWidth={1.75} />
                </Button>
            </SheetTrigger>
            <SheetContent
                className="w-[300px] max-w-[80vw] gap-0 overflow-y-auto rounded-l-xl border-l-2 bg-card pt-safe pb-safe"
                aria-describedby={undefined}
                // The focus belongs to the dialog that a link has opened.
                onCloseAutoFocus={(event) => {
                    if (useDialogs.getState().current) event.preventDefault()
                }}
            >
                <SheetHeader className="border-brand border-b-2 px-6">
                    <SheetTitle className="font-bold text-brand text-xl">{t("menu")}</SheetTitle>
                </SheetHeader>
                <nav aria-label={t("menu")} className="flex flex-col px-3 py-4">
                    {HEADER_LINKS.map(renderLink)}
                    <Separator className="my-3" />
                    {FOOTER_LINKS.map(renderLink)}
                    {renderLink("donate")}
                </nav>
            </SheetContent>
        </Sheet>
    )
}
