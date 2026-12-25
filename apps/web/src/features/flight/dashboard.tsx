import { ChatPanel } from "@/features/chat/components/chat-panel"
import { LocalStreamPanel } from "@/features/screen-share/components/local-stream-panel"
import { RemoteStreamPanel } from "@/features/screen-share/components/remote-stream-panel"
import { DropZone } from "@/features/transfer/components/drop-zone"
import { ReceiverQueue } from "@/features/transfer/components/receiver-queue"
import { SendingQueue } from "@/features/transfer/components/sending-queue"
import { FlightHeader } from "./dashboard/flight-header"
import { MetricsPanel } from "./dashboard/metrics-panel"
import { NetworkPanel } from "./dashboard/network-panel"
import { SpreadTheWordPanel } from "./dashboard/spread-the-word-panel"

/** Everything inside a flight. */
export function Dashboard() {
    return (
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-5 p-4 md:gap-6 md:p-8">
            <FlightHeader />
            <LocalStreamPanel />
            <RemoteStreamPanel />
            <div className="grid gap-5 md:gap-6 lg:grid-cols-[2fr_1fr]">
                <DropZone />
                <NetworkPanel />
            </div>
            <SendingQueue />
            <ReceiverQueue />
            <ChatPanel />
            <div className="grid gap-5 md:gap-6 lg:grid-cols-2">
                <MetricsPanel />
                <SpreadTheWordPanel />
            </div>
        </div>
    )
}
