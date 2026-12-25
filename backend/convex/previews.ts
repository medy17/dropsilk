import { v } from "convex/values"
import { internal } from "./_generated/api"
import { internalMutation, mutation } from "./_generated/server"
import { appError } from "./lib/errors"
import { logEvent } from "./lib/log"
import { enforceLimit } from "./lib/rateLimits"
import { requireSession } from "./lib/sessions"
import { PPTX_MIME_TYPE, PREVIEW_MAX_BYTES, PREVIEW_RETENTION_MS } from "./protocol"

const CLEANUP_BATCH = 100

/**
 * PowerPoint previews are the one feature that needs a file on a server, because Microsoft's
 * viewer has to download it. File storage holds nothing else.
 */
export const createUploadUrl = mutation({
    args: { token: v.string() },
    handler: async (ctx, { token }) => {
        const session = await requireSession(ctx, token)
        await enforceLimit(ctx, "uploadPreview", session.networkKey)
        return await ctx.storage.generateUploadUrl()
    }
})

export const publish = mutation({
    args: { token: v.string(), storageId: v.id("_storage") },
    handler: async (ctx, { token, storageId }) => {
        await requireSession(ctx, token)
        const file = await ctx.db.system.get("_storage", storageId)
        const url = file && (await ctx.storage.getUrl(storageId))
        if (!file || !url) throw appError("UPLOAD_REJECTED")

        if (file.contentType !== PPTX_MIME_TYPE || file.size > PREVIEW_MAX_BYTES) {
            // Throwing would roll the deletion back, so report the rejection as a value.
            await ctx.storage.delete(storageId)
            logEvent("preview:rejected", { contentType: file.contentType, size: file.size })
            return null
        }
        logEvent("preview:uploaded", { size: file.size })
        return url
    }
})

export const deleteExpired = internalMutation({
    args: {},
    handler: async (ctx) => {
        const cutoff = Date.now() - PREVIEW_RETENTION_MS
        const files = await ctx.db.system
            .query("_storage")
            .withIndex("by_creation_time", (q) => q.lte("_creationTime", cutoff))
            .take(CLEANUP_BATCH)

        for (const file of files) await ctx.storage.delete(file._id)
        if (files.length > 0) logEvent("preview:cleanup", { deleted: files.length })
        if (files.length === CLEANUP_BATCH) {
            await ctx.scheduler.runAfter(0, internal.previews.deleteExpired, {})
        }
        return null
    }
})
