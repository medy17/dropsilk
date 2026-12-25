import { FlightTicket } from "./flight-ticket"
import { TaglinePanel } from "./tagline-panel"

export function HomeView() {
    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-16 px-7 pt-9 pb-8 lg:flex-row lg:gap-12 lg:px-8">
            <TaglinePanel />
            <FlightTicket />
        </div>
    )
}
