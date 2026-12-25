/// <reference types="vite/client" />

interface ImportMetaEnv {
    /** Deployment URL, https://<name>.convex.cloud */
    readonly VITE_CONVEX_URL: string
    /** HTTP actions URL, https://<name>.convex.site */
    readonly VITE_CONVEX_SITE_URL: string
    readonly VITE_RECAPTCHA_SITE_KEY?: string
}

declare const __APP_VERSION__: string
/** "branch@commit" for preview builds, empty for main. */
declare const __BUILD_LABEL__: string
