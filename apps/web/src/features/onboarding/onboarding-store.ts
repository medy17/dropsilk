import { create } from "zustand"

const TIPS_KEY = "dropsilk-onboarding"
/** Earlier DropSilk versions stored the highlights separately from the tips. */
const PULSE_KEYS = {
    createFlightPulse: "hasSeenCreateFlightPulse",
    invitePulse: "hasSeenInvitePulse"
} as const

type Tip = "welcome" | "invite"
type Pulse = keyof typeof PULSE_KEYS
export type OnboardingStep = Tip | Pulse

type OnboardingStore = Record<OnboardingStep, boolean> & {
    isLoaded: boolean
    load(): void
    /** Marks a step as seen, so that it never shows again on this device. */
    complete(step: OnboardingStep): void
}

/** Which tips and highlights this visitor has already seen. */
export const useOnboarding = create<OnboardingStore>()((set, get) => ({
    welcome: false,
    invite: false,
    createFlightPulse: false,
    invitePulse: false,
    isLoaded: false,
    load() {
        let saved: Partial<Record<Tip, boolean>> = {}
        try {
            saved = JSON.parse(localStorage.getItem(TIPS_KEY) ?? "{}")
        } catch {
            // Damaged data only means that the tips show once more.
        }
        set({
            welcome: !!saved.welcome,
            invite: !!saved.invite,
            createFlightPulse: localStorage.getItem(PULSE_KEYS.createFlightPulse) === "true",
            invitePulse: localStorage.getItem(PULSE_KEYS.invitePulse) === "true",
            isLoaded: true
        })
    },
    complete(step) {
        if (get()[step]) return
        set({ [step]: true })
        if (step === "welcome" || step === "invite") {
            const { welcome, invite } = get()
            localStorage.setItem(TIPS_KEY, JSON.stringify({ welcome, invite }))
        } else {
            localStorage.setItem(PULSE_KEYS[step], "true")
        }
    }
}))

export const completeOnboardingStep = (step: OnboardingStep) =>
    useOnboarding.getState().complete(step)

/** False until the saved progress has loaded, so that nothing flashes for returning visitors. */
export const useIsStepPending = (step: OnboardingStep) =>
    useOnboarding((state) => state.isLoaded && !state[step])
