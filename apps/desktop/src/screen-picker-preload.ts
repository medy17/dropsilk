import { ipcRenderer } from "electron"
import type { PickerContent } from "./screen-picker"

function choose(id: string | null) {
    ipcRenderer.send("picker:choose", id)
}

function element<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    properties: Partial<HTMLElementTagNameMap[K]>,
    ...children: Node[]
) {
    const node = Object.assign(document.createElement(tag), properties)
    node.append(...children)
    return node
}

function sourceButton({ id, name, thumbnail }: PickerContent["sources"][number]) {
    const picture = thumbnail
        ? element("img", { src: thumbnail, alt: "" })
        : element("div", { className: "blank" })
    const label = element("span", { textContent: name })
    return element("button", { type: "button", onclick: () => choose(id) }, picture, label)
}

window.addEventListener("DOMContentLoaded", async () => {
    const content: PickerContent = await ipcRenderer.invoke("picker:content")
    document.documentElement.lang = content.language
    document.title = content.title
    for (const [name, value] of Object.entries(content.styles)) {
        document.documentElement.style.setProperty(name, value)
    }
    document.body.append(
        element("main", {}, ...content.sources.map(sourceButton)),
        element(
            "footer",
            {},
            element("button", {
                type: "button",
                textContent: content.cancel,
                onclick: () => choose(null)
            })
        )
    )
    document.querySelector("button")?.focus()
})

window.addEventListener("keydown", ({ key }) => {
    if (key === "Escape") choose(null)
})
