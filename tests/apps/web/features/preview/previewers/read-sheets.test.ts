import { describe, expect, it } from "vitest"
import { utils, write } from "xlsx"
import { MAX_COLUMNS, MAX_ROWS, readSheets } from "@/features/preview/previewers/read-sheets"

const encode = (text: string) => new TextEncoder().encode(text)
const texts = (bytes: Uint8Array, isCsv = true) =>
    readSheets(bytes, isCsv)[0].rows.map((row) => row.map((cell) => cell?.text ?? null))

describe("CSV files", () => {
    it("keeps values as they were written", () => {
        expect(texts(encode('id;name\n007;"a;b"\n1/2;12345678901234567890'))).toEqual([
            ["id", "name"],
            ["007", "a;b"],
            ["1/2", "12345678901234567890"]
        ])
    })

    it("reads UTF-8 and Windows-1252", () => {
        expect(texts(encode("Zoë,Köln"))).toEqual([["Zoë", "Köln"]])
        expect(texts(Uint8Array.from("Zo\u00eb,K\u00f6ln", (char) => char.charCodeAt(0)))).toEqual([
            ["Zoë", "Köln"]
        ])
    })

    it("cuts off long files and says so", () => {
        const [whole] = readSheets(encode("x\n".repeat(MAX_ROWS)), true)
        const [long] = readSheets(encode("x\n".repeat(MAX_ROWS + 1)), true)
        const [wide] = readSheets(
            encode(
                Array(MAX_COLUMNS + 1)
                    .fill("x")
                    .join(",")
            ),
            true
        )
        expect([whole.rows.length, whole.isTruncated]).toEqual([MAX_ROWS, false])
        expect([long.rows.length, long.isTruncated]).toEqual([MAX_ROWS, true])
        expect([wide.rows[0].length, wide.isTruncated]).toEqual([MAX_COLUMNS, true])
    })
})

describe("workbooks", () => {
    it("reads every sheet, with formats and merged cells", () => {
        const sales = utils.aoa_to_sheet([["Total", null, "Q1"], [1200.5]])
        sales["!merges"] = [utils.decode_range("A1:B1")]
        sales.A2.z = "$#,##0.00"
        const book = utils.book_new()
        utils.book_append_sheet(book, sales, "Sales")
        utils.book_append_sheet(book, utils.aoa_to_sheet([]), "Empty")

        const sheets = readSheets(write(book, { type: "array", bookType: "xlsx" }), false)
        expect(sheets.map(({ name }) => name)).toEqual(["Sales", "Empty"])
        expect(sheets[0].rows).toEqual([
            [{ text: "Total", rowSpan: 1, columnSpan: 2 }, null, { text: "Q1" }],
            [{ text: "$1,200.50" }, { text: "" }, { text: "" }]
        ])
        expect(sheets[1].rows).toEqual([])
    })
})
