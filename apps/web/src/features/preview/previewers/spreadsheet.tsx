import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { fileExtension } from "@/lib/files"
import type { PreviewerProps } from "../preview-dialog"
import { PreviewLoading, PreviewNotice } from "../preview-status"
import { usePrepared } from "../use-prepared"
import { runWorker } from "../worker-task"
import { MAX_COLUMNS, MAX_ROWS, type Row, type Sheet } from "./read-sheets"
import type { SpreadsheetRequest } from "./spreadsheet.worker"

/** Every cell is an element, so a long sheet appears in parts. */
const ROWS_PER_PART = 500

export default function SpreadsheetPreview({ name, blob }: PreviewerProps) {
    const { t } = useTranslation()
    const sheets = usePrepared(blob, fileExtension(name) === "csv" ? parseCsv : parseWorkbook)
    if (!sheets) return <PreviewLoading />

    return (
        <Tabs defaultValue="0" className="min-h-0 flex-1 gap-0">
            {sheets.length > 1 && (
                <div className="shrink-0 overflow-x-auto border-b [scrollbar-width:thin]">
                    <TabsList variant="line" aria-label={t("previewSheets")} className="h-11!">
                        {sheets.map(({ name }, index) => (
                            <TabsTrigger
                                key={name}
                                value={String(index)}
                                className="px-4 font-semibold after:bottom-[-3px]! after:bg-brand data-[state=active]:text-brand! focus-visible:ring-inset"
                            >
                                {name}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </div>
            )}
            {sheets.map((sheet, index) => (
                <TabsContent
                    key={sheet.name}
                    value={String(index)}
                    className="flex min-h-0 flex-col"
                >
                    <SheetView sheet={sheet} />
                </TabsContent>
            ))}
        </Tabs>
    )
}

const parseCsv = (blob: Blob, signal: AbortSignal) => parse({ blob, isCsv: true }, signal)
const parseWorkbook = (blob: Blob, signal: AbortSignal) => parse({ blob, isCsv: false }, signal)

function parse(request: SpreadsheetRequest, signal: AbortSignal) {
    const worker = new Worker(new URL("./spreadsheet.worker.ts", import.meta.url), {
        type: "module"
    })
    return runWorker<SpreadsheetRequest, Sheet[]>(worker, request, signal)
}

function SheetView({ sheet: { rows, isTruncated } }: { sheet: Sheet }) {
    const { t } = useTranslation()
    const [visibleRows, setVisibleRows] = useState(ROWS_PER_PART)

    if (rows.length === 0) {
        return (
            <p className="flex flex-1 items-center justify-center p-6 text-muted-foreground text-sm">
                {t("previewSheetEmpty")}
            </p>
        )
    }
    return (
        <>
            {isTruncated && (
                <PreviewNotice>
                    {t("previewSheetTruncated", { rows: MAX_ROWS, columns: MAX_COLUMNS })}
                </PreviewNotice>
            )}
            {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard has to be able to scroll it. */}
            <div className="min-h-0 flex-1 overflow-auto outline-none" tabIndex={0}>
                <table className="w-max min-w-full border-separate border-spacing-0 text-left text-sm">
                    <tbody>
                        {rows.slice(0, visibleRows).map((row, index) => (
                            <SheetRow key={index} row={row} isHeader={index === 0} />
                        ))}
                    </tbody>
                </table>
                {visibleRows < rows.length && (
                    <div className="sticky left-0 flex justify-center p-4">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setVisibleRows((count) => count + ROWS_PER_PART)}
                        >
                            {t("previewShowMoreRows")}
                        </Button>
                    </div>
                )}
            </div>
        </>
    )
}

function SheetRow({ row, isHeader }: { row: Row; isHeader: boolean }) {
    const Tag = isHeader ? "th" : "td"
    return (
        <tr className="odd:bg-muted/50">
            {row.map(
                (cell, index) =>
                    cell && (
                        <Tag
                            key={index}
                            colSpan={cell.columnSpan}
                            rowSpan={cell.rowSpan}
                            className={
                                isHeader
                                    ? "sticky top-0 z-10 max-w-80 border-r border-b bg-secondary px-3 py-2 font-semibold"
                                    : "max-w-80 border-r border-b px-3 py-2 align-top"
                            }
                        >
                            <span className="block whitespace-pre-wrap wrap-break-word">
                                {cell.text}
                            </span>
                        </Tag>
                    )
            )}
        </tr>
    )
}
