import { createFileRoute } from "@tanstack/react-router"
import { StatusPage } from "@/features/status/status-page"

const TITLE = "DropSilk | System Status"
const SOCIAL_DESCRIPTION =
    "Live operational status for DropSilk's peer-to-peer file sharing services."

export const Route = createFileRoute("/status")({
    head: () => ({
        meta: [
            { title: TITLE },
            {
                name: "description",
                content:
                    "DropSilk system status: check the health of all services, including signaling, the realtime connection, and the TURN relay."
            },
            { property: "og:title", content: TITLE },
            { property: "og:description", content: SOCIAL_DESCRIPTION },
            { property: "og:url", content: "https://dropsilk.xyz/status" },
            { name: "twitter:title", content: TITLE },
            { name: "twitter:description", content: SOCIAL_DESCRIPTION }
        ]
    }),
    component: StatusPage
})
