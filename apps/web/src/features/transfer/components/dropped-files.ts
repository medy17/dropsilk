/** Everything that was dropped, with the contents of folders included. */
export type Dropped = { files: File[]; hasFolder: boolean }

function readFile(entry: FileSystemFileEntry) {
    return new Promise<File>((resolve, reject) => entry.file(resolve, reject))
}

async function readFolder(entry: FileSystemDirectoryEntry): Promise<File[]> {
    const reader = entry.createReader()
    const files: File[] = []
    while (true) {
        // Browsers hand out the entries in batches, and an empty one marks the end.
        const batch = await new Promise<FileSystemEntry[]>((resolve, reject) =>
            reader.readEntries(resolve, reject)
        )
        if (batch.length === 0) return files
        for (const child of batch) files.push(...(await readEntry(child)))
    }
}

async function readEntry(entry: FileSystemEntry): Promise<File[]> {
    return entry.isDirectory
        ? readFolder(entry as FileSystemDirectoryEntry)
        : [await readFile(entry as FileSystemFileEntry)]
}

/** Call this during the drop event: the browser empties the transfer once the event is over. */
export async function readDroppedFiles({ items, files }: DataTransfer): Promise<Dropped> {
    const plainFiles = Array.from(files)
    const entries = Array.from(items, (item) => item.webkitGetAsEntry()).filter((entry) => !!entry)
    if (!entries.some((entry) => entry.isDirectory)) return { files: plainFiles, hasFolder: false }
    return { files: (await Promise.all(entries.map(readEntry))).flat(), hasFolder: true }
}
