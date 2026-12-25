import DOMPurify from "dompurify"
import { useLayoutEffect, useRef } from "react"
import "./document.css"

const ALLOWED_TAGS = (
    "h1 h2 h3 h4 h5 h6 p br hr blockquote pre code kbd samp span div strong b em i u s del ins " +
    "mark small sub sup a img ul ol li dl dt dd table caption thead tbody tfoot tr th td " +
    "details summary figure figcaption input"
).split(" ")
const ALLOWED_ATTR =
    "href src alt title id colspan rowspan align start width height type checked disabled open".split(
        " "
    )
const EXTERNAL_LINK = /^(https?|mailto|tel):/i

/** Shows HTML that was made from someone else's document. */
export function DocumentContent({ html }: { html: string }) {
    const ref = useRef<HTMLDivElement>(null)

    useLayoutEffect(() => {
        ref.current?.replaceChildren(toSafeContent(html))
    }, [html])

    return (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard has to be able to scroll it.
        <div className="min-h-0 flex-1 overflow-auto outline-none" tabIndex={0}>
            <div ref={ref} className="document mx-auto max-w-3xl p-4 sm:p-8" />
        </div>
    )
}

/** The result belongs to an inert document, so nothing in it loads before it is on the page. */
function toSafeContent(html: string) {
    const content = DOMPurify.sanitize(html, {
        ALLOWED_TAGS,
        ALLOWED_ATTR,
        ALLOW_ARIA_ATTR: false,
        ALLOW_DATA_ATTR: false,
        // Prefixes every id with "user-content-", so that none can pass for one of the app's.
        SANITIZE_NAMED_PROPS: true,
        RETURN_DOM_FRAGMENT: true
    })
    if (!content) throw new Error("The document could not be sanitised")

    for (const image of content.querySelectorAll("img")) keepLocal(image)
    for (const link of content.querySelectorAll("a")) secureLink(link)
    for (const input of content.querySelectorAll("input")) {
        if (input.type !== "checkbox") input.remove()
        input.disabled = true
    }
    return content
}

/** Loading a remote image would tell its server who opened the file, so it becomes a link. */
function keepLocal(image: HTMLImageElement) {
    const source = image.getAttribute("src") ?? ""
    if (/^data:image\//i.test(source)) return
    const label = image.alt || source
    if (!EXTERNAL_LINK.test(source) || image.closest("a")) return image.replaceWith(label)
    const link = image.ownerDocument.createElement("a")
    link.href = source
    link.textContent = label
    image.replaceWith(link)
}

function secureLink(link: HTMLAnchorElement) {
    const target = link.getAttribute("href") ?? ""
    if (target.startsWith("#")) {
        link.addEventListener("click", (event) => {
            event.preventDefault()
            const id = CSS.escape(`user-content-${target.slice(1)}`)
            link.closest(".document")?.querySelector(`#${id}`)?.scrollIntoView()
        })
    } else if (EXTERNAL_LINK.test(target)) {
        link.target = "_blank"
        link.rel = "noopener noreferrer"
    } else {
        link.removeAttribute("href")
    }
}
