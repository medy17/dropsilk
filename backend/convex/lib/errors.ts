import { ConvexError } from "convex/values"
import type { ErrorCode, ErrorData } from "../protocol"

export function appError(code: ErrorCode, extra: Omit<ErrorData, "code"> = {}) {
    return new ConvexError<ErrorData>({ code, ...extra })
}
