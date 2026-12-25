import { create } from "zustand"

export type DialogState =
    | { id: "about" | "contact" | "donate" }
    | { id: "terms" | "privacy" | "security" | "faq" }
    | { id: "settings" | "invite" | "scan-qr" | "zip" }
    | { id: "preview"; fileId: string }

type DialogStore = {
    current: DialogState | null
    open(dialog: DialogState): void
    close(): void
}

/** Dialogs live in a store rather than in the URL, so opening one never disturbs a flight. */
export const useDialogs = create<DialogStore>()((set) => ({
    current: null,
    open: (current) => set({ current }),
    close: () => set({ current: null })
}))

export const openDialog = (dialog: DialogState) => useDialogs.getState().open(dialog)
export const closeDialog = () => useDialogs.getState().close()
