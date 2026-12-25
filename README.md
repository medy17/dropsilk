<div align="center">
  <img src="apps/web/public/logo.webp" alt="DropSilk logo" width="120" />
  <h1>DropSilk</h1>
  <p>
    <b>Unlimited. Secure. Swift.</b>
    <br />
    <i>Instantly share files and your screen, device to device. No cloud. No limits.</i>
  </p>

  <p>
    <a href="https://dropsilk.xyz"><strong>Production Deployment »</strong></a> <br />
    <a href="https://dropsilk.vercel.app"><strong>Mirror »</strong></a> <br />
    <a href="ARCHITECTURE.md"><strong>Architecture »</strong></a>
  </p>

  <div>
    <img src="https://img.shields.io/github/license/medy17/dropsilk?style=for-the-badge" alt="License" />
    <img src="https://img.shields.io/github/last-commit/medy17/dropsilk?style=for-the-badge" alt="Last commit" />
  </div>
</div>

## Overview

DropSilk sends files, messages and your screen straight from one device to another. One person creates a
**flight** and gets a six-character code. The other person joins with the code, a link or a QR code.
Their browsers then connect to each other over WebRTC, and everything they exchange goes through that
connection. A server introduces the two devices, but your files never pass through it. PowerPoint previews
are the one exception, and they ask first.

It was born from the desire for a simple, fast and secure way to move files between devices, without the
limits of cloud storage, file size caps or privacy concerns.

This README is about using, running and deploying DropSilk. To work on the code, read
[ARCHITECTURE.md](ARCHITECTURE.md).

## Features

- **File transfer**: any number of files or whole folders, picked or dropped anywhere on the page.
  There is a queue that you can reorder and cancel from, with progress, speed and remaining time. A
  transfer that loses its connection reconnects and starts the interrupted file over.
- **Saving**: one by one, automatically below a size of your choice, or everything as a ZIP archive.
- **Previews** of received files: images (including HEIC and PSD), audio, video, PDF, Word documents,
  spreadsheets, Markdown, and code with syntax highlighting. PowerPoint files can be previewed too, but
  only after you agree to upload them. See [Privacy](#privacy).
- **Chat** between the two people on a flight.
- **Screen sharing** with four quality levels, and sound where the browser supports it.
- **People nearby**: devices on the same network see each other and can be invited without a code.
- **Safe Mode**, which writes large incoming files to disk instead of keeping them in memory.
- 21 colour themes in light and dark, and 9 languages.
- A **desktop app** for Windows, macOS and Linux, and a status page at `/status`.

### Screenshots

|                      Home (Light)                      |                       Settings (Dark)                        |
| :----------------------------------------------------: | :----------------------------------------------------------: |
| <img src="readme-assets/home-light.png" alt="Home page" /> | <img src="readme-assets/settings-dark.png" alt="Settings" /> |

|                         Dashboard (Dark)                         |                       File Preview (Dark)                        |
| :--------------------------------------------------------------: | :--------------------------------------------------------------: |
| <img src="readme-assets/dashboard-dark.png" alt="Dashboard" /> | <img src="readme-assets/preview-dark.png" alt="File preview" /> |

## Privacy

Files, messages and screens travel between the two browsers, encrypted by WebRTC (DTLS and SRTP). If
no direct route exists and a TURN relay is configured, the relay passes on the encrypted traffic.

The backend stores what it takes to connect two people: a random name, a keyed hash of the network
address, the flight, and connection details that are deleted once they are delivered. Sessions end when
the tab closes, and flights that nobody keeps open expire after 30 minutes.

PowerPoint previews are the exception. Microsoft's viewer can only open files from the internet, so the
file is uploaded to Convex file storage and deleted after about a day. The app asks before it does that.

Analytics scripts load only after you agree to them, and never in the desktop app.

## Tech stack

| Part           | Technology                                                                                       |
| :------------- | :----------------------------------------------------------------------------------------------- |
| **Web app**    | TanStack Start, React 19, Vite, Tailwind CSS 4, Radix UI, zustand                                |
| **Backend**    | Convex, for flights, signalling, discovery and scheduled cleanup                                 |
| **Peer to peer** | WebRTC data channels and media streams, with optional TURN from Cloudflare                     |
| **Desktop**    | Electron                                                                                         |
| **Previews**   | pdf.js, mammoth, SheetJS, highlight.js, marked, wavesurfer.js, ag-psd, heic2any                  |
| **Tooling**    | Bun workspaces, TypeScript, Biome, Vitest, Playwright                                            |
| **Hosting**    | Vercel for the web app, Convex for the backend, GitHub Releases for the desktop app              |

## Repository

| Path           | What it is                                                                         |
| :------------- | :--------------------------------------------------------------------------------- |
| `apps/web`     | The app: TanStack Start, React 19, Tailwind CSS 4                                  |
| `apps/desktop` | An Electron shell that serves the built web app from its own files                 |
| `backend`      | Convex functions for flights, signalling, discovery, TURN credentials and previews |
| `tests`        | All tests, in the same layout: `apps/web`, `apps/desktop` and `backend`            |

[ARCHITECTURE.md](ARCHITECTURE.md) explains how the parts work together, where new code goes and how to
make common changes. [AGENTS.md](AGENTS.md) has the conventions for code and interface.

## Setup

You need [Bun](https://bun.sh) 1.4.5 or newer, [Node.js](https://nodejs.org) 24 or a recent 22, and a
[Convex](https://convex.dev) account.

1. Install the dependencies.

    ```sh
    bun install
    ```

2. Create a Convex deployment for development. The first run asks you to log in and to pick a project.
   It writes the deployment's URLs to `backend/.env.local`. Stop it once it is ready.

    ```sh
    cd backend
    bunx convex dev
    ```

3. Copy `apps/web/.env.example` to `apps/web/.env.local`. Set `VITE_CONVEX_URL` to the value of
   `CONVEX_URL`, and `VITE_CONVEX_SITE_URL` to the value of `CONVEX_SITE_URL`.

4. Start the web app and the backend from the root of the repository, then open
   <http://localhost:3000>. To try a flight on your own, open a second window.

    ```sh
    bun run dev
    ```

## Environment variables

### Web app

These go in `apps/web/.env.local`, or in the settings of your host. They are built into the pages, so
they are public, and a change needs a new build.

| Variable                  | What it does                                                      | Without it                                          |
| :------------------------ | :---------------------------------------------------------------- | :-------------------------------------------------- |
| `VITE_CONVEX_URL`         | The deployment that the app connects to, ending in `.convex.cloud` | The app builds, but can't create or join flights    |
| `VITE_CONVEX_SITE_URL`    | The same deployment's HTTP address, ending in `.convex.site`      | The status page can't reach the backend, and it takes up to two and a half minutes to notice a closed tab |
| `VITE_RECAPTCHA_SITE_KEY` | The reCAPTCHA v2 key for the contact dialog                       | The contact dialog can't reveal the email address   |

### Backend

These live in the Convex deployment. Set them in the dashboard, or with
`bunx convex env set NAME value` in `backend`. Add `--prod` for the production deployment. All
of them are optional.

| Variable                   | What it does                                                            | Without it                                            |
| :------------------------- | :---------------------------------------------------------------------- | :---------------------------------------------------- |
| `NETWORK_HASH_SECRET`      | Any long random string. Salts the hash that groups devices by network   | Nobody shows up under "Users on Your Network", and every connection counts as remote |
| `CLOUDFLARE_TURN_TOKEN_ID` | The ID of a Cloudflare Realtime TURN key                                | Peers use a public STUN server, and can't connect if both are behind strict firewalls |
| `CLOUDFLARE_API_TOKEN`     | The API token of that TURN key                                          | Same as above, since both are needed                  |
| `RECAPTCHA_SECRET_KEY`     | The secret that belongs to `VITE_RECAPTCHA_SITE_KEY`                    | The contact dialog can't reveal the email address     |
| `CONTACT_EMAIL`            | The address that the contact dialog reveals                             | Same as above, since both are needed                  |

## Scripts

Run these from the root of the repository.

| Script                                 | What it does                                                         |
| :------------------------------------- | :------------------------------------------------------------------- |
| `bun run dev`                          | Starts the web app and the backend                                   |
| `bun run dev:web`, `bun run dev:backend` | Starts one of them                                                 |
| `bun run dev:desktop`                  | Opens the desktop app on the development server, starting it if needed |
| `bun run build`                        | Builds the web app                                                   |
| `bun run build:desktop`                | Builds the web app and an installer for this operating system        |
| `bun run test`                         | Runs the unit tests                                                  |
| `bun run test:e2e`                     | Runs the end-to-end tests                                            |
| `bun run typecheck`                    | Checks the types of every workspace                                  |
| `bun run lint`, `bun run format`       | Checks formatting and code style, or fixes them                      |

The end-to-end tests drive two headless browsers through real flights. They need `apps/web/.env.local`,
because they use your Convex deployment, and they use the development server on port 3000 if it is
running.

```sh
bun run --cwd tests playwright install chromium
bun run test:e2e
```

Set `E2E_BASE_URL` to test a server that is already running somewhere else.

## Deployment

Vercel deploys the web app and the backend together. A push to `main` runs the tests, builds the app
and then deploys the Convex functions, so the two always match. Other branches get a preview, which
uses a backend that is already running.

1. Import the repository in [Vercel](https://vercel.com) and set the root directory to `apps/web`.
   [vercel.json](apps/web/vercel.json) sets the build command.
2. Create a deploy key for production in `backend` with
   `bunx convex deployment token create vercel --prod`. Add it to Vercel as `CONVEX_DEPLOY_KEY`, **for
   Production only**.
3. Add the [variables of the web app](#web-app). Use the URLs of the production deployment for Production
   and those of a development deployment for Preview.
4. Set the [variables of the backend](#backend) on the production deployment. They are separate from those
   of the development deployment.

To deploy only the backend, run `bun run deploy` in `backend`.

The pages are prerendered. The server only answers unknown addresses and forwards the decoy WordPress
paths.

**Desktop app.** `bun run build:desktop` writes to `apps/desktop/release`: an NSIS installer on Windows,
a DMG on macOS and an AppImage on Linux. None of them are signed with a certificate, so Windows and
macOS warn about them.

To release a version:

1. Add `VITE_CONVEX_URL`, `VITE_CONVEX_SITE_URL` and, if you use it, `VITE_RECAPTCHA_SITE_KEY` to the
   variables of the GitHub repository, with the values for production. This is only needed once.
2. Set the new version in `apps/web/package.json` and `apps/desktop/package.json`.
3. Push a tag with the same version, such as `v4.0.1`. The release workflow builds all three installers
   and uploads them to a draft release on GitHub, which you then publish.

## License

[GPLv3](LICENSE.md). Thanks to Jihah for the Malay translation.
