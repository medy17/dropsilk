/** Whether the visitor has turned animations off, here or in their system. */
export const isMotionOff = () =>
    document.documentElement.dataset.motion === "off" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
