import type { Preferences } from "@/features/settings/preferences"
import { THEMES } from "./themes"

/** Everything visual that lives on <html>. The inline script in the document mirrors this. */
export function applyTheme(
    preferences: Pick<Preferences, "mode" | "theme" | "animation" | "systemFont">
) {
    const { mode, theme, animation, systemFont } = preferences
    const root = document.documentElement
    root.classList.toggle("dark", mode === "dark")
    root.dataset.theme = theme
    root.dataset.motion = animation
    root.dataset.glass = animation === "quality" ? "on" : "off"
    root.dataset.font = systemFont ? "system" : "default"

    const color = mode === "dark" ? THEMES.find(({ id }) => id === theme)?.darkPage : "#ffffff"
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color ?? "#111113")
}

/** Runs before first paint so that a saved theme never flashes the default one. */
export const THEME_SCRIPT = `(function(){try{
var s=localStorage,d=document.documentElement;
var m=s.getItem("dropsilk-mode")||"dark";
var a=s.getItem("dropsilk-animation-quality")||(s.getItem("dropsilk-performance-mode")==="true"?"performance":"quality");
d.classList.toggle("dark",m!=="light");
d.dataset.theme=s.getItem("dropsilk-color-theme")||"default";
d.dataset.motion=a;d.dataset.glass=a==="quality"?"on":"off";
d.dataset.font=s.getItem("dropsilk-system-font")==="true"?"system":"default";
}catch(e){}})()`
