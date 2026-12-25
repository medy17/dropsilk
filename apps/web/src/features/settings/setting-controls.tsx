import { type ReactNode, useId, useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

type SettingText = { label: string; description: ReactNode }

/** A label beside its control. A wide control moves below the label when there is no room. */
function SettingRow({
    id,
    label,
    description,
    children
}: SettingText & { id: string; children: ReactNode }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-3">
            <div className="min-w-28 flex-1 space-y-1">
                <Label id={`${id}-label`} htmlFor={id} className="font-semibold text-base">
                    {label}
                </Label>
                <p
                    id={`${id}-description`}
                    className="text-muted-foreground text-sm leading-snug [overflow-wrap:anywhere]"
                >
                    {description}
                </p>
            </div>
            {children}
        </div>
    )
}

export function ToggleSetting({
    checked,
    disabled,
    onChange,
    ...text
}: SettingText & { checked: boolean; disabled?: boolean; onChange(checked: boolean): void }) {
    const id = useId()
    return (
        <SettingRow id={id} {...text}>
            <Switch
                id={id}
                checked={checked}
                disabled={disabled}
                onCheckedChange={onChange}
                aria-describedby={`${id}-description`}
            />
        </SettingRow>
    )
}

type Options<T extends string, Text extends ReactNode> = readonly (readonly [
    value: T,
    label: Text
])[]

export function ChoiceSetting<T extends string>({
    value,
    options,
    onChange,
    ...text
}: SettingText & { value: T; options: Options<T, string>; onChange(value: T): void }) {
    const id = useId()
    return (
        <SettingRow id={id} {...text}>
            <ToggleGroup
                id={id}
                type="single"
                value={value}
                onValueChange={(next) => {
                    // Pressing the active option again reports an empty value.
                    const option = options.find(([candidate]) => candidate === next)
                    if (option) onChange(option[0])
                }}
                aria-labelledby={`${id}-label`}
                aria-describedby={`${id}-description`}
                className="rounded-full border"
            >
                {options.map(([option, label]) => (
                    <ToggleGroupItem
                        key={option}
                        value={option}
                        className="px-3 font-semibold text-muted-foreground first:rounded-l-full last:rounded-r-full data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                    >
                        {label}
                    </ToggleGroupItem>
                ))}
            </ToggleGroup>
        </SettingRow>
    )
}

export function SelectSetting<T extends string>({
    value,
    options,
    onChange,
    ...text
}: SettingText & { value: T; options: Options<T, ReactNode>; onChange(value: T): void }) {
    const id = useId()
    return (
        <SettingRow id={id} {...text}>
            <Select value={value} onValueChange={(next) => onChange(next as T)}>
                <SelectTrigger
                    id={id}
                    className="w-40 font-semibold"
                    aria-describedby={`${id}-description`}
                >
                    <SelectValue />
                </SelectTrigger>
                {/* Above the dialog that it opens from. */}
                <SelectContent className="z-[80] max-h-80">
                    {options.map(([option, label]) => (
                        <SelectItem key={option} value={option}>
                            {label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </SettingRow>
    )
}

/** Applies numbers as they are typed. One outside the range is corrected on leaving the field. */
export function NumberSetting({
    value,
    range,
    step,
    onChange,
    onAdjusted,
    ...text
}: SettingText & {
    value: number
    range: { min: number; max: number }
    step: number | "any"
    onChange(value: number): void
    onAdjusted(): void
}) {
    const id = useId()
    const [draft, setDraft] = useState<string | null>(null)

    const type = (typed: string) => {
        setDraft(typed)
        const next = Number(typed)
        if (typed && next >= range.min && next <= range.max) onChange(next)
    }

    const leave = () => {
        if (draft) {
            const next = Math.min(range.max, Math.max(range.min, Number(draft)))
            if (next !== Number(draft)) {
                onChange(next)
                onAdjusted()
            }
        }
        setDraft(null)
    }

    return (
        <SettingRow id={id} {...text}>
            <Input
                id={id}
                type="number"
                inputMode="decimal"
                className="w-24 text-right font-semibold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                min={range.min}
                max={range.max}
                step={step}
                value={draft ?? value}
                onChange={(event) => type(event.target.value)}
                onBlur={leave}
                onKeyDown={(event) => event.key === "Enter" && leave()}
                aria-describedby={`${id}-description`}
            />
        </SettingRow>
    )
}
