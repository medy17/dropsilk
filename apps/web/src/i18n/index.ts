import i18n from "i18next"
import { initReactI18next } from "react-i18next"
import en from "./locales/en.json"

export const LANGUAGES = {
    en: "English",
    es: "Español",
    fr: "Français",
    it: "Italiano",
    ja: "日本語",
    ms: "Bahasa Melayu",
    pt: "Português",
    sw: "Kiswahili",
    zh: "中文"
} as const
export type Language = keyof typeof LANGUAGES

const STORAGE_KEYS = ["dropsilk-language", "i18nextLng"]
const loaders = import.meta.glob<{ default: Record<string, string> }>([
    "./locales/*.json",
    "!./locales/en.json"
])

declare module "i18next" {
    interface CustomTypeOptions {
        defaultNS: "translation"
        resources: { translation: typeof en }
    }
}

// English is bundled, because the prerendered page is in English. Others load on demand.
i18n.use(initReactI18next).init({
    lng: "en",
    fallbackLng: "en",
    resources: { en: { translation: en } },
    interpolation: { escapeValue: false },
    react: { useSuspense: false }
})

export function isLanguage(value: string | null | undefined): value is Language {
    return !!value && value in LANGUAGES
}

async function applyLanguage(language: Language) {
    if (!i18n.hasResourceBundle(language, "translation")) {
        const { default: strings } = await loaders[`./locales/${language}.json`]()
        i18n.addResourceBundle(language, "translation", strings)
    }
    await i18n.changeLanguage(language)
    document.documentElement.lang = language
}

export async function setLanguage(language: Language) {
    localStorage.setItem(STORAGE_KEYS[0], language)
    await applyLanguage(language)
}

/** Switches to the saved language, or to the browser's, once the page has hydrated. */
export async function restoreLanguage() {
    const saved = STORAGE_KEYS.map((key) => localStorage.getItem(key))
    const candidates = [...saved, ...navigator.languages].map((tag) => tag?.split("-")[0])
    const language = candidates.find(isLanguage) ?? "en"
    if (language !== i18n.language) await applyLanguage(language)
}

export { i18n }
