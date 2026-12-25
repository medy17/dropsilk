import { type RefObject, useEffect, useRef } from "react"
import { isMotionOff } from "@/lib/motion"

export function scrollToElement(element: Element | null, block: ScrollLogicalPosition = "center") {
    element?.scrollIntoView({ behavior: isMotionOff() ? "auto" : "smooth", block })
}

/** Scrolls to the element the first time that `isReady` turns true, and never again. */
export function useReveal(
    ref: RefObject<Element | null>,
    isReady: boolean,
    block?: ScrollLogicalPosition
) {
    const isDone = useRef(false)
    useEffect(() => {
        if (!isReady || isDone.current) return
        isDone.current = true
        scrollToElement(ref.current, block)
    }, [ref, isReady, block])
}
