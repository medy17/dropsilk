import type { TFunction } from "i18next"

const ALMOST_DONE_SECONDS = 5

/** For example "Almost done...", "~12s", "~3m 4s" or "~1h 2m". */
export function formatRemainingTime(seconds: number, t: TFunction) {
    if (seconds < ALMOST_DONE_SECONDS) return t("almostDone")

    const total = Math.round(seconds)
    if (total < 60) return `~${total}s`

    const [large, small, units] =
        total < 3600
            ? [Math.floor(total / 60), total % 60, "ms"]
            : [Math.floor(total / 3600), Math.floor((total % 3600) / 60), "hm"]
    return small > 0 ? `~${large}${units[0]} ${small}${units[1]}` : `~${large}${units[0]}`
}
