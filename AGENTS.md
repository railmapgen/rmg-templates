# Agent guide

## Purpose

RMG Templates is the line-template resource of Rail Map Toolkit. One repository serves four roles, and a change to any one of them can break the others:

- **Data store**: `public/resources/` holds the canonical templates — `core-company-config.json`, `other-company-config.json`, and one `templates/<company-id>/` directory per railway company, containing a `00config.json` index plus one `<line-code>.json` per template.
- **Community contribution pipeline**: the upload view (`#/new`) turns a contributor's edits into a GitHub issue; the issue bot (`.github/workflows/issuebot.yml` + `tooling/issuebot.mts`) parses that issue, commits the data to a `bot-<issue-number>` branch, renders preview images of the contributed templates, and opens a pull request for a human to merge.
- **Hosted JSON**: the built site serves the configs and templates under `/rmg-templates/resources/…`. Unlike rmg-palette there is no npm package; `src/package/` is internal app code (types plus the bundled core configs), not a published artefact.
- **Template selector widget**: the `#/import` route is an app clip embedded by other apps (for example the RMP import modal and the RMG Templates upload modal) to let users pick a template; it talks to its parent over a `BroadcastChannel`.

The browsing view (`#/`) is the public face: pick a company, see its templates and their authors. The upload view is also registered as a separate shell app (`rmg-templates-upload`).

## Repository map

- `public/resources/` — canonical data (see Data model). Template files are RMG param JSON (see below); everything else here is index/config data.
- `src/` — the React + TypeScript app (Vite, Mantine, Redux Toolkit, HashRouter).
  - `src/components/templates-view/` — browsing view (`#/`) and selector app clip (`#/import`), sharing `page-header.tsx` (company selector) and `templates-grid.tsx`.
  - `src/components/ticket-view/` + `src/components/modal/` — contribution/upload view (`#/new`) and its submit flow.
  - `src/components/app-clip/rmg-param-app-clip.tsx` — the reverse embedding: the upload view embeds RMG's own `#/import` clip so a contributor can pick a param from RMG instead of uploading a JSON file.
  - `src/components/hooks/` — `use-templates` (fetch + cache a company's `00config.json`), `use-company-options`, `use-translated-name`.
  - `src/redux/app/` — core/other company configs, per-company template lists, selected company.
  - `src/redux/ticket/` — the contribution form state, its validation selectors, and `ticket-converters.ts`, which builds the GitHub-issue `<details>` blocks.
  - `src/redux/init.ts` — startup wiring: restore/persist the selected company.
  - `src/package/` — `CompanyEntry` / `TemplateEntry` types, the bundled core configs, and `sanity.test.ts`, the data gate.
  - `src/services/github-api-service.ts` — open contribution-issues lookup for the duplicate warning.
  - `src/i18n/` — UI translations (en, zh-Hans, zh-Hant, ja, ko, fr, es, ru).
  - `src/util/constant.ts` — the GitHub-issue preamble, validation reasons, justification reference sources, analytics events, storage keys.
- `tooling/` — Node scripts run with `--experimental-transform-types`: `issuebot.mts` (issue-body parser), `patch-authors.mts` (author backfill, see below), `generate-review-url.js` (PR review links into UAT RMG). `render-templates.mjs` + `preview-comment.mjs` are plain ESM and use Playwright from `tooling/package.json` (kept separate so app installs stay lean, following rmp-gallery); run `npm ci` in `tooling/` before using them locally.
- `public/resources/previews/<company-id>/` — bot-rendered preview PNGs (`<line-code>-<canvas>.png`), committed to the bot branch and merged with the template. Only templates contributed since preview rendering was added have them; nothing in the app consumes them yet.
- `scripts/` — `build.sh` (app release build), `issuebot.sh` (bot commit/push). These run in CI; do not run the release one locally.
- `.github/workflows/` — `code-check.yml` (PR checks), `issuebot.yml` (contributions), `build.yml` (app build/release, manual dispatch).
- `README.md` — currently just a title; the data format is documented by the types, the sanity test, and this file, not the README.

## Data model and invariants

Types live in `src/package/index.ts`; `src/package/sanity.test.ts` is the data gate. The invariants that matter beyond the types:

- **IDs are a public contract.** A company `id` is also its directory name (`templates/<company-id>/`) and half of every hosted template URL; a template `filename` (the line code) is the other half (`templates/<company-id>/<filename>.json`). Both are case-sensitive and existing ids are not all lowercase (for example `Choden`, `HUMetro`) — never "normalise" case or rename an id/filename once merged, as that breaks hosted URLs, import metadata, and review links. Add new entries instead.
- `00config` is the reserved filename of a company's template index; `_config` is a legacy alias the bot still recognises. Neither may be used as a real line code. `new` is reserved in the ticket form for "add a company/line".
- **Core vs other companies.** The four core companies (`basic`, `mtr`, `gzmtr`, `shmetro`) are listed in `core-company-config.json` and their `00config.json` files are bundled into the app via `src/package/index.ts` (`coreTemplateList`), so they render without a fetch. All other companies live in `other-company-config.json` and their index is fetched at runtime. The core list is duplicated in `tooling/issuebot.mts` (`CORE_COMPANIES`) — keep the two in sync. Promoting a company to core means moving its entry between the config files, adding the bundle import, and updating the bot list, together.
- Every company in either config must have a `templates/<id>/00config.json`, and every entry in it must have its `<filename>.json` present — the sanity test imports both. Template order inside `00config.json` is display order; the bot appends new templates at the end, so preserve order unless the change is about ordering.
- **Template files are opaque RMG param JSON** (`style`, `stn_list`, `theme`, canvas dimensions, …). Their schema is owned by RMG, not this repo; the sanity test only proves the file exists and parses as JSON. Do not hand-edit param internals to "fix" a template unless you understand RMG's param format — contributions normally arrive as whole files exported from RMG. A template's `theme` tuple references rmg-palette city/line ids, so palette id renames can also break templates here.
- Names are `Translation` objects keyed by language code. The contribution form requires `en`, `zh-Hans`, and `zh-Hant` for company and template names, with other languages optional. The sanity test is weaker (valid language codes and string values only), so passing tests does not prove a hand-edited entry meets the contribution standard — follow the form's rule.
- `authors` are GitHub usernames: the grid renders `https://github.com/<author>.png` avatars and links to that author's issues. They are also machine-maintained — `tooling/patch-authors.mts` (`npm run patch`) rewrites every `00config.json`, deriving authors from `git log` author names plus existing `authors` and the legacy `uploadBy` field (which it deletes), deduplicating, dropping `github-actions[bot]`, and mapping `Chito Wong` to `wongchito`. It runs in PR checks, the release build, and the issue bot, which is why those workflows check out with `fetch-depth: 0`. Expect `npm run patch` to dirty many config files locally; do not commit that churn as part of an unrelated change, and do not hand-tune `authors` expecting it to survive the next patch run unchanged.
- The bot writes JSON with 4-space indent and no trailing newline, and sorts `other-company-config.json` by `id` (`localeCompare`) when adding a company. Match that in hand edits so bot and manual changes do not fight.

## Contribution pipeline (do not break the contract)

The flow is: ticket view → submit modal (validate → justify → submit) → GitHub issue → issue bot → bot branch + PR → human merge. The app, the issue template, the workflow, and the bot parser are four ends of one contract:

- The submit modal (`src/components/modal/submit-modal-step-submit.tsx`) builds the issue body: a justification table, then the exact preamble `**Do not edit lines below, they are meant for bots only!!!**` (`GITHUB_ISSUE_PREAMBLE`), then an optional company block and one block per template. Blocks are `<details repo="rmg-templates" company="…" line="…" major="true|false">` elements containing nested `<details type="name">` and `<details type="param">` JSON (`src/redux/ticket/ticket-converters.ts`). The company block uses `line="00config"` and carries only a name.
- Justification is part of the acceptance criteria, not decoration (`src/components/modal/justification.ts`): the route map must exist in stations, the line must be opened or soon to open, a reference source/link is required, and updating an existing template flagged as a major update needs its own comment per line. Keep those rules in step with the review guidelines the upload view links to.
- `issuebot.yml` triggers on issue opened/edited only when the body contains that preamble and does not contain `REPLACE ME`. Editing an issue re-runs the bot on the same `bot-<issue-number>` branch.
- `tooling/issuebot.mts` handles **one company per issue** and throws otherwise. Bot semantics to know before "fixing" them: a `00config` block adds the company to `other-company-config.json` and creates its directory with an empty index, but is skipped for core companies and for companies that already exist — so the bot never updates an existing company name. For each template block, an existing `filename` gets its name replaced and the issue author appended to `authors`; a new one is appended to the index. The param file is overwritten wholesale when a `param` block is present. The `major` attribute is read but not used by the bot; it exists for the justification step and reviewers.
- `scripts/issuebot.sh` runs `npm run patch` first, then the bot, commits as the issue author (`#<issue> <issue title>`), and the workflow opens the PR with a body saying it should fix the issue, plus review links (`tooling/generate-review-url.js`) that open each changed template in UAT RMG via its `external` parameter. The `bot-` branch prefix and the `#<issue>` commit prefix are load-bearing for humans reviewing the queue; do not reuse them for manual work.
- After the bot commit, the workflow renders previews (`tooling/render-templates.mjs`): Playwright drives PRD RMG (`railmapgen.org/rmg`) through accessibility labels only — Import project, Downloads → Image, enumerate the Canvas combobox, Download current station — one PNG per canvas, never the all-stations download. The browser locale is pinned to en-US so the labels stay English, and the runner installs CJK fallback fonts. Previews are committed to the bot branch as a second commit (`#<issue> Add template preview images`) and embedded in an issue comment (`tooling/preview-comment.mjs`, found again on edits via a hidden marker and updated in place). Only templates whose param changed in the bot commit, or whose previews are missing, are (re)rendered — editing an issue without changing a param regenerates nothing and skips the Playwright install entirely; the comment still shows the full set by merging existing previews. Rendering is non-blocking: on failure the PR still opens and the comment reports the failure with a run link instead. If RMG renames those labels, this step breaks first — check it when RMG's download dialog changes. The render scripts run from the bot branch checkout, so a bot branch predating the tooling needs main merged into it before previews can render (the failure is non-blocking and reported on the issue).
- The ticket view warns about already-open contribution issues for the selected company via the GitHub API (`src/services/github-api-service.ts`, label `resources`, excluding `hold` / `need fixing` / still-`REPLACE ME` issues), matching on the issue title ending `New templates of <company English name>`. Keep the label and template title (`Resources: New templates of …`) stable, or this duplicate check and the bot queue both degrade.
- Changing any of: the preamble text, details attributes, issue template, labels, or block shape requires updating the app, `.github/ISSUE_TEMPLATE/new-templates-request.md`, `issuebot.yml`, and `issuebot.mts` together, and thinking about issues already open with the old format.

## Hosted resources

- Consumers and this app fetch from absolute same-origin paths: `/rmg-templates/resources/templates/<company-id>/00config.json` (`use-templates.ts`) and `/rmg-templates/resources/templates/<company-id>/<filename>.json` (selector import). The Vite `base` is `/rmg-templates/`; changing the base or the resources path breaks every consuming app, not just this site. The dev server proxies `/rmg/` to the production site so the embedded RMG param clip works locally.
- Only the core companies' indexes and the two company configs are bundled; every template param file, and every non-core index, is fetched at runtime from the hosted JSON. A data change therefore only becomes visible after the site is rebuilt and redeployed, even for core companies' template files.
- `use-templates` caches each fetched index in Redux for the life of the page with no invalidation; the selected company persists via runtime storage (`selectedCompany` key). Do not add code that assumes fresh data after the first load.
- App version is bumped by CI (`scripts/build.sh`), never by hand. `info.json` in the repo root is a DEV placeholder (`9.9.9`); the runtime supplies the real environment/version.

## App architecture notes

- Startup (`src/index.tsx`): `rmgRuntime.ready()` → `initStore` → render → `injectUITools`. Theme, language, storage, and app-opening go through `@railmapgen/rmg-runtime`; UI primitives come from `@railmapgen/mantine-components`. Follow those patterns instead of adding parallel mechanisms.
- Routing is hash-based with three lazy routes: `/` (browse), `/new` (upload), `/import` (selector app clip, `RMWindow isAppClip`). The browse header opens the upload app (`rmg-templates-upload`); the upload view's back button reopens `rmg-templates`.
- Redux has two slices, `app` and `ticket`. Unlike rmg-palette, ticket edits are not persisted as a draft — leaving the upload view loses them. Keep new ticket fields inside the slice so validation selectors and block conversion keep working.
- Selector protocol (`src/components/templates-view/app-clip-view.tsx`): query params `parentId` and `parentComponent`; `BroadcastChannel` named `rmg-templates-bridge--<parentId>`. There is no `LOADED`/`OPEN` handshake: the user picks a template, the clip fetches its param JSON and posts `{ event: 'IMPORT', meta: { company, filename, name }, data }`, or posts `{ event: 'CLOSE' }`. This protocol is a contract with the embedding apps; do not rename events, the channel prefix, the query params, or the `meta` fields unilaterally.
- The upload view embeds RMG in the other direction (`rmg-param-app-clip.tsx`): iframe `/rmg/#/import` with its own `parentId`, listening on `rmg-bridge--<parentId>` for `IMPORT` (the chosen param) and `CLOSE`. That channel prefix belongs to RMG's protocol, not this repo's — do not "align" the two prefixes.
- Contributors supply a param either by uploading a JSON file (MIME-checked, parsed in the browser) or via that RMG clip; both land in the ticket entry's `param`. Validation only checks that a param is present, not its contents.
- UI text goes through `useTranslation` with English keys; add new keys to all eight locale files in `src/i18n/translations/`. Company/template names are data, not UI text — they come from the `Translation` objects and `useTranslatedName`.

## Commands

Node 24 in CI; the tooling scripts rely on `node --experimental-transform-types`, so use a current Node locally too.

- `npm install` — install dependencies. There is no nested package to build first.
- `npm run dev` — Vite dev server; the app is at `http://localhost:5173/rmg-templates/` (note the base path). Routes are hash routes: `#/`, `#/new`, `#/import`.
- `npm run lint` — Biome check (format, lint, and assist) over `src/` and `tooling/`, using the same rules as RMG and rmg-palette. `npm run lint:fix` to autofix.
- `npm test` — Vitest + coverage over `src/`, including the data sanity checks. Run this for any `public/resources/` change.
- `npx vitest run src/path/to/file.test.tsx` — a focused test.
- `npm run build` — `tsc` + Vite production build.
- `npm run preview` — serve the production build locally.
- `npm run patch` / `npm run issuebot` — CI tooling (author backfill / issue parser). Do not run them casually: `patch` rewrites every `00config.json`, and `issuebot` expects the issue environment variables and writes template data.
- `npm run render -- <manifest.json> <template.json...>` — render preview PNGs via PRD RMG (needs `npm ci` + `npx playwright install chromium` in `tooling/` first). Writes into `public/resources/previews/`; do not commit previews rendered by hand for existing templates unless asked.

CI order in `code-check.yml` is: install, `npm run patch`, lint, test. Mirror it when validating a change that spans data and app, remembering the patch step needs full git history to derive authors. For UI changes, also open the affected route: browse (select a core and a non-core company), upload (walk the submit modal to the final step and inspect the generated issue body — do not actually open an issue unless asked), or selector (needs a parent harness listening on the bridge channel; at minimum verify it loads, and that Import posts the fetched param).

## Git and release conventions

- Issue branches: `#<issue-number>-<short-kebab-case-description>`. Commit subjects start with `#<issue-number>` and a concise imperative summary. Bot branches (`bot-<issue-number>`), `Patch config files` commits, and release commits (`rmg-templates-<version> release`) are generated by automation — do not imitate them manually.
- Do not bump `version` in `package.json` by hand; `scripts/build.sh` owns versioning and tagging, and on `main` it also commits any author patches before bumping.
- Preview deployment: only when asked, dispatch `.github/workflows/build.yml` on the pushed branch with `auto_deploy=UAT` and `bump_version=patch`. Never select `PRD` for a preview. Report the run link and do not wait for the result. Non-`main` builds get a hashed version and are not tagged; `main` builds bump, tag, and push.
- Production deployment is a maintainer action (`build.yml` with `PRD`, which also triggers the org release job). Do not trigger it unless explicitly asked.
