# DropSilk

Peer-to-peer file transfer, chat and screen sharing. A bun monorepo:

- `apps/web`: TanStack Start, React 19, Tailwind v4. Prerendered, then runs in the browser.
- `apps/desktop`: Electron shell around the static output of `apps/web`.
- `backend`: Convex functions for rooms, signalling, discovery, TURN and previews.
- `tests`: every test, in the same layout as the code: `apps/web`, `apps/desktop` and `backend`.

## How a flight works

`features/flight/flight.ts` owns the session: it subscribes to Convex, mirrors the room into
`useFlight`, and opens or closes one `PeerLink` per channel to match what the room asks for.
`transfer`, `chat` and `screen-share` each export a `ChannelDriver` that says when they need a
connection, and actions that components call. Engine code never imports React, and components never
touch WebRTC or Convex. Files, messages and streams only ever travel between the two browsers.
[ARCHITECTURE.md](ARCHITECTURE.md) has the details, and the steps for common changes.

## Code

- Run `bun run typecheck`, `bun run lint` and `bun run test` before you finish.
- Biome formats: 4 spaces, no semicolons, 100 columns. No `any`, no unused exports.
- Tests never sit next to the code. The tests for `apps/web/src/lib/files.ts` are in
  `tests/apps/web/lib/files.test.ts`.
- One feature per folder in `apps/web/src/features`. Shared primitives live in `components/ui`.
- Read state through the zustand stores with narrow selectors. Call the feature's actions to change it.
- Names carry the meaning. Comment only what the code can't say: a constraint, a trade-off, a reason.
- Load heavy libraries with `import()` at the point of use, never at the top of a shared module.
- The first render must match the prerendered HTML. Read `localStorage`, `navigator` and random
  values in effects, or after `usePreferences((s) => s.isLoaded)`.

## Interface

- Don't write UI primitives by hand. Use the ones in `components/ui`, and add missing ones by running
  `bunx shadcn@latest add` in `apps/web`.
- Colours come from theme tokens (`bg-card`, `text-brand`, `border-border`, `text-success`), so that
  all 21 palettes work in both modes. `text-brand` is the palette's primary, darkened in light mode
  to stay readable. Use `bg-primary` only with `text-primary-foreground`.
- Radii come from the theme (`rounded-sm` to `rounded-xl`).
- Flat: no shadows, glows or text shadows. The tokens for them are empty on purpose.
- Hovering may change a colour, instantly. It never moves, scales or animates anything.
- Icons are from `lucide-react`.
- Every string goes through `t()`. Actions, labels and titles use Title Case. Descriptions, statuses
  and errors use sentence case, without a period when they are a single sentence.
