import { answerWith } from "../worker-task"
import { readSheets, type Sheet } from "./read-sheets"

export type SpreadsheetRequest = { blob: Blob; isCsv: boolean }

answerWith<SpreadsheetRequest, Sheet[]>(async ({ blob, isCsv }) =>
    readSheets(new Uint8Array(await blob.arrayBuffer()), isCsv)
)
