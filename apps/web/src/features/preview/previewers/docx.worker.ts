import mammoth from "mammoth"
import { answerWith } from "../worker-task"

/** Resolves to HTML that still has to be sanitised. Its images are data URLs. */
answerWith<Blob, string>(async (blob) => {
    const { value } = await mammoth.convertToHtml({ arrayBuffer: await blob.arrayBuffer() })
    return value
})
