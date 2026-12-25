const URL_PATTERN = /https?:\/\/[^\s<>"]+/g
/** Punctuation that ends a sentence rather than an address. */
const TRAILING_PUNCTUATION = /[.,:;!?'")\]}]+$/

type Part = { text: string; isLink: boolean }

function splitLinks(text: string) {
    const parts: Part[] = []
    let end = 0
    for (const { 0: match, index } of text.matchAll(URL_PATTERN)) {
        const url = match.replace(TRAILING_PUNCTUATION, "")
        if (!URL.canParse(url)) continue
        parts.push({ text: text.slice(end, index), isLink: false }, { text: url, isLink: true })
        end = index + url.length
    }
    parts.push({ text: text.slice(end), isLink: false })
    return parts
}

/** Plain text in which web addresses can be opened. */
export function MessageText({ text }: { text: string }) {
    return splitLinks(text).map(({ text, isLink }, index) =>
        isLink ? (
            <a
                key={index}
                href={text}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-sm text-brand underline underline-offset-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
                {text}
            </a>
        ) : (
            text
        )
    )
}
