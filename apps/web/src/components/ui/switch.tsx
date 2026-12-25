"use client"

import * as SwitchPrimitive from "@radix-ui/react-switch"
import type * as React from "react"

import { cn } from "@/lib/utils"

function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
    return (
        <SwitchPrimitive.Root
            data-slot="switch"
            className={cn(
                "peer border-border bg-track data-[state=checked]:border-brand data-[state=checked]:bg-brand/30 focus-visible:border-ring focus-visible:ring-ring/50 inline-flex h-7 w-13 shrink-0 items-center rounded-full border px-[3px] transition-colors duration-200 outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
                className
            )}
            {...props}
        >
            <SwitchPrimitive.Thumb
                data-slot="switch-thumb"
                className={cn(
                    "border-2 border-muted-foreground bg-card data-[state=checked]:border-primary data-[state=checked]:bg-primary pointer-events-none block size-5 rounded-full transition-[translate,background-color,border-color] duration-200 data-[state=checked]:translate-x-6 data-[state=unchecked]:translate-x-0"
                )}
            />
        </SwitchPrimitive.Root>
    )
}

export { Switch }
