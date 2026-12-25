import type { FunctionArgs, FunctionReference } from "convex/server"
import { backend } from "@/lib/backend"

type TokenMutation = FunctionReference<"mutation", "public", { token: string }>
type Rest<M extends TokenMutation> = Omit<FunctionArgs<M>, "token">

/** The credential for this tab. It lives in memory only and is never shown or shared. */
let token = ""

export const sessionToken = () => token

export function renewSessionToken() {
    const bytes = crypto.getRandomValues(new Uint8Array(32))
    token = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")
    return token
}

/** Calls a mutation on behalf of this session. */
export function call<M extends TokenMutation>(mutation: M, args: Rest<M>) {
    return backend().mutation(mutation, { ...args, token } as FunctionArgs<M>)
}
