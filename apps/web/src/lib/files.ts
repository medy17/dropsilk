const EXECUTABLE_EXTENSIONS = new Set(
    (
        "exe msi com bat cmd vbs ps1 dmg pkg app sh bin run appimage deb rpm apk jar js jsx " +
        "vbe wsf wsc"
    ).split(" ")
)

export function fileExtension(name: string) {
    const dot = name.lastIndexOf(".")
    return dot > 0 ? name.slice(dot + 1).toLowerCase() : ""
}

export function isExecutable(name: string) {
    return EXECUTABLE_EXTENSIONS.has(fileExtension(name))
}
