import { cronJobs } from "convex/server"
import { internal } from "./_generated/api"

const crons = cronJobs()

crons.interval("end offline sessions", { minutes: 1 }, internal.sessions.sweepOffline, {})
crons.interval("delete expired flights", { minutes: 5 }, internal.rooms.sweepExpired, {})
crons.interval("delete old previews", { hours: 1 }, internal.previews.deleteExpired, {})

export default crons
