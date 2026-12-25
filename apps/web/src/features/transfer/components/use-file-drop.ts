import { useEffect, useRef, useState } from "react"
import { useDialogs } from "@/features/dialogs/dialog-store"

/**
 * Accepts files dropped anywhere on the page, since missing the drop zone would otherwise make
 * the browser open the file and end the flight. Returns whether files are being dragged.
 */
export function useFileDrop(onDrop: (transfer: DataTransfer) => void) {
    const [isDragging, setIsDragging] = useState(false)
    const latestOnDrop = useRef(onDrop)

    useEffect(() => {
        latestOnDrop.current = onDrop
    }, [onDrop])

    useEffect(() => {
        // Moving between elements fires an enter and a leave, so only their balance matters.
        let depth = 0
        const hasFiles = (event: DragEvent) => !!event.dataTransfer?.types.includes("Files")

        const onDragEnter = (event: DragEvent) => {
            if (!hasFiles(event) || useDialogs.getState().current) return
            depth++
            setIsDragging(true)
        }
        const onDragLeave = (event: DragEvent) => {
            if (!hasFiles(event)) return
            depth = Math.max(0, depth - 1)
            if (depth === 0) setIsDragging(false)
        }
        const onDragOver = (event: DragEvent) => {
            if (hasFiles(event)) event.preventDefault()
        }
        const onDropped = (event: DragEvent) => {
            if (!hasFiles(event)) return
            event.preventDefault()
            depth = 0
            setIsDragging(false)
            if (event.dataTransfer && !useDialogs.getState().current) {
                latestOnDrop.current(event.dataTransfer)
            }
        }

        window.addEventListener("dragenter", onDragEnter)
        window.addEventListener("dragleave", onDragLeave)
        window.addEventListener("dragover", onDragOver)
        window.addEventListener("drop", onDropped)
        return () => {
            window.removeEventListener("dragenter", onDragEnter)
            window.removeEventListener("dragleave", onDragLeave)
            window.removeEventListener("dragover", onDragOver)
            window.removeEventListener("drop", onDropped)
        }
    }, [])

    return isDragging
}
