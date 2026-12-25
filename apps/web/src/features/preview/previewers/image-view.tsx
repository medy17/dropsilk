import { useState } from "react"
import { cn } from "@/lib/utils"
import { PreviewError } from "../preview-error"
import { PreviewLoading } from "../preview-status"

/** Shows an image as large as fits. `src` is null while the image is still being prepared. */
export function ImageView({ src, name }: { src: string | null; name: string }) {
    const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading")
    if (status === "failed") throw new PreviewError((t) => t("previewUnsupportedByBrowser"))

    return (
        <div className="relative flex min-h-0 flex-1 bg-muted">
            {status === "loading" && <PreviewLoading />}
            {src && (
                <img
                    src={src}
                    alt={name}
                    onLoad={() => setStatus("ready")}
                    onError={() => setStatus("failed")}
                    className={cn(
                        "absolute inset-0 size-full object-scale-down p-2 sm:p-4",
                        status === "loading" && "invisible"
                    )}
                />
            )}
        </div>
    )
}
