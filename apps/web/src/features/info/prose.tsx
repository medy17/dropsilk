import type { ParseKeys } from "i18next"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

/** Legal strings mark storage keys and API names with backticks. */
function withCode(text: string) {
    return text.split("`").map((part, index) =>
        index % 2 === 1 ? (
            <code key={index} className="rounded-sm bg-muted px-1 font-mono text-[0.9em]">
                {part}
            </code>
        ) : (
            part
        )
    )
}

export function Prose({ children }: { children: ReactNode }) {
    return <div className="space-y-4 text-muted-foreground leading-relaxed">{children}</div>
}

export function ProseSection({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="space-y-4">
            <h3 className="font-bold">{title}</h3>
            {children}
        </section>
    )
}

export function ProseParagraph({ children }: { children: string }) {
    return <p>{withCode(children)}</p>
}

export function ProseList({ children }: { children: ReactNode }) {
    return <ul className="list-disc space-y-3 pl-6">{children}</ul>
}

export type SectionKeys = readonly (readonly [title: ParseKeys, body: ParseKeys])[]

/** Sections that are a title above a single paragraph. */
export function ProseSections({ sections }: { sections: SectionKeys }) {
    const { t } = useTranslation()
    return sections.map(([title, body]) => (
        <ProseSection key={title} title={t(title)}>
            <ProseParagraph>{t(body)}</ProseParagraph>
        </ProseSection>
    ))
}

/**
 * An entry that opens with a label, as in "Google Analytics: For anonymous statistics". Every
 * translation keeps that form, though Chinese uses a full-width colon.
 */
export function LabelledItem({ text, href }: { text: string; href?: string }) {
    const end = text.search(/[:：]/) + 1
    const label = <strong>{text.slice(0, end)}</strong>
    return (
        <li>
            {href ? (
                <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm underline decoration-brand underline-offset-4 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                    {label}
                </a>
            ) : (
                label
            )}
            {withCode(text.slice(end))}
        </li>
    )
}

export function LastUpdated({ date }: { date: string }) {
    const { t, i18n } = useTranslation()
    const format = new Intl.DateTimeFormat(i18n.language, { dateStyle: "long", timeZone: "UTC" })
    return <p className="font-bold">{t("lastUpdated", { date: format.format(new Date(date)) })}</p>
}
