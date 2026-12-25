import type { SiteLink } from "@/components/layout/site-links"
import { preloadable } from "./preloadable"

/** The dialogs that the header, the footer and the menu lead to. */
export const LINKED_DIALOGS = {
    about: preloadable(() => import("@/features/info/about-dialog")),
    contact: preloadable(() => import("@/features/info/contact-dialog")),
    donate: preloadable(() => import("@/features/info/donate-dialog")),
    terms: preloadable(() => import("@/features/info/terms-dialog")),
    privacy: preloadable(() => import("@/features/info/privacy-dialog")),
    security: preloadable(() => import("@/features/info/security-dialog")),
    faq: preloadable(() => import("@/features/info/faq-dialog")),
    settings: preloadable(() => import("@/features/settings/settings-dialog"))
} satisfies Record<SiteLink, unknown>

/** Fetches them once one is about to be chosen, so that it can move in without a pause. */
export function preloadLinkedDialogs() {
    for (const dialog of Object.values(LINKED_DIALOGS)) dialog.preload()
}
