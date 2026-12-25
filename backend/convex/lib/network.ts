import ipaddr from "ipaddr.js"
import { env } from "../_generated/server"

const PRIVATE_RANGES = new Set([
    "private",
    "loopback",
    "linkLocal",
    "uniqueLocal",
    "carrierGradeNat"
])

/**
 * Devices behind one router share a public IPv4 address, but each gets its own IPv6 address
 * inside a common /64. Private IPv4 only shows up when self-hosting, where a /24 is the LAN.
 */
export function networkGroup(ip: string | null): string | null {
    if (!ip || !ipaddr.isValid(ip)) return null

    const address = ipaddr.process(ip)
    if (address instanceof ipaddr.IPv6) {
        if (address.range() === "loopback") return "127.0.0"
        return address.parts
            .slice(0, 4)
            .map((part) => part.toString(16))
            .join(":")
    }
    return PRIVATE_RANGES.has(address.range())
        ? address.octets.slice(0, 3).join(".")
        : address.toString()
}

/** A keyed hash of the network group, so that no IP address is ever stored. */
export async function networkKey(ip: string | null): Promise<string | null> {
    const group = networkGroup(ip)
    const secret = env.NETWORK_HASH_SECRET
    if (!group || !secret) return null

    const encoder = new TextEncoder()
    const digest = await crypto.subtle.digest("SHA-256", encoder.encode(`${secret}|${group}`))
    return Array.from(new Uint8Array(digest).slice(0, 16), (byte) =>
        byte.toString(16).padStart(2, "0")
    ).join("")
}
