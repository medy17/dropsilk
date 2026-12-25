import "@fontsource-variable/google-sans-code/wght.css"
import "@fontsource-variable/google-sans/wght.css"
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router"
import { AppProviders } from "@/components/app-providers"
import { THEME_SCRIPT } from "@/features/theme/theme"
import globalsCss from "@/styles/globals.css?url"

const SITE_URL = "https://dropsilk.xyz"
const TITLE = "DropSilk | Fast, Private File Sharing"
const DESCRIPTION =
    "Instantly share files device-to-device with DropSilk. Fast, private, and secure peer-to-peer transfers with no file size limits and no cloud storage."
const SOCIAL_DESCRIPTION =
    "Instantly share files device-to-device with no limits, no cloud storage, and end-to-end encryption."

export const Route = createRootRoute({
    head: () => ({
        meta: [
            { charSet: "utf-8" },
            {
                name: "viewport",
                content: "width=device-width, initial-scale=1, viewport-fit=cover"
            },
            { title: "DropSilk | Fast, Private, Peer-to-Peer File Sharing" },
            { name: "description", content: DESCRIPTION },
            { name: "theme-color", content: "#111113" },
            { property: "og:title", content: TITLE },
            { property: "og:description", content: SOCIAL_DESCRIPTION },
            { property: "og:type", content: "website" },
            { property: "og:url", content: `${SITE_URL}/` },
            { property: "og:site_name", content: "DropSilk" },
            { property: "og:image", content: `${SITE_URL}/SSIV2.png` },
            { property: "og:image:width", content: "1200" },
            { property: "og:image:height", content: "630" },
            { property: "og:image:type", content: "image/png" },
            {
                property: "og:image:alt",
                content:
                    "The DropSilk application interface showing its peer-to-peer file sharing capabilities."
            },
            { name: "twitter:card", content: "summary_large_image" },
            { name: "twitter:title", content: TITLE },
            { name: "twitter:description", content: SOCIAL_DESCRIPTION },
            { name: "twitter:image", content: `${SITE_URL}/social-share-image-square.png` },
            {
                name: "twitter:image:alt",
                content: "A simplified view of the DropSilk logo and tagline for social sharing."
            }
        ],
        links: [
            { rel: "stylesheet", href: globalsCss },
            { rel: "icon", type: "image/svg+xml", href: "/favicons/favicon.svg" },
            { rel: "icon", sizes: "32x32", href: "/favicons/favicon.ico" },
            { rel: "apple-touch-icon", sizes: "180x180", href: "/favicons/favicon-180x180.png" },
            { rel: "manifest", href: "/site.webmanifest" }
        ]
    }),
    component: RootDocument
})

function RootDocument() {
    return (
        // The inline script sets the theme on <html> before React hydrates it.
        <html lang="en" className="dark" suppressHydrationWarning>
            <head>
                <HeadContent />
                <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
            </head>
            <body>
                <AppProviders>
                    <Outlet />
                </AppProviders>
                <Scripts />
            </body>
        </html>
    )
}
