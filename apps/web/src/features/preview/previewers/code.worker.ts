import hljs from "highlight.js/lib/core"
import bash from "highlight.js/lib/languages/bash"
import c from "highlight.js/lib/languages/c"
import cpp from "highlight.js/lib/languages/cpp"
import csharp from "highlight.js/lib/languages/csharp"
import css from "highlight.js/lib/languages/css"
import go from "highlight.js/lib/languages/go"
import java from "highlight.js/lib/languages/java"
import javascript from "highlight.js/lib/languages/javascript"
import json from "highlight.js/lib/languages/json"
import php from "highlight.js/lib/languages/php"
import python from "highlight.js/lib/languages/python"
import ruby from "highlight.js/lib/languages/ruby"
import typescript from "highlight.js/lib/languages/typescript"
import xml from "highlight.js/lib/languages/xml"
import yaml from "highlight.js/lib/languages/yaml"
import { answerWith } from "../worker-task"

const LANGUAGES = {
    bash,
    c,
    cpp,
    csharp,
    css,
    go,
    java,
    javascript,
    json,
    php,
    python,
    ruby,
    typescript,
    xml,
    yaml
}

export type CodeLanguage = keyof typeof LANGUAGES
export type HighlightRequest = { code: string; language: CodeLanguage }

for (const [name, language] of Object.entries(LANGUAGES)) hljs.registerLanguage(name, language)

/** Resolves to HTML in which everything that came from the file is escaped. */
answerWith<HighlightRequest, string>(
    ({ code, language }) => hljs.highlight(code, { language }).value
)
