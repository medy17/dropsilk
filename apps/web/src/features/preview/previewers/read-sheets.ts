import { type CellObject, read, utils, type WorkSheet } from "xlsx"

export const MAX_ROWS = 5000
export const MAX_COLUMNS = 100

type Cell = { text: string; columnSpan?: number; rowSpan?: number }
/** Null where a merged cell reaches over from the left or from above. */
export type Row = (Cell | null)[]
export type Sheet = { name: string; rows: Row[]; isTruncated: boolean }

/** Reads the visible text of every sheet in an Excel or CSV file. */
export function readSheets(bytes: Uint8Array, isCsv: boolean): Sheet[] {
    const workbook = read(isCsv ? decodeText(bytes) : bytes, {
        type: isCsv ? "string" : "array",
        // One more than is shown, which tells whether anything is missing.
        sheetRows: MAX_ROWS + 1,
        dense: true,
        // Keeps CSV values as they were written, such as "007" or "1/2".
        raw: true,
        cellFormula: false,
        cellHTML: false
    })
    return workbook.SheetNames.map((name) => ({ name, ...readSheet(workbook.Sheets[name]) }))
}

/** Excel writes CSV files in Windows-1252 or UTF-16, and nearly everything else in UTF-8. */
function decodeText(bytes: Uint8Array) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes)
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes)
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes)
    } catch {
        return new TextDecoder("windows-1252").decode(bytes)
    }
}

function readSheet(sheet: WorkSheet): Omit<Sheet, "name"> {
    const reference = sheet["!fullref"] ?? sheet["!ref"]
    if (!reference) return { rows: [], isTruncated: false }

    const { e: end } = utils.decode_range(reference)
    const rowCount = Math.min(end.r + 1, MAX_ROWS)
    const columnCount = Math.min(end.c + 1, MAX_COLUMNS)
    const cells: (CellObject | undefined)[][] = sheet["!data"] ?? []

    const rows = Array.from({ length: rowCount }, (_, row) =>
        Array.from({ length: columnCount }, (_, column): Cell | null => {
            const cell = cells[row]?.[column]
            return { text: cell ? utils.format_cell(cell) : "" }
        })
    )
    for (const { s: start, e: last } of sheet["!merges"] ?? []) {
        const origin = rows[start.r]?.[start.c]
        if (!origin) continue
        const rowSpan = Math.min(last.r, rowCount - 1) - start.r + 1
        const columnSpan = Math.min(last.c, columnCount - 1) - start.c + 1
        for (const row of rows.slice(start.r, start.r + rowSpan)) {
            row.fill(null, start.c, start.c + columnSpan)
        }
        rows[start.r][start.c] = { ...origin, rowSpan, columnSpan }
    }
    return { rows, isTruncated: end.r + 1 > MAX_ROWS || end.c + 1 > MAX_COLUMNS }
}
