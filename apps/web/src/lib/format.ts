const UNITS = ["Bytes", "KB", "MB", "GB", "TB"]

export function formatBytes(bytes: number, decimals = 2) {
    // Speeds can be fractions of a byte.
    if (bytes < 1) return "0 Bytes"
    const unit = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), UNITS.length - 1)
    return `${Number((bytes / 1024 ** unit).toFixed(decimals))} ${UNITS[unit]}`
}

export function formatClock(seconds: number) {
    if (!Number.isFinite(seconds)) return "0:00"
    const total = Math.floor(seconds)
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const rest = String(total % 60).padStart(2, "0")
    return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`
}
