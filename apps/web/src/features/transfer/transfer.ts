import { arrayMove } from "@dnd-kit/sortable"
import { api } from "@dropsilk/backend/api"
import { toast } from "sonner"
import { useFlight } from "@/features/flight/flight-store"
import { call } from "@/features/flight/session"
import { type ChannelDriver, hostOffers, openDataChannel } from "@/features/link/channel-driver"
import { usePreferences } from "@/features/settings/preferences"
import { i18n } from "@/i18n"
import { isExecutable } from "@/lib/files"
import { desktopBridge } from "@/lib/platform"
import { playSound } from "@/lib/sounds"
import { downloadBlob } from "@/lib/utils"
import { clearDiskBuffer } from "./file-sink"
import { type FileSource, fromBrowserFile, fromDesktopFile } from "./file-source"
import { parseControlMessage } from "./protocol"
import { Receiver } from "./receiver"
import { Sender } from "./sender"
import { INITIAL_TRANSFER_STATE, isPending, type OutgoingFile, useTransfer } from "./transfer-store"

const PUBLISH_INTERVAL_MS = 200
const SPEED_INTERVAL_MS = 1000
const QUEUE_SOUND_DELAY_MS = 800
const RECEIVE_NOTICE_DELAY_MS = 1500
/** What Chromium supports. Only used by browsers that don't report a limit. */
const FALLBACK_MESSAGE_SIZE = 262_144

const LARGE_FOLDER_FILES = 50
const LARGE_FILE_BYTES = 1024 ** 3

let queueSoundTimer: ReturnType<typeof setTimeout> | undefined

const sender = new Sender({
    onAllSent() {
        // Files that are done this quickly only need the second sound.
        clearTimeout(queueSoundTimer)
        playSound("send_complete")
    },
    onFileFailed: (name) =>
        toast.error(i18n.t("fileSendFailed"), {
            description: i18n.t("fileSendFailedDescription", { name })
        })
})

const receiver = new Receiver({
    onFileComplete({ name, blob }) {
        const { autoDownload, autoDownloadMaxMb } = usePreferences.getState()
        const isDangerous = isExecutable(name)
        const isSmallEnough = blob.size > 0 && blob.size <= autoDownloadMaxMb * 1024 * 1024
        if (autoDownload && !isDangerous && isSmallEnough) downloadBlob(blob, name)
        announceReceived(isDangerous)
    },
    onFileRejected: (isDiskFull) =>
        isDiskFull
            ? toast.error(i18n.t("outOfDiskSpace"), {
                  description: i18n.t("outOfDiskSpaceDescription")
              })
            : toast.error(i18n.t("fileSaveError"), {
                  description: i18n.t("fileSaveErrorDescription")
              })
})

let receivedTimer: ReturnType<typeof setTimeout> | undefined
let receivedExecutables = 0

/** One sound and at most one warning for files that arrive one after another. */
function announceReceived(isDangerous: boolean) {
    if (isDangerous) receivedExecutables++
    clearTimeout(receivedTimer)
    receivedTimer = setTimeout(() => {
        if (useTransfer.getState().incoming.some(({ status }) => status === "receiving")) {
            announceReceived(false)
            return
        }
        const count = receivedExecutables
        receivedExecutables = 0
        if (count === 0) {
            playSound("receive_complete")
            return
        }
        playSound("error")
        toast.warning(i18n.t("securityAlertTitle"), {
            description: i18n.t("securityAlertBody", { count }),
            duration: 10_000
        })
    }, RECEIVE_NOTICE_DELAY_MS)
}

let publishTimer: ReturnType<typeof setInterval> | undefined
let speedTimer: ReturnType<typeof setInterval> | undefined

function startMeters() {
    stopMeters()
    publishTimer = setInterval(() => {
        sender.publishProgress()
        receiver.publishProgress()
    }, PUBLISH_INTERVAL_MS)

    let last = { at: performance.now(), bytes: sender.totalBytes + receiver.totalBytes }
    speedTimer = setInterval(() => {
        const now = { at: performance.now(), bytes: sender.totalBytes + receiver.totalBytes }
        publishTotals(((now.bytes - last.bytes) / (now.at - last.at)) * 1000)
        last = now
    }, SPEED_INTERVAL_MS)
}

function publishTotals(speed: number) {
    useTransfer.setState({
        speed,
        sentBytes: sender.totalBytes,
        receivedBytes: receiver.totalBytes
    })
}

function stopMeters() {
    clearInterval(publishTimer)
    clearInterval(speedTimer)
    publishTotals(0)
}

export const transferDriver: ChannelDriver = {
    role: (room) => (room.shouldConnect ? hostOffers(room) : null),
    setup(connection, role) {
        openDataChannel(connection, role, "transfer", (channel) => {
            channel.addEventListener("message", ({ data }: MessageEvent<string | ArrayBuffer>) => {
                if (typeof data !== "string") {
                    receiver.handleChunk(data)
                    return
                }
                const message = parseControlMessage(data)
                if (!message) return
                sender.handle(message)
                receiver.handle(message)
            })
            receiver.attach(channel)
            sender.attach(channel, connection.sctp?.maxMessageSize || FALLBACK_MESSAGE_SIZE)
            startMeters()
        })
    },
    onStateChange: (linkState) => useFlight.setState({ linkState }),
    onClosed() {
        sender.detach()
        receiver.detach()
        stopMeters()
        useFlight.setState({ linkState: null })
    }
}

/** Files stay queued until the peer connects, so only an empty flight refuses them. */
function send(sources: FileSource[]) {
    if (sources.length === 0) return
    if (!useFlight.getState().room?.peer) {
        toast(i18n.t("waitingForPeerTitle"), { description: i18n.t("waitingForPeerToSend") })
        for (const source of sources) source.release()
        return
    }
    if (!useTransfer.getState().outgoing.some(isPending)) {
        clearTimeout(queueSoundTimer)
        queueSoundTimer = setTimeout(() => playSound("queue_start"), QUEUE_SOUND_DELAY_MS)
    }
    sender.add(sources)
    void announceQueue()
}

/** Tells the room that there is something to connect for. */
export async function announceQueue() {
    const pending = useTransfer.getState().outgoing.filter(isPending)
    if (pending.length === 0) return
    try {
        await call(api.rooms.setReady, {
            fileCount: pending.length,
            totalBytes: pending.reduce((total, { size }) => total + size, 0)
        })
    } catch (error) {
        console.warn("[transfer] Could not announce the queue", error)
    }
}

/** Big folders take a second confirmation. Resolves to false if the user backs out. */
function confirmLargeFolder(files: { size: number }[]) {
    const isLarge =
        files.length > LARGE_FOLDER_FILES || files.some(({ size }) => size > LARGE_FILE_BYTES)
    if (!isLarge) return Promise.resolve(true)

    return new Promise<boolean>((resolve) => {
        toast.warning(i18n.t("folderSelectionWarning"), {
            description: i18n.t("folderSelectionWarningDescription"),
            duration: Number.POSITIVE_INFINITY,
            action: { label: i18n.t("proceedAnyway"), onClick: () => resolve(true) },
            cancel: { label: i18n.t("cancel"), onClick: () => resolve(false) },
            onDismiss: () => resolve(false)
        })
    })
}

export function sendFiles(files: Iterable<File>) {
    send(Array.from(files, fromBrowserFile))
}

export async function sendFolder(files: Iterable<File>) {
    const list = Array.from(files)
    if (await confirmLargeFolder(list)) sendFiles(list)
}

/** Opens the desktop app's native picker. */
export async function sendFromDesktop(kind: "files" | "folder") {
    const bridge = desktopBridge()
    if (!bridge) return
    const files = kind === "files" ? await bridge.selectFiles() : await bridge.selectFolder()
    const sources = files.map((file) => fromDesktopFile(file, bridge))
    if (kind === "folder" && !(await confirmLargeFolder(files))) {
        for (const source of sources) source.release()
        return
    }
    send(sources)
}

export function removeOutgoing(id: string) {
    sender.remove(id)
}

/** Only files that are still waiting can change places. */
export function moveOutgoing(activeId: string, overId: string) {
    useTransfer.setState(({ outgoing }) => {
        const from = outgoing.findIndex(({ id }) => id === activeId)
        const to = outgoing.findIndex(({ id }) => id === overId)
        const isWaiting = (file?: OutgoingFile) => file?.status === "queued"
        if (!isWaiting(outgoing[from]) || !isWaiting(outgoing[to])) return {}
        return { outgoing: arrayMove(outgoing, from, to) }
    })
}

export function resetTransfer() {
    sender.clear()
    receiver.clear()
    clearTimeout(queueSoundTimer)
    clearTimeout(receivedTimer)
    receivedExecutables = 0
    useTransfer.setState(INITIAL_TRANSFER_STATE)
    void clearDiskBuffer()
}
