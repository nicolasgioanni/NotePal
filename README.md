# NotePal

Parth Gupta and Nicolas Gioanni co-founded NotePal, an AI study app. Write notes, ask questions about your material, and turn notes into flashcards and practice quizzes.

[Open NotePal](https://mynotepal.ai)

**Try it without signing up:** click **Try the demo** on the landing page. You get a private, temporary account with sample notes, a flashcard deck and a quiz. It's deleted after 24 hours.

## Features

- **Notion-style editor.** Slash commands, Markdown shortcuts, to-do lists and code blocks, with autosave.
- **AI writing tools.** Select text and ask AI to improve, shorten, lengthen or fix it, or give it your own instruction.
- **Chat with a note.** The side panel on a note is NotePal AI with that note given to every answer: the same tool calls, source chips, @-mentions and create actions, with a saved list of chats for each note that also open in NotePal AI.
- **Chat with your whole workspace.** NotePal AI (`/ai`) searches and reads your notes, decks and quizzes with tool calls, cites them as clickable chips, can create notes, decks and quizzes for you, and keeps a chat history.
- **AI edits to notes, shown as a diff.** Ask NotePal AI to fix, shorten or rewrite part of a note. It proposes the change in the chat with removed and added text marked, and the note changes only when you click **Accept**. The same goes for everything else it can change: creating a note, deck, quiz or folder, adding to a note, moving, renaming, setting an icon, favoriting and deleting are each shown as a proposal with **Accept** and **Reject**. A menu in the message box switches from **Ask before editing** to **Accept edits automatically**: changes are then made right away, and what was changed stays in the chat.
- **Skills.** A skill is your own command for NotePal AI: a name and Markdown instructions, written in Settings. Type `/` in the chat to run one, with any text it should work on. New accounts start with none; the demo account has a few, such as `/summarize`, `/quiz` and `/cornell`.
- **Flashcards and quizzes.** Generate them from a note, several notes, a whole folder or any topic, then edit, study and track your quiz results.
- **Explain a quiz question.** After answering a question, or when reviewing an attempt, open a chat that explains why the correct answer is right and why yours was wrong, using the note the quiz was generated from, and answers follow-up questions.
- **Study stats.** A page with your study streak, a calendar of daily activity, quiz scores over time and the questions you miss most often.
- **Publish to the web.** Publish a note, flashcard deck or quiz from Share to a public link. Visitors can read the note, study the cards or take the quiz without an account, and nothing they do is saved.
- **Lecture notes.** Record a lecture in the browser or upload an audio file. It is transcribed and written up as a structured note, with the transcript underneath. Recording carries on while you use the rest of the app, with its controls in a bar at the top.
- **AI usage.** Every account has a daily limit on AI, shown as a percentage that starts at 100% and goes down as AI is used, in Settings and at the bottom of the sidebar. It resets at 00:00 UTC. What a request uses follows the tokens the model reports: the tokens it read (the message, the notes sent with it, every round of tool calls) plus 5 times the tokens it wrote, times the model's multiplier. There is no per-request minimum, so a short message uses a fraction of a percent and one that reads many long notes uses more. At 0% a feature says when the reset is. The limits and the formula are in [`lib/usage-config.ts`](lib/usage-config.ts).
- **Model picker and your own keys.** The NotePal AI message box has a model menu that lists providers (OpenAI, Anthropic, Google, DeepSeek) and opens each into its included models, which are the low-cost ones. Each has a multiplier on what a request uses of the daily limit, set from the model's price per token, so a more expensive model uses the limit up faster. In Settings you can save your own OpenAI, Anthropic or Google API key: it is checked with the provider, stored encrypted, and that provider's models then appear in the menu, run on your account and don't count as AI usage.
- **REST API.** Create API keys in Settings (shown once, stored as a SHA-256 hash, up to 5) and use them with `/api/v1`: list, read, create, update and trash notes, folders, flashcard decks and quizzes (updating also moves an item to a folder, marks it a favorite, or sets or removes its emoji icon), search, and ask NotePal AI. Requests are validated with zod, rate limited per key, and described by an OpenAPI 3.1 document generated from the same schemas at `/api/v1/openapi.json`.
- **Docs site.** `/docs` documents the API and the MCP server in three tabs (Guides, API reference, MCP), with a sidebar of sections, an "On this page" list, highlighted code blocks, and an API reference rendered from the OpenAPI document, with a page per endpoint that shows an example request and response beside its fields. It has a search over every page and an Ask AI chat that opens in a panel on the right and answers from the docs. Requests to `docs.<domain>` are rewritten to it in [`proxy.ts`](proxy.ts).
- **Guides.** `/guides` has short how-to guides for the app, grouped by category (getting started, notes, study, NotePal AI, sharing and connecting). Each guide is a file in [`app/guides/_content`](app/guides/_content), built from the same blocks as the docs, with screenshots of the app in the light and the dark theme, and the pages are static.
- **MCP server.** A remote Model Context Protocol server at `/api/mcp` gives Claude, Cursor and other MCP clients the same tools NotePal AI has: list, search and read notes, read decks and quizzes, create notes, folders, decks and quizzes, add to or edit a note, and rename, move, favorite, set the emoji icon of, or trash any item. Clients sign in with OAuth (you approve the app on a consent page and can disconnect it in Settings) or send an API key.
- **Feature requests.** A public page at `/ideas` lists ideas for NotePal with their votes and status. Anyone can browse, search, sort and filter it; signed-in people, including demo accounts, can submit an idea and upvote others. Admins change an idea's status, edit, hide or merge it on the same page.
- **Folders and search.** Nested folders in the sidebar, and ⌘K search across everything.
- **Command menu.** ⌘K also runs actions: create a note, folder, deck or quiz, act on the open note, deck or quiz, go to Home, Trash or Settings, switch the theme, or send what you typed to NotePal AI. Actions are a typed list in [`components/command-menu/commands.ts`](components/command-menu/commands.ts).
- **Graph of linked notes.** The Graph page draws every note and the links between them, coloured by folder. Drag to pan, scroll or pinch to zoom, hover a note to highlight its links, and click it to open it. A note's menu has a local graph of the notes it links to and the notes that link to it.
- **Realtime and instant.** Edits appear across tabs as they're saved. Pages you've visited open with no loading state, and after a reload they come from a local cache before the network responds. Every create, rename and delete shows up immediately.

## Tech stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, server actions, Turbopack), React 19, TypeScript |
| Data | Cloud Firestore: Admin SDK on the server, realtime listeners in the browser |
| Client cache | TanStack Query v5, fed by Firestore listeners, plus Firestore's IndexedDB cache |
| Auth | Auth.js v5 (Google, email magic link, demo accounts), bridged to Firebase Auth |
| AI | OpenRouter through the OpenAI SDK (Chat Completions, tool calling, structured output); OpenAI for speech to text, and as the fallback when no OpenRouter key is set. Users' own keys go straight to OpenAI, to Anthropic (Messages API, `@anthropic-ai/sdk`) or to Google (Gemini's OpenAI-compatible endpoint) |
| Editor | Tiptap / Novel |
| UI | Tailwind CSS, shadcn/ui (Radix) |
| Rate limiting | Upstash Redis |
| Hosting | Vercel |

## How it works

```mermaid
flowchart LR
  subgraph Browser
    UI[React components] -->|read| Q[TanStack Query cache]
    L[Firestore listeners] -->|snapshots| Q
    UI -->|mutations| SA
    UI -. optimistic update .-> Q
  end
  subgraph Server["Next.js server"]
    SA[Server actions] --> ADMIN[Firebase Admin SDK]
    API[AI route handlers] --> OAI[OpenRouter / OpenAI]
    API --> ADMIN
    TOK[getFirebaseToken] --> ADMIN
  end
  ADMIN -->|writes| FS[(Firestore)]
  FS -->|realtime, rules-checked reads| L
```

### Security model

Sign-in is handled by **Auth.js**. Firestore security rules only understand **Firebase Auth**, so the two are bridged:

1. Once you're signed in, the browser calls a server action that mints a **Firebase custom token** whose uid is your Auth.js user id ([`db/firebase/token.ts`](db/firebase/token.ts)).
2. The browser signs in to Firebase with that token ([`firebase-auth-sync.tsx`](components/providers/firebase-auth-sync.tsx)). The Firebase session is kept in IndexedDB, so this happens once per browser, not on every visit.
3. [`firestore.rules`](firestore.rules) let the browser **read only `users/{its own uid}/**`**, and **write nothing**.
4. Every write goes through a **server action** that checks the Auth.js session and uses the **Admin SDK** ([`db/firebase/`](db/firebase)). Actions copy only the fields a client may change.

The Firebase web config is public by design, and with this setup it can't be used to read or change anyone else's data.

### Data loading: realtime and cached

Firestore pushes updates, so there's nothing to fetch. [`useLiveQuery`](lib/live-query.ts) opens a listener and writes each snapshot into the **TanStack Query cache**, and components read from that cache ([`hooks/use-live-data.ts`](hooks/use-live-data.ts)):

- **Going back to a page is instant.** The cache outlives the component, so data shows immediately while the listener re-attaches.
- **Opening an item from a list is instant.** List listeners also fill in each item's detail entry, so a note opened from the sidebar renders straight from memory.
- **One listener per query.** Listeners are reference-counted, so the editor's layout, page and title all share a single one.
- **Fast after a reload, and works offline.** Firestore's **persistent IndexedDB cache** answers before the network does.
- **No server wait.** The client router cache (`staleTimes`) keeps visited pages, so navigation doesn't wait on a server round trip.

### Optimistic updates

[`hooks/use-mutations.ts`](hooks/use-mutations.ts) uses TanStack `useMutation` with `onMutate` and rollback for creating, renaming and deleting notes, folders, decks and quizzes, and for editing flashcards and questions:

- **Creating a note feels instant.** The id is generated in the browser, the note is added to the cache, and you're taken straight to it while the server action saves it in the background.
- **Listeners don't undo pending changes.** In-flight creates and deletes are tracked, so a snapshot that arrives before the server finishes doesn't briefly undo the optimistic state.
- **Failures roll back.** A failed write restores the cache and shows a toast.

### Demo accounts and abuse limits

[`lib/demo.ts`](lib/demo.ts) is an Auth.js Credentials provider. Each click creates a fresh account with sample content, so visitors never see or overwrite each other's data. After each demo sign-in, expired demo accounts are removed (Firestore data and Firebase Auth records) using `after()`, so no cron job is needed. Sessions end when the account expires.

Because the accounts are deleted, how many were made is kept in `demoStats/{YYYY-MM-DD}`: the number of demo accounts made that day and the number of different visitors who made them. A visitor is a hash of their IP and browser that changes every day, so it can't be turned back into an IP address or followed from one day to the next. Page views and visitors for the site come from Vercel Web Analytics, which uses no cookies.

What an account can use of AI in a day is set by its **daily usage limit** ([`lib/usage.ts`](lib/usage.ts)): each AI route gets its model from one helper ([`lib/ai/access.ts`](lib/ai/access.ts)) that answers 402 when nothing is left of the limit, and otherwise counts the tokens of every model call the request makes. Usage is recorded in a Firestore transaction while the request runs, each time it has used another 1% of the limit and once more when it ends, so a request that is cut short has still been counted, and the chat stops an answer that reaches the limit. What was used today is a field on `users/{uid}` that only the server writes, and the daily reset is worked out when it is read, so there is no cron job.

Demo sign-ups and every AI endpoint are also **rate limited per IP** ([`lib/ratelimit.ts`](lib/ratelimit.ts)) as a guard against abuse. If Redis is unavailable the limiter fails open, so an outage doesn't take the features down.

## Project structure

```
app/
  (marketing)/           landing page
  (auth)/                login, onboarding, email verification
  (main)/(routes)/       the app: dashboard, documents, flashcards, quizzes
  api/                   AI endpoints (ai-chat, generate, flashcards, quiz, quiz-explain, lecture) + Auth.js
  api/v1/                the public REST API (API key auth)
  api/mcp/, api/oauth/   the MCP server and the OAuth endpoints for it
  ideas/                 the public feature requests page
  oauth/authorize/       the consent page an MCP client sends you to
  docs/                  the docs site (also served on docs.<domain>)
  guides/                how-to guides for the app, one page per guide
components/              shared UI, editor, providers
db/firebase/             server actions (Admin SDK) + browser Firestore config
hooks/                   live data hooks, optimistic mutations
lib/                     live-query cache, query keys, rate limiting, demo accounts,
                         AI usage, the AI provider layer (lib/ai), the agent and its
                         tools (lib/ai-chat), the API (lib/api), OAuth and MCP
firestore.rules          security rules
python-backend/          original standalone Flask service for multimodal notes
```

## Running locally

Install **Node 26**, then clone the portfolio repository and install the locked dependencies.

```bash
git clone https://github.com/nicolasgioanni/NotePal.git
cd NotePal
npm ci
cp .env.example .env.local
```

Fill in `.env.local` as described below. Run `npm run dev` from the repository root and open [localhost:3000](http://localhost:3000).

### Firebase and sign-in

Use a development Firebase project with Firestore, Firebase Authentication, and the access rules in [`firestore.rules`](firestore.rules). Add its web app settings to the `NEXT_PUBLIC_FIREBASE_*` variables and its service account's project ID, client email and private key to the `AUTH_FIREBASE_*` variables in `.env.local`.

Set `AUTH_SECRET` for Auth.js and configure an AI provider under **AI keys** below. Demo sign-in uses Firebase custom tokens. Google sign-in also requires the `AUTH_GOOGLE_*` variables, and email sign-in requires `AUTH_RESEND_KEY`.

### MCP server and Claude

The MCP server ([`lib/mcp/server.ts`](lib/mcp/server.ts), served by [`app/api/mcp/route.ts`](app/api/mcp/route.ts)) speaks Streamable HTTP and is stateless. It registers the tools from [`lib/ai-chat/tools.ts`](lib/ai-chat/tools.ts), bound to the user the request authenticates as. A request carries either an API key or an OAuth access token.

OAuth follows the MCP authorization specification (2026-07-28), in [`lib/oauth/`](lib/oauth):

- Discovery: `/.well-known/oauth-protected-resource` (RFC 9728) and `/.well-known/oauth-authorization-server` (RFC 8414). An unauthenticated MCP request gets a 401 with `WWW-Authenticate: Bearer resource_metadata="..."`.
- Clients are public. They register at `/api/oauth/register` (RFC 7591) or use an HTTPS URL as their client id (Client ID Metadata Documents). Redirect URIs must be `https`, or `http` on `localhost`/`127.0.0.1` (any port), and are matched exactly.
- `/oauth/authorize` is a consent page that uses the Auth.js session. Authorization code with PKCE (S256 only) and the `resource` parameter (RFC 8707).
- `/api/oauth/token` issues one-hour access tokens and 30-day refresh tokens that rotate; reusing a refresh token or a code revokes the connection. `/api/oauth/revoke` (RFC 7009). Codes and tokens are stored as SHA-256 hashes.
- Settings → Connected apps lists connected apps and disconnects them.

To add NotePal to Claude: in Claude, open **Settings → Connectors → Add custom connector**, paste `https://<your-domain>/api/mcp`, add it, choose **Connect**, sign in to NotePal and choose **Allow** on the page headed "Claude wants to access your NotePal notes". Disconnect it from Claude, or from NotePal's Settings → Connected apps. The same steps are in the docs at `/docs/mcp`.

The connector URL must be reachable by the MCP client. For the live app, use its public HTTPS endpoint.

### Docs and MCP domains

The app serves the docs at `/docs` and the MCP server at `/api/mcp`. The host routing in [`proxy.ts`](proxy.ts) also supports `docs.` and `mcp.` subdomains. `APP_URL` sets the app address used in example requests, links and OAuth metadata. Static docs use the Vercel production domain as a fallback.

### AI keys

| Variable | What it does |
|---|---|
| `OPENROUTER_API_KEY` | Chat and generation go through OpenRouter, and the model menu lists the models in [`lib/ai/models.ts`](lib/ai/models.ts) with **Auto** at the top. Auto is what an account starts on. It uses a fast, low-cost model (GPT-6 Luna) and always counts as ×1. Without the key everything goes to OpenAI with `OPENAI_MODEL`. |
| `BYOK_ENCRYPTION_KEY` | 32 random bytes, base64 (`openssl rand -base64 32`). Encrypts the OpenAI, Anthropic and Google keys users save (AES-256-GCM). Without it users can't save a key. |
| `OPENAI_API_KEY` | Speech to text for lecture notes, and everything else when `OPENROUTER_API_KEY` is not set. |

**Ask AI on the docs** (`/api/docs/ask`) is the one AI feature a visitor can use without an account, so the app pays for it. It uses the cheapest model, answers in at most 700 tokens, takes questions of up to 300 characters with the last six messages of the chat, and is limited to 10 questions a day per IP and 300 a day for the whole site. In production it is switched off when Redis isn't configured, because those limits can't be counted.

The API, the MCP server and OAuth need no variables of their own. Their rate limits use the same Upstash Redis as the rest (`KV_REST_API_URL`, `KV_REST_API_TOKEN`); without it nothing is rate limited. `APP_URL` is optional (see above).

The server-only collections these features add (`apiKeys`, `userSecrets`, `oauthClients`, `oauthCodes`, `oauthGrants`, `oauthTokens`) are closed to the browser by the catch-all rule in [`firestore.rules`](firestore.rules). These collections are accessed through the server.

### Feature requests

The page at `/ideas` ([`app/ideas/`](app/ideas)) stores ideas in `featureRequests/{id}` and one document per vote in `featureRequests/{id}/votes/{userId}`. Both are closed to the browser in [`firestore.rules`](firestore.rules): the page reads them on the server and sends only the public fields (a first name at most, never an email or a user id), and the server actions in [`db/firebase/ideas.ts`](db/firebase/ideas.ts) write them, changing the vote count in a transaction. Needs no index.

- **Admins.** Set `ADMIN_EMAILS` to a comma-separated list of the emails admins sign in with. They get a menu on each idea for its status, editing, hiding and merging a duplicate into another idea. Without the variable nobody is an admin.
- **Starter ideas.** The page starts empty. An admin sees an **Add starter ideas** button on the empty page, which adds a few ideas with no votes (the list is in [`lib/ideas-store.ts`](lib/ideas-store.ts)) and does nothing once any idea exists.
- **Limits.** 5 ideas a day per account and 20 per IP, and 200 votes a day per account, with the same Upstash Redis as the other limits.
- **Deleted accounts.** When an account is deleted, including a demo account after 24 hours, its ideas and votes stay. The page shows only the name saved on the idea ("Demo user" for demo accounts), so nothing depends on the deleted account.

### Scripts

| | |
|---|---|
| `npm run dev` | Start the dev server (TanStack Query Devtools appear bottom-left) |
| `npm run build` | Production build |
| `npm run lint` | ESLint |

## Original Python backend

The [Python backend](python-backend) is a standalone Flask service from the original project. It extracts text from TXT, PDF and DOCX files, analyzes images with OCR and object detection, and transcribes video with FFmpeg and Whisper. The web app above handles its AI features through Next.js routes.

To run the Flask service locally, use a Python environment with [its dependencies](python-backend/requirements.txt), Flask and Flask-Cors. Install FFmpeg for video processing and set `OPENAI_API_KEY` in that environment. Start the service from its own directory.

```bash
cd python-backend
mkdir -p media
python -m flask --app app run
```

Check `GET /api/health` on port 5000. The `POST /api/process` endpoint accepts a local `file_path`, a `file_type` of `text`, `image` or `video`, and an optional `user_request`. Summary generation in this original service is pinned to `gpt-3.5-turbo-16k`.

## Contributions and license

Open an issue or send a pull request to `main` in the [portfolio repository](https://github.com/nicolasgioanni/NotePal). This repository is licensed under the [Apache License 2.0](LICENSE).
