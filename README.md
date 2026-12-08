# Blog frontend

React app for the Blog API (`/Users/samirkhadka/Development/Python/blog`).

Vite · React 19 · TypeScript · React Router · TanStack Query · React Hook Form + Zod · Tailwind CSS · Vitest + Testing Library + MSW

## Running it

Needs **Node 22** (`.nvmrc`). Your nvm default is v12, which is too old for Vite:

```bash
nvm use          # picks up .nvmrc
npm install
npm run dev      # http://localhost:5173
```

The backend must be running (by default on `127.0.0.1:8000`; see Configuration). Vite proxies the API path to it, so there is no CORS to configure.

## Configuration

All settings come from environment variables. **`.env.example` documents each one**, and its values are the defaults. To change anything, copy it and edit:

```bash
cp .env.example .env
```

| Variable | Default | Used by |
|---|---|---|
| `VITE_APP_NAME` | `Blog` | Header, footer, browser tab |
| `VITE_API_BASE_URL` | `/api/v1` | API client. A path is proxied in dev. A full URL calls that origin directly, and the backend must then allow it via CORS |
| `VITE_PAGE_SIZE` | `10` | Home, author and dashboard lists (1–100) |
| `VITE_TOKEN_REFRESH_LEEWAY_SECONDS` | `60` | How early the access token is refreshed |
| `API_PROXY_TARGET` | `http://127.0.0.1:8000` | Dev server only: where the API path is proxied |
| `DEV_PORT` | `5173` | Dev and preview server port |

- Use `.env` for your machine and `.env.production` for builds, or `.env.local` / `.env.[mode].local` for private overrides. Only `.env.example` is committed.
- `VITE_` values are baked into the JavaScript at build time and visible to anyone, so never put secrets in them. Restart `npm run dev` after changing any of them.
- Invalid values (e.g. `VITE_PAGE_SIZE=500`) stop the app at startup with a message naming the variable (`src/config.ts`).

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm test` / `npm run test:watch` | Vitest (API mocked with MSW, no backend needed) |
| `npm run lint` | oxlint |
| `npm run typecheck` | `tsc -b` |
| `npm run build` | Type check and production build into `dist/` |
| `npm run gen:api` | Regenerate `src/api/schema.d.ts` from the running backend's OpenAPI spec |

## Pages

| Route | |
|---|---|
| `/` | Published posts, paginated (`?page=`) |
| `/posts/:slug` | Read a post. Authors also see their drafts, plus Edit and Delete |
| `/u/:username` | One author's posts |
| `/login`, `/register` | Return to `?next=` after success |
| `/verify-email?token=` | Confirms an email address |
| `/dashboard` 🔒 | My posts including drafts: edit, publish/unpublish, delete |
| `/new`, `/posts/:id/edit` 🔒 | Editor. Warns before leaving with unsaved changes |
| `/settings` 🔒 | Account info, resend confirmation, log out everywhere |

## How the important parts work

- **`src/api/client.ts`**: the only code that calls `fetch`. It unwraps `{ message, data }` and throws `ApiError` (`status`, `code`, `message`, `details`). On a 401 it refreshes once and retries once.
- **Refresh tokens rotate, and reusing one ends the session.** So only one refresh runs at a time per tab (a shared promise), tabs take turns using a Web Lock, and each refresh reads the latest refresh token from `localStorage` *inside* the lock. Tokens are also refreshed in the background 60 s before they expire.
- **Token storage:** the access token is kept in memory only, and the refresh token in `localStorage` (so a reload keeps you logged in). Logging in or out in one tab is picked up by the others through the `storage` event.
- **`src/auth/AuthProvider.tsx`**: restores the session on load (`/users/me`), handles login, logout and log-out-everywhere, and clears the query cache when the session ends.
- **Timestamps** come from the API without a time zone and are read as UTC (`src/lib/date.ts`).
- **Post text is plain text**: it is rendered with `white-space: pre-wrap` and never as HTML.
- **Comments** (`src/components/comments/`, `src/hooks/comments.ts`): shown on published posts, oldest first, 20 at a time. Replies are one level deep, collapsed behind "View N replies" and loaded on demand. Only logged-in users with a **verified** email see the comment box. Others get a log-in or "confirm your email" prompt. You can edit your own comments. Comment authors and the post's author can delete them. A deleted comment that has replies shows as "[deleted]" with its replies kept. After a 429 (over 5 comments a minute), the Comment button counts down `Retry-After`.
- **Edit by id:** the API only reads posts by slug, so `/posts/:id/edit` uses the post passed in router state, or searches `/users/me/posts`.

## Layout

```
src/
  api/        client, endpoints, errors, token store, query keys, generated types
  auth/       AuthProvider, useAuth, route guards
  components/ Layout (header + verify banner), UI primitives, PostEditor, dialogs, toasts
  hooks/      TanStack Query hooks for posts
  lib/        dates, form schemas and server-error mapping, helpers
  pages/      one file per route
  test/       MSW server, fixtures, render helper
```

## Waiting on the backend

- **Verification emails** still link to the API (`127.0.0.1:8000/api/v1/auth/verify-email?...`), which shows JSON. They should point at `http://localhost:5173/verify-email?token=...` instead, using a `FRONTEND_URL` setting in `app/mailer.py`.
- A `GET /posts/by-id/{id}` endpoint would make the edit page simpler.
- Timestamps with a time-zone suffix would remove the workaround in `src/lib/date.ts`.

## Local smoke-test account

`dev-test-account.local.json` (git-ignored) holds a throwaway account (`fe_smoke_test`) in the local dev database, used for manual testing.
