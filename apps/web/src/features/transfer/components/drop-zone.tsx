import { FileUp, Folder, SquarePlus } from "lucide-react"
import { type ChangeEvent, type ComponentProps, useRef } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { useFlight } from "@/features/flight/flight-store"
import { desktopBridge } from "@/lib/platform"
import { cn } from "@/lib/utils"
import { sendFiles, sendFolder, sendFromDesktop } from "../transfer"
import { DropOverlay } from "./drop-overlay"
import { readDroppedFiles } from "./dropped-files"
import { useFileDrop } from "./use-file-drop"

export function DropZone() {
    const { t } = useTranslation()
    const hasPeer = useFlight(({ room }) => !!room?.peer)

    const isDragging = useFileDrop(async (transfer) => {
        try {
            const { files, hasFolder } = await readDroppedFiles(transfer)
            if (hasFolder) await sendFolder(files)
            else sendFiles(files)
        } catch (error) {
            console.warn("[transfer] Could not read the dropped files", error)
            toast.error(t("dropFailed"), { description: t("dropFailedDescription") })
        }
    })

    return (
        <section
            aria-label={t("selectFilesToSend")}
            className={cn(
                "flex min-h-72.5 flex-col items-center justify-center gap-4 rounded-xl border-2 border-dropzone-border border-dashed bg-dropzone p-4 text-center",
                !hasPeer && "border-solid opacity-60 grayscale-80"
            )}
        >
            {hasPeer && <FileUp className="size-12 text-brand" />}
            <p className="font-semibold">{t(hasPeer ? "dragAndDrop" : "waitingForPeer")}</p>
            <p>{t(hasPeer ? "orSelectManually" : "invitePeer")}</p>
            {hasPeer && (
                <div className="flex flex-wrap justify-center gap-4">
                    <SelectFilesButton />
                    <SelectFolderButton />
                </div>
            )}
            {hasPeer && isDragging && <DropOverlay />}
        </section>
    )
}

function SelectFilesButton() {
    const { t } = useTranslation()
    return (
        <PickerButton kind="files" onPick={sendFiles} inputProps={{ multiple: true }}>
            <SquarePlus />
            {t("selectFiles")}
        </PickerButton>
    )
}

function SelectFolderButton() {
    const { t } = useTranslation()
    if (!desktopBridge() && !("webkitdirectory" in HTMLInputElement.prototype)) return null
    return (
        <PickerButton
            kind="folder"
            variant="secondary"
            onPick={sendFolder}
            inputProps={{ webkitdirectory: "" }}
        >
            <Folder />
            {t("selectFolder")}
        </PickerButton>
    )
}

type PickerButtonProps = ComponentProps<typeof Button> & {
    kind: "files" | "folder"
    onPick(files: FileList): void
    inputProps: ComponentProps<"input">
}

/** Opens the browser's file picker, or the native one in the desktop app. */
function PickerButton({ kind, onPick, inputProps, ...props }: PickerButtonProps) {
    const input = useRef<HTMLInputElement>(null)

    const onChange = ({ target }: ChangeEvent<HTMLInputElement>) => {
        if (target.files?.length) onPick(target.files)
        // Allows the same selection to be made again.
        target.value = ""
    }

    return (
        <>
            <Button
                onClick={() => (desktopBridge() ? sendFromDesktop(kind) : input.current?.click())}
                {...props}
            />
            <input ref={input} type="file" hidden onChange={onChange} {...inputProps} />
        </>
    )
}
