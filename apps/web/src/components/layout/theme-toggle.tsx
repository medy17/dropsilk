import { Moon, Sun } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { usePreferences } from "@/features/settings/preferences"

export function ThemeToggle() {
    const { t } = useTranslation()
    const isDark = usePreferences((state) => state.mode === "dark")
    const setPreferences = usePreferences((state) => state.set)
    return (
        <Button
            variant="ghost"
            size="icon"
            aria-label={t(isDark ? "switchToLightMode" : "switchToDarkMode")}
            onClick={() => setPreferences({ mode: isDark ? "light" : "dark" })}
        >
            {/* CSS picks the icon, because it knows the saved mode before React does. */}
            <Sun className="hidden size-6 fill-current dark:block" />
            <Moon className="size-6 fill-current dark:hidden" />
        </Button>
    )
}
