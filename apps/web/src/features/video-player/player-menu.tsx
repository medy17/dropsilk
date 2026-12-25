import { DropdownMenuContent as MenuContent } from "@radix-ui/react-dropdown-menu"
import type { ReactNode, RefObject } from "react"
import {
    DropdownMenu,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { PlayerButton } from "./player-button"

/** A button that opens a list to choose from. */
export function PlayerMenu({
    containerRef,
    label,
    icon,
    options,
    value,
    onChange,
    onOpenChange
}: {
    /** The player, which cuts off whatever reaches beyond it. */
    containerRef: RefObject<HTMLElement | null>
    label: string
    icon: ReactNode
    options: { value: number; label: string }[]
    value: number
    onChange(value: number): void
    onOpenChange(isOpen: boolean): void
}) {
    return (
        <DropdownMenu modal={false} onOpenChange={onOpenChange}>
            <DropdownMenuTrigger asChild>
                <PlayerButton label={label}>{icon}</PlayerButton>
            </DropdownMenuTrigger>
            {/* Not in a portal, because only what is inside the player shows in fullscreen. */}
            <MenuContent
                side="top"
                align="end"
                sideOffset={8}
                collisionBoundary={containerRef.current}
                collisionPadding={8}
                aria-label={label}
                className="z-20 max-h-(--radix-dropdown-menu-content-available-height) min-w-32 overflow-y-auto rounded-md border border-white/10 bg-zinc-900/95 p-1 text-white [scrollbar-width:thin]"
            >
                <DropdownMenuRadioGroup
                    value={String(value)}
                    onValueChange={(next) => onChange(Number(next))}
                >
                    {options.map((option) => (
                        <DropdownMenuRadioItem
                            key={option.value}
                            value={String(option.value)}
                            className="focus:bg-white/15 focus:text-white"
                        >
                            {option.label}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </MenuContent>
        </DropdownMenu>
    )
}
