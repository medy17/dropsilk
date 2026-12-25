import { FolderArchive, Loader2 } from "lucide-react"
import { useState } from "react"
import { Trans, useTranslation } from "react-i18next"
import { toast } from "sonner"
import { useShallow } from "zustand/react/shallow"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { HostedDialog } from "@/features/dialogs/hosted-dialog"
import { type IncomingFile, useTransfer } from "@/features/transfer/transfer-store"
import { formatBytes } from "@/lib/format"
import { downloadAsZip } from "./zip"

const LARGE_ARCHIVE_BYTES = 1024 ** 3

type ReceivedFile = IncomingFile & { blob: Blob }

export default function ZipDialog({ onClose }: { onClose(): void }) {
    const { t } = useTranslation()
    const files = useTransfer(
        useShallow(({ incoming }) => incoming.filter((file): file is ReceivedFile => !!file.blob))
    )
    const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set())
    /** Null while nothing is being compressed. */
    const [percent, setPercent] = useState<number | null>(null)
    const isZipping = percent !== null

    const selected = files.filter(({ id }) => selectedIds.has(id))
    const size = selected.reduce((total, { blob }) => total + blob.size, 0)
    const isAllSelected = files.length > 0 && selected.length === files.length

    const toggle = (id: string) => {
        const next = new Set(selectedIds)
        if (!next.delete(id)) next.add(id)
        setSelectedIds(next)
    }

    const download = async () => {
        setPercent(0)
        try {
            await downloadAsZip(selected, setPercent)
            onClose()
        } catch (error) {
            console.error("[zip]", error)
            toast.error(t("zipFailed"), { description: t("zipFailedDescription") })
            setPercent(null)
        }
    }

    return (
        <HostedDialog
            onClose={() => !isZipping && onClose()}
            showCloseButton={!isZipping}
            className="flex max-h-[85dvh] flex-col [&>*]:min-w-0"
        >
            <DialogHeader>
                <DialogTitle>{t("downloadFilesAsZip")}</DialogTitle>
                <DialogDescription aria-live="polite">
                    {t("filesSelected", {
                        count: selected.length,
                        size: formatBytes(size)
                    })}
                </DialogDescription>
            </DialogHeader>

            <label htmlFor="zip-all" className="flex items-center gap-3 px-3 font-medium text-sm">
                <Checkbox
                    id="zip-all"
                    checked={isAllSelected || (selected.length > 0 && "indeterminate")}
                    disabled={isZipping}
                    onCheckedChange={() =>
                        setSelectedIds(new Set(isAllSelected ? [] : files.map(({ id }) => id)))
                    }
                />
                {t("selectAll")}
            </label>
            <ul className="min-h-0 overflow-y-auto rounded-lg border">
                {files.map(({ id, name, blob }) => (
                    <li key={id} className="border-b last:border-b-0">
                        <label
                            htmlFor={`zip-${id}`}
                            className="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-accent"
                        >
                            <Checkbox
                                id={`zip-${id}`}
                                checked={selectedIds.has(id)}
                                disabled={isZipping}
                                onCheckedChange={() => toggle(id)}
                            />
                            <span className="min-w-0 flex-1 truncate" title={name}>
                                {name}
                            </span>
                            <span className="shrink-0 text-muted-foreground text-xs">
                                {formatBytes(blob.size)}
                            </span>
                        </label>
                    </li>
                ))}
            </ul>

            {size > LARGE_ARCHIVE_BYTES && (
                <Alert variant="destructive">
                    <AlertDescription>
                        <p>
                            <Trans i18nKey="zipSizeWarning" values={{ size: formatBytes(size) }} />
                        </p>
                    </AlertDescription>
                </Alert>
            )}

            <DialogFooter className="items-center">
                {isZipping && <Progress value={percent} aria-label={t("zipping")} />}
                <Button
                    className="w-full sm:w-auto"
                    disabled={isZipping || selected.length === 0}
                    onClick={download}
                >
                    {isZipping ? <Loader2 className="animate-spin" /> : <FolderArchive />}
                    {isZipping ? t("zippingProgress", { percent }) : t("downloadSelectedAsZip")}
                </Button>
            </DialogFooter>
        </HostedDialog>
    )
}
