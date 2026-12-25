// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import { afterEach, expect, it } from "vitest"
import { DocumentContent } from "@/features/preview/previewers/document-content"

afterEach(cleanup)
const show = (html: string) =>
    render(<DocumentContent html={html} />).container.querySelector(".document") as HTMLElement

it("removes everything that could run or cover the page", () => {
    const content = show(
        '<script>x</script><img src="x" onerror="x"><iframe src="https://a.b"></iframe>' +
            '<p style="position:fixed" onclick="x">text</p><a href="javascript:x">link</a>' +
            '<svg onload="x"></svg><form><button>x</button></form><style>p{}</style>'
    )
    expect(content.querySelector("script, iframe, svg, form, button, style, img")).toBeNull()
    expect(content.querySelector("p")?.attributes).toHaveLength(0)
    expect(content.querySelector("a")?.hasAttribute("href")).toBe(false)
})

it("links to remote images instead of loading them", () => {
    const content = show(
        '<img src="https://a.b/c.png" alt="Chart"><img src="data:image/png;base64,AA==">'
    )
    expect(content.querySelectorAll("img")).toHaveLength(1)
    const link = content.querySelector("a")
    expect(link?.textContent).toBe("Chart")
    expect(link?.target).toBe("_blank")
    expect(link?.rel).toBe("noopener noreferrer")
})

it("keeps ids from passing for the app's own", () => {
    expect(show('<h1 id="root">Title</h1>').querySelector("h1")?.id).toBe("user-content-root")
})
