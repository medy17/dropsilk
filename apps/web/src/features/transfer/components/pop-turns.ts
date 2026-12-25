import { isMotionOff } from "@/lib/motion"

export const MAX_SIMULTANEOUS_POPS = 5

type Start = (isAnimated: boolean) => void

const waiting = new Map<Element, Start>()
const popping = new Set<Element>()

/**
 * Calls `start` once fewer than five others are popping in, so that a batch of small files ripples
 * down the list instead of all of it jumping at once. Returns a function that ends the turn, or
 * gives it up.
 */
export function takePopTurn(element: Element, start: Start) {
    waiting.set(element, start)
    queueMicrotask(startNext)
    return () => {
        waiting.delete(element)
        if (popping.delete(element)) queueMicrotask(startNext)
    }
}

function startNext() {
    for (const [element, start] of waiting) {
        // What nobody would see move has nothing to wait for, and takes no turn from the others.
        const isAnimated = !isMotionOff() && isOnScreen(element)
        if (isAnimated && popping.size >= MAX_SIMULTANEOUS_POPS) continue
        waiting.delete(element)
        if (isAnimated) popping.add(element)
        start(isAnimated)
    }
}

function isOnScreen(element: Element) {
    const { top, bottom } = element.getBoundingClientRect()
    return bottom >= 0 && top <= window.innerHeight
}
