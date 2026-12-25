import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { MAX_SIMULTANEOUS_POPS, takePopTurn } from "@/features/transfer/components/pop-turns"

let isReduced = false
let animated: number[] = []
let still: number[] = []
let endTurns: (() => void)[] = []

const take = (id: number, top = 0) => {
    const element = { getBoundingClientRect: () => ({ top, bottom: top + 40 }) } as Element
    endTurns[id] = takePopTurn(element, (isAnimated) => (isAnimated ? animated : still).push(id))
}
const settle = () => Promise.resolve()

beforeEach(() => {
    isReduced = false
    animated = []
    still = []
    endTurns = []
    vi.stubGlobal("document", { documentElement: { dataset: {} } })
    vi.stubGlobal("window", { innerHeight: 800, matchMedia: () => ({ matches: isReduced }) })
})

afterEach(async () => {
    for (const endTurn of endTurns) endTurn()
    await settle()
})

test("lets five pop in at a time, in order", async () => {
    for (let id = 0; id < 8; id++) take(id)
    await settle()
    expect(animated).toEqual([0, 1, 2, 3, 4])
    expect(animated).toHaveLength(MAX_SIMULTANEOUS_POPS)

    // Ending a turn twice frees no second place.
    endTurns[2]()
    endTurns[2]()
    await settle()
    expect(animated).toEqual([0, 1, 2, 3, 4, 5])

    endTurns[0]()
    endTurns[1]()
    await settle()
    expect(animated).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
})

test("skips the ones that have given up their turn", async () => {
    for (let id = 0; id < 7; id++) take(id)
    await settle()
    endTurns[5]()
    endTurns[0]()
    await settle()
    expect(animated).toEqual([0, 1, 2, 3, 4, 6])
})

test("neither delays nor animates what is off screen, or anything while motion is off", async () => {
    for (let id = 0; id < 5; id++) take(id)
    take(5, 5000)
    await settle()
    isReduced = true
    take(6)
    await settle()
    expect(animated).toEqual([0, 1, 2, 3, 4])
    expect(still).toEqual([5, 6])
})
