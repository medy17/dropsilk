type Reply<Output> = { value: Output } | { error: string }

/**
 * Files come from strangers and can take forever to parse. In a worker they can't freeze the
 * interface, and closing the preview stops them.
 */
export function runWorker<Input, Output>(worker: Worker, input: Input, signal: AbortSignal) {
    const reply = new Promise<Output>((resolve, reject) => {
        worker.onmessage = ({ data }: MessageEvent<Reply<Output>>) => {
            if ("error" in data) reject(new Error(data.error))
            else resolve(data.value)
        }
        worker.onerror = (event) => reject(new Error(event.message || "The worker crashed"))
        signal.addEventListener("abort", () => reject(signal.reason))
        worker.postMessage(input)
    })
    return reply.finally(() => worker.terminate())
}

/** The worker's side of `runWorker`. */
export function answerWith<Input, Output>(handler: (input: Input) => Output | Promise<Output>) {
    self.onmessage = async ({ data }: MessageEvent<Input>) => {
        try {
            self.postMessage({ value: await handler(data) } satisfies Reply<Output>)
        } catch (error) {
            self.postMessage({ error: String(error) } satisfies Reply<Output>)
        }
    }
}
