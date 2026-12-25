import { Monitor, ScreenShareOff } from "lucide-react"
import { useTranslation } from "react-i18next"
import { HeaderButton } from "@/features/flight/dashboard/header-button"
import { Hint } from "@/features/flight/dashboard/hint"
import { useFlight } from "@/features/flight/flight-store"
import {
    isScreenShareSupported,
    screenAudioSupport,
    startScreenShare,
    stopScreenShare
} from "../screen-share"
import { useScreenShare } from "../screen-share-store"

const AUDIO_HINTS = {
    full: "screenAudioFull",
    "tab-only": "screenAudioTabOnly",
    none: "screenAudioNone"
} as const

/** Shows once there is someone to share with, on devices that can. */
export function ShareScreenButton() {
    const { t } = useTranslation()
    const hasPeer = useFlight(({ room }) => !!room?.peer)
    const isPeerSharing = useFlight(({ room }) => !!room?.peer?.isSharingScreen)
    const isSharing = useScreenShare(({ localStream }) => !!localStream)

    if (!hasPeer || !isScreenShareSupported()) return null
    if (isSharing) {
        return (
            <HeaderButton
                variant="secondary"
                icon={ScreenShareOff}
                label={t("stopSharing")}
                onClick={stopScreenShare}
            />
        )
    }
    return (
        <Hint text={t(isPeerSharing ? "peerAlreadySharing" : AUDIO_HINTS[screenAudioSupport()])}>
            {/* Not `disabled`, which would keep the explanation from showing. */}
            <HeaderButton
                icon={Monitor}
                label={t("shareScreen")}
                aria-disabled={isPeerSharing}
                className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                onClick={() => !isPeerSharing && startScreenShare()}
            />
        </Hint>
    )
}
