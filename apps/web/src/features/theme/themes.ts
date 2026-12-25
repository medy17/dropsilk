/** Every id except "default" has a matching block in styles/themes.css. */
export const THEMES = [
    {
        id: "default",
        name: "Default",
        primary: "#5bcefa",
        secondary: "#f5a9b8",
        darkPage: "#111113"
    },
    { id: "aurora", name: "Aurora", primary: "#00f0ff", secondary: "#bf5af2", darkPage: "#1e2130" },
    {
        id: "biolume",
        name: "Biolume",
        primary: "#2dd4bf",
        secondary: "#0ea5e9",
        darkPage: "#020617"
    },
    { id: "candy", name: "Candy", primary: "#ff9eb5", secondary: "#c4b5fd", darkPage: "#14020a" },
    {
        id: "christmas",
        name: "Christmas",
        primary: "#ff3333",
        secondary: "#10b981",
        darkPage: "#0f0505"
    },
    { id: "coffee", name: "Coffee", primary: "#d4b483", secondary: "#c19a6b", darkPage: "#1a1613" },
    { id: "cyber", name: "Cyber", primary: "#fcee0a", secondary: "#ff003c", darkPage: "#050505" },
    {
        id: "dracula",
        name: "Dracula",
        primary: "#bd93f9",
        secondary: "#ff79c6",
        darkPage: "#1e1f29"
    },
    { id: "forest", name: "Forest", primary: "#10b981", secondary: "#84cc16", darkPage: "#14241e" },
    { id: "miami", name: "Miami", primary: "#ff71ce", secondary: "#01cdfe", darkPage: "#201a2b" },
    {
        id: "midnight",
        name: "Midnight",
        primary: "#7aa2f7",
        secondary: "#bb9af7",
        darkPage: "#16161e"
    },
    { id: "nebula", name: "Nebula", primary: "#8b5cf6", secondary: "#d946ef", darkPage: "#1a1626" },
    { id: "nord", name: "Nord", primary: "#88c0d0", secondary: "#5e81ac", darkPage: "#242933" },
    { id: "ocean", name: "Ocean", primary: "#06b6d4", secondary: "#3b82f6", darkPage: "#102026" },
    { id: "royal", name: "Royal", primary: "#a855f7", secondary: "#fbbf24", darkPage: "#13111f" },
    { id: "ruby", name: "Ruby", primary: "#f43f5e", secondary: "#f97316", darkPage: "#241414" },
    { id: "sakura", name: "Sakura", primary: "#ffb7b2", secondary: "#ff69b4", darkPage: "#1f1519" },
    {
        id: "stealth",
        name: "Stealth",
        primary: "#d4d4d8",
        secondary: "#71717a",
        darkPage: "#09090b"
    },
    { id: "sunset", name: "Sunset", primary: "#f6c177", secondary: "#eb6f92", darkPage: "#191724" },
    {
        id: "terminal",
        name: "Terminal",
        primary: "#33ff00",
        secondary: "#008f11",
        darkPage: "#000000"
    },
    { id: "toxic", name: "Toxic", primary: "#ccff00", secondary: "#bf00ff", darkPage: "#000000" }
] as const

export type ThemeId = (typeof THEMES)[number]["id"]

export function isThemeId(value: string): value is ThemeId {
    return THEMES.some((theme) => theme.id === value)
}
