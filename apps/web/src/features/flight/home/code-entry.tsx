import { ROOM_CODE_LENGTH } from "@dropsilk/backend/protocol"
import { Loader2, Navigation2 } from "lucide-react"
import { type FormEvent, useEffect, useId, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { cn } from "@/lib/utils"
import { joinFlight, sanitizeCode } from "../flight"
import "./code-entry.css"

const SLOTS = Array.from({ length: ROOM_CODE_LENGTH }, (_, index) => index)

/** Six boxes for a flight code. Typing, pasting and autofill all end up as valid characters. */
export function CodeEntry() {
    const { t } = useTranslation()
    const hintId = useId()
    const inputRef = useRef<HTMLInputElement>(null)
    const [code, setCode] = useState("")
    // The sixth character and Enter can both submit before React has rendered in between.
    const isBusy = useRef(false)
    const [isJoining, setIsJoining] = useState(false)
    const [hasFailed, setHasFailed] = useState(false)

    useEffect(() => {
        if (hasFailed) inputRef.current?.focus()
    }, [hasFailed])

    const changeCode = (value: string) => {
        setCode(sanitizeCode(value))
        setHasFailed(false)
    }

    const join = async () => {
        if (isBusy.current) return
        isBusy.current = true
        setHasFailed(false)
        setIsJoining(true)
        // After a success this stays busy until the dashboard takes over.
        if (await joinFlight(code)) return
        isBusy.current = false
        setIsJoining(false)
        setHasFailed(true)
    }

    const submit = (event: FormEvent) => {
        event.preventDefault()
        void join()
    }

    return (
        <form onSubmit={submit}>
            <div className={cn("flex gap-2", hasFailed && "code-entry-shake")}>
                <InputOTP
                    ref={inputRef}
                    value={code}
                    onChange={changeCode}
                    onComplete={join}
                    pasteTransformer={sanitizeCode}
                    maxLength={ROOM_CODE_LENGTH}
                    inputMode="text"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    aria-label={t("flightCode")}
                    aria-describedby={hintId}
                    aria-invalid={hasFailed}
                    containerClassName="min-w-0 flex-1"
                >
                    <InputOTPGroup className="w-full gap-2">
                        {SLOTS.map((index) => (
                            <InputOTPSlot
                                key={index}
                                index={index}
                                aria-invalid={hasFailed}
                                className={cn(
                                    "h-12 w-auto min-w-0 flex-1 rounded-lg border font-bold font-mono text-xl first:rounded-lg last:rounded-lg lg:h-14 lg:text-2xl",
                                    index < code.length && "border-brand text-success",
                                    index === code.length && "border-brand ring-[3px] ring-ring/40",
                                    index > code.length && "bg-foreground/2",
                                    hasFailed && "text-destructive"
                                )}
                            />
                        ))}
                    </InputOTPGroup>
                </InputOTP>
                <Button
                    type="submit"
                    variant="outline"
                    size="icon"
                    className="size-12 lg:size-14"
                    disabled={isJoining}
                    aria-label={t("joinFlight")}
                >
                    {isJoining ? (
                        <Loader2 className="size-6 animate-spin" />
                    ) : (
                        <Navigation2 className="size-7 rotate-90 fill-current" strokeWidth={0} />
                    )}
                </Button>
            </div>
            <p id={hintId} className="mt-4 text-foreground/80 text-xs">
                {t("enterFlightCodeToJoin")}
            </p>
        </form>
    )
}
