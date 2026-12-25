import { createHash, randomBytes } from "node:crypto"
import { readFile } from "node:fs/promises"
import { type Browser, test as base, expect, type Page } from "@playwright/test"

/** Two people, each with a browser profile of their own. */
const test = base.extend<{ host: Page; guest: Page }>({
    host: async ({ browser }, use) => visit(browser, use),
    guest: async ({ browser }, use) => visit(browser, use)
})

async function visit(browser: Browser, use: (page: Page) => Promise<void>) {
    const context = await browser.newContext()
    // Someone who has been here before, so that no introduction covers the page.
    await context.addInitScript(() => {
        localStorage.setItem("dropsilk-privacy-consent", "false")
        localStorage.setItem("dropsilk-animation-quality", "off")
        localStorage.setItem("dropsilk-onboarding", '{"welcome":true,"invite":true}')
    })
    const page = await context.newPage()
    const errors: Error[] = []
    page.on("pageerror", (error) => errors.push(error))
    await use(page)
    await context.close()
    expect(errors).toEqual([])
}

const flightCode = (page: Page) => page.getByRole("button", { name: /^[A-Z2-9]{6}\. Copy code/ })
const createButton = (page: Page) => page.getByRole("button", { name: "Create a Flight" })

async function createFlight(page: Page) {
    await page.goto("/")
    // The name appears once the page has hydrated.
    await expect(page.getByRole("heading", { name: /^[A-Z][a-z]+[A-Z][a-z]+\d{3}$/ })).toBeVisible()
    await createButton(page).click()
    const label = await flightCode(page).getAttribute("aria-label")
    return label!.slice(0, 6)
}

async function expectPaired(...pages: Page[]) {
    for (const page of pages) {
        await expect(page.getByRole("button", { name: "Select Files" })).toBeVisible()
        await expect(page.getByText("Waiting for a peer to connect...")).toHaveCount(0)
    }
}

/** Boarding starts by itself once the code is complete. */
async function typeCode(page: Page, code: string) {
    const input = page.getByLabel("Flight Code")
    await input.clear()
    await input.fill(code)
}

async function pair(host: Page, guest: Page) {
    const code = await createFlight(host)
    await guest.goto(`/?code=${code}`)
    await expectPaired(host, guest)
    return code
}

async function selectFiles(page: Page, files: { name: string; buffer: Buffer }[]) {
    const chooser = page.waitForEvent("filechooser")
    await page.getByRole("button", { name: "Select Files" }).click()
    await (await chooser).setFiles(
        files.map((file) => ({ ...file, mimeType: "application/octet-stream" }))
    )
}

const sha256 = (data: Buffer) => createHash("sha256").update(data).digest("hex")

async function expectReceived(page: Page, { name, buffer }: { name: string; buffer: Buffer }) {
    const row = page.getByRole("region", { name: "Receiver Queue" }).getByRole("listitem")
    await expect(row.filter({ hasText: name })).toContainText("Complete!")
    const download = page.waitForEvent("download")
    await page.getByRole("button", { name: `Save ${name}` }).click()
    const saved = await download
    expect(saved.suggestedFilename()).toBe(name)
    const content = await readFile(await saved.path())
    expect(content.length).toBe(buffer.length)
    expect(sha256(content)).toBe(sha256(buffer))
}

async function say(from: Page, to: Page, text: string) {
    await from.getByPlaceholder("Type a message…").fill(text)
    await from.getByPlaceholder("Type a message…").press("Enter")
    for (const page of [from, to]) {
        await expect(page.getByRole("log").getByText(text, { exact: true })).toBeVisible()
    }
}

test("joining with a typed code, and an unknown code", async ({ host, guest }) => {
    const code = await createFlight(host)
    await expect(host.getByText("Waiting for a peer to connect...").first()).toBeVisible()

    await guest.goto("/")
    // No code contains the letter O, so this one can't belong to anybody.
    await typeCode(guest, "OOOOOO")
    await expect(guest.getByText("Flight Not Found")).toBeVisible()
    await expect(createButton(guest)).toBeVisible()

    await typeCode(guest, code.toLowerCase())
    await expectPaired(host, guest)
    await expect(flightCode(guest)).toHaveAttribute("aria-label", new RegExp(`^${code}`))
})

test("files arrive intact, in both directions", async ({ host, guest }) => {
    await pair(host, guest)
    // Larger than one read block, smaller than one chunk, and empty.
    const files = [
        { name: "large.dat", buffer: randomBytes(12 * 1024 * 1024 + 345) },
        { name: "small.dat", buffer: randomBytes(1000) },
        { name: "empty.dat", buffer: Buffer.alloc(0) }
    ]
    await selectFiles(host, files)
    for (const file of files) await expectReceived(guest, file)
    const sent = host.getByRole("region", { name: "Sending Queue" }).getByText("Sent!")
    await expect(sent).toHaveCount(files.length)

    const reply = { name: "reply.dat", buffer: randomBytes(300_000) }
    await selectFiles(guest, [reply])
    await expectReceived(host, reply)
})

test("chat reaches the other side", async ({ host, guest }) => {
    await pair(host, guest)
    await say(host, guest, "Hello from the host")
    await say(guest, host, "<b>Hello</b> from the guest")
})

test("leaving ends the flight for one and keeps it open for the other", async ({ host, guest }) => {
    const code = await pair(host, guest)
    await host.getByRole("button", { name: "Leave" }).click()
    await expect(createButton(host)).toBeVisible()
    await expect(guest.getByText("Peer Disconnected")).toBeVisible()
    await expect(guest.getByText("Waiting for a peer to connect...").first()).toBeVisible()

    // The code still works, for the same person or for somebody else.
    await typeCode(host, code)
    await expectPaired(host, guest)
    await say(host, guest, "Back again")

    // Closing the tab counts as leaving, too.
    await host.close()
    await expect(guest.getByText("Waiting for a peer to connect...").first()).toBeVisible()
})
