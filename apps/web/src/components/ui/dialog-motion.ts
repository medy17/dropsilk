/**
 * Where the site menu is a drawer, dialogs slide in from its side, so that one gives way to the
 * other. On wider screens they rise into place.
 */
export const DIALOG_MOTION = [
    "ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fill-mode-forwards data-[state=closed]:duration-250 data-[state=open]:duration-400",
    "max-lg:data-[state=closed]:slide-out-to-right-[110%] max-lg:data-[state=open]:slide-in-from-right-[110%]",
    "lg:data-[state=closed]:fade-out-0 lg:data-[state=open]:fade-in-0 lg:data-[state=closed]:zoom-out-95 lg:data-[state=open]:zoom-in-95 lg:data-[state=closed]:slide-out-to-bottom-5 lg:data-[state=open]:slide-in-from-bottom-5"
].join(" ")

export const DIALOG_OVERLAY_MOTION =
    "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fill-mode-forwards data-[state=closed]:duration-250 data-[state=open]:duration-300"
