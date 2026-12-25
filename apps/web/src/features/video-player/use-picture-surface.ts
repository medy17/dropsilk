import { type MouseEvent, type PointerEvent, useEffect, useRef, useState } from "react"

const DOUBLE_TAP_MS = 250
const FEEDBACK_MS = 600

type Side = "left" | "right"
type Actions = {
    /** A click, or a tap that no second one followed. */
    onPress(isTouch: boolean): void
    /** Two clicks anywhere, or two taps in the middle. */
    onDoublePress(): void
    /** Two taps on one side. */
    onDoubleTapSide(side: Side): void
}

/** Clicks and taps on the picture itself. Returns the side that was just tapped twice. */
export function usePictureSurface({ onPress, onDoublePress, onDoubleTapSide }: Actions) {
    const isTouch = useRef(false)
    const pendingTap = useRef<ReturnType<typeof setTimeout>>(undefined)
    const feedbackTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
    const [tappedSide, setTappedSide] = useState<Side | null>(null)

    useEffect(
        () => () => {
            clearTimeout(pendingTap.current)
            clearTimeout(feedbackTimer.current)
        },
        []
    )

    const onDoubleTap = (event: MouseEvent) => {
        const { left, width } = event.currentTarget.getBoundingClientRect()
        const position = (event.clientX - left) / width
        if (position > 1 / 3 && position < 2 / 3) return onDoublePress()

        const side = position < 0.5 ? "left" : "right"
        onDoubleTapSide(side)
        setTappedSide(side)
        clearTimeout(feedbackTimer.current)
        feedbackTimer.current = setTimeout(() => setTappedSide(null), FEEDBACK_MS)
    }

    const handlers = {
        // Not every browser says on the click itself what caused it.
        onPointerUp: (event: PointerEvent) => {
            isTouch.current = event.pointerType === "touch"
        },
        onClick: (event: MouseEvent) => {
            if (!isTouch.current) return onPress(false)
            if (pendingTap.current !== undefined) {
                clearTimeout(pendingTap.current)
                pendingTap.current = undefined
                return onDoubleTap(event)
            }
            pendingTap.current = setTimeout(() => {
                pendingTap.current = undefined
                onPress(true)
            }, DOUBLE_TAP_MS)
        },
        onDoubleClick: () => {
            if (!isTouch.current) onDoublePress()
        }
    }

    return [tappedSide, handlers] as const
}
