import { LoaderCircle } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

export function PreviewLoading({ label }: { label?: string }) {
    const { t } = useTranslation()
    return (
        <div
            role="status"
            className="flex min-h-48 flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground text-sm"
        >
            <LoaderCircle className="size-6 animate-spin text-brand" />
            {label ?? t("preparingPreview")}
        </div>
    )
}

/** A centred message that takes the place of the preview. */
export function PreviewMessage({
    icon,
    title,
    description,
    children
}: {
    icon: ReactNode
    title: string
    description: string
    children?: ReactNode
}) {
    return (
        <div className="flex min-h-48 flex-1 flex-col items-center justify-center gap-4 p-6 text-center [&>svg]:size-8 [&>svg]:text-brand">
            {icon}
            <div className="flex max-w-md flex-col gap-2">
                <p className="font-semibold">{title}</p>
                <p className="text-pretty text-muted-foreground text-sm">{description}</p>
            </div>
            {children}
        </div>
    )
}

/** Says that the preview leaves out a part of the file. */
export function PreviewNotice({ children }: { children: ReactNode }) {
    return (
        <p className="shrink-0 border-b bg-muted px-4 py-2 text-center text-muted-foreground text-xs">
            {children}
        </p>
    )
}
