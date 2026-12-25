# Architecture

This is the guide for people who change DropSilk's code: how the parts work together, where things live,
which conventions to follow, and how to make the most common additions.

To find out what DropSilk does, or to run and deploy it, read the [README](README.md) instead.

1. [Overview](#overview)
2. [Where things live](#where-things-live)
3. [Conventions](#conventions)
4. [Backend](#backend)
5. [A flight, step by step](#a-flight-step-by-step)
6. [Connections](#connections)
7. [File transfer](#file-transfer)
8. [Chat](#chat)
9. [Screen sharing](#screen-sharing)
10. [Previews](#previews)
11. [Web app](#web-app)
12. [Styling, themes and motion](#styling-themes-and-motion)
13. [Languages](#languages)
14. [Desktop app](#desktop-app)
15. [Privacy and security](#privacy-and-security)
16. [Performance](#performance)
17. [Accessibility](#accessibility)
18. [Tests](#tests)
19. [Common changes](#common-changes)
20. [Known limitations](#known-limitations)

## Overview

DropSilk connects two browsers and then stays out of their way. The backend knows who is on a flight
and passes on the messages that WebRTC needs to connect. Files, chat messages and screens only ever
travel between the two devices.

```mermaid
flowchart LR
    subgraph Host
        A[Web app]
    end
    subgraph Guest
        B[Web app]
    end
    C[(Convex)]
    A <-->|rooms and signals| C
    B <-->|rooms and signals| C
    A <==>|files, chat, screen| B
```

Three decisions shape everything else:

- **The room is the source of truth.** Neither side tells the other to connect. Both read the same
  document in Convex and work out for themselves what should be running.
- **Connections are disposable.** One that fails is replaced, never repaired.
- **Engines don't know about the interface.** WebRTC and Convex live in plain TypeScript, which writes to
  small stores that the components read.

## Where things live

```
apps/
├─ web/                    The app
│  ├─ public/              Icons, sounds and share images
│  └─ src/
│     ├─ routes/           The pages: / and /status
│     ├─ features/         One folder per feature
│     │  ├─ flight/        The session, the home page and the dashboard
│     │  ├─ link/          WebRTC connections that keep themselves alive
│     │  ├─ transfer/      Queues, sender, receiver, protocol
│     │  ├─ chat/
│     │  ├─ screen-share/
│     │  ├─ preview/       The preview dialog, with a previewer per kind of file
│     │  ├─ video-player/
│     │  ├─ zip/           Downloading everything as an archive
│     │  ├─ dialogs/       Which dialog is open, and how it comes and goes
│     │  ├─ info/          About, contact, donate, terms, privacy, security, FAQ
│     │  ├─ settings/      Preferences and the dialog that changes them
│     │  ├─ theme/         Palettes, and applying them to the page
│     │  ├─ aurora/        The animated background
│     │  ├─ onboarding/    Tips for first-time visitors
│     │  ├─ consent/       The privacy notice, and analytics
│     │  └─ status/        The status page
│     ├─ components/       ui/ has the primitives, layout/ the header, footer and menu
│     ├─ hooks/, lib/      Helpers without a feature of their own, and the Convex client
│     ├─ i18n/             Translations
│     └─ styles/           Theme tokens and the 21 palettes
└─ desktop/                The Electron shell
backend/
└─ convex/                 Convex functions, the schema and scheduled jobs
   ├─ lib/                 What the functions share: sessions, rooms, rate limits, logging
   └─ protocol.ts          Constants and types that the web app uses too
tests/                     Every test, in the same layout as the code
├─ apps/
│  ├─ web/                 Mirrors apps/web/src
│  │  └─ e2e/              Whole flights with Playwright
│  └─ desktop/
└─ backend/
```

`routeTree.gen.ts` and `convex/_generated` are generated. Don't edit them.

Where new code goes:

| What you are adding                          | Where                                       |
| :------------------------------------------- | :------------------------------------------ |
| Something people can see or do               | `features/<feature>`, new or existing       |
| Anything about joining, leaving or presence  | `features/flight` and `convex/rooms.ts`     |
| How two browsers connect                     | `features/link`                             |
| How files are read, sent, stored or queued   | `features/transfer`                         |
| A way to show a kind of file                 | `features/preview/previewers`               |
| A button, input or other primitive           | `components/ui`                             |
| A small helper that several features need     | `lib`                                       |
| A constant or type that both sides rely on   | `backend/convex/protocol.ts`                |
| A test                                       | `tests`, at the same path as the code       |
| Something only the desktop app can do        | `apps/desktop/src`, typed in `lib/desktop.ts` |

## Conventions

[AGENTS.md](AGENTS.md) has the short list of rules for code and interface. These are the ones that hold
the structure together:

- Engines, such as `flight.ts`, `peer-link.ts` and `sender.ts`, never import React. Components never
  touch WebRTC or Convex.
- Components read stores through narrow selectors, and change things by calling the actions that engines
  export.
- Put something in a store only if several places need it, and derive the rest.
- Load heavy libraries with `import()` where they are used.
- The first render has to match the prerendered HTML, so it can't depend on `localStorage`, `navigator`
  or anything random.
- Interface primitives come from shadcn. Don't write them by hand.

## Backend

`backend/convex` holds a handful of tables:

| Table         | Contents                                                                                   |
| :------------ | :----------------------------------------------------------------------------------------- |
| `sessions`    | One open tab: its secret token, public id, random name and network key                     |
| `heartbeats`  | When each session was last seen. Separate, so that these writes don't re-run every query   |
| `rooms`       | One flight: its code, the host, the guest, and what each of them wants to do               |
| `signals`     | WebRTC messages waiting for their recipient                                                |
| `invitations` | Invitations to people nearby                                                               |
| `counters`    | One document with the numbers on the status page                                           |

`protocol.ts` has the constants and types that the web app shares with the backend.

**Sessions.** There are no accounts. Each tab makes up a random 256-bit token, keeps it in memory, and
sends it with every call. Other people only ever see the public id and the name. A tab reports in every
20 seconds, and says goodbye with `sendBeacon` when it closes. Cron jobs end sessions that have been
silent for 90 seconds and delete expired rooms and old previews.

**Networks.** `lib/network.ts` groups addresses by network (one public IPv4 address, or one IPv6 /64)
and stores only a keyed hash of the group. Two sessions with the same hash can find each other, and
their connection counts as local.

**Limits.** `lib/rateLimits.ts` has the rate limits, per network or per session. Errors that the
interface has to explain are `ConvexError`s with a code from `protocol.ts`.

**HTTP.** `http.ts` serves `/api/status` and `/stats`, health checks, and `/leave` for closing tabs.

## A flight, step by step

`features/flight/flight.ts` owns the session in the web app. It subscribes to the room, the signals,
the people nearby and the invitations, and copies what it learns into the `useFlight` store.

1. The host calls `rooms.create` and gets a code. The room waits for a guest.
2. The guest calls `rooms.join`. Both subscriptions update, and both dashboards show the other person.
   Nothing is connected yet.
3. Someone does something that needs a connection. The app notes that in the room: `setReady` for files,
   `setChatActive` for chat, `setScreenShare` for a screen.
4. Both sides see the change. `syncLinks` compares what the room asks for with the links that exist, and
   opens or closes one per channel.
5. When someone leaves, the other person keeps the room and its code, and becomes the host. The room is
   deleted once nobody is left.

The room is the only source of truth. Neither side tells the other to connect. Both derive it from the
same document, so a missed message can't leave them disagreeing.

## Connections

A `PeerLink` (`features/link/peer-link.ts`) is one WebRTC connection that keeps itself alive. Each of the
three channels (`transfer`, `chat` and `screen-share`) has its own, so that restarting a screen share
never disturbs a transfer.

- Exactly one side makes offers, so two offers can't cross. That is the host, or the person who is
  sharing their screen.
- A link never repairs a connection. It replaces it: every attempt has a new `RTCPeerConnection` and a
  new `connectionId`, and signals for an older id are ignored.
- On a shared network, the first attempt uses no servers at all, which keeps the traffic local. Later
  attempts use TURN credentials from `turn.credentials`, or a public STUN server if there are none.
- A connection that drops gets five seconds to recover. After that, attempts repeat with a growing delay
  until the link is closed.

A feature plugs into this with a `ChannelDriver`: `role` says whether a room calls for a connection and
which side offers, `setup` adds channels or tracks to each new connection, and `onClosed` cleans up.

## File transfer

`features/transfer` sends one file at a time over an ordered data channel. Control messages are JSON
strings, and everything binary is a chunk of the file that was announced last. `protocol.ts` lists the
messages:

| Message    | From     | Meaning                                                     |
| :--------- | :------- | :---------------------------------------------------------- |
| `file`     | Sender   | The next file, with its id, name, size and type             |
| `end`      | Sender   | All of its bytes are out                                    |
| `cancel`   | Sender   | Forget this file                                            |
| `progress` | Receiver | How many bytes it has stored since the channel opened       |
| `received` | Receiver | The file is complete                                        |
| `rejected` | Receiver | The file could not be stored                                |

**Pacing.** The `Sender` reads 4 MB blocks, one ahead, and cuts them into chunks no larger than the
connection allows. It pauses while more than 1 MB waits in the channel's buffer, and while it is more
than 64 MB ahead of what the receiver has stored.

**Receiving.** The `Receiver` handles everything through one queue, because storing a chunk is
asynchronous. Chunks go to a sink: memory by default, or the browser's private file system for files over
256 MB when Safe Mode is on. A file only counts as complete if its size matches what was announced.

**Lost connections.** Files that the receiver has not confirmed go back into the queue, and start over
when the link is back. Files that had already arrived are not sent again.

**Sources.** A `FileSource` hides whether a file came from the browser or from the desktop app.

## Chat

Chat has a data channel of its own. Messages written before it opens are sent as soon as it does.

## Screen sharing

A share adds the captured tracks to its own connection, and the person sharing makes the offer. Only one
person can share at a time, which `rooms.setScreenShare` enforces.

There are four quality levels, from 480p at 15 frames per second to 1080p at 60. Changing the level
applies new constraints to the running capture, without reconnecting.

Phones and tablets can watch a share but not start one. Whether sound can be shared depends on the
browser, and `screenAudioSupport` decides what the interface says about it. See
[Known limitations](#known-limitations).

## Previews

`preview-types.ts` maps file extensions to a kind of preview, and `preview-dialog.tsx` maps each kind to a
previewer that loads on demand. Video is the exception, because the player brings its own frame.

- **Preparing.** A previewer passes a function to `usePrepared` and gets its result, or null while it is
  still working. The function receives a signal that aborts when the preview closes.
- **Workers.** Files come from strangers and can take forever to parse. Code, Markdown, Word documents,
  spreadsheets and PSDs are parsed in a worker (`worker-task.ts`), which can't freeze the page and is
  stopped when the preview closes.
- **Sanitising.** HTML made from a document only reaches the page through `DocumentContent`, which cleans
  it with DOMPurify.
- **Errors.** Throw a `PreviewError` with a translated message. The dialog's error boundary shows it, and
  shows a general message for anything else.
- **PowerPoint** needs Microsoft's online viewer, which can only open files from the internet. After
  asking, the app uploads the file through `convex/previews.ts`, which accepts only PowerPoint files of
  up to 64 MB, and deletes them after about a day.

## Web app

`apps/web` is a TanStack Start app with two pages, `/` and `/status`. Both are prerendered at build time
and hydrate in the browser. Beyond that, the Nitro server only answers unknown addresses and forwards the
decoy WordPress paths.

**State** is in small zustand stores, one per concern: `useFlight`, `useTransfer`, `useChat`,
`useScreenShare`, `useDialogs`, `useOnboarding` and `usePreferences`.

**Preferences** are in `localStorage`, under the same keys that DropSilk 3 used, so that settings carry
over. `features/settings/preferences.ts` also converts the older formats.

**Dialogs** live in a store rather than in the URL, so that opening one never disturbs a flight.
`DialogHost` loads the open one, and keeps a closed one until its animation is over. Each dialog renders a
`HostedDialog`.

## Styling, themes and motion

Tailwind classes use theme tokens, never fixed colours. `styles/themes.css` defines each palette as a
handful of `--theme-*` variables, and `styles/globals.css` turns those into the tokens.

`applyTheme` puts the saved choices on `<html>`: the `dark` class, `data-theme`, `data-motion`,
`data-glass` and `data-font`. A small inline script does the same before the first paint, so that the
default theme never flashes. The two have to stay in step.

The interface is flat, and hovering never moves anything. Motion is for things that arrive, leave or
change. Transitions have no duration unless they set one. Every animation has to stop when
`data-motion` is `off` and when the system asks for reduced motion; scripts can ask `isMotionOff`.

## Languages

Translations are JSON files in `src/i18n/locales`, built on i18next. English is bundled, because the
prerendered page is in English. The others load on demand.

- Every string that people see goes through `t()`, and engines use `i18n.t()`.
- Add a key to `en.json` first, and then to every other language. Missing ones fall back to English.

## Desktop app

`apps/desktop` wraps the same build in Electron. The page gets one extra thing, `window.dropsilkDesktop`,
whose type is in `apps/web/src/lib/desktop.ts`: native pickers for files and folders, and a way to read
what was picked. Without it, the web app uses the browser's own file inputs.

- **Pages** come from `app://dropsilk/`. `assets.ts` maps each path to a file in the bundle and refuses
  anything outside it.
- **Files** picked in a native dialog get a random id. The page reads ranges by id and never learns a
  path, so it can't ask for a file that nobody picked.
- **Isolation.** The renderer is sandboxed, with context isolation and without Node. Calls are accepted
  only from the top frame of the app's own page.
- **Links** open in the default browser. The window never navigates away or opens another one.
- **Permissions** are limited to the camera (for QR codes), copying, full screen, screen capture and
  the local network, and only for the app's own page.
- **Screen sharing** needs a picker, because Electron has none. `screen-picker.ts` shows the screens and
  windows in the colours of the current theme. macOS 15 and later use the system's picker.
- **One copy** runs at a time. Starting a second one brings the first to the front.

## Privacy and security

What people are told about their data is in the [README](README.md#privacy). In the code, it means:

- File contents, messages and screens never go through the backend. The PowerPoint preview is the only
  exception, and it asks first.
- A session's token is its only credential. It stays in memory, and other people only see the public id.
- Everything in `VITE_*` is public. Secrets belong in the Convex deployment.
- Analytics scripts load only after consent, and never in the desktop app. reCAPTCHA loads when someone
  asks for the contact address.
- Everything received is untrusted: names, sizes, messages and documents alike.
- Functions that could be abused have a rate limit. A feature whose configuration is missing says so
  instead of failing silently.

## Performance

- Parse in workers, and load what is heavy on demand.
- Respect the limits of the data channel. The sender pauses for its buffer and for the receiver.
- Rows of the queues subscribe to their own file, so that progress never renders the whole list.
- Heartbeats have a table of their own, so that they don't re-run every query.
- Animation quality is a performance setting too. The aurora and the glass effects are the most
  expensive parts of the page.

## Accessibility

- Everything works with a keyboard, including reordering the queue.
- Buttons without text have a label, and changes that matter are announced through a live region.
- Keep focus visible, and keep it inside an open dialog.
- Never rely on colour alone, since every palette has its own.

## Tests

| Where                                  | What they cover                                                                    |
| :------------------------------------- | :--------------------------------------------------------------------------------- |
| `tests/backend`                        | The Convex functions, against `convex-test`                                        |
| `tests/apps/web`                       | The engines: transfers over a simulated channel, links, chat, preferences, formats |
| `tests/apps/web/e2e`                   | Whole flights with Playwright: two headless browsers and a real Convex deployment  |
| `tests/apps/desktop`                   | Path handling, file access, navigation and permissions, without starting Electron  |

Tests never sit next to the code. The tests for `apps/web/src/lib/files.ts` are in
`tests/apps/web/lib/files.test.ts`. One Vitest configuration has a project for each part, so
`bun run test --project web` runs only the web app's.

`bun run test` runs everything except the Playwright suite, and so does CI. Pushing a version tag starts
the release workflow, which builds the desktop app on all three systems.

Some things need a person, because headless browsers can't show them properly:

- transfers between two real devices, on the same network and on different ones
- screen sharing with sound, in each browser
- Safe Mode with files of several gigabytes
- the native pickers and the screen picker of the desktop app

## Common changes

**A preview for another kind of file**

1. Add the kind and its extensions to `features/preview/preview-types.ts`.
2. Write the previewer in `features/preview/previewers`, as a default export that takes
   `PreviewerProps`. Parse in a worker if it can take long.
3. Add it to `PREVIEWERS` in `preview-dialog.tsx`. TypeScript complains until you do.
4. Extend `tests/apps/web/features/preview/preview-types.test.ts`.

**A setting**

1. In `features/settings/preferences.ts`, add it to `Preferences`, `DEFAULT_PREFERENCES` and `CODECS`.
2. Add its control to `settings-list.tsx`, and mention it in `settings-summary.tsx`.
3. Read it with `usePreferences` where it takes effect.
4. If it changes how the page looks, extend `applyTheme` and the inline script next to it.

**A theme**

1. Add it to `THEMES` in `features/theme/themes.ts`.
2. Add a `:root[data-theme="<id>"]` block to `styles/themes.css`, and one with `.dark` for dark mode.
3. Look at it in both modes. Text in the primary colour has to stay readable.

**A language**

1. Copy `en.json` to `src/i18n/locales/<code>.json` and translate it.
2. Add the code and its name to `LANGUAGES` in `src/i18n/index.ts`. The settings list it by itself.

**A dialog**

1. Add its id to `DialogState` in `features/dialogs/dialog-store.ts`.
2. Write it as a default export around `HostedDialog`, or `InfoDialog` if it is mostly text.
3. Add it to `dialog-host.tsx`, and open it with `openDialog`. If the header, the footer or the menu
   links to it, add it to `site-links.ts` and `linked-dialogs.ts` instead.

**Something that both people on a flight share**

1. Extend the participant or the room in `convex/schema.ts`, and the views in `convex/protocol.ts`.
2. Add a mutation to `convex/rooms.ts`, and test it in `tests/backend`.
3. React to the change of the room in the feature that owns it. If it needs a connection, add a channel
   to `CHANNELS` and the schema, and a `ChannelDriver` to `DRIVERS` in `flight.ts`.

## Known limitations

- A flight has two people.
- Some networks block direct connections. Without a TURN relay configured, those people can't connect.
- An interrupted file starts over. It doesn't continue where it stopped.
- Without Safe Mode, received files are held by the browser until the tab closes, which can be too much
  for very large ones. Safe Mode needs a browser with the origin private file system.
- Phones and tablets can't share their screen.
- Chrome and Edge can share sound from the whole screen on Windows and Linux, but only from a tab on
  macOS. Firefox is limited to tabs, and Safari can't share sound.
- PowerPoint previews need the backend, consent and Microsoft's viewer.
- The desktop apps aren't signed, so Windows and macOS warn about them.
