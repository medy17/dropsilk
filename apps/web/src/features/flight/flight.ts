import { api } from "@dropsilk/backend/api"
import {
    CHANNELS,
    type Channel,
    HEARTBEAT_INTERVAL_MS,
    ROOM_CODE_LENGTH,
    type RoomView
} from "@dropsilk/backend/protocol"
import type { FunctionReturnType } from "convex/server"
import { toast } from "sonner"
import { chatDriver, resetChat } from "@/features/chat/chat"
import { closeDialog, useDialogs } from "@/features/dialogs/dialog-store"
import type { ChannelDriver } from "@/features/link/channel-driver"
import { fetchIceServers } from "@/features/link/ice-servers"
import { PeerLink } from "@/features/link/peer-link"
import { screenShareDriver, stopScreenShare } from "@/features/screen-share/screen-share"
import { clearDiskBuffer } from "@/features/transfer/file-sink"
import { announceQueue, resetTransfer, transferDriver } from "@/features/transfer/transfer"
import { i18n } from "@/i18n"
import { backend, errorCode } from "@/lib/backend"
import { vibrate } from "@/lib/platform"
import { playSound } from "@/lib/sounds"
import { useFlight } from "./flight-store"
import { randomName } from "./names"
import { call, renewSessionToken, sessionToken } from "./session"

type Signal = FunctionReturnType<typeof api.signals.inbox>[number]
type Invitation = FunctionReturnType<typeof api.network.invitations>[number]

const DRIVERS: Record<Channel, ChannelDriver> = {
    transfer: transferDriver,
    chat: chatDriver,
    "screen-share": screenShareDriver
}

const links = new Map<Channel, { key: string; link: PeerLink }>()
/** Signals can overtake the room update that says what they are for. */
let earlySignals: Signal[] = []
let handledSignals = new Set<string>()
let shownInvitations = new Set<string>()
let subscriptions: (() => void)[] = []
let heartbeatTimer: ReturnType<typeof setInterval> | undefined
let isLeaving = false

// ---------------------------------------------------------------------------------------------
// Connections

function sendSignal(channel: Channel): ConstructorParameters<typeof PeerLink>[0]["sendSignal"] {
    return (connectionId, payload) => {
        call(api.signals.send, { channel, connectionId, payload }).catch((error) =>
            console.warn("[flight] Could not send a signal", error)
        )
    }
}

/** Opens, replaces and closes connections so that they match what the room asks for. */
function syncLinks(room: RoomView | null) {
    for (const channel of CHANNELS) {
        const driver = DRIVERS[channel]
        const role = room?.peer ? driver.role(room) : null
        const key = role ? `${room?.peer?.id}:${role}` : ""
        const existing = links.get(channel)
        if ((existing?.key ?? "") === key) continue

        if (existing) {
            existing.link.close()
            links.delete(channel)
            driver.onClosed()
        }
        if (role) {
            const link = new PeerLink({
                channel,
                isOfferer: role === "offerer",
                preferLocal: room?.connectionType === "lan",
                sendSignal: sendSignal(channel),
                fetchIceServers: () => fetchIceServers(sessionToken()),
                setup: (connection) => driver.setup(connection, role),
                onStateChange: (state) => driver.onStateChange?.(state)
            })
            links.set(channel, { key, link })
        }
    }

    const waiting = earlySignals
    earlySignals = []
    for (const signal of waiting) deliver(signal)
}

function deliver(signal: Signal) {
    const entry = links.get(signal.channel)
    if (entry) entry.link.handleSignal(signal.connectionId, signal.payload)
    else earlySignals.push(signal)
}

function onSignals(signals: Signal[]) {
    // Until the deletion goes through, handled signals keep showing up in the inbox.
    const fresh = signals.filter(({ id }) => !handledSignals.has(id))
    handledSignals = new Set(signals.map(({ id }) => id))
    if (fresh.length === 0) return
    for (const signal of fresh) deliver(signal)
    call(api.signals.acknowledge, { ids: fresh.map(({ id }) => id) }).catch(() => {})
}

// ---------------------------------------------------------------------------------------------
// Room

function onRoom(room: RoomView | null) {
    const { room: previous } = useFlight.getState()
    if (room) isLeaving = false
    useFlight.setState({ room, ...(room && { boardingCode: null }) })

    if (previous?.peer?.id !== room?.peer?.id) {
        earlySignals = []
        if (room?.peer) onPeerJoined(room.peer.name)
        else if (previous?.peer && room) onPeerLeft(previous.peer.name)
    }
    syncLinks(room)

    if (previous && !room) {
        resetFlight()
        if (!isLeaving)
            toast(i18n.t("flightEnded"), { description: i18n.t("flightEndedDescription") })
    }
}

function onPeerJoined(peerName: string) {
    playSound("connect")
    vibrate()
    toast.success(i18n.t("peerConnected"), {
        description: i18n.t("peerConnectedDescription", { peerName })
    })
    if (useDialogs.getState().current?.id === "invite") closeDialog()
    // Files left over from an earlier peer are waiting for this one.
    void announceQueue()
}

function onPeerLeft(peerName: string) {
    playSound("disconnect")
    toast(i18n.t("peerLeft"), { description: i18n.t("peerLeftDescription", { peerName }) })
}

function resetFlight() {
    resetTransfer()
    resetChat()
    const dialog = useDialogs.getState().current?.id
    if (dialog === "invite" || dialog === "preview" || dialog === "zip") closeDialog()
}

function explain(error: unknown) {
    const code = errorCode(error)
    playSound("error")
    vibrate(code === "ROOM_NOT_FOUND" ? [75, 50, 75, 50, 75] : 150)
    switch (code) {
        case "ROOM_NOT_FOUND":
            return toast.error(i18n.t("flightNotFound"), {
                description: i18n.t("flightNotFoundDescription")
            })
        case "ROOM_FULL":
            return toast.error(i18n.t("flightFull"), {
                description: i18n.t("flightFullDescription")
            })
        case "RATE_LIMITED":
            return toast.error(i18n.t("tooManyAttempts"), {
                description: i18n.t("tooManyAttemptsDescription")
            })
        case "INVITEE_UNAVAILABLE":
            return toast.error(i18n.t("inviteeUnavailable"))
        default:
            console.error(error)
            return toast.error(i18n.t("anErrorOccurred"), {
                description: i18n.t("tryAgainDescription")
            })
    }
}

/** Uppercase letters and digits only, cut to the length of a flight code. */
export function sanitizeCode(raw: string) {
    return raw
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, ROOM_CODE_LENGTH)
}

export async function createFlight() {
    try {
        await call(api.rooms.create, {})
        return true
    } catch (error) {
        explain(error)
        return false
    }
}

/** Resolves to whether the flight let us in. The page only changes once it has. */
export async function joinFlight(rawCode: string) {
    const code = sanitizeCode(rawCode)
    if (code.length !== ROOM_CODE_LENGTH) {
        toast.error(i18n.t("invalidCode"), { description: i18n.t("invalidCodeDescription") })
        return false
    }
    try {
        await call(api.rooms.join, { code })
        return true
    } catch (error) {
        useFlight.setState({ boardingCode: null })
        explain(error)
        return false
    }
}

export async function leaveFlight() {
    isLeaving = true
    stopScreenShare()
    try {
        await call(api.rooms.leave, {})
    } catch (error) {
        isLeaving = false
        explain(error)
    }
}

// ---------------------------------------------------------------------------------------------
// People nearby

export async function inviteUser(inviteeId: string) {
    try {
        await call(api.network.invite, { inviteeId })
        return true
    } catch (error) {
        explain(error)
        return false
    }
}

function onInvitations(invitations: Invitation[]) {
    const current = new Set<string>(invitations.map(({ id }) => id))
    for (const id of shownInvitations) if (!current.has(id)) toast.dismiss(id)

    for (const { id, code, fromName } of invitations) {
        if (shownInvitations.has(id)) continue
        const dismiss = () => call(api.network.dismissInvitation, { id }).catch(() => {})
        playSound("invite")
        vibrate([50, 50, 50])
        toast(i18n.t("flightInvitation"), {
            id,
            description: i18n.t("flightInvitationFrom", { fromName }),
            duration: Number.POSITIVE_INFINITY,
            action: {
                label: i18n.t("joinFlight"),
                onClick: () => {
                    void joinFlight(code)
                    void dismiss()
                }
            },
            cancel: { label: i18n.t("decline"), onClick: dismiss }
        })
    }
    shownInvitations = current
}

// ---------------------------------------------------------------------------------------------
// Session

function subscribe(token: string) {
    const client = backend()
    const onError = (error: Error) => console.error("[flight]", error)
    subscriptions = [
        client.onUpdate(
            api.sessions.current,
            { token },
            (session) => useFlight.setState({ id: session?.id ?? null }),
            onError
        ),
        client.onUpdate(api.rooms.current, { token }, onRoom, onError),
        client.onUpdate(api.signals.inbox, { token }, onSignals, onError),
        client.onUpdate(
            api.network.nearby,
            { token },
            (nearby) => useFlight.setState({ nearby }),
            onError
        ),
        client.onUpdate(api.network.invitations, { token }, onInvitations, onError)
    ]
}

let starting: Promise<void> | undefined

/** Starts a new session, once, no matter how many callers find the old one gone. */
function startSession() {
    starting ??= replaceSession().finally(() => {
        starting = undefined
    })
    return starting
}

async function replaceSession() {
    for (const unsubscribe of subscriptions) unsubscribe()
    subscriptions = []
    const token = renewSessionToken()
    handledSignals = new Set()
    // The previous session's room, if any, ended with it.
    if (useFlight.getState().room) onRoom(null)

    const name = useFlight.getState().name ?? randomName()
    useFlight.setState({ name })
    await backend().mutation(api.sessions.start, { token, name })
    subscribe(token)
}

async function beat() {
    if (starting) return
    const token = sessionToken()
    const isAlive = await call(api.sessions.heartbeat, {}).catch(() => true)
    // The backend forgets tabs that were suspended or offline for long enough.
    if (!isAlive && token === sessionToken()) restartSession()
}

/** The next heartbeat tries again if this fails. */
function restartSession() {
    startSession().catch((error) => console.warn("[flight] Could not go back online", error))
}

/** Tells the peer right away, instead of leaving them to wait for the session to time out. */
function onPageHide() {
    navigator.sendBeacon(`${import.meta.env.VITE_CONVEX_SITE_URL}/leave`, sessionToken())
}

function onPageShow(event: PageTransitionEvent) {
    // Restored from the back/forward cache, after `onPageHide` ended the session.
    if (event.persisted) restartSession()
}

function onVisible() {
    if (document.visibilityState === "visible") void beat()
}

/** Goes online, and boards the flight from the link that opened the page, if there was one. */
export function startFlightService(): () => void {
    void clearDiskBuffer()
    const url = new URL(window.location.href)
    const code = url.searchParams.get("code")
    if (code !== null) {
        url.searchParams.delete("code")
        window.history.replaceState(window.history.state, "", url)
        const boardingCode = sanitizeCode(code)
        if (boardingCode.length === ROOM_CODE_LENGTH) useFlight.setState({ boardingCode })
    }

    void startSession()
        .then(() => code !== null && joinFlight(code))
        .catch((error) => {
            useFlight.setState({ boardingCode: null })
            explain(error)
        })

    heartbeatTimer = setInterval(beat, HEARTBEAT_INTERVAL_MS)
    window.addEventListener("pagehide", onPageHide)
    window.addEventListener("pageshow", onPageShow)
    document.addEventListener("visibilitychange", onVisible)

    return () => {
        clearInterval(heartbeatTimer)
        window.removeEventListener("pagehide", onPageHide)
        window.removeEventListener("pageshow", onPageShow)
        document.removeEventListener("visibilitychange", onVisible)
        for (const unsubscribe of subscriptions) unsubscribe()
        subscriptions = []
        syncLinks(null)
        void call(api.rooms.leave, {}).catch(() => {})
    }
}
