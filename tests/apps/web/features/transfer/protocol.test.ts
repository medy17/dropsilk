import { describe, expect, it } from "vitest"
import { type ControlMessage, parseControlMessage } from "@/features/transfer/protocol"

describe("parseControlMessage", () => {
    it("reads what the other side writes", () => {
        const message: ControlMessage = {
            type: "file",
            id: "1",
            name: 'na"me\n.txt',
            size: 0,
            mime: ""
        }
        expect(parseControlMessage(JSON.stringify(message))).toEqual(message)
    })

    it.each(["", "{", "null", "42", '"end"', "[]", "{}", '{"type":1}'])(
        "ignores %j instead of throwing",
        (raw) => expect(parseControlMessage(raw)).toBeNull()
    )
})
