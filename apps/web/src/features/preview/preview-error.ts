import type { TFunction } from "i18next"

/** A failure with an explanation that is worth showing. Anything else gets a generic message. */
export class PreviewError extends Error {
    constructor(readonly describe: (t: TFunction) => string) {
        super("The preview is unavailable")
        this.name = "PreviewError"
    }
}
