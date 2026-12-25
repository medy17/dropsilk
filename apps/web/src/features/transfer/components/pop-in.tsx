import { type ReactNode, useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { takePopTurn } from "./pop-turns"

/** Pops its children in as soon as it is their turn, and shows the fallback until then. */
export function PopIn({ fallback, children }: { fallback?: ReactNode; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null)
    const endTurn = useRef(() => {})
    const [turn, setTurn] = useState<"waiting" | "still" | "animated">("waiting")

    useEffect(() => {
        endTurn.current = takePopTurn(ref.current!, (isAnimated) =>
            setTurn(isAnimated ? "animated" : "still")
        )
        return () => endTurn.current()
    }, [])

    return (
        <div
            ref={ref}
            className={cn("flex items-center gap-3", turn === "animated" && "animate-pop-in")}
            onAnimationEnd={(event) => event.target === ref.current && endTurn.current()}
        >
            {turn === "waiting" ? fallback : children}
        </div>
    )
}
