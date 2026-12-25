/** Pages that open as dialogs. Each id is also the key of its label. */
export const HEADER_LINKS = ["about", "contact"] as const
export const FOOTER_LINKS = ["settings", "terms", "privacy", "security", "faq"] as const

export type SiteLink = (typeof HEADER_LINKS | typeof FOOTER_LINKS)[number] | "donate"
