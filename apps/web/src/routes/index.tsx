import { createFileRoute } from "@tanstack/react-router"
import { FlightPage } from "@/features/flight/flight-page"

export const Route = createFileRoute("/")({ component: FlightPage })
