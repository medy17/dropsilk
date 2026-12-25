import { create } from "zustand"

export type OutgoingFile = {
    id: string
    name: string
    size: number
    status: "queued" | "sending" | "sent" | "failed"
    bytes: number
    remainingSeconds: number | null
}

export type IncomingFile = {
    id: string
    name: string
    size: number
    /** "interrupted" turns back into "receiving" when the peer reconnects and starts over. */
    status: "receiving" | "complete" | "interrupted" | "failed"
    bytes: number
    remainingSeconds: number | null
    /** Set once the file is complete. */
    blob: Blob | null
}

type TransferState = {
    outgoing: OutgoingFile[]
    incoming: IncomingFile[]
    /** Totals for the whole visit, in bytes, and the combined speed in bytes per second. */
    sentBytes: number
    receivedBytes: number
    speed: number
}

export const INITIAL_TRANSFER_STATE: TransferState = {
    outgoing: [],
    incoming: [],
    sentBytes: 0,
    receivedBytes: 0,
    speed: 0
}

export const useTransfer = create<TransferState>()(() => INITIAL_TRANSFER_STATE)

/** Whether a file still has to reach the other side. */
export const isPending = ({ status }: OutgoingFile) => status === "queued" || status === "sending"

export function patchOutgoing(id: string, changes: Partial<OutgoingFile>) {
    useTransfer.setState(({ outgoing }) => ({
        outgoing: outgoing.map((file) => (file.id === id ? { ...file, ...changes } : file))
    }))
}

export function patchIncoming(id: string, changes: Partial<IncomingFile>) {
    useTransfer.setState(({ incoming }) => ({
        incoming: incoming.map((file) => (file.id === id ? { ...file, ...changes } : file))
    }))
}
