import { type ComponentType, lazy, useState } from "react"

/**
 * Like `lazy`, except that a component whose code is already here renders at once. A lazy one
 * always suspends the first time, and React then holds it back for up to 300 ms.
 */
export function preloadable<Props extends object>(
    load: () => Promise<{ default: ComponentType<Props> }>
) {
    let Loaded: ComponentType<Props> | undefined
    const loadOnce = async () => {
        const module = await load()
        Loaded = module.default
        return module
    }
    const Lazy = lazy(loadOnce) as unknown as ComponentType<Props>

    function Preloadable(props: Props) {
        // Settled when it mounts, since changing over later would mount it anew.
        const [Component] = useState(() => Loaded ?? Lazy)
        return <Component {...props} />
    }
    // A failure surfaces when the component is needed, which tries again.
    return Object.assign(Preloadable, { preload: () => void loadOnce().catch(() => {}) })
}
