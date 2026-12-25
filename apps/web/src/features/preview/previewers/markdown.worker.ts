import { marked } from "marked"
import { answerWith } from "../worker-task"

/** Resolves to HTML that still has to be sanitised. */
answerWith<string, string>((markdown) => marked.parse(markdown, { async: false }))
