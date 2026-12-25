import { FileWarning } from "lucide-react"
import { Component, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { PreviewError } from "./preview-error"
import { PreviewMessage } from "./preview-status"

type State = { error: unknown; hasFailed: boolean }

const INITIAL_STATE: State = { error: null, hasFailed: false }

/** Keeps a broken file from taking down more than its own preview. */
export class PreviewErrorBoundary extends Component<{ children: ReactNode }, State> {
    state = INITIAL_STATE

    static getDerivedStateFromError(error: unknown): State {
        return { error, hasFailed: true }
    }

    render() {
        const { error, hasFailed } = this.state
        if (!hasFailed) return this.props.children
        return <PreviewFailure error={error} onRetry={() => this.setState(INITIAL_STATE)} />
    }
}

function PreviewFailure({ error, onRetry }: { error: unknown; onRetry(): void }) {
    const { t } = useTranslation()
    return (
        <PreviewMessage
            icon={<FileWarning />}
            title={t("previewUnavailable")}
            description={
                error instanceof PreviewError ? error.describe(t) : t("previewFailedDescription")
            }
        >
            <Button variant="outline" size="sm" onClick={onRetry}>
                {t("previewTryAgain")}
            </Button>
        </PreviewMessage>
    )
}
