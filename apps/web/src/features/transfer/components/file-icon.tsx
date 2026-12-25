import {
    Archive,
    FileQuestionMark,
    Image,
    type LucideIcon,
    Music,
    SquareCode,
    SquareKanban,
    SquarePlay,
    SquareTerminal,
    SquareText
} from "lucide-react"
import { fileExtension, isExecutable } from "@/lib/files"
import { cn } from "@/lib/utils"

const ICONS: [LucideIcon, string][] = [
    [Image, "ai arw avif bmp cr2 eps gif heic heif ico jpeg jpg nef png psd svg tif tiff webp"],
    [SquarePlay, "3gp avi flv m4v mkv mov mp4 mpg ogv qt webm wmv"],
    [Music, "aac aiff alac flac m4a mid midi mp3 ogg opus wav wma"],
    [SquareText, "csv doc docx epub log mobi numbers odt pages pdf rtf xls xlsx"],
    [Archive, "7z bz2 cab gz iso rar tar xz zip"],
    [SquareKanban, "key odp pps ppt pptx"],
    [
        SquareCode,
        "c cfg conf cpp cs css dart env go gradle h hs html ini ipynb java js json jsx kt less lua " +
            "m md php pl py r rb rs sass scss sql swift tex toml ts tsx txt vb vue xml yaml yml"
    ]
]

const ICON_BY_EXTENSION = new Map(
    ICONS.flatMap(([icon, extensions]) =>
        extensions.split(" ").map((extension) => [extension, icon] as const)
    )
)

export function FileIcon({ name }: { name: string }) {
    const known = ICON_BY_EXTENSION.get(fileExtension(name))
    const isProgram = !known && isExecutable(name)
    const Icon = known ?? (isProgram ? SquareTerminal : FileQuestionMark)
    return (
        <span className="tint-subtle flex size-12 shrink-0 items-center justify-center rounded-lg">
            <Icon className={cn("size-6", isProgram ? "text-brand-secondary" : "text-brand")} />
        </span>
    )
}
