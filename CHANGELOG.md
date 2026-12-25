# Changelog

> **Note (2026-04-28):** Fly.io references in this document are historical. The Fly.io deployment was removed; deploy target is TBD. (The original Fly configuration backup is no longer kept in the repo.)

All notable changes to this project. Format roughly follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); we don't strictly adhere to SemVer because the product isn't a published library.

## [Unreleased] — 2026-12-25 — Workspace and service upgrades

- Updated Node.js to 26.15.1 LTS, pnpm to 12.30.1 and Rust to 1.101.0 across the workspace, CI and container builds.
- Updated Svelte to 5.63.0, SvelteKit to 3.7.0, Vite+ to 1.12.0 and TypeScript to 7.1.2. Svelte checks use the TypeScript content mapper. ESLint keeps its own TypeScript 6 compiler API.
- Kept the Pages deployment on `@sveltejs/adapter-cloudflare` 8.0.4 because later major versions require Workers.
- Updated API dependencies and refreshed both lockfiles. Compose now defaults to PostgreSQL 19.0, Redis 8.12.2 and Meilisearch 1.60.2. [Check existing volumes before starting Compose](docs/development/LOCAL_DEV.md#upgrading-existing-volumes).

## [Unreleased] — 2026-11-08 — Docker media processor

### Added

- Added an optional Compose overlay and reproducible multi-stage Docker image for the private Imagify media processor. The overlay connects the Rust API to the processor with a required shared token and bounds container resources.

### Validation and limits

- Built the image and verified authenticated health, unauthenticated rejection, and actual PNG-to-WebP conversion inside the running container: 377,747 bytes to 5,834 bytes for one synthetic 512×512 sample. A separate production-dependency stage reduced the local runtime image from 707,806,780 to 400,841,624 bytes. The overlay still requires configured object storage and ClamAV for a complete API upload-to-variant run.

## [Unreleased] — 2026-11-08 — Additional plugin candidates

### Documented

- Extended the first-party plugin inventory with registered site/room analytics, scheduling, search, security/site-health, and video modules, plus product modules that still need classification. The new rows explicitly mark untested end-to-end and portability boundaries.

## [Unreleased] — 2026-11-08 — Popup campaign targeting

### Fixed

- Public popup selection now requires every configured UTM source and campaign to match; missing parameters no longer bypass targeting.
- The mounted consent-gated popup runtime forwards the page's source and campaign values to the API.

### Validation and limits

- Browser request coverage and disposable PostgreSQL router coverage include missing, mismatched, and matching campaign values. Visitor, page-view, and geographic targeting still need a separately defined signal contract.

## [Unreleased] — 2026-11-08 — Form field validation parity

### Fixed

- Treat numeric zero and boolean false as present required answers in both the browser and Rust API; reject blank strings and empty arrays consistently.
- Preserve zero and false field defaults when initializing and resetting standard, embedded, and multi-step form renderers.
- Apply numeric bounds to JSON numbers, reject malformed numeric and email answers, use JavaScript-compatible string lengths, and return validation errors for invalid configured patterns.
- Require an explicit positive async validation receipt in the browser and reject fields marked for unsupported async validation at the API, including direct submissions.

### Validation and limits

- Nine focused frontend tests, the full 145-file frontend unit suite, three Rust validator tests, and the disposable PostgreSQL forms/popups router proof passed. The generic async validation endpoint and optional form analytics/collaboration features remain unimplemented; affected fields now fail closed.

## [Unreleased] — 2026-11-07 — Portable behavior tracker client

### Added

- Extract the browser behavior tracker into `behavior-tracker/`, an independently buildable package with named exports, a browser consent integration guide, and a packed tarball install path.

### Changed

- Keep website behavior imports as compatibility re-exports from the package and remove configuration fields that had no effect in the tracker.

### Validation and limits

- Package build, typecheck, and import test passed. The tarball installed in a separate temporary project; the website typecheck, 10 tracker unit tests, production build, and two Chromium flows against a disposable Rust API passed. The Rust ingest/admin service and migrations remain application-specific and require a portable server adapter before this is a full standalone analytics plugin.

## [Unreleased] — 2026-11-07 — Forms request delivery

### Fixed

- Send every form mutation independently and stop automatic retries after ambiguous write failures. Concurrent creates to the same endpoint now reach the API as distinct requests.
- Scope cached admin reads to the current authentication epoch, honor explicit cache bypass for GET requests, and invalidate list/detail cache entries after every form mutation.
- Replace the compatibility forms API's no-op CRUD methods and incorrect export URL with the real forms service methods.

### Validation and limits

- Added focused tests for concurrent creates, single-attempt failure, and the real admin get route. Server-side idempotency keys for safely retryable writes remain future work.

## [Unreleased] — 2026-11-07 — Click-to-source plugin security

### Fixed

- Replace the development editor endpoint's shell command with argument-based spawning, a per-server request token, POST-only access, loopback-only default, and realpath validation within the project root.
- Safely serialize runtime options and escape source path attributes. Add an explicit preprocessor root option, installation instructions, and security tests.

### Validation and limits

- The package build, TypeScript check, and Vite endpoint tests pass with the installed Svelte 5/Vite 8 stack. Other declared peer combinations and remote development hosts remain untested.

## [Unreleased] — 2026-11-07 — Performance observation lifecycle

### Fixed

- Resume a paused email campaign immediately after its planned time is cleared, instead of reusing the obsolete delivery engine date. Use the PostgreSQL transaction clock for send and resume decisions so small application/database clock differences cannot leave an immediate send scheduled.

### Changed

- Prune first-party performance observations outside the 90-day reporting window in bounded PostgreSQL batches, reusing the existing observation-time index.
- Stop the unused FPS animation-frame loop from starting on every website page.
- Send only the path-level URL and fields the backend stores in Web Vitals observations; strip URL queries and fragments in both the browser payload and edge proxy, and omit unused device metadata.

### Validation and limits

- Extended the disposable PostgreSQL performance integration proof with expiry cleanup and the browser metric test with payload minimization. The isolated behavior analytics PostgreSQL proof and two Chromium flows against its disposable Rust API passed. The guarded full email/CRM/member suite passed with loopback providers and owned Redis (427 seconds); it now checks disposable database and provider URLs at startup. The Imagify tarball was installed and converted an image in a separate temporary project. Production ingestion load, abuse controls, and deployment remain to be measured.

## [Unreleased] — 2026-11-07 — Marketing plugin runtime audit

### Fixed

- Mount the existing consent banner, preferences modal, and settings control on marketing routes. Gate public popup lookup on marketing consent and exclude sensitive account/checkout routes.
- Stop consent-banner A/B testing from persisting identifiers or decision records before analytics consent; clear those records when analytics consent is withdrawn.
- Keep consent banner text at full opacity during entry and exit motion, and correct solid accept-button colors across the template registry to meet WCAG AA text contrast.
- Connect the popup runtime to published campaigns, accessible dismissal, frequency limits, embedded forms, and impression/conversion calls.
- Align forms and popup admin clients with the Rust admin routes and response shapes, including form submission management; fetch popup detail for direct editor navigation and duplicate from the backend.
- Remove form analytics buffering to a nonexistent endpoint and the legacy popup event buffer that could double-count impressions and conversions. Defer legacy popup tracking setup until an explicit consented public lookup.
- Make popup tracking and popup form writes transactional, return errors when writes fail, and stop treating a failed popup lookup as an empty successful response.
- Store only public page paths, bounded opaque session IDs, and known device labels in popup analytics; discard arbitrary event metadata and URL query strings.
- Remove legacy localStorage copies of queued form submissions.

### Validation and limits

- Added a disposable PostgreSQL router integration test, browser consent/popup tests, frontend contract tests, and a contrast regression test for solid template buttons. The [inventory and extraction plan](docs/plugins/INVENTORY_AND_PLAN.md) records the remaining optional feature and packaging work. The SEO gate passes 111/114 checks; the three failures require the unavailable local content/SEO API.
- These systems remain embedded in the application. Production deployment and installation into another app have not been verified.

## [Unreleased] — 2026-11-07 — Behavior analytics audit and repair

### Added

- Serve authenticated session event timelines and click/scroll heatmap aggregates from the existing `behavior_events` table. Replace the admin screens' missing endpoints and placeholder visuals with these measured results.
- Normalize click coordinates to viewport percentages so activity from different screen sizes can be aggregated. Retain older absolute-coordinate rows for their other metrics without plotting them as normalized clicks.
- Enforce 90-day behavior-event retention with a bounded background cleanup worker and supporting database index.

### Changed

- Remove the dormant consent-bypassing auto-initializer. Scrub URL queries, fragments, metadata, user IDs, CSS IDs and classes before browser buffering or retry storage; use short-lived random identifiers and exclude protected pages and sensitive controls.
- Honor analytics consent, DNT and GPC; prevent delayed tracker initialization after consent withdrawal; record SvelteKit navigation and flush when the page becomes hidden.
- Describe the admin timeline as session activity. It contains event types and paths, not DOM replay, captured form values, or video.
- Redirect the broken public `/behavior` page to the authenticated admin dashboard and remove its unused client/store, which called nonexistent `/admin/behavior/*` endpoints.

### Validation and limits

- Tracker privacy/delivery tests, Rust compilation, Svelte checks, an isolated PostgreSQL integration scenario, and a real Chromium website-to-API smoke test cover the implementation. See [the behavior audit](docs/audits/behavior-2026-11-07.md) for exact results and environment limits. The SEO gate passes 111/114; three existing API-dependent checks fail while their content source is unavailable.
- The system is first-party event analytics. It does not claim feature or performance parity with Hotjar, Microsoft, Google, or OpenAI; that would require measured production load, security review, and privacy/legal review.

## [Unreleased] — 2026-11-07 — Portable image optimization and website delivery

### Added

- Add the independent `@revolution/imagify` package with a typed Node API, file and directory CLI, downloads-folder watcher, bounded WebP encoding, tests, benchmark, and installable tarball build.
- Queue the default image optimization job automatically for direct uploads, confirmed presigned uploads, and replacements when the media processor is configured.
- Add an opaque public image selector and website proxy. New blog featured-image uploads use the selector; blog images request responsive widths and select a supported smaller WebP or AVIF variant when available.

### Changed

- Use the portable encoder in the existing media processor WebP endpoint. Skip stored derivatives that are no smaller than the source while keeping the original for revisions, recovery, and later re-encoding.

### Validation and limits

- The package's six tests, processor HTTP tests, media selector unit test, frontend route/client regressions, repository unit suite, type checks, and production builds pass. The SEO browser suite passes 111/114 checks; three existing data-dependent checks fail while the API is unavailable in this environment.
- Existing blog image URLs are not rewritten by this change. Live CDN and database integration require a running production-like stack; performance and vendor-parity claims are not asserted.

## [Unreleased] — 2026-11-06 — Standard legal and support layout

### Changed

- Standardize Privacy, Terms, Refund, Risk Disclaimer, Cookie Policy and Contact with one marketing document component: shared reading width, responsive heading scale, Inter typography, prose spacing, accessible links and current-page navigation.
- Replace Privacy/Terms implementation placeholders with an explicit pending-publication status and support link. Preserve existing page-update dates and published Refund/Disclaimer body wording; align placeholder SEO descriptions with their actual status.
- Bring cookie controls, cards and tables into the same marketing token system while retaining language selection and consent receipt actions.

### Fixed

- Mount the existing consent preferences dialog on Cookie Policy so Cookie Settings opens a working dialog. Contain keyboard focus, restore the opener and previous scroll state, and honor live reduced-motion preferences. Refresh the cookie declaration after consent changes and clean up the listener on unmount.

### Validation

- Twelve new legal/support browser checks pass, including typography consistency, navigation/history, enlarged text, modal accessibility/focus, language switching and receipt download. Before/after measurements and captures are retained in [the audit](docs/audits/2026-11-06-legal-support/REPORT.md).
- Privacy and Terms remain pending approved final policy content; this change does not create legal policies or claim compliance certification.

## [Unreleased] — 2026-11-05 — Public marketing audit and repairs

### Fixed

- Render each indicator detail from its actual catalog entry; remove unrelated product downloads and unsupported zero-price metadata. Replace the foreign placeholder tutorial list with the approved public-video catalog.
- Fetch public blog posts through the runtime backend without visitor credentials. Distinguish an outage from an empty library, validate responses, bound requests, and keep pagination/history synchronized through route loads.
- Repair narrow and enlarged-text clipping across marketing headings, course grids/instructor cards, room heroes, mentorship and mission sections. Keep the calculator chart tabs scrollable and keyboard accessible; improve measured text/CTA contrast while preserving brand decoration.
- Honor reduced motion across CSS, canvas, Svelte transitions and scoped GSAP contexts; cancel async setup and clean up route animations/timers. Keep Home headings readable in SSR and provide an automatic-slide Pause toggle.
- Correct nested landmarks, duplicated breadcrumbs, the stock-region filter label, scanner-list roles and decorative chart focus. Contain About decoration and keep its illustrative ticker below navigation; repair the Swings billing selector and announce its selected state.
- Use the confirmed support email for both support and sales and shared support defaults. Direct anonymous class visitors to sign in for protected downloads; parse the member API's nested downloads correctly. Permit only the existing class media origins, show recording failure/retry, and remove mismatched VideoObject URLs/dates. Replace failing remote noise textures with the existing local asset.
- Allow the exact font preload and Cloudflare collection hosts required by configured integrations.

### Validation and operations

- Retain [the 56-route audit](docs/audits/2026-11-05-all-marketing/REPORT.md), reproducible browser scripts, failing baseline regressions, selected before/after captures and a trace. Remove redundant generated captures and duplicate animation/content code; preserve components still used by dashboards.
- Validate empty, published and unavailable states using an owned loopback-only Rust API and disposable PostgreSQL fixture. The configured class-recording host still denies some existing files with HTTP 403; the page reports this explicitly. Replacement authorized media is an external content requirement.
- Final command results and Git delivery are recorded in the audit report; test thresholds and security/entitlement gates are unchanged.

## [Unreleased] — 2026-11-03 — Admin console-error audit: layout, scroll, shortcuts, baseline DB

Evidence-driven pass over the admin dashboard. Method: every admin route (164 pages; the 38 dynamic ones with placeholder id `1`) was loaded in a clean, extension-free headless Chromium while recording console errors/warnings, uncaught page errors and every HTTP >= 400 response; failures were then traced to a file or endpoint. `/admin` itself is clean (0 console errors, 0 failed requests). The `Unchecked runtime.lastError ... message channel closed` messages seen in a normal browser are Chrome-extension noise (page-level `admin:1`, no app frame).

### Fixed

- **Admin page would not scroll with the pointer over content.** `.admin-content` had `overscroll-behavior: contain` while the _document_ is what scrolls (the shell is `min-height`), so wheel/touch had nowhere to chain. Reproduced at 1440x800 (`/admin`: 1706px tall, wheel left `scrollY` at 0); fixed by removing the property (`lib/styles/admin.css`).
- **Keyboard-shortcuts dialog crashed the page (`each_key_duplicate`).** The list was keyed by `description`; `search` and `search-alt` are both "Open Command Palette". Keyed by the unique `id` now (`KeyboardShortcutsHelp.svelte`).
- **Mobile dashboard layout (375px):** the "Connect Service" button was pushed off the card and clipped by `overflow-x: clip`; panel headers collapsed to one-word-per-line. The not-connected banner and `.panel-header` now wrap, the text has a sensible flex basis, and `View Site` is `nowrap` and collapses to an icon (aria-label kept) under 768px; the header title is the one item allowed to shrink (ellipsis). Verified 320/375/480/768/1024/1440 with real element-vs-card geometry, not an overflow check that ignores clipping.
- **Admin toolbar:** the Quick Access / User dropdown panels read `var(--surface)` / `var(--border)`, which no stylesheet defines, so they rendered fully transparent. Defined (92% opaque slate + blur). "View Site" is only shown inside `/admin`.
- **Console warnings:** `/admin/popups` GSAP "target not found" (animation now waits for the cards and skips when none), `/admin/seo/analytics` `binding_property_non_reactive` (`dateRange` is `$state`).
- **`GET /api/admin/cms-v2/settings` returned 500** (admin Settings page failed to load): the `cms_site_settings` singleton row was missing on baseline-bootstrapped databases. Migration `073_seed_baseline_required_defaults.sql` (forward-only, idempotent) restores it, plus the default CRM pipeline/stages the deals board needs.
- **Fabricated data removed (honest-data rule):** `/admin/seo/image-seo` and `/admin/seo/video-sitemap` rendered invented images/videos/view counts and requested files that don't exist (404s). They now show their existing empty state until a real source is wired.

### Tooling / docs

- `api/scripts/rebaseline-local-db.sh`: rebuilds a drifted LOCAL dev database from the documented baseline (`schema.sql` + `sqlx-seed.sql`), copies rows across, and **renames - never drops - the old database**. Root cause it addresses: a dev DB loaded from an older snapshot had only 11 ledger rows and drifted from `schema.sql`; the app's migrator hit "relation already exists" at migration 014 and logged "Continuing without migrations", silently skipping 015-072 (this produced several 500s/404s). On the repaired DB the migrator reports success and the live schema is identical to `schema.sql` (diff: only the `_sqlx_migrations` ledger table).

### Known gaps (verified, NOT implemented - need product decisions)

The crawl found ~28 admin pages calling endpoints the Rust API never registered (no routes and no tables), confirmed by calling the API directly with an admin token: Boards module (`/api/admin/boards*`, no `board*` tables), CRM logs/manager-roles/exports/imports/double-opt-in/abandoned-carts, `crm/templates/categories` and `crm/webhooks/events` (405), email campaigns/subscribers under `/api/admin/email/*` (orphan client - see header of `lib/api/campaigns.ts`), past-members dashboard, SEO rankings/backlinks/404-errors/schema/GSC/sitemap stats/settings, `invoice-settings`, `organization/locations|onboarding-plans|training-modules`, `analytics/attribution/channels`, and `/api/admin/cms/datasources` (backend mounts it at `/api/cms/datasources`). Each is a product-sized backend feature; the repo's own audit already records them as "build backend or remove page". Also: other migration-seeded default rows (rooms, locales, presets, workflow definitions, ...) are absent on baseline-bootstrapped databases by design (see 073's note on resurrecting deleted rows).

## [Unreleased] — 2026-11-02 — Backend audit hardening (api/)

Full audit of `api/` (clippy, deny, machete, 845-test suite against Postgres + Redis) and fixes for what it found. Behaviour changes are in the second commit; the first is a mechanical edition-2024 migration.

### Security

- **Password hashing off the async workers.** `hash_password_async` / `verify_password_async` run Argon2id/bcrypt via `spawn_blocking`, capped at the core count by a semaphore. Without the cap, Tokio's 512-thread blocking pool would allow ~32 GiB of concurrent 64 MiB Argon2 allocations under a login flood. All 12 call sites migrated.
- **500 bodies are never sent to clients.** `middleware::scrub_internal_errors` (on `/api`) replaces every 500 body with `{"error":"Internal server error"}` and logs the original server-side. ~600 handlers built their 500 body from raw sqlx/upstream errors (`e.to_string()`).
- **Outbound HTTP always has timeouts.** New `utils::http` (`OUTBOUND_HTTP`, `UPLOAD_HTTP`, `LLM_HTTP`, `WEBHOOK_HTTP`, `build_client`) sets both `timeout` and `connect_timeout`; 7 bare `reqwest::Client::new()` sites and 4 silent fall-backs to an untimed client are gone. Form webhooks no longer follow redirects (SSRF-validation bypass).
- **Idle request-body timeout** (`RequestBodyTimeoutLayer`, 30 s): stalled clients are cut off; large uploads that keep sending are unaffected.
- **`X-XSS-Protection: 0`** (was `1; mode=block`), per the OWASP HTTP Headers Cheat Sheet.
- **Revocation failures are loud.** `RedisService::revoke_user_access` replaces 8 copies of three discarded Redis calls (token-version bump, session invalidation, user-cache drop) and logs each failure at ERROR.

### Reliability

- 92 `fetch_all(..).await.unwrap_or_default()` sites no longer turn a DB outage into an empty 200; they return a generic 500 via `utils::errors::db_error` (sitemaps return 503 + `Retry-After`). `init_db`, Stripe coupon rollbacks and a few other discarded results are now logged or returned.

### Performance

- `GET /subscriptions/plans` and `/plans/{slug}` are read-through cached in Redis/L1 (60 s TTL). Admin plan create/update/delete and Stripe price changes invalidate the cache; checkout never reads it. 404s are not cached.

### Tooling

- Rust edition 2024 (stable since 1.85; toolchain pinned at 1.99.1), 91 nested `if let` collapsed to let-chains.
- Tests: user ids are clock-seeded and each explosive-swings test uses its own room (removes parallel/order-dependent failures); the test harness defaults to Redis db 9 instead of the dev Redis. New: `plans_cache_test`, `internal_errors_test`, async password tests.
- Fresh-database test setup still needs `migrations/schema.sql` + `sqlx-seed.sql` (see `migrations/README.md`, audit G0.3).

## [Unreleased] — 2026-11-01 19:12 EST — Dedicated Isolated Admin CSS Architecture (`admin.css`) & Layout Decoupling

Forensic audit and architectural consolidation of backend admin styles into a single dedicated, conflict-free stylesheet (`frontend/src/lib/styles/admin.css`), eliminating cross-surface cascade bleed, specificity wars, and layout style pollution between admin, dashboard, and marketing surfaces.

### Forensic Evidence & Problem Statement

- **Multi-File Fragmentation:** Admin styles previously spanned 5 uncoordinated locations:
  1. `frontend/src/lib/styles/main.css` (orchestrator importing tokens and base styles)
  2. `frontend/src/lib/styles/base/admin-page-layout.css` (489 lines of page wrapper and button classes)
  3. `frontend/src/lib/styles/admin-responsive.css` (583 lines of mobile/tablet overrides)
  4. `frontend/src/lib/styles/tokens/admin-surfaces.css` (134 lines of `--admin-*` tokens)
  5. `frontend/src/routes/admin/+layout.svelte` (528 lines of inline `<style>` rules)
- **Cascade Bleed into Dashboard (`/dashboard`):** `frontend/src/routes/dashboard/+layout.svelte` imports `main.css`, which imported `base/index.css`, which in turn imported `admin-page-layout.css`. As a result, every dashboard route inherited admin button (`.btn-primary`, `.btn-secondary`), `.page-header`, `.stats-grid`, and `.stat-card` styles, forcing the dashboard stylesheet to use defensive `!important` flags.
- **Unscoped Global Selectors in SPA Navigation:** In `admin-responsive.css`, generic class selectors (`.glass-panel`, `.modal-content`, `.btn`, `.header-btn`, `.form-grid`, `.stat-card`) lacked `.admin-layout` scoping. In SvelteKit's client-side SPA navigation, stylesheets loaded in `/admin` persist in `<head>`, polluting public and member pages after navigation.
- **Bloated Layout Shell:** `admin/+layout.svelte` contained 528 lines of layout CSS that could not be shared with modular admin subcomponents or overlays without `:global()` workarounds.

### Implementation & Architecture

- **Dedicated Master Stylesheet (`frontend/src/lib/styles/admin.css`):**
  - Created a single, authoritative 600+ line stylesheet encapsulating all backend admin styles.
  - Fully scoped under `:where(.admin-layout, .admin-page, .admin-page-container)` to guarantee **zero cascade bleed** into marketing or student dashboard surfaces.
  - Consolidates:
    - **Tokens & Surfaces:** Surface palette, `--admin-*` tokens, header, sidebar, borders, and text hierarchies.
    - **Scoped Reset & Box Model:** Element resets isolated strictly to `.admin-layout` descendants.
    - **Layout Shell:** Header, sidebar spacing, command palette search trigger, utility cluster, notification badges, and view site navigation.
    - **Standard Page System:** `.admin-page-container`, `.page-header`, `.page-title`, `.page-subtitle`, `.actions-row`.
    - **Surfaces, Panels & Cards:** Glass panels, metric cards, stat grids, and admin panels.
    - **Tables & Data Grids:** Responsive overflow wrappers, collapsed border styling, and hover states.
    - **Form Controls:** Search boxes, filter bars, selects, and text inputs with dedicated admin focus rings.
    - **Button Matrix:** `.admin-btn`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger` scoped to admin.
    - **Tab Panels:** Layout shift prevention utilities (`.admin-tab-container`, `.admin-tab-panel`).
    - **Unified Responsive Breakpoints:** XS (<480px), SM (<640px), MD (<768px), LG (<1024px), XL (1024-1279px, 1280px+), WCAG 2.2 Level AA touch targets (44px), reduced-motion, and print styles.
- **Decoupled `base/index.css` & `main.css`:**
  - Removed `@import './admin-page-layout.css';` from `frontend/src/lib/styles/base/index.css`. Dashboard routes importing `main.css` now receive clean shared tokens without admin layout overrides.
  - Converted `admin-responsive.css` and `base/admin-page-layout.css` into deprecation forwarding stubs pointing to `admin.css` to maintain 100% backward compatibility.
- **Lean Admin Layout (`frontend/src/routes/admin/+layout.svelte`):**
  - Replaced multiple imports (`main.css`, `admin-responsive.css`) with single import `import '#lib/styles/admin.css';`.
  - Removed 528 lines of redundant `<style>` code, reducing component length from 851 to 321 lines.
- **Accessibility & Form Attributes Sweep:**
  - Added explicit `id` and `name` attributes to all form controls, selects, file uploaders, and modal inputs across `src/lib/components/blog/`, `src/lib/components/admin/`, and `src/routes/admin/`, eliminating Chrome DevTools autofill warnings.

### Quality Verification

- `svelte-check`: **0 errors, 0 warnings** across all 1,151+ files.
- `svelte-autofixer`: **0 issues** on all modified components.
- `pnpm build`: **0 prerender errors**, successful Cloudflare Pages adapter compilation.
- Live API (`revolution-api` on 8080): **200 OK** across health, courses, abandoned carts, and active popups.
- WebSockets: All 6 real-time channels verified with **101 Switching Protocols**.

## [Unreleased] — 2026-10-28 — Node 26.13.0 LTS ("Lithium"), SvelteKit 3.1.0, pnpm 12.16.1, Rust 1.99.1, and full dependency/service top-up

Every package, runtime, toolchain and service pin in the repository moved to its
latest release as of **2026-10-28**, except **Node.js**, which is pinned to the
latest **Active LTS (`26.13.0`)**, and **TypeScript**, which stays on **`6.0.3`**
(the version compatible with SvelteKit 3.1). Every bump and hold is backed by
registry metadata, release notes and passing quality gates.

### Runtime + toolchain

| What                                   | From    | To               | Where                                                                                                                                                                       |
| -------------------------------------- | ------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js (latest Active LTS, "Lithium") | 24.21.0 | **26.13.0**      | `.nvmrc`, `.node-version`, `frontend/.node-version`, `engines.node` (root + frontend `>=26.13.0`), `NODE_VERSION` in both workflows                                         |
| pnpm                                   | 12.10.1 | **12.16.1**      | `packageManager` (root + frontend, sha512 `091d1dee…56d1` verified three ways: registry integrity, base64→hex, and downloaded tarball sha512), `engines.pnpm` (`>=12.16.1`) |
| Rust                                   | 1.99.0  | **1.99.1**       | `rust-toolchain.toml`, CI `RUST_VERSION`, `api/Dockerfile` (`rust:1.99.1-trixie`)                                                                                           |
| TypeScript                             | 6.0.3   | **6.0.3** (held) | see "Held, with evidence"                                                                                                                                                   |

- **Node 26.13.0 became Active LTS on 2026-10-28** per `nodejs/Release`
  `schedule.json` and `nodejs.org/dist/index.json` (`"version":"v26.13.0"`,
  `"date":"2026-10-28"`, `"lts":"Lithium"`; Node 24 "Krypton" entered
  maintenance on 2026-10-20). `@types/node` moved in lockstep (`24.19.2` →
  **`26.6.6`**) in `frontend` and `svelte-click-to-source`.
- **Node 26 unbundled Corepack** (verified in the `v26.13.0` distribution:
  `bin/` contains only `node`, `npm`, `npx`). Both GitHub Actions workflows
  (`ci.yml` and `deploy-cloudflare.yml`) now run `npm install -g corepack@0.36.0`
  before `corepack enable`, and `docs/development/LOCAL_DEV.md` documents the
  same requirement. Resolves BACKLOG.md item B.
- **Standardized remaining scripts on `pnpm`:** replaced the last `npm run`
  invocations in `frontend/package.json` (`test:ci`, `deploy:cloudflare`,
  `deploy:preview`) and `svelte-click-to-source/package.json`
  (`prepublishOnly`) with `pnpm run`.

### Frontend + workspace npm dependencies (all to `latest` as of 2026-10-28)

- **Svelte / SvelteKit:** `@sveltejs/kit` `3.0.1` → **`3.1.0`**,
  `@sveltejs/adapter-cloudflare` `8.0.0` → **`8.0.1`**, `svelte` `5.57.2` →
  **`5.57.3`** (frontend + `svelte-click-to-source`), `svelte-check` `4.7.6` →
  **`4.7.7`**.
  - `svelte-check` 4.7.7 removed the legacy generic type argument on
    `$props<T>()`. The single file in the repo still using it
    (`frontend/src/routes/dashboard/weekly-watchlist/archive/+page.svelte`) was
    migrated to variable type annotation (`let { data }: { data: … } = $props();`)
    and verified clean with `svelte-autofixer`.
- **Majors:**
  - **`@anthropic-ai/sdk` `0.133.0` → `1.3.0`** (v1.0.0 targets API version
    `2026-10-21`, switches default auth header to `Authorization: Bearer`, drops
    legacy `completions` and `temperature`/`top_k`/`top_p` on messages, and
    relicenses to `Apache-2.0`; `routes/api/cms/ai/generate/+server.ts` needed
    no code changes).
  - **`tsup` `8.5.1` → `9.0.0`** in `svelte-click-to-source` (rebuilt `dist/`
    cleanly).
- **Minors & patches:** `@axe-core/playwright` `4.14.0`, `@paypal/paypal-js`
  `11.3.0`, `@playwright/test` + `playwright` `1.64.1`,
  `@square/web-payments-sdk-types` `1.87.2`, `@stripe/stripe-js` `10.2.0`,
  `@tabler/icons-svelte-runes` `3.50.0`, `@threlte/extras` `9.22.4`,
  `@types/node` `26.6.6`, `typescript-eslint` + `@typescript-eslint/*` `8.72.1`,
  `vitest` + `@vitest/browser-playwright` + `@vitest/coverage-v8` `5.0.5`,
  `bits-ui` `2.20.2`, `eslint` `10.13.0`, `jsdom` `30.1.3`, `magic-string`
  `1.4.5`, `prettier` `3.9.10`, `vite` `8.3.5`, `vite-plugin-devtools-json`
  `1.1.2`, `wrangler` `4.155.0`.
- **Lockfile & workspace hygiene:** `pnpm-lock.yaml` was re-resolved from
  scratch under `pnpm@12.16.1` (709 entries). `pnpm peers check` reports 0
  issues (`runed>@sveltejs/kit: ^3.0.0` remains because `bits-ui@2.20.2`
  depends on `runed: ^0.35.1`). `minimumReleaseAgeExclude` in
  `pnpm-workspace.yaml` was updated to the four packages published within 24h of
  2026-10-28 (`@threlte/extras@9.22.4`, `@types/node@26.6.6`,
  `miniflare@5.20261023.2-beta`, `wrangler@4.155.0`) and the stale 2026-10-09
  entries were pruned.

### Rust + services

- **`api/Cargo.toml` & `api/Cargo.lock`:** `ammonia` `4.2.4`, `aws-config`
  `1.13.0`, `aws-sdk-s3` `1.156.0`, `html-escape` `0.3.0`, `redis` `1.8.0`,
  `serde_json` `1.0.154`, `sha2` `0.11.1`, `tokio` `1.54.1`,
  `utoipa-swagger-ui` `10.0.2`, `uuid` `1.29.0`, plus a full `cargo update`
  across 92 transitive crates.
- **Containers & services:** `docker-compose.yml` updated `redis`
  `8.10.2-alpine` → **`8.10.3-alpine`** and `getmeili/meilisearch` `v1.54.3` →
  **`v1.56.0`** (`postgres:18.6-alpine` remains the latest stable 18.x).
  `api/scripts/seed-local-admin.sh` updated `python:3.14.8-alpine` →
  **`python:3.15.2-alpine`** (official Python 3.15 Alpine image is now
  published).

### Held, with evidence

- **TypeScript stays `6.0.3`** (npm `latest` is `7.0.2`; only two 6.x versions
  exist on npm: `6.0.2` and `6.0.3`): `@sveltejs/kit@3.1.0` peers
  `typescript: "^6.0.0"`, `svelte-check@4.7.7` peers `"^5.0.0 || ^6.0.0"`, and
  `typescript-eslint@8.72.1` peers `">=4.8.4 <6.1.0"`.
- **Rust edition stays 2021** (BACKLOG.md item F).
- **Prereleases / upstream constraints held:** `embla-carousel*` (`9.0.0-rc12`),
  `tus-js-client` (`5.0.0-alpha.2`), `base32` (`1.0.0-rc.1`), `axum-test`
  (`22.0.0-rc.1`), `postgres` (`19beta3`), `matchit` `0.8.4` (pinned `=0.8.4` by
  `axum 0.8.9`), and `crypto-common` `0.1.6` (pinned by `cipher 0.4.4`).

### Gates (verified on Node `26.13.0` LTS, `pnpm` `12.16.1`, Rust `1.99.1`)

| Gate                                                                                                        | Result                                                                     |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `pnpm install --frozen-lockfile` + `git diff --exit-code -- pnpm-lock.yaml`                                 | ✅ clean (0 lockfile drift)                                                |
| `pnpm peers check`                                                                                          | ✅ 0 peer dependency issues                                                |
| `pnpm check` (`svelte-check` 4.7.7)                                                                         | ✅ 0 errors / 0 warnings                                                   |
| `pnpm check:strict`, `pnpm check:a11y`                                                                      | ✅ 0 / 0, 0 / 0                                                            |
| `pnpm lint` (`eslint` 10.13.0)                                                                              | ✅ 0 errors / 0 warnings                                                   |
| `pnpm format:check` (`prettier` 3.9.10)                                                                     | ✅ clean                                                                   |
| `pnpm test:unit` (`vitest` 5.0.5)                                                                           | ✅ 63/63 files, 2,778 passed, 32 skipped                                   |
| `pnpm build` (`vite` 8.3.5 + prerender + service worker + `@sveltejs/adapter-cloudflare` 8.0.1)             | ✅ clean                                                                   |
| `cd frontend && node scripts/seo-audit.ts`                                                                  | ✅ 76/76 prerendered pages passed, 0 errors, 0 warnings                    |
| `cargo fmt --all --check` / `clippy --locked --all-targets -- -D warnings` / `check --locked --all-targets` | ✅ clean                                                                   |
| `cargo deny check`                                                                                          | ✅ advisories / bans / licenses / sources ok                               |
| `cargo machete`                                                                                             | ✅ 0 unused dependencies                                                   |
| `cargo test --locked --test router_smoke_test --test utils_test --test stripe_test`                         | ✅ 51/51 passed (`router_smoke_test` 1, `stripe_test` 19, `utils_test` 31) |

### SEO Architecture, Google Search Central (Oct 28, 2026) Alignment, & Hero Restoration

- **Best-in-Class Svelte SEO Stack (`src/lib/seo/`):**
  - Installed and integrated `svelte-meta-tags@5.0.3` and `schema-dts@2.1.0` alongside `super-sitemap@2.0.6` in `frontend/package.json` and `frontend/src/lib/seo/index.ts`.
  - Migrated `frontend/src/lib/seo/page-seo-context.svelte.ts` from untyped `getContext`/`setContext` to Svelte 5.57's type-safe `createContext()`.
  - Added `JsonLdVideoObject` and `buildVideoObject()` (with `creator` property support per Google Search Central's September 2026 Video structured data update) in `src/lib/seo/types.ts`, `src/lib/seo/schemas.ts`, and `src/lib/seo/video-schema.ts`, with unit test coverage in `src/lib/seo/__tests__/schemas.test.ts`.
  - Updated `src/routes/+layout.server.ts` and `src/routes/+layout.svelte` so `isSearchPage` matches query parameters (`url.pathname + url.search`, guarded by `building` from `$app/env` during prerendering), `seoContext` updates reactively on client-side navigation via `$derived.by(...)`, and the duplicate `<meta name="theme-color" content="#FFFFFF" />` tag is removed.
  - Fixed `src/hooks.server.ts` `maintenanceHandler` so build-time prerendering (`building` / `sveltekit-prerender`) always bypasses maintenance mode instead of redirecting prerendered static pages to `/maintenance` when the backend API is offline.
- **33 Marketing, Guide, & Utility Routes Unified onto `page.data.seo`:**
  - Eliminated all duplicate page-level `<svelte:head>` SEO blocks across 33 routes (`analytics`, `behavior`, `career`, `chatroom-rules`, `compare`, `cookie-policy`, `courses`, `crm`, `disclaimer`, `faq`, `free-trading-room-archive`, `guides/exit-strategies`, `guides/position-sizing`, `guides/risk-management`, `guides/swing-entry`, `indicators`, `learning-center`, `my/indicators/history`, `my-story`, `our-services`, `preferred-partners`, `privacy-policy`, `refund-policy`, `resources/etf-stocks-list`, `resources/Long-Indexes-For-Each-Basket`, `resources/market-indexes`, `resources/stock-indexes-list`, `scanner`, `swing-trading-room-archive`, `terms-of-service`, `tools/options-calculator`, `tutorials`, `video-library`, plus auth/utility routes).
  - Removed 4 competitor brand leaks (`"Simpler Trading"`) and 6 hyphenated domain leaks (`revolution-trading-pros.com`).
  - Removed conflicting `export const trailingSlash = 'always';` from `alerts/explosive-swings/+page.ts`, `alerts/spx-profit-pulse/+page.ts`, and `store/scanners/+page.ts`.
  - Enabled public indexing on `mentorship/+page.ts` and enabled `ssr = true; prerender = true;` on `cookie-policy/+page.ts`.
  - Fixed duplicate `<h1>` headings in `app.html` (`<noscript>`), `TradingRoomHeader.svelte` / `guides/*/+page.svelte`, `blog/[slug]/+page.svelte`, and `checkout/thank-you/+page.svelte`.
  - Updated `sitemap.xml/+server.ts`, `robots.txt/+server.ts` (including AI crawler rules for `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `Applebot-Extended`), and `scripts/seo-audit.ts` (`76/76` prerendered pages pass with `0 errors / 0 warnings`).
- **Homepage Hero Multi-Angle GSAP Animations Restored (`Hero.svelte`):**
  - Traced the 4-slide multi-directional GSAP hero animations (`EPIC REVEAL`, `METEOR DROP`, `CINEMATIC ZOOM`, `MATRIX SLIDE`) to commits `f0f6dfdc4` (`2025-11-29`) and `b85212de6` (`2025-11-30`).
  - Fixed the two regressions in `frontend/src/lib/components/sections/Hero.svelte`: removed conflicting infinite CSS `@keyframes primaryFloat` / `secondaryFloat` `transform` animations on `.cta--primary` and `.cta--secondary` that overrode GSAP's directional entrance transforms (`x: -100` / `x: 100`), and fixed `showSlide(index)` passing `previousSlide` (`-1`) instead of `currentSlide` to `animateSlideOut()`.

## [Unreleased] — 2026-10-11 — Options calculator: ported, navbar entry, idiomatic Svelte 5 / SvelteKit 3

### Ported from the `options-calculator` branch (calculator only)

Only the calculator work from `06d439d13` and its audit fix `68b02e68b` (PR #560,
never merged) was brought over, adapted to SvelteKit 3. Nothing else from that
branch came with it.

- **`/tools/options-calculator`** gets a hero section (server-rendered CSS
  entrance, WebGL background on desktop, 2D particles on small or touch screens
  and under reduced motion, none under Save-Data), a 2D/3D Greeks toggle with a
  lazily loaded three.js orbit, sparklines on the Greek cards, a sliding tab
  indicator, a scroll-progress bar, and Monte Carlo in a module Web Worker.
- **Fixed while porting** (broken on the branch): the worker never ran, because
  `postMessage` threw `DataCloneError` on the `$state` proxy and every run fell
  back to the main thread. Requests are now `$state.snapshot()`ed. Also fixed:
  the progress bar broke the layout grid, the hero cleanup killed every
  ScrollTrigger on the page, and the hero title overflowed on phones.
- **Navbar:** "Options Calculator" is the first entry of the Resources dropdown,
  on desktop and mobile, with `aria-current="page"` on the calculator.

### Every calculator file moved to the patterns the official docs prescribe

Covers `lib/options-calculator/` and `routes/tools/options-calculator/`. Each
pattern was checked against the Svelte MCP docs, and `svelte-autofixer` is clean
on every component.

- **State:**
  - `CalculatorState` and `MarketDataService` are classes with
    `$state` / `$derived` / `$state.raw` fields.
  - The tree gets them from a typed `createContext` (`state/context.ts`), so the
    `calc` prop is no longer drilled through about 30 components.
  - Optimistic values (selected expiration) are writable `$derived`s.
- **DOM work:**
  - Runs in `{@attach}` attachments.
  - Listeners use `<svelte:window>` or `on()` from `svelte/events`.
  - Sizes come from dimension bindings; reduced motion from `prefersReducedMotion`.
- **Templates:**
  - Declaration tags replace `{@const}`.
  - Classes use clsx arrays.
  - `$props.id()` provides ARIA ids.
- **Failure isolation:** `<svelte:boundary>` wraps each chart and the 3D Greeks
  view, so a failing chart shows an inline error with "Try again" instead of
  taking down the page.
- **GSAP** remains only where Svelte has no equivalent. It always uses `fromTo`
  with explicit end values. A `from` tween re-initialized by a ScrollTrigger
  refresh left cards stuck at opacity 0 in 5 of 7 loads in Chromium.
- **Server routes:** `+server.ts` handlers use bare `error()` and `Response.json`.
- **Engine:** mispricing detection was extracted to `engine/mispricing.ts`.
  New unit tests cover the engine and `CalculatorState`.

### Review fixes

These came from an adversarial review of the migration.

- **Behaviour:**
  - Enter in a slider's value editor no longer reopens it.
  - LIVE badges no longer cover the sliders' "+" buttons.
  - Custom scenarios accept fractional values (`step="any"`).
  - A deactivated scenario keeps its theme border.
  - The Monte Carlo chart is back to 300px, so the page no longer jumps on the
    first run.
  - Second-order Greek sparklines keep their history while the section is
    collapsed: the section stays mounted and is `inert` when closed.
  - Re-selecting the current ticker keeps its loaded chain.
  - Live mode no longer takes the dividend yield from the mock table.
- **Accessibility:**
  - The payoff chart is a keyboard `role="slider"` (arrows, Home/End, Escape)
    with a P&L `aria-valuetext`.
  - The heatmap has a screen-reader summary.
  - Every `aria-modal` dialog traps Tab (`utils/focus-trap.ts`).
  - The export dialogs are named by their visible title through
    `aria-labelledby`.
  - Toggles have stable names and `aria-pressed`.
  - Combobox `aria-expanded` and `aria-activedescendant` follow the rendered
    listbox.
  - The "significant" badge has text for screen readers.
  - Every decorative icon is `aria-hidden`.
  - `motion-reduce` opt-outs were added to the 48 remaining transitions.

### Verification

- **Gates:** `pnpm check` 0 errors / 0 warnings, eslint clean on the calculator,
  vitest 19/19, production build OK.
- **Real Chromium:** 36/36 checks against the production build under
  `wrangler pages dev`. Covered: SSR heading structure, hero on desktop, mobile
  and reduced motion, cards visible, tab ARIA, payoff keyboard, worker, slider
  Enter, 3D orbit pixels, sparkline history, scenario border, LIVE-badge hit
  testing, navbar on desktop and mobile, and no console errors or warnings.
- **Deferred findings:** recorded in BACKLOG.md under "2026-10-11
  options-calculator follow-ups".

## [Unreleased] — 2026-10-10 — P0 fix: server-rendered routes on Cloudflare, one sanitizer for server and browser

Closes the BACKLOG P0 recorded on 2026-10-09. Under `wrangler pages dev`
(Cloudflare's workerd), 18 of the 62 top-level routes returned 500 on `main` and
on the upgrade branch alike. Production hid this behind maintenance mode.

### Root cause

`isomorphic-dompurify` has no Workers build. workerd resolves its `default`
export, `dist/browser.mjs`, which calls `DOMPurify.sanitize.bind(…)` at import
time. Without a DOM, DOMPurify has no `sanitize`, so that call throws while the
module initializes. The root layout reached the module through
`#lib/consent/index.js` → `templates` barrel → `BannerRenderer.svelte` →
`#lib/sanitize.js` → `#lib/utils/sanitize.js`, so every non-prerendered page
failed before it rendered.

### Frontend: one sanitizer engine for SSR and the browser

- **New `src/lib/utils/html-sanitizer/`.** It parses, applies an allowlist,
  hardens, then serializes, all on a hast tree:
  - `hast-util-sanitize` 5.0.2 enforces the allowlist; `hast-util-to-html`
    9.0.5 serializes with every attribute quoted and text escaped.
  - **Server** (SSR, prerender, Node, workerd): `parse5` 8.0.1 with
    `hast-util-from-parse5` 8.0.3. These need no DOM and no Node built-ins.
  - **Browser:** `DOMParser` with `hast-util-from-dom` 5.0.1, the way DOMPurify
    parses.
  - **Same tree on both sides.** Both parsers read the same `<body>`-prefixed
    document with scripting disabled. For `DOMParser` the spec fixes that in
    every engine. For `<template>` and `innerHTML` it depends on context:
    Chromium's `div.innerHTML` parses `<noscript>` with scripting on, its
    template parse with scripting off, and jsdom differs again.
  - **Bundle routing:** a conditional subpath import in `frontend/package.json`
    (`#lib/utils/html-sanitizer/parse-fragment.js`, with `browser`/`default`
    conditions) keeps parse5 out of the client bundle. Client cost versus
    DOMPurify: +8.8 KB gzipped (20.4 vs 11.7 KB). Both are esbuild-minified
    browser bundles compressed with gzip -9; the generated clobber-name set is
    about 2.7 KB of it.
  - **Depth capped like Chromium.** parse5 has no nesting limit, and every tree
    walk recurses once per level, so a few thousand nested tags exhausted the
    stack on the server. The server parser now applies Chromium/WebKit's
    `kMaximumHTMLParserDOMTreeDepth` rule (512) through a parse5 tree adapter:
    past the limit, an element attaches to its parent's parent, and text stays
    on the current node. The server tree is therefore bounded and identical to
    the one `DOMParser` builds. As a backstop, the engine fails closed (returns
    an empty string) on a `RangeError`, for browsers whose parser does not cap
    depth.
- **Byte-identical output, so `{@html}` hydrates cleanly.** Pairing DOMPurify in
  the browser with a different server sanitizer would serialize differently and
  trip Svelte's dev-mode `hydration_html_changed` on every sanitized block. So
  both sides run the same code after parsing. There is one known exception:
  input containing `<select>`. Chromium already implements the relaxed select
  parsing that parse5 8 does not, and that can change where a malformed select
  _ends_, not only what it contains. Both outputs are still sanitized; the worst
  case is a dev-mode hydration warning. **`pnpm test:sanitizer:browser`**
  (`frontend/scripts/sanitizer-differential.js`) re-checks parity against real
  Chromium. It bundles the shipped engine both ways and compares a committed
  corpus (`differential-corpus.json`) plus the Vitest fixtures across every
  policy, then audits the live DOM.
- **Policies** (`policy.ts`) mirror the existing DOMPurify configs: profiles
  `strict` / `standard` / `rich` / `minimal`, and `sanitizeHTML` modes
  `default` / `strict` / `custom`. They keep DOMPurify's defaults: ARIA
  attributes, `data-*` where DOMPurify allowed it, drop-with-content for
  script/style/SVG/MathML/raw-text elements, `data:` URLs only for media
  sources, and the DOM-clobbering check. The clobbering check runs from a set
  of 488 property names, generated by `scripts/generate-clobber-names.js` from
  Chromium 141 and jsdom 30 because the server has no `document`. Changes from
  before:
  - **iframe host check fixed.** The `rich` profile's iframe check was a
    substring match (`src.includes('youtube.com')` accepted
    `https://evil.tld/?youtube.com`). It now requires https and an exact
    hostname.
  - **Full table structure kept.** Profiles that allow tables also allow
    `caption`/`tfoot`/`colgroup`/`col`, so unwrapped content is not
    foster-parented out of the table.
  - **More elements dropped with their content:** `select` and
    `object`/`embed`/`applet`. Chromium already parses arbitrary content inside
    `<option>`; parse5 does not yet.
  - **`SAFE_FOR_TEMPLATES` not carried over.** The three `sanitizeHTML` modes
    used to blank `{{…}}`, `${…}` and `<%…%>` template expressions in text and
    attributes. That guards against client-side template engines (Angular, Vue
    in-DOM templates) evaluating sanitized markup. Svelte's `{@html}` never
    evaluates templates, and nothing else here processes this markup, so the
    setting protected nothing while destroying legitimate content such as a
    `${price}` code sample.
  - **`stripHtml` / `sanitizeText` return plain text.** Previously they returned
    HTML-escaped text, which double-escaped `&` wherever it was interpolated.
  - **DOMPurify-typed `config` option removed** from `sanitizeHTML`. Nothing
    passed it.
- **Public functions unchanged.** Every sanitizing function of
  `#lib/utils/sanitize.js` and `#lib/utils/sanitization.js` keeps its name and
  signature, so none of the 47 modules that imported them at the base commit
  had to change how it calls them. The exception is the DOMPurify `Config`
  objects that `sanitization.ts` exported (`defaultSanitizationConfig`,
  `strictSanitizationConfig`, `customHTMLConfig`). They are replaced by
  `sanitizationModes`, the new policy objects; nothing imported the old names.
  `sanitize.ts` gains `safeUrl` (below).
- **Removed:** `isomorphic-dompurify` and `dompurify`, which also takes `jsdom`
  out of production dependencies. Added `@types/hast` 3.0.5 and
  `property-information` 7.2.0.
- **Root layout no longer imports consent UI.** `initializeConsent`,
  `onPageNavigation` and `exportConsentData` moved to `#lib/consent/init.js`,
  which imports the template _store_ rather than the `templates` barrel. The
  barrel still re-exports them. The banner and `TemplateEditor` components are
  no longer in every page's server and client graph.
- **Blog sinks closed:**
  - `TableOfContents` extracted heading text with `div.innerHTML = html` on
    content from the API, so `<img src=x onerror=…>` would run. It now uses
    `stripHtml`, which also makes SSR and hydration agree on the heading ids.
    Before, SSR returned the raw markup, so the server and the client computed
    different ids.
  - `video`/`embed` blocks put `data.url` straight into `<iframe src>`;
    `button` blocks put it into `<a href>`. Both now go through the new
    `safeUrl`. It keeps every relative URL (`#section`, `../x`, `?q=`) and
    http(s)/mailto/tel, and returns `''` for anything else, reading the scheme
    after WHATWG normalization so `java\tscript:` is caught. CSP `script-src`
    (no `'unsafe-inline'`) already blocked `javascript:` URLs in production.
- **RSS/Atom feeds sanitized.** `/feed.xml` and `/atom.xml` interpolate block
  fields straight into markup: `<p>${block.text}</p>`,
  `<img src="${block.url}">`, `<h${block.level}>`, and raw `html` blocks. The
  assembled HTML now goes through `sanitizeBlogContent` before any feed reader
  sees it. Both routes render dynamically in workerd, where the sanitizer now
  runs.
- **Vitest setup split.** DOM mocks moved to `src/test/setup-dom.ts`, loaded
  only when a DOM exists. That lets `// @vitest-environment node` suites run
  server code with no `document` or `window`.

### API: `ammonia` on the public read boundary

- **New `api/src/utils/html.rs`** (`ammonia` 4.2.1, html5ever). The policy
  mirrors the frontend `rich` profile:
  - links get `rel="noopener noreferrer"`;
  - iframes are allowed only for trusted https player hosts;
  - `data:` URLs are allowed only as media sources.
- **Where it runs:** the public post endpoints (`/api/posts`, `/{slug}`,
  `/{slug}/related`), active popups (`content`; `cta_url` is scheme-checked),
  and public forms (html-field markup, consent copy, policy links).
- **Sanitized on read, not on write.** Stored content stays exactly as authored
  (the editor round-trips it). Every existing row is covered immediately, and
  the policy can change without a data migration.
- **Content blocks are sanitized for the renderer that reads them.**
  - The blog page reads the nested payload (`block.data` or `block.content`).
    There, `text` is sanitized only for the types the blog renders as HTML
    (paragraph, heading, quote, pullquote, callout). Code and button blocks
    render `text` as plain text, and escaping it would corrupt it.
  - The RSS/Atom generators read fields on the block itself and a bare string
    block. There, `text`/`content`/`html`/`items` are sanitized for every type
    except code, which the feeds escape. A `level` that is not 1–6 is
    removed, since it is interpolated into `<h{level}>`.
  - Arrays in markup fields have their strings cleaned too, because renderers
    string-coerce them.
  - Nested `blocks`/`children`/`columns` are walked.
  - URL fields (`url`, `src`, `href`, `mediaUrl`, `embedUrl`, `linkUrl`,
    `backgroundImage`) are dropped unless they are relative or
    http(s)/mailto/tel; an array or object in a URL field is dropped too.
- Admin endpoints are unchanged.

### Evidence

- **Cloudflare runtime, 62 top-level routes** under `wrangler pages dev`
  (workerd), with the API running and the same bindings as the 2026-10-09
  baseline:
  - **0 × 5xx** (was 18). All 18 former 500s now return 200 or 404: 200 for
    `/blog`, `/login`, `/tutorials`, `/verify-email` and `/live-trading-rooms`;
    404 for the 13 bare paths that only have child routes (`/auth`, `/my`,
    `/store`, …).
  - The other 44 routes return exactly the baseline status codes.
  - Once the module-init crash was gone, `/live-trading-rooms` exposed a latent
    500 of its own. Its `<svelte:head>` read a legacy SEO shape
    (`seo.openGraph.title`) that `+page.server.ts` no longer returns; it now
    returns the unified `SEOInput`, which the root layout's `Seo` layer renders.
    The page's duplicate meta tags and stale local SEO types were removed.
- **Server vs. real browser** (`pnpm test:sanitizer:browser`, Chromium 141):
  121 inputs × 8 policies, each comparing parse5 on Node with `DOMParser` in
  Chromium. Inputs cover OWASP vectors, mutation-XSS (MathML/SVG namespace
  confusion, `noscript`, raw-text elements, comments, table foster-parenting)
  and 600/700/3,000-deep nesting.
  - **920 compared, 0 different.** 48 are exempt: the 6 `<select>` inputs.
  - Every output was then inserted into a live Chromium document and audited:
    **0 event handlers, 0 script URLs, 0 forbidden elements, 0 dialogs.**
- **RSS/Atom in workerd:** with the hostile post published, `/feed.xml` and
  `/atom.xml` return 200 with no event handler, `<script>`, `javascript:` or
  `alert(` anywhere. The bare string block, flat `text`/`html`/`items`, the
  forged heading `level` and the quote-breaking image URL all come out inert.
- **API end to end:** a published post seeded with hostile blocks, in both the
  nested (editor/legacy) shape and the flat/string shapes the feeds read, comes
  back sanitized from `GET /api/posts/{slug}`.
  - Removed: `onerror`, `<script>`, `<svg onload>` and the MathML payload;
    `javascript:` and `java\tscript:` URLs; a quote-breaking
    `x" onerror="…` image URL; a forged `level`. The untrusted iframe loses its
    `src`.
  - Untouched: the code block's text, the button label, the relative `#section`
    link and the trusted YouTube embed.
- **Frontend gates:**
  - `check`, `check:strict` and `check:a11y`: 0 errors / 0 warnings (4,898
    files).
  - eslint: 0 errors (the same 4 baseline warnings).
  - Vitest: **60/60 files, 2,758 passed, 32 skipped** (+486 tests, from the
    two new sanitizer suites).
  - Production build: green. parse5 appears only in the server output; the
    client bundle has no parse5 and no DOMPurify.
- **Backend gates:**
  - `cargo fmt --check`, `clippy --all-targets -D warnings`, `cargo deny check`
    (advisories, bans, licenses, sources) and `cargo machete`: all clean.
  - No-DB suites: **51 passed** (`utils_test` 31, including the 12 new
    `html_sanitization` tests; `stripe_test` 19; `router_smoke_test` 1).

### Pre-merge adversarial review

Before merging, four independent reviewers covered the sanitizer's security,
the SSR/build integration, the Rust API, and the accuracy of every claim here.
Each finding then went to three skeptics with different lenses (reproduce it,
weigh its real impact, hunt for the false positive) and counted only if two of
the three confirmed it. 12 findings were raised; 7 were confirmed and fixed:

- **Server stack overflow on deep nesting** (≈2,000+ levels). Fixed with the
  Chromium-equivalent depth cap and the fail-closed `RangeError` backstop
  above.
- **"Byte-identical" was overstated for malformed `<select>`.** The exception
  is now documented, and the real-Chromium differential script is committed.
- **The Rust walker skipped string and flat-shape blocks**, which the RSS/Atom
  feeds publish as HTML. The walker now covers every shape a renderer reads,
  and the feeds sanitize their own output as well.
- **Four documentation inaccuracies** in this entry: the bundle cost (was
  "+4.1 KB", from a prototype), the root-cause import chain (it went through
  `BannerRenderer`, not `TemplateEditor`), the "exports unchanged" claim and
  call-site count, and the unmentioned `SAFE_FOR_TEMPLATES` removal.

Two refuted findings were fixed anyway, because they were real regressions or
inaccuracies of this change:

- `sanitizeURL` dropped ordinary relative button links such as `#section`;
  `safeUrl` replaced it.
- A policy comment claimed custom-mode embeds were https-only, which the code
  does not enforce.

Follow-ups found during the API inventory are in BACKLOG.md
"2026-10-10 security follow-ups" (I–R). They include a public `?status=` draft
listing, unescaped room-search highlights, the public `GET /api/cms/settings`
returning injected scripts, and the build's dependence on a reachable API.

## [Unreleased] — 2026-10-09 — SvelteKit 3 stable, pnpm 12, Vitest 5, Rust 1.99, and a full dependency/service top-up

Everything the repo depends on moved to its latest release as of 2026-10-09,
except Node, which is pinned to the latest **LTS**. Every bump was checked
against its official changelog or migration guide (each researched finding was
then re-checked by an independent adversarial pass), and every gate was run
before and after on the same machine.

### Runtime + toolchain

| What                            | From    | To           | Where                                                                                                                                            |
| ------------------------------- | ------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Node.js (latest LTS, "Krypton") | 24.20.0 | **24.21.0**  | `.nvmrc`, `.node-version`, `engines.node` (root + frontend), `NODE_VERSION` in both workflows                                                    |
| pnpm                            | 11.24.0 | **12.10.1**  | `packageManager` (root + frontend, sha512 verified three ways: registry integrity, its hex form, and `sha512sum` of the tarball), `engines.pnpm` |
| Rust                            | 1.98.0  | **1.99.0**   | `rust-toolchain.toml`, CI `RUST_VERSION`, `api/Dockerfile`                                                                                       |
| TypeScript                      | 6.0.3   | 6.0.3 (held) | see "Held, with evidence"                                                                                                                        |

Node 26 becomes LTS only on 2026-10-28 (`nodejs/Release` `schedule.json`), so
the 24.x line stays and `@types/node` stays on 24.x to match it.

New `frontend/.node-version` (24.21.0): the Cloudflare Pages dashboard build
runs from root directory `frontend/`, and Cloudflare's build image reads
`.node-version`/`.nvmrc` from the project root directory only (it ignores
`package.json#engines`), so the repo-root pin never reached it and the build
could fall back to the image's default Node — below Kit 3.0.1's `>=22.17`.

**pnpm 12** is a Rust rewrite that keeps pnpm 11's commands, settings and
lockfile format. It now records `packageManagerDependencies` (pnpm and its
`@pnpm/exe.*` binaries) in a leading YAML document of `pnpm-lock.yaml`, and it
hard-fails on unknown `pnpm-workspace.yaml` keys (all of ours are recognised).
CI gained a `git diff --exit-code -- pnpm-lock.yaml` step after the frozen
install, so a lockfile regenerated under a different pnpm fails loudly instead
of silently dirtying the checkout (a negative control with a mismatched pin
showed the frozen install alone does not catch it). Corepack ≥ 0.34.5 is
required to launch pnpm ≥ 11 (Node 24.21.0 bundles 0.36.0);
`docs/development/LOCAL_DEV.md` says so. The Cloudflare Pages dashboard build,
whose image ships pnpm 10.11.1, auto-switches to the pinned 12.10.1 and
installs cleanly (simulated with pnpm 10.11.1 and 11.24.0).

### SvelteKit 3 stable

| Package                        | From          | To                                 |
| ------------------------------ | ------------- | ---------------------------------- |
| `@sveltejs/kit`                | 3.0.0-next.25 | **3.0.1** (stable)                 |
| `@sveltejs/adapter-cloudflare` | 8.0.0-next.6  | **8.0.0** (stable)                 |
| `@sveltejs/vite-plugin-svelte` | 7.3.0         | 7.3.1                              |
| `svelte`                       | 5.57.0        | 5.57.2 (Kit 3.0.1 peers `^5.57.1`) |
| `svelte-check`                 | 4.7.6         | 4.7.6 (already latest)             |

Kit and the adapter must move together: Kit ≥ 3.0.0-next.27 replaced the
adapter API `builder.generateManifest` (which adapter next.6 calls and Kit 3.0.1
now throws on) with `builder.generateServerInstance`.

- **`event.platform` is gone (adapter 8.0.0, #16754).** The maintenance-page
  signup endpoint read `platform.env.RESEND_API_KEY`; after the bump that is
  `undefined` and the confirmation email would have been silently skipped. The
  key is now declared in `src/env.ts` and read from `$app/env/private`
  (documented in `docs/development/ENV_VARS.md`).
- **The service worker uses `version` from `$app/env` again**, per the official
  service-worker docs. On 3.0.0-next.23 that export was `undefined` inside a
  `ServiceWorkerGlobalScope`, which is why a Vite-`define`d `__APP_VERSION__`
  workaround existed. Kit 3.0.1's worker build prepends
  `globalThis.__sveltekit_<hash> = { base, env, version }` — verified in the
  built `service-worker.js`, whose cache names now resolve to the same value as
  `_app/version.json`. The `define`, `src/service-worker/globals.d.ts` and the
  ESLint global were removed; `kit.version.name` stays pinned to the deploy
  commit SHA.
- **The "Reading `config.kit` inside adapters is deprecated" build warning is
  gone** — it came from inside the prerelease adapter.
- **Deprecated Kit APIs migrated (no deprecated Kit API remains in `src/`):**
  - `json()` → `Response.json()`: **492 calls in 128 files**, rewritten by a
    TypeScript-compiler-API codemod that resolves every call through the type
    checker to the `@sveltejs/kit` import (so shadowed locals such as
    `const json = await res.json()` were never touched). The two are not
    identical on one input: `Response.json(undefined)` throws, where Kit's
    `json(undefined)` returned an empty 200. Every call site was therefore
    proven never to pass `undefined` — 401 by static type, 71 by provenance
    (`await x.json()`, `JSON.parse(...)`, literals, and locals/helpers whose
    every write is one of those), and the last 20 by reading the shared
    backend helpers they call, all of which yield `null`, a parsed JSON value or
    a literal object. The other difference is cosmetic: Kit set
    `content-length` explicitly; workerd sets it for fixed-length bodies, and
    the Node dev/preview server uses chunked encoding instead. Two leftover hacks
    that kept an unused `json` import alive (`void json;` and a commented-out
    specifier) were removed. There were no `text()` calls.
  - `goto(…, { replaceState })` → `{ replace }` (26 call sites in 18 files) and
    `goto(…, { invalidateAll })` → `{ refreshAll }` (3 call sites); comments
    describing those calls were updated to match. Inside `goto` both
    are exact aliases in 3.0.1 (`opts.replace ?? opts.replaceState`,
    `opts.refreshAll ?? opts.invalidateAll`), so behaviour is unchanged and the
    dev-console deprecation warnings stop.
- **Fixed: social sign-in never started.** `SocialLoginButtons` called
  `goto('/api/auth/google')`. Kit 3 rejects `goto()` for any URL that is not a
  page route (`navigation_route_missing`), and `/api/auth/*` are `+server.ts`
  endpoints — so both buttons showed an error instead of redirecting to the
  identity provider. They now do a full-page navigation.
- **Fixed: the command palette's "Create New Post" went nowhere** —
  `goto('/admin/blog/new')`, but the route is `/admin/blog/create` (Kit 3
  rejects `goto()` to a URL with no route). Three other pre-existing dead
  `goto()` targets need a product decision and are listed in BACKLOG.md item H.
- The prerender `concurrency: 1` comment was corrected: adapter 8.0.0 removed
  the per-prerender workerd emulation it described (the platform proxy now
  starts only for the dev/preview servers), and 1 is Kit 3's default.

### Testing: Vitest 5

`vitest`, `@vitest/coverage-v8`, `@vitest/browser-playwright` 4.1.11 → **5.0.3**
(5.0.3 specifically: it carries the jsdom 30.1 Blob fix and the pnpm
trust-downgrade pin). No test or config change was needed — the suite already
sets `mockReset`/`restoreMocks`, so v5's `clearMocks: true` default is moot, and
every `vi.mock` is already at module top level (v5 now throws otherwise).
`jsdom` (^30.1.2) is now a declared devDependency: `environment: 'jsdom'` had
only been working because `isomorphic-dompurify` happened to depend on it. The
pairing matters: Vitest 4.1.11 read jsdom `Blob` bytes through an internal
field (`_buffer`) that jsdom 30 renamed, so it already mis-serialised `Blob`s and
throws outright on jsdom 30.1; Vitest 5.0.3 reads them through jsdom's own
`implForWrapper` (#11379).
Same results as Vitest 4 — 58/58 files, 2,272 passed, 32 skipped — in about
half the wall time.

### JavaScript — every other package to `latest`

Majors and their migrations:

- **`@stripe/stripe-js` 9.14.0 → 10.0.0.** v10 loads the Stripe.js `endive`
  release train, which retired the Payment Request Button Element: its types
  are deleted and `elements.create('paymentRequestButton')` throws at runtime.
  `forms/pro/StripePayment.svelte` moved to its official successor, the
  **Express Checkout Element** (Apple Pay / Google Pay only, the same scope as
  before), on a separate deferred-intent Elements group
  (`mode: 'payment'`, `paymentMethodCreation: 'manual'`) so the component still
  hands its parent a PaymentMethod id via `createPaymentMethod({ elements })`.
  The sheet's line item keeps the `description` label, amount/currency stay in
  sync if props change, and the wallet slot reserves space only once Stripe
  reports a wallet. The card flow is unchanged.
- **`isomorphic-dompurify` 3.23.0 → 4.5.0** — a semver-correction major with no
  code change (3.23.0 is deprecated on npm); `dompurify` 3.4.14 → 3.4.16 in
  lockstep.
- **`@anthropic-ai/sdk` 0.122.0 → 0.133.0.** Separately, the CMS generate
  endpoint (`/api/cms/ai/generate`) called `claude-sonnet-4-20250514`, which
  Anthropic **retired on 2026-06-15** (404), so that endpoint had been failing on
  every call. It now uses the documented drop-in replacement
  **`claude-sonnet-5-5`** at `low` effort (Anthropic's starting point for
  content generation), sizes `max_tokens` for thinking plus the reply, reads
  text blocks by type instead of `content[0]`, returns 422 with the category on
  a `refusal` stop reason, opts into server-side refusal fallback
  (`fallbacks: 'default'`), and maps upstream errors to 429/503/502 so a bad
  server key is never reported to an editor as _their_ 401.
- **`three` 0.185.1 → 0.186.1** (+ `@types/three` 0.186.0). r186 removed
  `PCFSoftShadowMap`, Threlte's default, and logs a fallback warning on every
  scene init; `TradingScene3D` now requests `PCFShadowMap` explicitly (identical
  rendering, read from the already-lazy `three` chunk).

Minor/patch: `@internationalized/date` 3.12.4, `@paypal/paypal-js` 11.2.2,
`@playwright/test` + `playwright` 1.64.0, `@square/web-payments-sdk-types`
1.84.5, `@tabler/icons-svelte-runes` 3.49.0, `@threlte/core` 8.6.1,
`@threlte/extras` 9.22.0, `@types/d3-selection` 3.0.12, `@types/node` 24.19.2,
`typescript-eslint` + `@typescript-eslint/*` 8.71.1, `bits-ui` 2.19.5,
`concurrently` 10.0.6, `eslint` 10.12.0, `eslint-plugin-svelte` 3.23.1,
`globals` 17.13.0, `magic-string` 1.4.3, `prettier` 3.9.9, `valibot` 1.5.0,
`vite` 8.3.4, `vite-plugin-devtools-json` 1.1.1, `web-vitals` 6.2.3,
`wrangler` 4.149.0. `svelte-click-to-source` moved in lockstep (`magic-string`,
`svelte`, `vite`, `@types/node`) and its committed `dist/` rebuilds
byte-for-byte identical.

Config hygiene from the same research: rolldown 1.2.10 renamed
`checks.pluginTimings` → `bundlerTimings`; `esbuild` (^0.28.2) is declared
because `build.cssMinify: 'esbuild'` depends on it (it was previously only
reachable as an auto-installed peer). The lockfile was re-resolved from scratch,
so transitive dependencies are current too: 220 packages changed version, 11
were added and 14 dropped (699 entries). `pnpm peers check` reports no issues
— the stale `vite-plugin-devtools-json>vite` peer rule was removed (1.1.1
declares Vite 8 itself); the `runed>@sveltejs/kit` rule stays because runed
0.37.1 still peers Kit `^2.21.0`. Packages published within pnpm's 24-hour
`minimumReleaseAge` window are excluded by exact version only
(`@anthropic-ai/sdk@0.133.0`, `@types/node@24.19.2`,
`eslint-plugin-svelte@3.23.1`, `@paypal/paypal-js@11.2.2`), and the stale
2026-08-30 exclusions were pruned. A final re-sweep at ~21:30 UTC found every
declared package at npm `latest` except the two deliberate holds
(`@types/node` on 24.x, `typescript` on 6.x).

### Rust

`aws-config` 1.12.0, `aws-sdk-s3` 1.152.0, `jsonwebtoken` 11.1.0,
`lazy_static` 1.5.1, `rand` 0.10.3, `redis` 1.7.1, `reqwest` 0.13.5,
`rust_decimal` 1.43.0, `thiserror` 2.0.21, `tokio` 1.53.2, `tower-http` 0.7.1,
`uuid` 1.27.0, `hyper` (dev) 1.12.0, and the two majors **`utoipa` 5 → 6** and
**`utoipa-swagger-ui` 9 → 10**. The utoipa majors needed no code change; to
prove the API contract did not move, all four `#[derive(OpenApi)]` documents
were serialised under both versions and compared — two are byte-identical and
the other two differ only in the order of `oneOf` members for nullable
references, which is semantically equivalent. `rust_decimal` 1.43 also makes
`from_str` stricter (it now rejects trailing garbage after the 29th significant
digit) — that reaches coupon amounts parsed from client JSON, and rejecting
malformed decimals is the desired behaviour. Full `cargo update`: 103 crates
changed version, 21 left the tree, 3 arrived (478 total). Held: `matchit`
(pinned exactly by axum 0.8.9), `crypto-common` 0.1.6 (pinned by a dependent),
and the `axum-test` / `base32` majors, which are release candidates only.

**`cargo deny check` was failing on `main`** (current advisory-db) with two
advisories: RUSTSEC-2026-0285 (rustls 0.23.43, published 2026-09-14 — fixed by
the update to 0.23.45) and RUSTSEC-2026-0258 (h2 0.3.27, published 2026-08-18
— no fixed 0.3.x exists). CI does not run `cargo deny`, which is how the h2
advisory went unnoticed; adding it is BACKLOG.md item G. The h2 0.3 copy came
from `aws-sdk-s3`'s **default** `rustls` feature, which opts into the AWS SDK's
legacy hyper 0.14 connector (`aws-smithy-runtime/tls-rustls` →
`legacy-rustls-ring` + `hyper-014`) — the same chain that carried rustls 0.21 and
rustls-webpki 0.101, the subject of the three advisories `deny.toml` had been
waiving since June. `StorageService` never selects that connector
(`Config::builder()` without `.http_client()` uses `default-https-client`:
hyper 1 + rustls on aws-lc), so `aws-sdk-s3` now sets `default-features = false`
and lists every other default feature explicitly. hyper 0.14, h2 0.3,
hyper-rustls 0.24, rustls 0.21 and rustls-webpki 0.101 are gone from the tree,
the three waivers were deleted, and **`deny.toml`'s advisory ignore list is
empty** — every advisory is fixed at the source. Duplicate-version warnings
fell from 34 to 25.

**`lazy_static` → `std::sync::LazyLock`.** `lazy_static` 1.5.1's own README
now states it has been replaced by `LazyLock` (stable since Rust 1.80) and will
no longer be updated, so the crate's three `lazy_static!` blocks (the sitemap
and robots caches and the ten CMS-SEO regexes) became `LazyLock` statics and
the direct dependency was dropped (it remains only as a transitive dependency
of `tracing-subscriber`'s `sharded-slab`). `LazyLock<T>` derefs to `T` exactly
like a `lazy_static` `static ref`, so no call site changed; the router-idempotency
pins in `robots_test` / `sitemap_test` cover it.

`api/clippy.toml` (`large-error-threshold = 176`) was re-verified on clippy
1.99: removing it still produces exactly 150 `result_large_err` errors, so it
stays until the `ApiError` refactor in BACKLOG.md lands.

### CI, containers, services

- `actions/checkout` v6.0.3 → **v7.0.1** (only change: fork-PR checkout is
  blocked under `pull_request_target`/`workflow_run`, which these workflows do
  not use); `actions/setup-node` v6.4.0 → **v7.1.0** (only change: no dummy
  `NODE_AUTH_TOKEN` when `registry-url` is set, which these workflows do not
  set); `cloudflare/wrangler-action` v4.0.0 → **v4.1.3** (additive).
- `api/Dockerfile`: builder `rust:1.98-bookworm` → **`rust:1.99.0-trixie`**
  (exact patch tag, so the image cannot drift from `rust-toolchain.toml`),
  runtime `debian:bookworm-slim` → **`debian:trixie-slim`** — Debian 13 is the
  current stable — with the OpenSSL runtime renamed `libssl3` → `libssl3t64`
  (checked against the real image: `libssl3` has no install candidate on trixie).
- `api/scripts/seed-local-admin.sh`: `python:3.12-alpine` → **`3.14.8-alpine`**
  (Docker's official 3.15 image is not published yet). Verified end to end: a
  hash minted there with the script's parameters logs in through the API (200)
  and a wrong password is rejected (401).
- `api/Cargo.toml`'s comment no longer claims cmake is needed for AWS-LC — the
  trixie Docker build has no cmake; `aws-lc-sys` builds with its `cc` builder.
- `docker-compose.yml`: redis `8.8.2-alpine` → **`8.10.2-alpine`**, meilisearch
  `v1.53.1` → **`v1.54.3`** with `MEILI_UPGRADE_DB=true` (without it v1.54 exits
  on a v1.53 volume and `api`, which waits for a healthy `meili`, never starts).
  postgres stays `18.6-alpine`, the newest 18.x (19 is beta).
- **Fixed: `docker compose up db` could not start on a fresh volume.** The PG18
  image keeps its data at `/var/lib/postgresql/18/docker` and declares
  `VOLUME /var/lib/postgresql`; the compose file still mounted the pre-18 path
  `/var/lib/postgresql/data`, which makes a fresh container exit 1. Reproduced
  with the real image, then fixed by mounting at `/var/lib/postgresql`.
  `LOCAL_DEV.md` explains what to do with a volume created under the old mount.
- **Fixed: `docker compose up api` failed on a fresh clone** because
  `api/.env` (gitignored) was a required `env_file`; it is now optional like
  `api/.env.local`. `docker-compose.test.yml`'s usage line referenced a
  nonexistent `postgres` service (it is `db`).

### Held, with evidence

- **TypeScript stays 6.0.3** (npm `latest` is 7.0.2): `@sveltejs/kit@3.0.1`
  peers `typescript ^6.0.0`, `svelte-check@4.7.6` peers `^5 || ^6`, and
  `typescript-eslint@8.71.1` peers `>=4.8.4 <6.1.0`.
- **Rust edition stays 2021.** The edition is not a dependency version, and
  2021 stays supported by every future compiler. Moving to 2024 would change
  runtime drop order at 26 sites (in auth, websocket, queue and payment
  reconciliation code) and needs per-site review, so the measured inventory is
  in BACKLOG.md item F rather than hidden inside this diff.
- `embla-carousel*` 9, `tus-js-client` 5, `axum-test` 22, `base32` 1.0 and
  PostgreSQL 19 exist only as prereleases.

### Gates

Measured on this machine, before (`main` @ 5457181) and after, on Node
24.21.0:

| Gate                                                 | `main`                                      | This change                                                  |
| ---------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------ |
| `pnpm check` (svelte-check)                          | 0 / 0                                       | 0 / 0                                                        |
| `check:strict`, `check:a11y`                         | —                                           | 0 / 0, 0 / 0                                                 |
| eslint                                               | 0 errors, 4 warnings                        | 0 errors, the same 4 warnings                                |
| prettier (whole frontend)                            | —                                           | clean                                                        |
| vitest                                               | 58 files, 2,272 passed, 32 skipped (71.7 s) | identical (33.6 s)                                           |
| `vite build` (+ prerender, service worker)           | green, adapter `config.kit` warning         | green, no warning                                            |
| `cargo fmt --check` / `clippy -D warnings` / `check` | clean                                       | clean (Rust 1.99.0)                                          |
| `cargo deny check`                                   | **FAILED** (RUSTSEC-2026-0258, -0285)       | advisories / bans / licenses / sources ok, empty ignore list |
| `cargo machete`                                      | clean                                       | clean                                                        |
| no-DB tests (router smoke, utils, stripe)            | 39/39                                       | 39/39                                                        |

**End to end on the real stack** (docker compose, fresh volumes):

- Postgres 18.6, Redis 8.10.2 and Meilisearch 1.54.3 come up healthy with the
  corrected compose file. The API image builds from `api/Dockerfile`
  (`rust:1.99.0-trixie` → `debian:trixie-slim`, release + LTO); in the image
  `ldd` resolves `libssl.so.3`/`libcrypto.so.3` from `libssl3t64`. The
  container boots, applies all 30 migrations to Postgres 18.6 (160 tables) and
  reports database, Redis and storage healthy on `/health/detailed`.
- `/api-docs/openapi.json` (utoipa 6) and Swagger UI with its vendored
  assets (utoipa-swagger-ui 10) are served; `/api/robots.txt` and
  `/api/sitemap` (the new `LazyLock` caches) serve on first and repeat hits.
- Auth end to end: register → Argon2id hash (`m=65536,t=3,p=4`) → login →
  HS256 JWT (jsonwebtoken 11.1 on aws-lc) → `/api/auth/me` 200; a tampered
  token gets 401.
- The production Cloudflare worker (`wrangler pages dev .svelte-kit/cloudflare`,
  i.e. workerd) against that API: login through the SvelteKit proxy sets the
  `rtp_access_token`/`rtp_refresh_token` cookies (`Secure`), `/api/auth/me`
  with them is 200, a non-admin hitting an admin proxy gets a JSON 403 with an
  `errorId` (Kit 3 `handleError` status preserved), the maintenance signup
  (now reading `RESEND_API_KEY` from `$app/env/private`) returns 200, the
  service worker's cache version equals `_app/version.json`, and prerendered
  pages carry the CSP `<meta>` tag.
- DB-backed integration tests not in CI — `migrate_test`, `health_test`,
  `auth_test`, `sitemap_test`, `robots_test` (28) — pass against Postgres 18.6.
- Playwright a11y suite (axe-core): 9 passed, 2 skipped, 1 failed — the same
  pre-existing "form inputs should have associated labels" failure as `main`
  (run the same day, same harness). BACKLOG.md item 4 now explains that the
  suite actually audits `/login`.

**Found, not caused, by this change — BACKLOG.md P0:** in Cloudflare's own
runtime, 18 server-rendered routes return 500 on `main` and on this branch
alike (all 62 top-level routes return identical status codes on both). The
root layout imports `isomorphic-dompurify`, whose browser build calls
`DOMPurify.sanitize.bind` at import time and throws where there is no DOM.
Production masks it behind maintenance mode. Fixing it is a server-side
sanitisation design decision (recommended: `ammonia` in the Rust API), so it
is written up with the evidence rather than patched inside a dependency
upgrade.
Fixed in the 2026-10-10 entry above.

## [Unreleased] — 2026-08-30 — Full dependency, toolchain, and service top-up

Everything the repo depends on moved to its latest release as of 2026-08-30,
except Node, which is pinned to the latest **LTS**.

### Runtime + toolchain

- **Node 24.19.0 → 24.20.0 LTS** ("Krypton", released 2026-08-26) — `.nvmrc`,
  `.node-version`, `engines.node` (root + frontend), and `NODE_VERSION` in both
  workflows.
- **pnpm 11.15.0 → 11.24.0** in `packageManager` (root + frontend), integrity
  hash verified three ways; `engines.pnpm >= 11.24.0`.
- **Rust 1.97.1 → 1.98.0** in `rust-toolchain.toml`, CI's `RUST_VERSION`, and
  the `api/Dockerfile` builder — which had separately drifted to **1.96**
  despite its comment claiming it tracked the toolchain file.

### Services (latest within pinned majors)

- postgres `18.4-alpine → 18.6-alpine`, redis `8.8.0-alpine → 8.8.2-alpine`,
  meilisearch `v1.46.0 → v1.53.1`.

### JavaScript

Workspace-wide `pnpm up -r --latest`: svelte 5.57.0, vite 8.2.2, vitest 4.1.11,
eslint 10.9.1, typescript-eslint 8.68.0, wrangler 4.127.1, @anthropic-ai/sdk
0.122.0, bits-ui 2.19.0, @threlte/core 8.6.0, web-vitals 6.2.1, magic-string
1.2.3, and the `@paypal/paypal-js` 10 → 11 major (type-only usage verified).

Holds, each peer-verified rather than assumed:

- **typescript stays 6.0.3** (latest 7.0.2) — `@sveltejs/kit@next` requires
  `^6.0.0` and `typescript-eslint` requires `>=4.8.4 <6.1.0`.
- **@types/node stays on 24.x** to match the Node 24 LTS runtime.
- **@sveltejs/kit / adapter-cloudflare stay on their `next` lines** (the repo
  tracks Kit 3) and are excluded from `--latest` so they cannot be downgraded
  to the v2/v7 stable tags.

`pnpm peers check` is clean for the first time: a `runed > @sveltejs/kit` rule
resolves runed's stale `^2.21.0` range (its dist only uses `$app/environment`,
`$app/navigation`, `$app/state`, all of which resolve on Kit 3).

### Rust

argon2 0.6.0, redis 1.6, aws-sdk-s3 1.144, aws-config 1.11, uuid 1.26,
aes-gcm 0.11.1, axum-test 21.1, hyper 1.11.1, plus a full lockfile refresh
(43 crates). Held: `base32` and `axum-test` majors are prerelease-only;
`matchit` is pinned exactly by axum 0.8.9.

**argon2 0.5 → 0.6 is a breaking change to password hashing.** `SaltString`
and the `rand_core` re-export are gone, `PasswordHash` moved to the `phc`
crate, and `hash_password` now draws its own 16-byte OS-RNG salt — the same
length as before, so emitted PHC strings keep their shape. Because every
stored password predates the upgrade, `tests/utils_test.rs` gained
`verifies_password_hashed_by_argon2_0_5`: a PHC string minted by argon2 0.5.3
at the app's real parameters (Argon2id, m=65536, t=3, p=4) that must still
verify. It passes — existing logins are safe, and a future argon2 major that
breaks stored hashes now fails a test instead of production.

`api/clippy.toml` (new) raises `large-error-threshold` to 176: clippy 1.98
extended `result_large_err` to `async fn`, which failed ~150 handlers
returning the 168-byte house `ApiError`. Shrinking or boxing that type is
tracked in BACKLOG.md rather than done mid-upgrade. `deny.toml`'s three
RUSTSEC exemptions were re-verified against the new lockfile and re-dated.

### Gates

svelte-check 0 errors / 0 warnings (4,872 files), eslint 0 errors, 2,272 unit
tests, frontend + click-to-source builds, `cargo fmt --check`, `cargo check`,
`cargo clippy -D warnings`, and router-smoke / utils / stripe / crypto suites
(43 backend tests) all pass. Note: this container only has Node 22, so the JS
gates ran there — CI is the first execution on the pinned 24.20.0.

## [Unreleased] — 2026-08-23 (later) — Maintenance page: bespoke cinematic hero renderer

The hero backdrop is no longer a charting library. `/maintenance` now renders
its title-card tape with a hand-rolled 2D-canvas engine (zero dependencies,
prerender-safe) composited in three passes:

- **Depth**: the price series pre-rendered onto blurred offscreen layers,
  drifting at different speeds behind the live tape — real parallax
  depth-of-field, blur baked at build so runtime cost is two `drawImage` calls.
- **Bloom**: candles drawn solid at 1/3 resolution and composited back up
  through a single blur with additive blending, so only drawn pixels glow.
- **Sharp pass**: gradient-lit candle bodies, a comet trail through recent
  closes, ember particles drifting off the live price, a breathing halo, sparse
  price grid, and a dashed gold price line with a hand-drawn axis chip.

Renders at ~30fps, pauses when the hero is offscreen or the tab is hidden, and
reduced-motion gets a single fully-graded static frame. The interaction layer
grew too: a crosshair HUD over the title card that reads the price under the
cursor off the live render's scale (decorative, `aria-hidden`, hidden on coarse
pointers), a one-shot shine sweep across the headline after the entrance,
animated film grain, hover physics on the desk modules, a slow scanner sweep
over the order book, and glow on the countdown digits.

Verified: check/check:strict/check:a11y 0/0; eslint 0 errors; prettier clean;
2,272 unit tests; build green with `maintenance.html` prerendered; a11y suite
at baseline; headless-Chromium screenshot confirms all renderer passes.

## [Unreleased] — 2026-08-23 — Maintenance page: graphics grade + terminal authenticity pass

A cinematography and credibility pass over the `/maintenance` title sequence,
driven by an adversarial multi-lens review of rendered screenshots.

### Chart cinematography

- Candles regraded (brighter up/down with luminous borders), wider bar spacing,
  neon bloom on the hero backdrop and mini charts via alpha-keyed drop-shadow,
  a gold floor gradient and dashed gold last-price line under the SPX tape, the
  TradingView attribution logo removed from the desk and mini charts, and
  organic volume (bar "energy" plus seeded noise — the old modular ramp drew a
  sawtooth any trader would clock as fake).
- Aurora atmosphere: three blurred color fields drifting behind the page;
  graded ink on the headline and scene heads; specular light sweep across
  feature panels on reveal; camera-framing corner brackets on desk modules;
  glass chip under the hero quote; radial scrim seating the hero copy.

### Terminal authenticity (from the review)

- **ES/NQ now print on the CME 0.25 tick grid** — every futures quote on the
  tape previously showed arbitrary decimals (ES 5891.64), the single fastest
  tell for the exact audience the page courts. VIX now moves at index-vol scale.
- **The 5m rail now renders true 5-minute bars** (per-timeframe bar intervals,
  aligned to interval boundaries); the live tick develops the current bar
  instead of appending misaligned wall-clock bars.
- **The SPX axis now reads Eastern time** — timestamps are shifted by the
  current ET offset so the UTC-rendering chart agrees with every other clock on
  the page (it previously showed 18:10 against a 14:16 ET page clock).
- AAPL book on a penny grid with a 2-cent spread; time-and-sales honestly
  tagged "Session replay" outside market hours; volume axis pill removed from
  the price lane; "Ticks/min" metric; HUD casing unified.
- Scene 02 headline shortened to "Live to the tick." — the old line broke
  across the hyphen in "mid-rebuild".

Verified: check/check:strict/check:a11y 0/0 across 4,847 files; eslint 0
errors; prettier clean; 2,272 unit tests; build green with `maintenance.html`
prerendered; a11y suite at baseline; headless-Chromium screenshots re-reviewed
after the fixes confirm the ET axis, true 5m bars, on-grid futures, organic
volume, and the restored fold.

## [Unreleased] — 2026-08-16 — Maintenance page: cinematic redesign

Full redesign of `/maintenance` (`frontend/src/routes/maintenance/+page.svelte`)
as a film-style title sequence over a live trading floor. New since the July
institutional redesign:

- **Terminal chrome.** Persistent top tape with brand mark, plus a new fixed
  bottom HUD: real Eastern-time clock, correct NYSE session state
  (pre/open/after-hours/closed, weekends included), feed-latency readout, build
  day and progress, and a scroll-progress hairline.
- **Cinematic title card.** Letterbox mattes that close during the entrance and
  retract on scroll, slow push-in on the live AAPL candlestick backdrop,
  masked-line headline rise, anamorphic flare, film grain and vignette. The
  entire motion layer stays dynamically imported with the same settle-failsafe,
  and `prefers-reduced-motion` skips it entirely.
- **Hero live quote.** Oversized tabular price with direction flash, session
  change, and a day-range meter that tracks the simulated session's low/high.
- **"The desk, live" scene** — four new terminal modules with mechanically real
  simulations: an L2 order book (five levels a side, depth bars, live spread),
  time & sales (timestamped prints, buy/sell coloring, block-trade highlights),
  an 11-sector S&P heat map, and the restyled scanner feed.
- **Timeframe rail is now a real control.** 1m/5m/15m/1H regenerate the SPX
  series at that granularity and re-fit the view; previously the buttons did
  nothing.
- **Seeded series recentered.** All seeded walks now close exactly on their base
  price, so chart prices agree with the tape (the SPX chart previously drifted
  ~4% away from the tape quote for the same symbol).
- Scene-slate section grammar, scope manifest rows (now including the live
  trading room), terminal-window build log with blinking cursor, and the same
  notify endpoint, desk-note/build-log daily rotation, and prerender contract.

Verified: svelte-autofixer clean (0 issues); check/check:strict/check:a11y all
0/0 across 4,847 files; eslint 0 errors; prettier clean; 2,272 unit tests;
production build green with `maintenance.html` prerendered; a11y suite at
baseline; rendered in headless Chromium against the built output with
screenshots confirming the title card, live desk modules, and coherent quotes.

## [Unreleased] — 2026-08-14 — SvelteKit 3 migration, Node 24.19.0 LTS, full dependency + toolchain top-up

Evidence source: this branch (`claude/update-libraries-dependencies-kzycj8`).
Version research grounded in the official Svelte blog for June/July/August 2026
and the SvelteKit 3 RC announcement (2026-08-13).

### Toolchain & dependencies

- **Node 24.19.0 LTS** ("Krypton") pinned repo-wide — `.nvmrc`, `.node-version`,
  both `engines`, and `NODE_VERSION` in `ci.yml` + `deploy-cloudflare.yml`.
  Node 26 is Current, not LTS, so the 24.x line stays; `@types/node` is held on
  24.x to match the runtime rather than following its own 26.x latest.
- **Rust 1.97.1** in `rust-toolchain.toml`, kept in lockstep with `RUST_VERSION`.
- 31 npm packages and 26 Rust crates to latest as of 2026-08-14. Majors:
  `@testing-library/jest-dom` 6 → 7, `web-vitals` 5 → 6, `base64` 0.22 → 0.23,
  `jsonwebtoken` 10.4 → 11, `validator` 0.20 → 0.21.
- **TypeScript deliberately held at 6.0.3.** 7.0.2 is released but `svelte-check`
  peers on `^5 || ^6` and `@sveltejs/kit@3` requires `typescript ^6`.

### SvelteKit 3

Migrated via `sv migrate sveltekit-3` plus manual work. Pinned to
`@sveltejs/kit@3.0.0-next.23` and `@sveltejs/adapter-cloudflare@8.0.0-next.6` —
the latest published builds; there is no stable 3.0.0 and no `rc` dist-tag yet.

- `svelte.config.js` deleted; Kit config now passed to the `sveltekit()` plugin
  in `vite.config.ts`. Removed options that no longer exist: `vitePlugin`,
  `output.preloadStrategy`, `env.publicPrefix`, and the `alias` block.
- `$lib` → `#lib/*` subpath imports with explicit file extensions (~1060 files).
  `frontend/components.json` (shadcn CLI aliases) updated to match, so generated
  components no longer emit unresolvable imports.
- `$env/*` → explicit env vars declared in `frontend/src/env.ts` via
  `defineEnvVars`, with valibot Standard Schema validators and `description`
  fields per the official docs. URL-valued variables now reject a malformed
  value at startup instead of at first request. The hand-written `src/env.d.ts`
  ambient declarations for the removed `$env/*` modules were deleted.
- `$app/environment` → `$app/env`, `$app/stores` → `$app/state`,
  `$service-worker` → `$app/env` + `$app/manifest`. The service worker moved to
  `src/service-worker/index.ts` with its own tsconfig extending
  `$app/tsconfig/service-worker`.
- `error(status, { message })` → `error(status, message)`; `goto`'s removed
  `noScroll`/`keepFocus` → `reset`; `handleError` now receives
  `{ kind, error, event }`; `page.url` is readonly.

### Fixed

- **Skip-link accessibility regression** — Kit 3's focus reset sets the URL
  fragment as the sequential-focus starting point rather than focusing it, so
  `<main id="main-content">` needed `tabindex="-1"` to stay reachable by
  keyboard. Caught by the a11y suite and confirmed against the pre-migration
  baseline, where the test passed.
- **`rsa` (RUSTSEC-2023-0071) kept out of the dependency tree** — jsonwebtoken 11
  made its crypto backend pluggable and ships none by default. The obvious
  pure-Rust choice (`rust_crypto`) pulls in `rsa`, which carries an unpatched
  Marvin timing-sidechannel advisory and fails `cargo deny check`. Switched to
  `aws_lc_rs`, which is constant-time and avoids the crate entirely.
- **`dynamicCompileOptions` forcing `runes: false` on `node_modules`** broke
  runes-based dependencies: `@tabler/icons-svelte-runes` calls `$props()` and
  threw "Cannot access 'props' before initialization" at render time, failing
  342 unit tests across 14 files. Removed — Svelte 5 auto-detects runes mode.
- 16 duplicate icon declarations in `src/lib/types/svelte-app.d.ts`, latent
  because `skipLibCheck` hid them.
- eslint config: `vite.config.ts` was parsed by espree (so TS-only syntax
  failed) and `src/service-worker` errored under the project-aware parser after
  being excluded from `tsconfig.json`. Both now use the TS parser without a project.
- Stale `deny.toml` exemption for RUSTSEC-2026-0173 removed — `validator` 0.21
  dropped the `proc-macro-error2` build dep that caused it.
- Test mocks silently stopped mocking after the module renames: `vi.mock`
  targets for `$app/environment` and `$env/dynamic/*` retargeted to `$app/env`
  and `$app/env/{private,public}`, with the `env` wrapper flattened to named
  exports.

### Fixed — runtime defects found by a pre-merge audit

Four regressions that every static gate was blind to. All were introduced by the
Kit 3 migration itself: SvelteKit 2 never routed expected errors through
`handleError`, and `$service-worker` supplied values that `$app/*` does not.

- **Service worker cache invalidation was permanently dead.** `version` from
  `$app/env` is `BROWSER ? payload.version : __SVELTEKIT_APP_VERSION__`, and
  `payload` is only populated by the client app boot — never in a
  `ServiceWorkerGlobalScope`. The built bundle contained `var e={}.version`,
  making every cache name the literal `cache-undefined`, so the `activate` purge
  could never distinguish the previous deploy's cache from its own and returning
  visitors could be served pre-deploy HTML referencing deleted chunks. Fixed by
  injecting `__APP_VERSION__` through Vite's `define` (which the service-workers
  docs specify is applied to the worker bundle) and feeding the same value to
  `kit.version.name`. Verified in the artifact: ``n=`1786741312245` ``, matching
  Kit's own prelude `version`.
- **The service worker's cache-first branch never matched.** `$app/manifest`
  paths are relative to the base path (`_app/immutable/x.js`), where
  `$service-worker`'s `build`/`files` were rooted. Compared against
  `url.pathname` — always rooted — every lookup failed, silently disabling the
  static-asset fast path and the `/api/` exclusion filter. Paths are now
  resolved with `new URL(path, location.href).pathname`, which is how the
  browser resolves the same relative string passed to `cache.add()`.
- **Every `error(404, ...)` rendered as HTTP 500 "Internal error".** In
  SvelteKit 3 a `status`/`message` returned from `handleError` is an _override_,
  and omitted properties are inherited from the caught error. The migrated hook
  returned a hardcoded `{ message: 'Internal error', status: 500 }`, which
  clobbered the status and message of every app error. Both hooks now return
  only `errorId`, so each kind inherits correctly — app errors keep the
  developer's status and message, framework errors keep the real status and
  SvelteKit's safe message, and unknown errors still fall back to
  500/'Internal Error' with no leak of internals.
- **Client error telemetry logged `[object Object]`.** For `app` and `framework`
  errors the hook receives a plain body, not an `Error`. Normalised before it
  reaches the reporting helpers.

Env-var validation was also reconsidered and deliberately relaxed. Kit throws on
a failed schema, and adapter-cloudflare `await`s `server.init()` before routing
every request — so a single malformed value in the Cloudflare dashboard would
have 500'd the entire site rather than degrading one feature. Since CI cannot
see those values, the URL schemas are back to plain optional strings; the
valibot wiring and `description` fields stay.

### Docs

- `CLAUDE.md`: SvelteKit 3 section, rewritten `+server.ts` proxy pattern,
  `cargo deny` discipline, and a corrected gate list including `check:strict`
  and `check:a11y`.
- `docs/development/ENV_VARS.md`: reading-discipline table rewritten for
  `$app/env/*`, plus a "declaring a new frontend variable" section.
- `CONTRIBUTING.md`, `README.md`, `docs/development/LOCAL_DEV.md`,
  `docs/frontend/{SHADCN_SVELTE_GUIDE,DEBUGGING_TOOLS,IMPLEMENTATION_GUIDE}.md`,
  `.windsurfrules` updated. `docs/frontend/REMOTE-FUNCTIONS-MIGRATION.md` got a
  historical-record banner and a corrected prerequisite block; dated files under
  `docs/audits/` were left as written, since they are point-in-time records.
- Deferred work (deprecated-but-working `invalidateAll`/`json`/`text` APIs, the
  prerelease re-pin, TypeScript 7) captured in `BACKLOG.md`.

### Verification

check 0/0 across 4,847 files, `check:strict` and `check:a11y` also 0/0, eslint
0 errors, prettier clean, 2,272 unit tests passing (58/58 files — identical to
the pre-migration baseline), production build + prerender + service worker
green. Backend: `cargo fmt --check`, `clippy -D warnings`, `cargo deny check`
and `cargo machete` all clean, 38/38 no-DB tests. The a11y suite has one
remaining failure ("form inputs should have associated labels") which
reproduces on the pre-migration baseline and is tracked in `BACKLOG.md`.

## [Unreleased] — 2026-07-19 — Dependency top-ups, axum 0.8 route migration (boot fix), maintenance-page redesign, principal audit + security remediation

Catch-up entry covering 2026-07-07 → 2026-07-19. Evidence source: git history (`2fdaa148a`/`085acca16`, `186d8a1c1`, `8b2b65219`/`e15014591`, `888847c3c`, `f6bee735d`, `78d873331`, and the remediation checkpoints `f6cddb8ca`/`df40b83f3`/`05e431b6d`).

### Toolchain & dependencies

- JS dependency top-ups: all JS dependencies updated to latest as of 2026-07-07 via PR #804 (`2fdaa148a`, merged `085acca16`), which also pinned **Node 24.18.0 LTS** repo-wide; a second workspace-wide top-up on 2026-07-19 (`186d8a1c1`, `pnpm up -r --latest`) brought @sveltejs/kit 2.70.0, vite 8.1.5, svelte 5.56.6, tailwind 4.3.3, wrangler 4.112, eslint 10.7, vitest 4.1.10, playwright 1.61, @anthropic-ai/sdk 0.112, and the remaining minor/patch set. Deliberately held back: TypeScript stays 6.0.3 (Kit and typescript-eslint reject TS 7 peers); @types/node pinned to 24.x to match the runtime.
- **pnpm 11.15.0** pinned in `packageManager` (root + frontend) with refreshed integrity hash; CI now activates pnpm from `package.json#packageManager` via Corepack instead of a hardcoded version (`78d873331`).
- Rust crate majors (`186d8a1c1`): **aes-gcm 0.10 → 0.11** with the `crypto.rs` migration off the removed `aead::generic_array` (wire format unchanged; round-trip and legacy-read tests pass), **tower-http 0.6 → 0.7**, **axum-test 20 → 21**, and `utoipa-swagger-ui` switched to the **vendored** feature so builds no longer download Swagger UI at compile time.

### Fixed

- **P0 — API boot panic** (`f6bee735d`): completed the axum 0.8 route migration — 365 route paths across 61 files converted from axum 0.7 `:param` syntax to 0.8 `{param}` (the server panicked at router construction and could not boot). Resolved the `/analytics` route conflict this exposed: `/room/{slug}/*` is now owned solely by `room_analytics::router()`, and three shadowed duplicate handlers were removed.
- New CI gate (`78d873331`): `tests/router_smoke_test.rs` constructs the full `api_router()` — the class of failure `cargo check` cannot catch — and now runs in the backend CI job. Also added concurrency groups to both workflows and corrected the canonical test-gate blocks and README stack table (CI/docs truth drift found by the audit).

### Changed

- Maintenance page redesigned to an institutional visual standard (`8b2b65219`), then motion polish plus a live AAPL candlestick hero backdrop (`e15014591`): staged focus-pull entrance, muted continuously-ticking chart closing on the tape's AAPL quote, live-price badge, and a reduced-motion still-chart fallback.

### Added

- Principal engineer audit 2026-07-19 (`888847c3c`): [docs/audits/PRINCIPAL_ENGINEER_AUDIT_2026-07-19.md](docs/audits/PRINCIPAL_ENGINEER_AUDIT_2026-07-19.md) — 2 P0s (boot panic, unauthenticated premium downloads), 17 P1s, 41 P2s, ~56 P3s; overall B- with a prioritized 10-year sustainability plan.

### Security

Remediation wave from the audit (checkpoints `f6cddb8ca`, `df40b83f3`, `05e431b6d`):

- Room-resources endpoints (`api/src/routes/room_resources/`) now require an authenticated user (P0: premium download endpoints were previously unauthenticated) and attribute access/downloads to the authenticated `User.id` — removing the client-supplied `x-user-id` header and request-body `user_id` IDOR surface.
- Service HTTP clients (Bunny, CMS content, email, MFA) gained request timeouts (30 s client-wide, mirroring `services/stripe.rs`, plus tighter per-request caps on caller-supplied URLs).
- MFA hardened to fail closed: the rate-limit check now denies on DB errors instead of treating them as "0 failed attempts" (`unwrap_or(0)` removed), and verify-and-enable writes commit atomically in a transaction.
- Analytics/price proxies (`api/analytics/batch`, `api/analytics/performance`, `api/prices`, options-calculator quote/chain) moved to the house `$env/dynamic/private` env shape with timeouts; the CMS AI generate proxy now requires an authenticated admin/editor session and caps `max_tokens`.

## [Unreleased] — 2026-06-07 — Tailwind-to-scoped-CSS Svelte 5 migration ledger

Branch: `codex/tailwind-to-page-css-migration`. This pass tracks the ongoing one-large-file-at-a-time conversion away from Tailwind-era dynamic markup and legacy Svelte binding patterns toward scoped CSS and current Svelte 5 idioms. Evidence source: Svelte MCP docs/autofixer plus repeatable repo scans for `@apply`, `@reference`, legacy `class:` directives, interpolated class strings, and dynamic style strings. Current hard evidence: `@apply/@reference` is at **0 Svelte files**; the original broader dynamic class/style sweep reports **0 Svelte files**; a secondary multiline/interpolated class-style audit reports **0 Svelte files**; the refined static Tailwind utility scan reports **70 Svelte files** and is tracked in `todo.md`.

Tailwind infrastructure removal is still intentionally tracked as remaining work: the 2026-06-09 zero-reference check still finds Tailwind/Tailwind-adjacent references in `frontend/src/app.css`, `frontend/vite.config.ts`, and `frontend/package.json`, plus historical `@layer` wording in comments.

### Completed migration slices

- Completed CI/deploy warning cleanup batch: upgraded GitHub Actions to Node 24-compatible releases while keeping the project runtime pinned to Node 24.16.0, activated pnpm 11.5.2 through Corepack, added manual CI dispatch for branch verification, suppressed checkout/default-branch and Cloudflare skip-log warning noise, removed the Rust cache action that emitted Node's `punycode` deprecation, moved the Svelte internal Vitest mock to a top-level `vi.mock`, replaced the GSAP-backed animated counter with the documented Svelte 5 `Tween` class, converted Cloudflare SSR bundle offenders to dynamic client imports for GSAP/BlurHash, and disabled Rolldown's plugin timing diagnostic while leaving correctness checks enabled.
- Resolved pasted Vitest failures by aligning CMS checklist, risk disclaimer, and explosive swings alert-card tests with the scoped semantic class contracts introduced during the Tailwind-to-CSS migration.
- Completed `ClassDownloadsSection.svelte`: converted sort button active state to Svelte 5 class composition and moved one-shot client downloads loading from `$effect` to `onMount` with abort cleanup per MCP lifecycle guidance.
- Completed `InventoryField.svelte`: converted legacy class directives/interpolated stock badge classes to Svelte 5 class composition and replaced effect-assigned `Map` state with bindable selection values plus a derived `SvelteMap`.
- Completed `indicators/macd/+page.svelte`: converted hero reveal class binding to Svelte 5 class composition and moved static icon rotation from markup into scoped page CSS.
- Completed `admin/seo/redirects/+page.svelte`: converted filter/status/type badge class bindings to Svelte 5 class composition and moved static table column widths into scoped page CSS.
- Completed `BunnyVideoUploader.svelte`: converted upload/dropzone class directives and dynamic progress width to Svelte 5 class/style composition, then replaced `bind:this` file input control with `$props.id()` plus `bind:files`.
- Completed `FormReport.svelte`: converted variant/tab classes and chart-bar styles to Svelte 5 class/style composition, and replaced the state-mutating report load effect with a derived promise rendered by `{#await}`.
- Completed `admin/popups/+page.svelte`: converted tab/status active classes to Svelte 5 class composition and moved tab counts to derived values instead of inline filters.
- Completed `CtaBlock.svelte`: converted interpolated CTA wrapper classes and generated style strings to Svelte 5 class arrays plus a `style:background-color` directive.
- Completed `MediaAnalytics.svelte`: converted compact/progress/storage styling to Svelte 5 class/style directives, derived repeated rates/storage type data, and made the mount loader a synchronous `onMount` callback.
- Completed `AdminApprovalStatus.svelte`: converted error/status/history styling to Svelte 5 class/style directives and replaced the static approval-note textarea ID with `$props.id()`.
- Completed secondary multiline repair for `behavior/+page.svelte`: converted the surviving multiline timeline bar height string to a Svelte 5 `style:height` directive with a helper-derived percentage.
- Completed secondary multiline repair for `admin/settings/+page.svelte`: converted the maintenance mode row's multiline interpolated class string to Svelte 5 class array composition.
- Completed secondary multiline repair for `BlockEditor.svelte`: converted the draggable block `touch-action`/`will-change` style string to Svelte 5 `style:` directives.
- Completed secondary multiline repair for `admin/crm/deals/+page.svelte`: converted priority and stage badge dynamic style strings to typed helper-driven Svelte 5 `style:` directives.
- Completed secondary multiline repair for `dashboard/day-trading-room/learning-center/+page.svelte`: converted the thumbnail background-image string to a Svelte 5 `style:background-image` directive with a shared fallback thumbnail constant.
- Completed secondary multiline repair for `CommandPalette.svelte`: converted the dynamic command row style string to Svelte 5 `style:` directives, moved focus/animation DOM wiring to attachments, derived the clamped active command index, and replaced the mutable `Map` with `SvelteMap`.
- Completed secondary multiline repair for `SubscriptionsTab.svelte`: converted the interpolated Tailwind-era subscription status badge string to Svelte 5 class composition with scoped semantic status CSS.
- Completed secondary multiline repair for `LeadCaptureModal.svelte`: converted the subscribe button dynamic style string to Svelte 5 `style:` directives, moved modal animation wiring to an attachment, converted delayed display to `onMount`, and added submit auto-close timer cleanup.
- Completed secondary multiline repair for `PricingSection.svelte`: converted pricing toggle/card interpolated class strings to helper-driven Svelte 5 class arrays and moved the selector position string to `style:left`/`style:width` directives.
- Completed secondary multiline repair for `OrdersTab.svelte`: converted the interpolated Tailwind-era order status badge string to Svelte 5 class composition with scoped semantic status CSS.
- Completed secondary multiline repair for `StrategyBuilder.svelte`: converted the remaining Tailwind utility markup to scoped semantic CSS, moved premium and breakeven styling to Svelte 5 class/style composition, and migrated the add-leg GSAP button ref to an attachment.
- Completed secondary multiline repair for `MathOfEdgeCalculator.svelte`: converted the remaining Tailwind utility markup to scoped semantic section CSS and moved risk/expectancy tone state to Svelte 5 class composition.
- Completed secondary multiline repair for `InputPanel.svelte`: converted the remaining Tailwind utility markup to scoped semantic panel CSS and moved option toggle/IV solver state styling to Svelte 5 class composition.
- Completed secondary multiline repair for `MispricingAlert.svelte`: converted the remaining Tailwind utility markup and direction-dependent style strings to scoped semantic alert CSS with Svelte 5 class composition.
- Completed secondary multiline repair for `SyllabusAccordion.svelte`: converted the remaining Tailwind utility markup to scoped semantic syllabus CSS and moved accordion chevron state to Svelte 5 class composition.
- Completed secondary multiline repair for `Table.svelte`: converted the final interpolated Tailwind-era table body classes to Svelte 5 class composition and scoped semantic table CSS, bringing the secondary multiline/interpolated class-style audit scan to zero.
- Completed refined static utility repair for `ImageCropModal.svelte`: converted the remaining local Tailwind utility markup to scoped title, loading, hidden-canvas, and crop-dimension CSS while preserving the existing modal CSS contract.
- Completed refined static utility repair for `CoursesSection.svelte`: converted the homepage course section utility markup to semantic scoped CSS while preserving the January 2026 lazy scroll reveal, GSAP stagger/parallax entrance, cursor spotlight, course hover overlays, CTA sheen, and reduced-motion behavior.
- Completed refined static utility repair for `IndicatorsSection.svelte`: converted the homepage indicator section utility markup to semantic scoped CSS while preserving the January 2026 lazy scroll reveal, animated canvas chart, auto-rotating active indicator, GSAP card stagger, active-card highlighting, and reduced-motion behavior.
- Completed refined static utility repair for dashboard payment methods: converted the remaining Bootstrap/Tailwind-like helper classes in `payment-methods/+page.svelte` to page-owned semantic classes while preserving add-payment actions, responsive account table behavior, delete confirmation modals, and enhanced form submission.
- Completed refined static utility repair for `ResourceViewer.svelte`: converted the resource modal viewer Tailwind utility markup to scoped semantic CSS while preserving secure download tracking, video/PDF/image preview modes, image pan/zoom attachments, sidebar metadata, version-history loading, and dark-mode presentation.
- Completed refined static utility repair for dashboard orders: converted the remaining Bootstrap-like table/action helper classes in `orders/+page.svelte` to page-owned semantic classes while preserving the account orders table, action dropdown, Font Awesome view action, and responsive overflow behavior.
- Completed shared components batch (`ApiNotConnected.svelte`, `BatchOperations.svelte`, `ExportButton.svelte`, `NotificationCenter.svelte`, `RateLimitIndicator.svelte`, `SkeletonLoader.svelte`, `Toast.svelte`, and `admin/ActionsDropdown.svelte`): converted tracked dynamic class/style bindings to Svelte 5 class arrays/objects and `style:` directives, migrated legacy `{@const}` tags to Svelte 5.56 declaration tags, made skeleton chart bars deterministic for SSR, and replaced dropdown document listener/bind:this wiring with documented Svelte elements plus attachments.
- Completed admin utility batch (`ConfirmationModal.svelte`, `RoomSelector.svelte`, `ScheduledPublishing.svelte`, `StatCard.svelte`, and `TabPanel.svelte`): converted tracked class/style bindings to Svelte 5 class arrays/objects and `style:` directives, moved room selector `{@const}` to declaration tags, added stable `$props.id()` dialog/form IDs, focused the confirmation dialog via attachment instead of `bind:this`, and replaced mutable date helper code with timestamp construction.
- Completed analytics/auth batch (`AIInsightsPanel.svelte`, `RetentionCurve.svelte`, `RevenueBreakdown.svelte`, `MobileBackground.svelte`, `TestimonialCarousel.svelte`, and `TypedHeadline.svelte`): converted tracked class/style bindings and legacy declaration tags, moved chart and waterfall values to `style:` directives, made mobile auth background animation data deterministic for hydration safety, and replaced typed headline DOM binding with an attachment.
- Completed block editor utility batch (`DamTabs.svelte`, `DropZone.svelte`, `FoldersSidebar.svelte`, `BlockLayersPanel.svelte`, `DevicePreviewToggle.svelte`, `DropIndicator.svelte`, and `ViewModeToggle.svelte`): converted remaining legacy class directives and interpolated drop-indicator positioning to Svelte 5 class/style directives.
- Completed mixed UI batch (`FloatingTocWidget.svelte`, `SocialShare.svelte`, `AddToCartButton.svelte`, `EnterpriseChart.svelte`, and `PricingSelector.svelte`): converted tracked class/style bindings and pricing declaration tags, added social copy timeout cleanup, replaced chart container `bind:this` with an attachment, removed a placeholder chart update effect flagged by Svelte MCP, and later removed stale placeholder chart state that lint reported as unused.
- Completed CMS advanced/AI batch (`ButtonBlock.svelte`, `CalloutBlock.svelte`, `NewsletterBlock.svelte`, `SocialShareBlock.svelte`, advanced `SpacerBlock.svelte`, `AISummaryBlock.svelte`, and `AITranslationBlock.svelte`): converted tracked class/style bindings to Svelte 5 class arrays/objects and `style:` directives, replaced newsletter mount sync `$effect` with `onMount`, and added copy timer cleanup for share/translation feedback.
- Completed CMS content/interactive batch (`CodeBlock.svelte`, `HeadingBlock.svelte`, `ParagraphBlock.svelte`, `QuoteBlock.svelte`, `AccordionBlock.svelte`, `ButtonsBlock.svelte`, and `TabsBlock.svelte`): converted tracked class/style bindings and accordion declaration tags, moved inline text styling to `style:` directives, cleaned up copy/transition timers, and migrated accordion editable refs from a legacy action to Svelte 5 attachments plus `SvelteMap`.
- Completed CMS interactive/layout batch (`TocBlock.svelte`, `ToggleBlock.svelte`, `ColumnsBlock.svelte`, `DividerBlock.svelte`, `GroupBlock.svelte`, and layout `SpacerBlock.svelte`): converted tracked class directives/interpolated classes to Svelte 5 class arrays/objects, migrated TOC visible-heading state to `SvelteMap`, and added SSR-safe drag listener cleanup to the layout spacer.
- Completed CMS trading/core/courses batch (`PriceAlertBlock.svelte`, `TickerBlock.svelte`, `TradingIdeaBlock.svelte`, `ApiErrorDisplay.svelte`, `CourseCard.svelte`, and courses `VideoUploader.svelte`): converted tracked dynamic class/style bindings and legacy declaration tags to Svelte 5 class arrays/objects, `style:` directives, and declaration tags, and made the video uploader dynamic import use a synchronous `onMount` callback.
- Completed dashboard navigation/updates batch (`Breadcrumbs.svelte`, `DashboardBreadcrumbs.svelte`, `FavoriteButton.svelte`, `FeaturedCards.svelte`, and `LatestUpdates.svelte`): converted tracked dynamic class/style bindings to Svelte 5 class arrays and `style:` directives, moved favorite status loading to `onMount`, and made updates fetching abortable from `onMount` instead of mutating state inside `$effect`.
- Completed dashboard media/sidebar batch (`LoadingState.svelte`, `RightSidebar.svelte`, `TradingRoomDropdown.svelte`, `VideoCard.svelte`, `WatchHistory.svelte`, and `WeeklyWatchlist.svelte`): converted tracked dynamic class/style bindings to Svelte 5 class arrays and `style:` directives, replaced dropdown document querying with an attachment, and made watch history fetching abortable from a synchronous `onMount`.
- Completed dashboard alerts/forms embed batch (`AlertCard.svelte`, `AlertFilters.svelte`, dashboard pagination `Pagination.svelte`, dashboard video `VideoCard.svelte`, and `EmbedCodeGenerator.svelte`): converted tracked dynamic class/style bindings to Svelte 5 class arrays and `style:` directives, and added cleanup for delayed embed copy feedback.
- Completed forms rendering/templates batch (`FormEmbed.svelte`, `FormList.svelte`, `FormRenderer.svelte`, `FormTemplateSelector.svelte`, `QuizField.svelte`, and `RelatedForms.svelte`): converted tracked dynamic class/style bindings to Svelte 5 class arrays and `style:` directives, migrated form visibility tracking to `SvelteSet`, cleaned up redirect/copy timers, made related-form fetching abortable, and made quiz option randomization hydration-stable.
- Completed pro forms calculated/selection batch (`CalculatedField.svelte`, `AccordionTabField.svelte`, `ChainedSelectField.svelte`, `ColorPickerField.svelte`, and `CouponField.svelte`): converted tracked dynamic class/style bindings and legacy declaration tags to Svelte 5 class arrays, declaration tags, and `style:` directives, replaced prop-sync effects with writable derived state where appropriate, and made calculated output derived from calculation state.
- Completed pro forms dynamic/upload batch (`DoubleOptIn.svelte`, `DynamicField.svelte`, `EnhancedCheckbox.svelte`, `FeaturedImageField.svelte`, and `FileUploadField.svelte`): converted tracked dynamic class/style bindings to Svelte 5 class arrays and `style:` directives, replaced prop-sync effects with writable derived state, made dynamic option fetching abortable, moved double-opt-in cooldown to a `SvelteDate`-based derived timer, and migrated file input refs to attachments.
- Completed pro forms steps/privacy/location/Mollie/NPS batch (`FormStepField.svelte`, `GDPRField.svelte`, `GeolocationAddress.svelte`, `MolliePayment.svelte`, and `NPSField.svelte`): converted tracked dynamic class/style bindings to Svelte 5 class arrays and `style:` directives, migrated step tracking to `SvelteSet`, and moved geolocation auto-detect into `onMount` with writable derived address state.
- Completed pro forms payment batch (`PaddlePayment.svelte`, `PayPalPayment.svelte`, `PaymentField.svelte`, and `PaystackPayment.svelte`): converted tracked class bindings to Svelte 5 class arrays, moved Paddle SDK setup into synchronous `onMount`, and migrated PayPal button container lifecycle from `bind:this`/effect wiring to an attachment.
- Completed pro forms publishing/Razorpay batch (`PhoneIntlField.svelte`, `PostContentField.svelte`, `PostExcerptField.svelte`, `PostTitleField.svelte`, and `RazorPayPayment.svelte`): converted tracked class/style bindings to Svelte 5 class arrays and `style:` directives, replaced prop-sync effects with writable derived state, moved rich-text editor DOM wiring to an attachment, and used top-level Svelte document event handling for the phone country picker.
- Completed pro forms controls/Square batch (`RepeaterField.svelte`, `SignatureField.svelte`, `SquarePayment.svelte`, `TaxonomyField.svelte`, and `ToggleField.svelte`): converted tracked class/style bindings to Svelte 5 class arrays and `style:` directives, replaced sync effects with writable derived state or `onMount`, migrated canvas/Square DOM wiring to attachments, and used `SvelteMap` for taxonomy tree construction.
- Completed icon/downloads/layout/dropzone batch (`RtpIcon.svelte`, `PlatformDownloads.svelte`, `AppSidebar.svelte`, `MarketingShell.svelte`, and media `DropZone.svelte`): converted tracked interpolated classes and class directives to Svelte 5 class arrays/objects while preserving component APIs.
- Completed media grid/upload/preview batch (`FolderTree.svelte`, `ImageComparisonSlider.svelte`, `MediaGrid.svelte`, `MediaUpload.svelte`, `ResponsivePreview.svelte`, and `UploadDropzone.svelte`): converted tracked class/style bindings and legacy declaration tags to Svelte 5 class arrays, declaration tags, and `style:` directives, moved comparison/file input refs to attachments, and used `SvelteMap` for upload progress.
- Completed patterns/resources initial batch (`DataTable.svelte`, `EmptyState.svelte`, `StatCard.svelte`, resources `FavoriteButton.svelte`, and `RecentlyAccessed.svelte`): converted tracked class/style bindings and legacy declaration tags to Svelte 5 class arrays/objects, declaration tags, and `style:` directives, and moved resource initial loading from `$effect` to `onMount` with writable derived state.
- Completed resources analytics/card/grid/list batch (`ResourceAnalytics.svelte`, `ResourceCard.svelte`, `ResourceGrid.svelte`, and `StockListViewer.svelte`): converted tracked class/style bindings and legacy declaration tags to Svelte 5 class arrays, declaration tags, and `style:` directives, and moved resource analytics/grid initial loading from `$effect` to `onMount` with writable derived state plus search timeout cleanup.
- Completed marketing sections batch (`AlertServicesSection.svelte`, `LatestBlogsSection.svelte`, `MentorshipSection.svelte`, `SocialMediaSection.svelte`, `TradingRoomsSection.svelte`, and `WhySection.svelte`): converted tracked class/style bindings and legacy declaration tags to Svelte 5 class arrays, declaration tags, and `style:` directives for mouse-position custom properties, accent classes, and dynamic backgrounds.
- Completed SEO/trader/live badge batch (`SeoAnalyzer.svelte`, `TraderNav.svelte`, and `LiveStreamBadge.svelte`): converted tracked class/style bindings and legacy declaration tags to Svelte 5 class arrays/objects, declaration tags, and `style:` directives, made SEO analysis refresh event-safe, and prevented live badge reconnect timers after teardown.
- Completed UI primitives/widgets batch (`Badge.svelte`, `BatchOperations.svelte`, `BlurHashImage.svelte`, `Button.svelte`, and `DashboardWidgetManager.svelte`): converted tracked interpolated classes and class directives to Svelte 5 class arrays/objects, moved dynamic image sizing to `style:` directives, and migrated cached image detection from `bind:this`/`$effect` to an attachment.
- Completed UI date/stats/export/dropzone batch (`DatePicker.svelte`, `EnterpriseStatCard.svelte`, `EnterpriseStatsGrid.svelte`, `ExportButton.svelte`, and `FileDropZone.svelte`): converted tracked class directives/interpolated classes to Svelte 5 class arrays/objects and declaration tags, moved progress/transition values to `style:` directives, replaced DOM refs/effects with attachments, and moved stat icon typing to Svelte 5 `Component`.
- Completed remaining UI overlay/loading batch (`Modal.svelte`, `NotificationPanel.svelte`, `SkeletonLoader.svelte`, `ThumbnailSelector.svelte`, `Toast.svelte`, `Tooltip.svelte`, and `UploadProgress.svelte`): converted tracked class/style bindings and legacy declaration tags to Svelte 5 class arrays/objects, declaration tags, and style directives, moved modal/tooltip/notification DOM lifecycles to attachments or Svelte document events, and made modal/tooltip IDs stable with `$props.id()`.
- Completed video/workflow/consent batch (`RelatedVideos.svelte`, `WorkflowAnalytics.svelte`, `WorkflowNode.svelte`, `ConsentBanner.svelte`, `ConsentSettingsButton.svelte`, and `TemplatePreviewCard.svelte`): converted tracked class/style bindings and legacy declaration tags to Svelte 5 class arrays/objects, declaration tags, and style directives, converted related-video loading to a derived promise/await block, moved workflow reloads to explicit range handlers, and replaced consent settings effects with store subscriptions plus timer cleanup.
- Completed monitoring/options initial batch (`performance-dashboard.svelte`, `DataSourceBadge.svelte`, `LiveDataToggle.svelte`, `ResultsBar.svelte`, `ScenarioEngine.svelte`, and `StrategyPresets.svelte`): converted tracked class/style bindings to Svelte 5 class arrays and style directives, migrated calculator DOM animation refs from `bind:this`/`$effect` to attachments, and preserved the calculator CSS variable styling system.
- Completed options charts/export controls batch (`TickerSearch.svelte`, `TimeMachine.svelte`, `VisualizationTabs.svelte`, charts `Surface3D.svelte`, and export `ExportMenu.svelte`): converted tracked class/style bindings and legacy declaration tags to Svelte 5 style directives and declaration tags, migrated dropdown/menu animation refs from `bind:this`/`$effect` to attachments, and moved time-machine playback cleanup to `onDestroy`.
- Completed options export/growth/saved/UI batch (`ExportPNG.svelte`, `WatermarkOverlay.svelte`, `ConfigCard.svelte`, `SaveConfigModal.svelte`, `AnimatedNumber.svelte`, and `AnimatedSlider.svelte`): converted tracked dynamic style/class bindings and legacy declaration tags to Svelte 5 class arrays, declaration tags, and style directives, moved export/save modal reset animations to attachments, and replaced effect-driven focus/number display with attachments and derived values.
- Completed options UI controls batch (`ConfirmDialog.svelte`, `GlassCard.svelte`, `InfoTooltip.svelte`, `MetricCard.svelte`, `SkeletonLoader.svelte`, `StrategyLegRow.svelte`, and `Toast.svelte`): converted tracked dynamic class/style bindings and legacy declaration tags to Svelte 5 class arrays, declaration tags, and style directives, migrated dialog/card/row/toast animation refs from effects/actions to attachments, and moved toast auto-dismiss timers onto per-toast attachments.
- Completed workbench/layout/error batch (workbench `+page.svelte`, `ComponentTree.svelte`, `SnippetEditor.svelte`, root `+layout.svelte`, and admin `+error.svelte`): converted tracked class/style bindings to Svelte 5 class objects and style directives, moved workbench URL initialization to `onMount`, and moved admin error logging out of `$effect`.
- Completed admin blog taxonomy/edit batch (`NotificationsList.svelte`, category/tag `CategorySection.svelte`, `TagSection.svelte`, `ToastNotification.svelte`, and edit panels `CategoriesPanel.svelte`, `ContentEditorPanel.svelte`, `FeaturedImagePanel.svelte`, and `TagsPanel.svelte`): converted tracked class/style bindings and legacy declaration tags to Svelte 5 class arrays/objects, declaration tags, and style directives.
- Completed admin contacts/coupons initial batch (contacts `+page.svelte`, coupons `CouponCard.svelte`, `CouponsFiltersBar.svelte`, and create `CouponBasicFields.svelte`/`CouponRestrictions.svelte`): converted tracked class directives to Svelte 5 class objects for lead scores, coupon status/expiry, filter tabs, discount type toggles, and restriction tabs.
- Completed admin coupon edit batch (edit `CouponBasicFields.svelte`, `CouponPageHeader.svelte`, `CouponSchedule.svelte`, `CouponUsageLimits.svelte`, and `CouponValidationAlerts.svelte`): converted tracked class directives and alert severity class interpolation to Svelte 5 class arrays/objects.
- Completed admin courses header/progress batch (edit `CourseHeader.svelte`, `CourseTabs.svelte`, and create `CompletionProgress.svelte`/`QualityScoreCard.svelte`): converted tracked status/tab class directives, validation status class interpolation, progress width strings, and SVG dasharray interpolation to Svelte 5 class/style/attribute composition.
- Completed admin CRM contacts detail batch (`ContactHeader.svelte`, `EmailsPanel.svelte`, and `OverviewPanel.svelte`): converted tracked status/email interpolated classes and tag color style strings to Svelte 5 class arrays, declaration tags, and `style:` directives.
- Completed admin CRM deals detail batch (deal `+page.svelte`, `DealHeader.svelte`, `DealValueCard.svelte`, `OverviewTab.svelte`, `StageChangeModal.svelte`, `StageProgress.svelte`, and `Toast.svelte`): converted tracked tab/stage/toast class directives and interpolations, dynamic color styles, progress widths, CSS custom properties, and legacy declaration tags to Svelte 5 class arrays, `style:` directives, derived helper values, and declaration tags.
- Completed admin email campaign report batch (`AbTestResults.svelte`, `CampaignOverview.svelte`, `DeviceBreakdown.svelte`, `EngagementChart.svelte`, `EngagementQuality.svelte`, and `GeoDistribution.svelte`): converted tracked winner/status/toggle/bar class bindings, dynamic width/height strings, and legacy declaration tags to Svelte 5 class arrays, declaration tags, and `style:` directives.
- Completed admin email settings/list/templates batch (SMTP `+page.svelte`, subscribers `SubscribersTable.svelte`, and templates `+page.svelte`): converted tracked alert/status class interpolation, active badge directives, and score-bar width strings to Svelte 5 class arrays and `style:` directives.
- Completed admin indicators detail batch (`IndicatorFilesTab.svelte`, `IndicatorHeader.svelte`, `IndicatorTabs.svelte`, and `IndicatorVideosTab.svelte`): converted tracked active/published/draft class directives to Svelte 5 class arrays/objects.
- Completed admin media utility batch (`ContextMenu.svelte`, `PageHeader.svelte`, `StatsPanel.svelte`, `ToastContainer.svelte`, and `UploadQueue.svelte`): converted tracked menu position styles, view/status/toast class directives/interpolations, and progress width strings to Svelte 5 class arrays and `style:` directives.
- Completed admin members detail/list batch (member detail `EmailsTab.svelte`, `ExtendMembershipModal.svelte`, `MemberHeader.svelte`, `MemberStatsGrid.svelte`, `TagModal.svelte`, plus list `ImportModal.svelte` and `StatsGrid.svelte`): converted tracked status/icon/label interpolated classes, selected/has-file directives, and sparkline height strings to Svelte 5 class arrays and `style:` directives.
- Completed admin orders batch (`OrderDetailModal.svelte`, `OrdersTable.svelte`, and `OrdersToolbar.svelte`): converted tracked status badge class interpolation and filter active directive to Svelte 5 class arrays.
- Completed admin products edit/create batch (edit and create `ProductBasicFields.svelte`, `ProductPreviewCard.svelte`, `ProductPricingFields.svelte`, and `ProductTypeSelector.svelte`): converted tracked form error/active/selected class directives, preview badge background strings, CSS custom property strings, and legacy declaration tags to Svelte 5 class arrays, `style:` directives, and declaration tags.
- Completed admin resources/schedules batch (resources `BulkOperationsModal.svelte`/`RoomTabs.svelte` and schedules `RoomSelector.svelte`/`ScheduleEventCard.svelte`): converted tracked active/danger/state class directives, room color styles, room-type class interpolation, and legacy declaration tags to Svelte 5 class arrays, `style:` directives, and declaration tags.
- Completed admin SEO batch (`404-monitor/+page.svelte`, `analytics/+page.svelte`, `meta/+page.svelte`, `news-sitemap/+page.svelte`, and `schema/+page.svelte`): converted tracked hit/trend/entity/score/status/type class directives and interpolations plus legacy declaration tags to Svelte 5 class arrays/objects and declaration tags.
- Completed admin trading-room batch (trading rooms `+page.svelte`, `CloseTradeModal.svelte`, `PageHeader.svelte`, `TabNavigation.svelte`, and `WeeklyVideoPanel.svelte`): converted tracked room/thumbnail style strings, direction/tab class directives, and legacy declaration tags to Svelte 5 class arrays, `style:` directives, and declaration tags.
- Completed public/account/day-trading route batch (`behavior/+page.svelte`, `classes/tax-loss-harvest-c/+page.svelte`, account coupons/payment-methods/subscriptions pages, daily videos, trader store, trading strategies, and day-trading video detail pages): converted tracked active/default/expired/featured/status class bindings and dynamic width/background/category/difficulty styles to Svelte 5 class arrays and `style:` directives.
- Completed explosive swings analytics period batch (analytics `+page.svelte` and `DateRangePicker.svelte`): converted tracked period active class directives to Svelte 5 class arrays.
- Completed explosive swings analytics chart/table batch (`DrawdownChart.svelte`, `EquityCurveChart.svelte`, `MetricCard.svelte`, `MonthlyReturnsChart.svelte`, `SetupBreakdown.svelte`, `StreakIndicator.svelte`, `TickerHeatmap.svelte`, and `TickerPerformanceTable.svelte`): converted tracked class/style bindings to Svelte 5 class arrays and `style:` directives, migrated legacy declaration tags, and replaced chart container resize wiring with attachments.
- Completed remaining explosive swings batch (core components, search cards/filters, trades skeleton/stats, favorites, and watchlist pages): converted tracked class/style bindings to Svelte 5 class arrays and `style:` directives, moved modal body-lock/focus lifecycle to an attachment, and moved alert toast timers from `$effect` to `onMount` cleanup.
- Completed final route batch (admin CRM logs, workflows, weekly watchlist, small-account mentorship, SPX Profit Pulse, account pages, mission calculator, and pricing): converted the last tracked declaration tags, class directives/interpolations, and dynamic style strings to Svelte 5 declaration tags, class arrays/objects, and `style:` directives, bringing the broad dynamic class/style migration scan to zero.
- `c536dda64` Clean site health background classes.
- `0032efc91` Modernize admin settings class composition.
- `65fff3755` Modernize board detail dynamic styling.
- `92a1e19fa` Modernize abandoned cart dynamic styling.
- `cefa85b36` Modernize automation detail styling.
- `6e018e80e` Modernize contact detail class handling.
- `eb42c7876` Modernize datasource page dynamic styling.
- `1b489ef0c` Modernize CRM deals dynamic styling.
- `26ec8d617` Modernize admin dashboard class composition.
- `d47db2644` Modernize admin blog status classes.
- `4858ad4cd` Modernize asset manager dynamic styling.
- `2bf007c46` Modernize block editor class composition.
- `0fbca9d03` Modernize SPX alert page dynamic styling.
- `bce717ccf` Modernize navbar dynamic styling.
- `36a2dc8bc` Modernize day trading room dynamic styling.
- `df8b28c9f` Modernize VideoEmbed dynamic styling.
- `2393b464d` Modernize small accounts page styling.
- `c4d42d017` Modernize swing trading page styling.
- `90505bcec` Modernize block settings panel styling.
- `e0108c4f8` Modernize member form modal styling.
- `9d7c1d783` Modernize admin media page styling.
- `44f033fb1` Modernize about page icon class styling.
- `c1c018176` Modernize explosive swings page styling.
- `83eb8e388` Modernize past members page styling.
- `38674e355` Modernize global component library styling.
- `da34af91e` Modernize memberships page styling.
- `2aaf57377` Modernize admin connections page styling.
- `4b254bb8f` Modernize CRM templates toast styling.
- `6a3a8fba3` Modernize CRM lead detail styling.
- `9b267c75a` Modernize course detail drawer styling.
- `744b59b8f` Modernize admin categories page styling.
- `fe9559197` Modernize high octane scanner badges.
- `52ea78418` Modernize hero binding syntax.
- `326f0c98d` Modernize popup creation preview styles.
- `356d12e48` Modernize popup modal styling bindings.
- `dc57e424d` Modernize weekly publish modal bindings.
- `768820da1` Modernize gallery block bindings.
- `25082f7ce` Modernize mission page pillar classes.
- `0c354db3e` Modernize video upload modal reactivity.
- `325ab08c7` Modernize SEO analyzer bindings.
- `0847a8eb1` Modernize dashboard sidebar bindings.
- `41199e6ca` Modernize scheduling panel bindings.
- `80df09e4c` Modernize CRM leads page bindings.
- `0842c9246` Modernize member detail drawer bindings.
- `8b4426860` Modernize courses page bindings.
- `5b206ad7b` Modernize consent settings bindings.
- `8bd9e9f6b` Modernize weekly hero bindings.
- `2468a2977` Modernize admin members page bindings.
- `2514262c4` Modernize email campaigns page bindings.
- `0783ba210` Modernize automation edit page bindings.
- `b7f44f88b` Modernize churned members page bindings.
- `b36701519` Modernize image block bindings.
- `94a7b4fee` Modernize day trading course page bindings.
- `7ac82f449` Modernize revision history bindings.
- `09b4acb94` Modernize subscription drawer bindings.
- `f53890721` Modernize ETF resource page bindings.
- `e2d09c9d7` Modernize dashboard page bindings.
- `9ce0b653c` Modernize login form attachments.
- `dfbc97d2f` Modernize blog create page bindings.
- `2065a5c3d` Modernize CRM sequences page bindings.
- `b765a465a` Modernize AI assistant bindings.
- `ffaaef32e` Modernize admin toolbar bindings.
- `f31b10b30` Modernize form field renderer bindings.
- `1144f654b` Modernize countdown timer bindings.
- `bbb70be8e` Modernize media analytics page bindings.
- `a1e519fd4` Modernize admin analytics page bindings.
- `81f1400e5` Modernize weekly video uploader bindings.
- `80a0e90ea` Modernize image uploader bindings.
- `8c3b94903` Modernize preset picker bindings.
- `7e02c02f9` Modernize mentorship page accordion bindings.
- `baf73647e` Modernize admin watchlist dynamic bindings.
- `de5fd0261` Modernize checkout thank-you status binding.
- `120236fe1` Modernize stock indexes FAQ binding.
- `6fb86bdea` Modernize register page lifecycle bindings.
- `9b4cae95e` Modernize course form modal bindings.
- `adf81f179` Modernize webhook edit page bindings.
- `3eab58bf6` Modernize admin courses page bindings.
- `5ca370c9f` Modernize dashboard indicator detail bindings.
- `46dde3b88` Modernize automation create page bindings.
- `77d62a1b0` Modernize day trading start accordion bindings.
- `370ebf85f` Modernize swing trading start accordion bindings.
- `a018dded3` Modernize swing trading course reveal bindings.
- `8aa315e88` Modernize CRM contact status binding.
- `544da3d89` Modernize consent banner designer class bindings.
- `bec3d83dd` Modernize image crop modal bindings.
- `96b8acea7` Modernize segment detail drawer bindings.
- `d655efd6c` Modernize virtual block list bindings.
- `f63c74f36` Modernize Bing SEO status class.
- `75e35ea39` Modernize member analytics chart bindings.
- `8315a5fb7` Modernize subscription form modal bindings.
- `15b87f343` Modernize admin SEO dashboard bindings.
- `87e1f65b7` Modernize template editor tab bindings.
- `34db914e1` Modernize small account start page bindings.
- `f9cdf559c` Modernize day trading learning center styles.
- `84bdc227c` Modernize admin member subscriptions bindings.
- `d845ca368` Modernize trade entry manager bindings.
- `fef2652e6` Modernize small account trader store detail page.
- `f18c50868` Modernize day trading trader store detail page.
- `1d0a50318` Modernize CRM webhooks page bindings.
- `01c065831` Modernize author block bindings.
- `41fefb1f1` Modernize media upload hub bindings.
- `a5507f58d` Modernize account sessions bindings.
- `37b3ff37f` Modernize chart block bindings.
- `34368c15a` Modernize webhook creation bindings.
- `64d634ee2` Modernize service members page bindings.
- `40e946cf2` Modernize popup display bindings.
- `a06452a04` Modernize small account learning center bindings.
- `dba7c532c` Modernize trade alert modal bindings.
- `7ca2e23ac` Modernize testimonial block bindings.
- `1d8dfea27` Modernize popup renderer styling.
- `2af7de18a` Modernize video analytics dashboard bindings.
- `505cef061` Modernize CRM tags page bindings.
- `86b2055d0` Modernize checklist block class bindings.
- `751cffbae` Modernize blog article block styling.
- `ca1666775` Modernize class videos bindings.
- `3e7d9279b` Modernize daily videos page bindings.
- `45a7af0c5` Modernize video uploader bindings.
- `69ebbea74` Modernize multi-step form renderer bindings.
- `0cdcf4141` Modernize duplicate detector bindings.
- `ade2908e2` Modernize risk disclaimer block bindings.
- `5954573fd` Modernize admin member detail bindings.
- `2cf3e4eb5` Modernize consent banner bindings.
- `e298a5ca0` Modernize behavior analytics bindings.
- `595a7d0d9` Modernize abandoned carts bindings.
- `681f1cae4` Modernize block error boundary classes.
- `c5db04ef7` Modernize performance dashboard bindings.
- `ac9ed96ed` Modernize media library selection bindings.
- `23cc6d364` Modernize smart links bindings.
- `dd2502e26` Modernize service connection status styles.
- `6b4e8f310` Migrate form styler classes to scoped CSS.
- `acbbe6dcf` Modernize consent dashboard category badges.
- `03b6d6d4e` Modernize explosive swings dashboard bindings.
- `2e4bd3293` Modernize SEO reports page bindings.
- `f09e833b9` Modernize admin indicators filters and status classes.
- `1d048060d` Modernize video sitemap dynamic styling.
- `992ecc991` Modernize form AI assistant dynamic styling.
- `b4578c7ec` Modernize cookie consent class composition.
- `e45a9b79d` Modernize alerts page service card classes.
- `4153f51a3` Modernize connection health panel bindings.
- `778bab38a` Modernize dashboard layout class binding.
- `97c26b3b6` Modernize pull quote block class bindings.
- `ec305b20d` Modernize store locator card class binding.
- `584d4954d` Modernize dashboard classes progress style.
- `7301d5b12` Modernize form analytics dashboard bindings.
- `24008f1dd` Modernize image SEO page bindings.
- `a71205643` Modernize form import export class bindings.
- `877c482bf` Modernize CRM campaigns status classes.
- `01d18d69c` Modernize dashboard widget manager bindings.
- `5200857dd` Modernize class downloads bindings.
- `1104971b8` Modernize block inserter class bindings.
- `5dfd8ba03` Modernize blog table of contents bindings.
- `0584f3ac2` Modernize media preview bindings.
- `dc1d8163a` Modernize video block bindings.
- `12fab50be` Modernize explosive swings alert card bindings.
- `c89e86f2e` Modernize close position modal bindings.
- `fa20a16b0` Modernize CRM managers tab bindings.
- `90cf550bb` Modernize CRM segments status binding.
- `6a4f02161` Modernize quiz player bindings.
- `a3dacaaa0` Modernize CRM tag detail styling.
- `634afc9c1` Modernize trading room archive bindings.
- `a86da3ac4` Modernize SPX learning center bindings.
- `feb0e8655` Modernize list block bindings.
- `d7d334b39` Modernize bulk edit modal bindings.
- `371744a3b` Modernize audio block bindings.
- `81d53f4df` Modernize consent preferences modal bindings.
- `fa2144a0c` Modernize HTML block class bindings.
- `408d7b1be` Modernize admin products bindings.
- `4cd010f06` Modernize form collaborators bindings.
- `0992feea6` Modernize consent template tab binding.
- `654e1f5f2` Modernize form embed generator bindings.
- `5f79bfcd7` Modernize Bunny video player bindings.
- `1f1781a43` Modernize reset password bindings.
- `0eb58d4d1` Modernize optimized video card bindings.
- `09a7b9ba6` Modernize consent banner renderer bindings.
- `7b40cfe94` Modernize bulk upload queue bindings.
- `d66b4892b` Modernize explosive swings trades table bindings.
- `b3d88942c` Modernize explosive swings video grid style binding.
- `e1c33fc30` Modernize module form modal class binding.
- `190c5251c` Modernize recurring campaigns status classes.
- `722920c96` Modernize daily video page bindings.
- `14bd7f6d1` Modernize repeater field class and style bindings.
- `fcc76996d` Modernize RSI page visibility class bindings.
- `59c99e29d` Modernize explosive swings start accordion bindings.
- `bd02c5824` Modernize explosive swings alerts class bindings.
- `47c38925f` Modernize explosive swings performance summary style bindings.
- `0f9fbc283` Modernize courses section dynamic styling.
- `c02f2dee2` Modernize watchlist page class bindings.
- `2ad0b8417` Modernize campaign report refresh bindings.
- `efe552014` Modernize risk management hero reveal binding.
- `7e87f3024` Modernize submissions list selection bindings.
- `3259c1f23` Modernize Authorize.net payment bindings.
- `59008886a` Modernize options trading hero binding.
- `cc0838ccf` Modernize course reviews bindings.
- `46f4fb354` Modernize admin sidebar class bindings.
- `476e179f5` Modernize SEO meta editor tab binding.
- `6c28dd8c8` Modernize dashboard video detail bindings.
- `24169a88a` Modernize room chat bindings.
- `8d3f63440` Modernize CRM settings tab binding.
- `da68ddbfe` Modernize address autocomplete bindings.
- `c8a491b63` Modernize command palette bindings.
- `39f892dec` Modernize account order detail bindings.
- `6c7291276` Modernize CRM lists filter bindings.
- `0faa6f1d8` Modernize indicators section class composition.
- `0f9e42fc1` Modernize explosive swings archive year filter.
- `0fcfd62d9` Modernize repeater field bindings.
- `09bfba573` Modernize related posts block class composition.
- `6660ed488` Modernize performance overlay bindings.
- `8d6ace7b5` Modernize SEO keywords dynamic bindings.
- `272650cfe` Modernize CRM import export class bindings.
- `e85e83760` Modernize high octane scanner interval bindings.
- `cf06d5df4` Modernize video chapters editor class binding.
- `63a136a0b` Modernize swing trading video thumbnail binding.
- `7a3d1c2e0` Harden blog edit code block serialization.
- `494e3cfab` Modernize explosive swings resource link bindings.
- `1cba44b42` Modernize email settings alert classes.
- `484152628` Modernize options chain dynamic styles.
- `797b5baf7` Modernize explosive swings export menu bindings.
- `8b55dfc52` Modernize resource viewer dynamic bindings.
- `225cec8b9` Modernize trading hero background bindings.
- `2bc36241d` Modernize video transcript bindings.
- `32e76067f` Modernize explosive swings video card bindings.
- `67835bd7a` Modernize upload progress dynamic styles.
- `20e4cf177` Modernize room notification class composition.
- `585b21128` Modernize trading room header dropdown bindings.
- `9b489b493` Modernize performance overview class bindings.
- `95981991b` Modernize theme customizer dynamic styles.
- `e30575f1e` Modernize form analytics chart styles.
- `c62958faf` Modernize explosive swings video library bindings.

### Validation standard for each completed slice

- Svelte MCP `svelte_autofixer` runs on every edited `.svelte` file until it returns `issues: []` and `suggestions: []`, unless a documented false positive is intentionally preserved.
- Targeted file scan must return no remaining `@apply`, `@reference`, legacy `class:`, interpolated class strings, or interpolated dynamic style strings for the file being completed.
- Full gates run before commit: `pnpm --dir frontend check`, `pnpm --dir frontend format:check`, `git diff --check`, `pnpm --dir frontend lint`, and `pnpm --dir frontend build`.

### Dependency/runtime refresh — 2026-06-08

- Refreshed the JavaScript, Rust, Docker, and CI pins against the latest registry/toolchain data available on 2026-06-08 while keeping Node on the latest LTS release: Node **24.16.0** remains the repo-wide runtime (`engines`, `.node-version`, `.nvmrc`, CI, Cloudflare workflow), and pnpm is now pinned to **11.5.2** with the verified SHA-512 package-manager hash.
- Updated Svelte/SvelteKit-facing packages and lockfiles to current releases, including **svelte 5.56.3**, **@sveltejs/kit 2.63.0**, **wrangler 4.98.0**, **@types/node 25.9.2**, DOMPurify packages, PayPal JS, Anthropic SDK, and the internal `svelte-click-to-source` package.
- Updated backend crate pins and `Cargo.lock` to current crates.io releases, then migrated the affected API changes (`hmac::KeyInit`, `sha2` digest formatting via `hex`) so `cargo check` and clippy stay green.
- Updated local/runtime service images to **Postgres 18.4 Alpine**, **Redis 8.8.0 Alpine**, and **Meilisearch v1.46.0**, and aligned the API Docker builder image with **Rust 1.96**.
- Added a pnpm peer override documenting that `vite-plugin-devtools-json@1.0.0` is the latest release and works with Vite 8 despite its stale peer range.
- Follow-up after rebasing `main`: fixed reintroduced member-indicator HMAC constructors for `hmac` 0.13 by importing `KeyInit` and calling `Hmac::<Sha256>::new_from_slice(...)`.
- Validation: `pnpm -r outdated --format json` returned `{}`, `pnpm peers check` passed, crates.io manifest audit returned `[]`, `SQLX_OFFLINE=true cargo check`, `SQLX_OFFLINE=true cargo clippy --all-targets -D warnings`, `pnpm --dir frontend check`, `lint`, `build`, `format:check`, `docker compose config`, and `git diff --check` passed.

## [Unreleased] — 2026-06-02 — Dependency upgrade: full toolchain + package refresh to latest (Node LTS pinned), breaking-change migrations, zod→valibot consolidation

Every library, package, and dependency bumped to its latest version as of 2026-06-02 (verified against npm / docs.rs / crates.io — no assumptions), **except Node**, which is pinned to the latest LTS. All major-version bumps were migrated through their breaking changes; the backend quality gate is green throughout (`cargo check --all-targets`, `cargo clippy --all-targets -D warnings`, `cargo fmt`, and the no-DB tests `utils_test` 18/18 + `stripe_test` 19/19).

### Toolchain & runtimes

- **Node** → **24.16.0** (latest LTS "Krypton", released 2026-05-21); `.nvmrc`, both `package.json#engines`, and the CI `NODE_VERSION` env updated. **pnpm** stays the sole package manager, pinned `11.5.2` (`packageManager` field is the single source of truth; CI/deploy comments corrected from the stale `11.1.2`).
- **Rust** → **1.96.0** (current stable); `rust-toolchain.toml` channel and CI `RUST_VERSION` updated. Local rustup hygiene: removed 5 stale toolchains and reinstalled `nightly` cleanly, resolving the `clippy-preview … bin/cargo-clippy` install conflict and the failed `nightly` update.

### Frontend — notable package bumps (`frontend/package.json`)

- Build/test core: **vite 6→8**, **vitest 3→4** (+ `@vitest/browser-playwright`, `@vitest/coverage-v8` 4), **typescript 5→6**, **eslint 9→10** (+ `eslint-config-prettier`, `eslint-plugin-svelte`, `typescript-eslint`), **@eslint/js 10.0.1** (note: `@eslint/js` latest is 10.0.1 while `eslint` is 10.4.1 — separate release lines), **svelte 5.56.1**, **@sveltejs/kit 2.62.0**, **@sveltejs/vite-plugin-svelte 6→7**, **@sveltejs/adapter-cloudflare 7.2.8**, **wrangler 4.97.0**, **prettier 3.8.3**, **prettier-plugin-svelte 3→4**, **playwright 1.60.0**.
- App deps: **zod removed** (see below), **valibot 1.4.1**, **@stripe/stripe-js 7→9.7.0**, **@anthropic-ai/sdk 0.100.1**, **three 0.184** (+ `@types/three`), **gsap 3.15.0**, **web-vitals 4→5.3.0**, **typed.js 2→3**, **isomorphic-dompurify 2→3.15.0**, **dompurify 3.4.7**, **bits-ui 2.18.1**, **tailwind-variants 1→3.2.2**, **tailwind-merge 3.6.0**, **@types/node 25.9.1**.
- Internal `svelte-click-to-source` package bumped in lockstep (vite 8, typescript 6, tsup 8.5.1, svelte 5.56.1) and its `vite` peer range widened to `^8`.

### Backend — Rust crate bumps + breaking-change migrations (`api/Cargo.toml`)

- **sqlx 0.8 → 0.9** — the big one. 0.9 makes dynamic SQL a compile error: `query`/`query_as`/`query_scalar`/`query_*_with`/`raw_sql` now require `&'static str` or an explicit `AssertSqlSafe` wrapper. **118 call sites** across ~40 route/service files were audited (every one interpolates only whitelisted sort columns/directions or enum-mapped identifiers, with all user values bound as `$N`) and wrapped with `sqlx::AssertSqlSafe`. No dynamic user input reaches a query string.
- **PE7 Resilient Connection Retry** — `Database::new()` and `RedisService::new()` now implement exponential backoff retry (10 attempts, 500ms→8s backoff for DB; 8 attempts, 300ms→5s for Redis). This prevents the brittle "pool timed out while waiting for an open connection" crash when docker-compose services race during startup. Structured tracing events (`db_connect_initial_failed`, `db_connect_retry`, `db_connected_after_retry`, `redis_*` equivalents) provide observability. Connection verified with `SELECT 1` (DB) and `PING` (Redis) before returning.
- **rand 0.8 → 0.10** — `thread_rng()` → `rng()`, `.gen()/.gen_range()` → `.random()/.random_range()`, the `Rng` trait → `RngExt`, and `rand::distributions` → `rand::distr`. Fixed across 6 files (`utils/mod.rs`, `services/mfa.rs`, oauth/connections crypto, admin member crud).
- **reqwest 0.12 → 0.13** — the `rustls-tls` feature is now `rustls`, and `form`/`query` moved behind their own features; feature list updated accordingly.
- **jsonwebtoken 9 → 10** — verified compatible with the existing JWT helpers (the no-DB JWT test suite, incl. alg-none rejection / expiry / type segregation, passes).
- **axum-extra 0.10 → 0.12.6**, **axum pinned 0.8.9** — axum 0.8 dropped the blanket `Option<T>: FromRequestParts`; `ConnectInfo` only implements `FromRequestParts`, so `Option<ConnectInfo<SocketAddr>>` no longer compiles as a handler arg. Added a small infallible **`ClientAddr`** extractor (`routes/auth/helpers.rs`) that reads the `ConnectInfo`/`MockConnectInfo` extension and yields `Option<SocketAddr>`, preserving the exact prod/test rate-limit semantics; migrated the 4 auth handlers (register, login, forgot/reset-password).
- Other bumps: **tokio 1.52.3**, **tower-http 0.6.11**, **redis 0.29 → 1.2.2**, **rust_decimal 1.42**, **uuid 1.23**, **regex 1.12**, **thiserror 1 → 2**, **bcrypt 0.18 → 0.19**, **aws-sdk-s3 1.135 / aws-config 1.8**, **meilisearch-sdk 0.28 → 0.33**, **csv 1.4**, **axum-test 14 → 20** (dev), **subtle 2.6**, **lazy_static 1.5**.
- Lint: clippy 1.96 newly fires `manual_async_fn` on the hand-written `FromRequest(Parts)` impls (User/OptionalUser/AdminUser/SuperAdminUser/ValidatedJson) whose explicit `-> impl Future + Send` bound is intentional; suppressed with a targeted `#[allow(clippy::manual_async_fn)]` on each rather than reflowing the bodies.

### Tailwind v4 utility renames

Updated **63 deprecated class usages across 22 files** to the v4 names the linter flags: `bg-gradient-to-*` → `bg-linear-to-*`, `bg-[size:X]` → `bg-size-[X]`, `[mask-image:X]` → `mask-[X]`.

### Validation library consolidation — zod removed, valibot standardized

The repo had **both** `zod` and `valibot` installed. Audit: **valibot** is the real validation layer (13 active files — every `*.remote.ts` remote function + `lib/shared/schemas/`), while **zod** appeared in only **2 files** (`lib/components/blog/BlockEditor/validation.ts`, `lib/options-calculator/data/schemas.ts`). Both were **fully migrated to valibot** (zod `z.*` → valibot `v.*`: `z.object`→`v.object`, `.max()`→`v.pipe(…, v.maxLength())`, `.optional()`→`v.optional()`, `z.enum`→`v.picklist`, `.refine`→`v.check`, `z.lazy`→`v.lazy`, `.safeParse`→`v.safeParse`, `z.infer`→`v.InferOutput`, `.passthrough()`→`v.looseObject`, etc.), and `zod` was removed from `frontend/package.json` (now only a transitive dep of `@anthropic-ai/sdk`). `svelte-check` passes with **0 errors**.

### Build — Cloudflare deploy unblocked

Two fixes for the failing Cloudflare Pages build: (1) **`pnpm-lock.yaml` regenerated** so it matches the updated manifests — the build failed with `ERR_PNPM_OUTDATED_LOCKFILE` because the lockfile hadn't been re-synced after the package bumps; `pnpm install --frozen-lockfile` (the exact CI command) now passes. (2) **Node version corrected to a real release** — the original `.nvmrc` pointed at `24.17.0`, which **does not exist** (latest 24.x LTS is `24.16.0`, released 2026-05-21), so Cloudflare's nvm silently fell back to its default Node 22.16.0 and emitted an engine warning. Set `.nvmrc` + a new `.node-version` (Cloudflare reads either) to `24.16.0`.

### Dev tooling — `pnpm dev:reset` for major version bumps

Added `dev:reset` script to `package.json` (`pnpm dev:reset`). When Docker images upgrade across major versions (Postgres 16→17, Meilisearch 1.7→1.14), the **on-disk data format** becomes incompatible and containers enter a crash loop (`FATAL: database files are incompatible`, `database version (X) is incompatible with your current engine version (Y)`). This script automates the recovery: stops services, wipes the named volumes (`postgres_data`, `meili_data`), restarts fresh containers, and prints confirmation. Use whenever `pnpm dev:all` fails with version-mismatch errors after a dependency upgrade.

## [Unreleased] — 2026-06-02 — Svelte audit & optimization: measured CLS fixes, breakpoint conflicts, Svelte 5 idioms, remote functions, Cloudflare build fix

Branch: `claude/svelte-audit-optimization-gJmnH`. A multi-pass audit of every member/admin (and marketing) Svelte page driven by the Svelte MCP tool, with **evidence-based** CLS work measured via a purpose-built probe (browser Layout Instability API — the same metric Google's CLS uses) rather than assumptions. All quality gates green throughout: `pnpm check` **0 errors / 0 warnings** (4,858 files at the end); production `vite build` green; `svelte-autofixer` `issues: 0` on every modified component.

### Build — Cloudflare production build unblocked (P0)

**BUILD-1 — Invalid `@media` conditions broke the Cloudflare/lightningcss build.** `vite build` failed with `SyntaxError: [lightningcss minify] Invalid media query` on `@media (max-width: calc(var(--breakpoint-lg) - 1px))`. CSS custom properties and `calc()` are not valid inside `@media` feature values (they can't be resolved at the cascade level a media query is evaluated). 37 such conditions — Tailwind v4 `--breakpoint-*` vars used in raw media queries — across 10 admin files (`admin/+layout.svelte`, `admin/+page.svelte`, `admin/crm/+page.svelte`, `admin/members/+page.svelte` + `_components`, `admin/settings/+page.svelte`, and the admin `ModuleFormModal`/`SubscriptionFormModal`/`StatCard`). Each replaced with the computed literal using Tailwind v4 defaults (sm 640 / md 768 / lg 1024 / xl 1280 / 2xl 1536), e.g. `calc(var(--breakpoint-lg) - 1px)` → `1023px`, `calc(var(--breakpoint-2xl) - 136px)` → `1400px`, `var(--breakpoint-md)` → `768px`. Verified the production build (lightningcss minify) now passes. (commit `e347f6e`)

### CLS — measured layout-shift fixes (hard evidence, not assumptions)

**CLS-1 — Dashboard sidebar pop-in: measured 0.1215 → 0.0016 (~76×).** The dominant `/dashboard` shift was `DashboardSidebar`'s trading-room/mentorship/scanner nav populating from a client `onMount` fetch — the `<ul>` grew and shoved the footer up 656px. Fixed by pre-fetching the membership list in `dashboard/+layout.server.ts` so the sidebar renders on first paint. Self-review with a hostile mock (interleaved types + an `expiring` membership) then exposed two residual shifts (sidebar re-order; an expiring row disappearing after the client fetch) — fixed with a stable category-sort on the SSR list and aligning the client filter to `active||expiring`. Verified the prod auth path (the `/api` proxy reads `rtp_access_token` and sets `Authorization: Bearer`; SvelteKit's load `fetch` forwards the cookie). (commit `54022af` + correctness hardening)

**CLS-2 — Marketing hero/sections: `/about` 0.4011 → 0.** Marketing content was gated behind `{#if isVisible}` / `{#if mounted}` with the boolean starting **false at SSR** and flipped true in `onMount`, so the server/first paint rendered the sections **empty** and the content popped in. Initialised the gate boolean **`true`** so content is present in the SSR HTML (reserves its space); the `in:` reveal transitions are opacity/transform (compositor-only, no layout shift) and still play on client navigation. Applied to `/about` (6 sections; dropped the redundant `onMount` flip) and 9 shared marketing section components (CTA, Testimonials, Courses, Indicators, AlertServices, TradingRooms, Mentorship, Why, LatestBlogs) — matching the team's own `MarketingFooter` fix. NB: this was **not** the hamburger menu (its scroll-lock is already shift-safe via `app.html` `scrollbar-gutter: stable`). A residual homepage _scroll_ CLS (~0.25, absolute decorations/card images settling) is logged for follow-up. (commit `258632b`)

**CLS-3 — Skeleton loaders that reserve layout footprint.** `/dashboard` home now renders a theme-matched skeleton in the membership-card grid (was header-only → 4 sections popping in). The shared `LoadingState` skeleton was promoted to `$lib/components/dashboard/` and applied to 5 explosive-swings sub-routes + `small-account-mentorship/favorites` + `classes` (bare spinners → grids matching the real layout). Admin top list pages (`users`, `members`, `products`) got `SkeletonLoader` table-row/card skeletons (dark-slate, matching the admin theme). (commits `9af9dd3`, `c8c8f54`, `59fe41e`, `ee06898`)

### Responsive — breakpoint conflicts eliminated, SSOT documented

**BP-1 — Boundary double-fire across member/admin.** The canonical breakpoints (640/768/1024/1200/1280/1440/576/992) were used as **both** `max-width: Npx` and `min-width: Npx`, so at the exact boundary pixel both the mobile and desktop rules fired (order-dependent overlap → shift). Made every `max-width` side exclusive (`-0.02px`, the Bootstrap 5 convention) across 390 `@media` conditions / 295 files; element `max-width` rules (semicolon form) untouched. Also fixed the `480px`/`360px` orphan overlaps (37 files). Promoted the dead `--bp-*` comments in `design-tokens.css` to an authoritative SSOT documenting the scale + the no-conflict boundary rule. (commits `323e166`, `b562afc`)

### Svelte 5 — idiomatic correctness (MCP autofixer-driven)

**SV5-1 — Reactive collections use `SvelteSet`/`SvelteMap`.** Plain `Set`/`Map` held in `$state` are not proxied, so in-place `.add/.delete/.clear` were non-reactive (stale selection UI), often "fixed" with no-op `x = x` self-assignments. Converted every stateful collection across 25 member/admin files to `SvelteSet`/`SvelteMap` from `svelte/reactivity`. Mutate-only vars use bare `new SvelteSet()`; reassigned vars keep `$state` (documented — dropping it, as the autofixer naively suggests, would break reassignment reactivity). `useTrades.svelte.ts`'s `realTimePrices` reverted to plain `Map` in `$state` (reassign-only via the price-feed callback — `SvelteMap` was a false positive that also broke the type). (commits `4e3abc5`, `43171d2`, `ab57ac7`)

**SV5-2 — Mount-once `$effect` → `onMount`.** Triaged every data-loading `$effect` one-by-one; migrated 14 genuinely mount-once loaders (coupons, courses, email/templates, media, orders, settings, subscriptions, seo/404s, seo/keywords, members/subscriptions, + the init effect in users/create & courses/create) to `onMount`, preserving teardowns. **Left reactive reload-on-filter/param effects as `$effect`** (products, blog, crm/\* lists, etc.) — converting them would break reload. Documented the false positives (timer/subscription `$effect`s with teardown; `SvelteDate` for formatting). (commits `32e8ad4`, `763e1a2`)

**SV5-3 — Literal `{{ name }}` placeholder rendered `[object Object]`.** Svelte parsed `placeholder="… {{ name }} …"` as a mustache wrapping the object `{ name }`. Wrapped in a string expression `{'{{ name }}'}` (matching `EmailModal.svelte`) in `admin/members/churned` + `past`.

### Remote functions — SvelteKit `query` where it applies (May/June 2026 API)

**RF-1 — `getMemberships()` remote query.** New `dashboard/memberships.remote.ts` exports a typed `query` (from `$app/server`) that reads the auth cookie via `getRequestEvent()` and forwards it through the `/api` proxy, returning the category-sorted membership list. `dashboard/+layout.server.ts` now `await getMemberships()` instead of an inline fetch — type-safe, deduped, reusable from the client. Grounded in the official May/June 2026 "What's new in Svelte" posts: kit **2.61** removed `.run()` (await `query()` directly anywhere, with cross-consumer cache dedup); plus `field.as(type, value)`, `hydratable` transport, form `submit` validity boolean, and `requested(fn, limit) → { arg, query }`. Documented next step: expose `getMemberships()` to the dashboard home page to retire the duplicate `getUserMemberships()` client fetch. (commit `4475e31`)

**RF-2 — June 2026 audit of every remote function + dead-refresh cleanup.** Audited all three `.remote.ts` files against the May/June 2026 API: the query/command definitions and their consumers already use the current pattern (`await query()`/`await command()` directly, no removed `.run()`, no changed `requested()`/`enhance()` signatures), so nothing is broken by the updates. Cleanup in `explosive-swings/commands.remote.ts`: removed the vestigial server-side `query.refresh()` calls. They had **no effect** — the consumer (`page.state.svelte.ts`) reads imperatively (`await query()` → local `$state`, never `query.current`) and explicitly re-fetches after every mutation, so server refresh was dead code; and `getAlerts({page:1,limit:10}).refresh()` targeted the **wrong instance** (the client paginates with `currentPage`, and kit keys queries by argument). Dropped the now-unused `./data.remote` import and documented the path to single-flight mutations (reactive consumer + `command().updates()` + `requested(fn,limit)`) as a follow-up. Verified: check 0/0, build green. (commit `2d3f813`)

**RF-3 — Favorites converted to remote functions, end-to-end.** Evidence-driven candidate hunt across client `/api` fetches surfaced the two favorites pages (`explosive-swings/favorites`, `small-account-mentorship/favorites`) as the strongest fit: ~50 lines of duplicated `onMount` → `fetch('/api/favorites')` → `isLoading` waterfall + a `fetch DELETE` each. New `dashboard/favorites.remote.ts` exports a typed `getFavorites(roomSlug)` **query** and a `removeFavorite({id, roomSlug})` **command** (valibot-validated, `getRequestEvent().fetch` forwarding the auth cookie through the `/api` proxy — same path as before); the `Favorite` shape lives in `favorites.types.ts` because a `.remote.ts` may only export remote functions. Each route's new `+page.server.ts` does `await getFavorites(slug)` and hands the list to the page as `data.favorites` — the **proven membership-prefetch pattern** (RF-1), so the list is **server-rendered on first paint**. Both pages render `data.favorites` through an optimistic `SvelteSet`-of-removed-ids `$derived` filter (no prop-into-`$state` mirroring); removal calls the command and rolls back on failure. **Honest CLS note:** measured CLS on these routes was already `0.0016` _before_ this change (the prior `LoadingState` skeleton was sized to mirror the card layout, so the skeleton→list swap was already shift-free) and remains `0.0016` after — so this is an **architecture/SSR/UX** win (no client fetch waterfall, no skeleton flash, type-safe, ~100 LOC of duplication removed), **not** a CLS reduction; no number is claimed that the probe doesn't support. **Hard evidence:** the raw SSR HTML (curl, no JS) went from **0** `favorite-card` nodes (an earlier `query.current` warm-load attempt — `.current` does not SSR while `compilerOptions.experimental.async` is off) to **3 cards + header present** with the load+data pattern; Playwright confirms 3 cards, optimistic remove (3→2, no rollback), CLS `0.0016` on both routes. The single-flight path (`{#await}` + `command().updates()`) is documented in-file as the migration once `experimental.async` is enabled. Probe extended: `mock-backend.mjs` now serves a delayed favorites payload and `measure-favorites.mjs` measures any favorites route.

### Bugfix — dashboard sidebar crash (surfaced by the RF-3 probe)

**BUG-1 — `each_key_duplicate` blanked every mentorship/day-trading-room dashboard route.** While measuring the favorites work, the probe caught a hard client crash (`https://svelte.dev/e/each_key_duplicate`) that tore down the **entire** `/dashboard/small-account-mentorship/*` and `/dashboard/day-trading-room/*` subtree — the favorites route was merely where it surfaced. Root cause (isolated with hard evidence — the crash reproduced on `…/small-account-mentorship` _home_, which has none of the favorites code, and never on `explosive-swings`): `DashboardSidebar`'s secondary-nav `{#each secondaryNavItems as item (item.href)}` keyed by `href`, but hover-submenu **parent** items use `href: '#'` as a non-navigable placeholder. Any room whose secondary nav has ≥2 such parents — "Meet the Traders" **and** "Trader Store", true for both mentorship and day-trading-room (defined in `dashboard/+layout.svelte`) — produced two `'#'` keys → duplicate-key crash. Explosive-swings has zero `#` items, which is exactly why it was unaffected. Fixed by keying the each on `item.text` (labels are unique within a room's nav and stable). Verified: crash gone on all three probed routes (favorites + mentorship home), 3 cards render. This is a real production bug, not a mock artifact — the nav config is real.

**SV5-4 — `DashboardSidebar` expanded-submenu state was a non-reactive `Set`.** `expandedSubmenus` (toggled on hover, read in the template via `class:is-expanded`, `aria-expanded`, and the `{#if expandedSubmenus.has(item.text)}` that mounts the submenu) was a plain `new Set()`, so `.add()/.delete()` never triggered a re-render — the hover-expand state (and its `aria-expanded`) couldn't update reactively. The file even had a dead `import {  } from 'svelte/reactivity'` betraying the original intent. Converted to `SvelteSet` (svelte-autofixer suggestion, confirmed real by tracing the template reads). Autofixer now returns `issues: 0, suggestions: 0` on the component.

### Runtime — P0: client-side remote queries were silently broken (missing `experimental.async`)

**RUN-1 — `compilerOptions.experimental.async` enabled; fixes `experimental_async_required` repo-wide.** Hunting for the next remote-function conversion turned up a latent **P0 runtime bug**: the SvelteKit remote-functions docs require **both** `kit.experimental.remoteFunctions` _and_ `compilerOptions.experimental.async`, but `svelte.config.js` had only the first. The consequence — invisible to `pnpm check` and `vite build`, which is why three prior remote-function passes (RF-1…RF-3) never caught it — is that any **client-side** remote-query resolution calls Svelte's `hydratable()`, which throws `https://svelte.dev/e/experimental_async_required` when async is off. **Hard evidence:** loading `/dashboard/explosive-swings` (which calls `getAlerts`/`getStats`/… from `onMount → initializeData()`) threw the error **29×** and its queries never resolved. Server-resolved queries (awaited in `load` and serialized — `memberships.remote.ts`, the favorites RF-3 `+page.server.ts`) were unaffected, which is why the dashboard _sidebar_ worked while the _body_ queries didn't. Enabling async fixes it: explosive-swings **29 → 0** errors and its data resolves; `pnpm check` stays **0 errors / 0 warnings** (4,865 files); the production `vite build` (Cloudflare/lightningcss) passes; a 9-route runtime smoke (home, about, pricing, dashboard, explosive-swings, favorites, admin, admin/orders, admin/members) is clean except `admin/members`, whose 2 `undefined.length`/`undefined.total_members` TypeErrors are a _mock-data_ gap (the probe backend doesn't populate the members store) and are **config-independent** — present with async on or off. Reversible in one block (documented inline in `svelte.config.js`). This also unblocks the idiomatic June-2026 patterns (`{#await query()}`, reactive `$derived(await query(arg))`, `command().updates()` single-flight).

**RF-4 — `admin/orders` data layer on typed remote queries.** With RUN-1 in place, converted the orders page off raw `fetch('/api/admin/orders…')` to typed, valibot-validated `query` functions in `admin/orders/orders.remote.ts` (`getOrders({ page, perPage, status, search })` + `getOrderDetail(id)`); shapes live in `orders.types.ts`. Consumed **imperatively** — `loadOrders()` awaits `getOrders(...)` and assigns to local `$state`; the detail awaits `getOrderDetail(...)` on modal open — because the reactive `$derived(getOrders(...)).current` form, while now _possible_ under async, was deliberately avoided here to preserve the page's exact paginate/filter/refresh behaviour and "keep last data while loading" feel (matching the proven `explosive-swings` consumer). Net: end-to-end type safety + server-side arg validation replacing `any` JSON, same UX. CSV export stays a client `fetch` (it streams a `Blob`, not a devalue-serialized value). **Verified live** (probe backend with `MOCK_ROLE=super-admin` + an orders fixture): list renders 25 rows, Next paginates (`Page 1 of 3` → `Page 2 of 3`, first row `RTP-1001` → `RTP-1026`), the detail modal opens and loads, zero page errors. Harness: `mock-backend.mjs` gained an env-gated role (`MOCK_ROLE`, default `member`) and an admin-orders fixture so admin remote functions can be probed.

**RF-5 — `admin/members/analytics` on a single reactive remote query.** The first conversion to use the now-unblocked **idiomatic reactive** pattern. The page's six parallel `fetch('/api/admin/members/analytics/…')` calls + ~90 lines of `Promise.allSettled` result-processing collapse into one typed `query` — `analytics.remote.ts:getMemberAnalytics(range)` runs the six fetches server-side (each degrading independently to its empty default) and returns one combined `MemberAnalytics` payload (`analytics.types.ts`). The page consumes it reactively: `const q = $derived(getMemberAnalytics(dateRange))`, with same-named `$derived` views (`metrics`, `growthData`, `cohortData`, …) so **every chart's markup is unchanged**. Changing the date-range `<select>` (now a plain `bind:value`, the `onchange={loadAnalytics}` removed) re-runs the query automatically; Refresh/Retry call `q.refresh()`. Net: −~120 LOC, end-to-end types replacing six `any` JSON reads, server-side parallelism, and SSR-resolved first paint. **Verified live** (probe backend with a members-analytics fixture): 4 metric cards render with real data (`1,240` total members), the not-connected state correctly absent, **0** `experimental_async_required`; the query is server-resolved on first paint (no client request to the analytics proxy — it's inlined), and changing the range / clicking Refresh each fire one client remote-function request (20 → 21 → 22) while the cards keep rendering. Harness: `mock-backend.mjs` gained an env-gated members-analytics fixture (raw arrays/objects, matching the backend shape the page reads directly).

**RF-6 — `admin/media/analytics` (bandwidth dashboard) on a reactive remote query.** Same reactive pattern as RF-5, applied to the bandwidth-savings dashboard: three parallel `fetch('/api/admin/media/analytics/…')` + `Promise.allSettled` processing → one `getMediaAnalytics(range)` query (`media-analytics.remote.ts`/`.types.ts`) returning `{ overview, bandwidth, formats, hasData }`; the page derives same-named views so the chart/SVG markup is untouched, and the time-range buttons just set `timeRange` (the `handleTimeRangeChange` + `onMount` loader deleted). The one wrinkle — three `tweened` headline numbers (`savingsPercent`/`totalSavings`/`co2Saved`) that were imperatively `.set()` after fetch — is now driven by a single `$effect` that syncs them off the derived `overview`; the svelte-autofixer's "function call in `$effect`" hint is a documented false-positive here (a time-interpolated motion store can't be a `$derived`), so the component stays at `issues: 0`. **Verified live** (media-analytics mock fixture): renders with real data (`savingsPercent 58`, charts present, not-connected absent), **0** `experimental_async_required`, and switching the range flips the active button (`30 Days` → `90 Days`) and fires exactly one `getMediaAnalytics(["90d"])` remote call. Harness gained a media-analytics fixture.

**RF-7 — `admin/seo/404-monitor` on queries + commands with single-flight mutations.** The first conversion to exercise the **full June-2026 mutation idiom**. The page's raw `fetch` + manual `loadLogs()/loadStats()` re-fetch dance becomes `monitor.remote.ts`: two reactive queries (`getLogs(sort)` keyed by the sort `<select>`, `getStats()` no-arg) consumed via `.current`, plus two commands (`ignoreLog`, `bulkDeleteLogs`) that perform **server-driven single-flight refreshes** — after the mutation they call `getLogs(sort).refresh()` + `getStats().refresh()` so the updated table **and** stat cards ride back on the _same_ response, no second round-trip and no manual re-fetch (`sort` is threaded through each command so the refresh hits the exact `getLogs(sort)` instance the client renders). The `$effect`-on-`sortBy` reload is gone (the reactive query replaces it); the redirect-created callback refreshes imperatively (`logsQuery.refresh()`), since that mutation belongs to a child modal. **Verified live** against a _stateful_ 404-logs mock fixture: list renders 3 rows (stats total `3`); clicking **Ignore** flips a row's badge to "Ignored"; deleting a row shrinks the table **3 → 2** _and_ updates the stat card **3 → 2** in lock-step — proving the command refreshed both queries in one flight — with **0** `experimental_async_required`. Harness: `mock-backend.mjs` gained a stateful 404-log store (bulk-delete removes ids, ignore flips status, stats computed live) + request-body reading.

**RF-8 — `admin/seo/redirects` on queries + commands with single-flight mutations.** Same pattern as RF-7, applied to the redirect manager. `redirects.remote.ts`: two no-arg reactive queries (`getRedirects()`, `getRedirectStats()`) + three commands (`removeRedirect`, `toggleRedirectActive`, `bulkRemoveRedirects`) that single-flight refresh both queries after mutating (no `sort` to thread, since the queries are argument-less). The page keeps its handler names (`deleteRedirect`/`toggleRedirect`/`bulkDelete`) — only their bodies + the data source changed — so the table markup is untouched; the editor-saved callback refreshes imperatively (child modal). Notably the old optimistic local toggle (`redirect.is_active = !…; redirects = [...redirects]`) is replaced by the command + single-flight, removing a hand-maintained mutation path. **Verified live** (stateful redirects mock): 4 rows / `total 4` / `active 3`; toggling a redirect flips `active 3 → 2`; deleting one shrinks the table **4 → 3** and `total 4 → 3` in lock-step; **0** `experimental_async_required`. Harness gained a stateful redirects store (toggle/delete/bulk-delete).

**RF-9 — `admin/seo/keywords` on queries + command with single-flight.** The smallest of the SEO CRUD set: `keywords.remote.ts` exports two no-arg queries (`getKeywords()`, `getKeywordStats()`) + one command (`removeKeyword`) that single-flight refreshes both after a delete; Refresh now calls `keywordsQuery.refresh()`/`statsQuery.refresh()`. The `onMount`+`browser` loaders are gone. **Verified live** (stateful keywords mock): deleting a keyword shrinks the table **3 → 2** and the `Total Keywords` stat **3 → 2** in lock-step; **0** `experimental_async_required`. Harness gained a stateful keywords store.

**RF-10 — `admin/schedules` on a typed query + 6 commands (imperative consumer).** The heaviest non-billing CRUD page (8 handlers: load, create, update, delete, toggle, duplicate, bulk-delete, bulk-update). Converted **surgically, imperatively** (like `orders`): `schedules.remote.ts` exports `getSchedules(roomId)` + 6 commands (`postSchedule` backs create _and_ duplicate; `putSchedule` backs edit _and_ the active-toggle; `deleteScheduleById`; `bulkDeleteSchedules`; `bulkUpdateSchedules`) — each handler keeps its exact validation/`error`/`success`/modal flow, only the `fetch` body changed. Commands surface the backend's `{error|message}`. The commands deliberately do **not** single-flight-refresh (no reactive `.current` reader → it'd be dead code per RF-2); the page's `loadSchedules()` is the refresh path. **Two evidence-based fixes surfaced during verification:**

- _Caching bug (caught by hard evidence):_ a delete's server mutation succeeded (mock store `1,2,3 → 2,3`) but the UI stayed at 3 rows — because remote queries are **cached by argument**, so the post-mutation `await getSchedules(sameRoomId)` returned the stale cached list. Fixed by re-reading via `getSchedules(roomId).refresh()` in `loadSchedules` (forces a fresh fetch). `orders` never hit this since its pagination changes the cache key.
- _Dead client redirect removed:_ the old `loadSchedules` `401 → goto('/login')` is dropped — `admin/+layout.server.ts` + `hooks.server.ts` enforce admin auth server-side (the layout's own comment notes the client redirect was _bypassable_ and was superseded), so it was redundant; `goto` import removed.

**Verified live** (stateful schedules mock, keyed by `room_id`): all 3 seed schedules render (**0** `experimental_async_required`); deleting one drops the grid **3 → 2 cards** _and_ the store `1,2,3 → 2,3`; toggling the inactive schedule flips it active (`Activate` buttons **1 → 0**, `Deactivate` **2 → 3**, store all-active). Harness gained a stateful schedules store (full CRUD + bulk + method-aware routing).

**RF-11 — `admin/subscriptions/plans` on typed queries + commands (billing-sensitive, surgical).** The last and most delicate page — its mutations re-price Stripe products and migrate live subscribers. Converted **surgically/imperatively**: `plans.remote.ts` exports `getPlans()` + `getPriceHistory(id)` queries and `changePlanPrice` / `updatePlan` / `setPlanActive` commands. The commands are **thin forwarders** — all money normalization (`Math.round(price * 100)` → `price_cents`/`amount_cents`) and the grandfathering/migration-detail messaging stay in the component **verbatim**; only the `fetch` moved server-side. `changePlanPrice` **returns** the backend payload so the page keeps reporting `subscriptions_migrated`/`subscriptions_failed`. Same `.refresh()` cache fix as RF-10 in `loadPlans` (argument-less query → single cache key → would otherwise go stale after a mutation). **Verified live, including the billing path** (stateful plans mock): stats render (total 3 / active 2 / withStripe 2, **0** `experimental_async_required`); toggling the inactive plan flips `active 2 → 3`; a price change with `apply_to: next_renewal` posts the migration request, the success toast correctly reports **"5 existing subscriber(s) will switch at next renewal"** (i.e. the command's _return value_ is consumed), the list price updates **$149 → $199**, and the store reflects `price: 199` — confirming the cents-normalization and the post-mutation refresh both work. Harness gained a stateful plans store (list / price-history / price-change-with-migration-counts / PUT).

### Hygiene & tooling

**HYG-1 — Noise-comment cleanup.** Removed high-confidence cruft across 178 member/admin files (1,349 lines): commented-out Svelte rune code, `// Old:` dead refs, decorative `@version`/`@author` doc tags, and pure box-drawing separators — while preserving all functional directives (`svelte-ignore`, `eslint-disable`, `@ts-*`), license/purpose headers, and genuine WHY comments. The box-art rule explicitly never touches a `/*`/`*/` delimiter line (an earlier draft left CSS comments unterminated — caught via a `/* */` balance check + build before commit). (commit `72043cf`)

**TOOL-1 — `frontend/.cls-probe/` CLS measurement harness.** Local-only Node scripts that drive the dev server (with a mock backend) through Chromium and report CLS + the shifting DOM nodes via the Layout Instability API — so the CLS fixes above are reproducible before/after numbers, not guesses.

## [Unreleased] — 2026-05-24 23:30 UTC — Google May 2026 SEO updates + repo hygiene + audit refresh

Branch: `claude/google-seo-updates-may-2026-Sp1j7` (off `main`). Single end-to-end pass triggered by "pull up Google's latest May 2026 SEO updates and compare against our repo and implement the changes end to end using the Svelte MCP tool." Followed by a forensic repo audit and a hygiene sweep run under the explicit standing rule "we never delete retired files; move them into the retired folder; act on forensic hard evidence, not assumptions; use both the Svelte and Rust MCP tools."

Every quality gate ran green at the end of the pass: `pnpm check` 4,725 files / **0 errors / 0 warnings**; `pnpm test:unit` **2,255 passed / 32 skipped / 0 failed** across 57 files; `cargo check` clean (full fresh build). `svelte-autofixer` returned zero issues on the modified admin schema component. The Rust MCP server (`rust-mcp-server`) is declared in `.mcp.json` but its binary is not installed in the current cloud-agent environment, so `cargo check` was driven directly via Bash and that limitation is logged here for transparency.

### SEO — Google May 2026 changes wired end-to-end

**SEO-1 — FAQ rich results deprecation (Google 2026-05-07).** Google removed FAQ rich results from Search on 2026-05-07 (Rich Results Test loses support June 2026; Search Console API support removed August 2026). All four FAQ-schema generators in this repo are now marked `@deprecated` and emit a dev-only `console.warn` when invoked: `faqSchema()` in [frontend/src/lib/seo/jsonld.ts](frontend/src/lib/seo/jsonld.ts), `generateFAQSchema()` in [frontend/src/lib/seo/structured-data.ts](frontend/src/lib/seo/structured-data.ts), `generateFAQ()` in [frontend/src/lib/utils/structured-data.ts](frontend/src/lib/utils/structured-data.ts), and `generateFAQStructuredData()` in [frontend/src/lib/options-calculator/utils/seo.ts](frontend/src/lib/options-calculator/utils/seo.ts). Markup is still emitted because it remains useful for AI/voice-search consumers (LLMs, voice assistants) — only the Google rich-result expectation is gone. The admin schema-picker at [frontend/src/routes/admin/seo/schema/+page.svelte](frontend/src/routes/admin/seo/schema/+page.svelte) now shows a "Deprecated" badge plus explanatory note next to `FAQPage`. Twelve existing routes still emit `FAQPage` JSON-LD; none were touched.

**SEO-2 — Speakable schema builder (Google 2026-05-15 generative-AI guide).** New `speakableSchema({ url, cssSelector?, xpath?, name?, id? })` builder in [frontend/src/lib/seo/jsonld.ts](frontend/src/lib/seo/jsonld.ts), backed by new `JsonLdSpeakable` and `JsonLdSpeakableSpec` types in [frontend/src/lib/seo/types.ts](frontend/src/lib/seo/types.ts). Exported through the unified `$lib/seo` barrel. First adoption: [frontend/src/routes/blog/[slug]/+page.ts](frontend/src/routes/blog/[slug]/+page.ts) emits a Speakable node alongside the existing `articleSchema` + `breadcrumbSchema`, selecting `.post-title` and `.post-lead` (the headline + lede already rendered by the page). [frontend/src/routes/our-mission/+page.svelte](frontend/src/routes/our-mission/+page.svelte) attaches `SpeakableSpecification` directly to its existing `Article` `@graph` node and adds `data-speakable` to the hero `<h1>` and lede `<p>` so the selector resolves. This is the active replacement for the AI-surface area lost when FAQ rich results were deprecated.

**SEO-3 — `hasAdultConsideration` on Product schema (Google 2026-05-20).** Added `hasAdultConsideration?: 'yes' | 'no'` to `ProductConfig` and `generateProduct()` in [frontend/src/lib/utils/structured-data.ts](frontend/src/lib/utils/structured-data.ts), defaulting to `'no'` for our trading-education catalogue when omitted. Matches the Merchant Center feed specification alignment Google announced 2026-05-20.

**SEO-4 — May 2026 core update (Google 2026-05-21).** No code action — content-quality focused. README §May 2026 SEO updates documents the four changes and the "prefer Speakable over FAQ for new content" guidance.

### Docs — Forensic audit + CLAUDE.md refresh

**DOC-1 — `docs/audits/FORENSIC_AUDIT_2026-05-24.md` added.** End-to-end audit captured the repo state at HEAD `30cda69`: gates green, two prior P0 release-blockers from [docs/audits/FULL_REPO_AUDIT_2026-05-17.md](docs/audits/FULL_REPO_AUDIT_2026-05-17.md) (P0-1 checkout route mismatch, P0-3 webhook atomicity) mechanically closed via the `api/src/routes/payments/` module split and the `create_subscription_checkout` wiring (both verified by `grep` on this tree; both still owe a live Playwright pass for full sign-off). Repo composition: frontend 76,017 LOC / 1,092 .svelte / 558 routes; Rust API 110,538 LOC. Quality-debt heatmap: 295 `: any | <any>`, 81 `TODO/FIXME/XXX/HACK`, **63 `console.log/debug` (down from 186 in the Apr 25 audit — large reduction)**.

**DOC-2 — CLAUDE.md "Read first" table refreshed.** Promotes `FORENSIC_AUDIT_2026-05-24.md` to row 1 ("what's the state of this codebase?"); promotes `FULL_REPO_AUDIT_2026-05-17.md` to "picking the next thing to fix" in place of the Apr 25 distinguished-engineer audit whose Tier-0 backlog items are now closed or moot post-Fly-strip. The Apr 25 `REPO_STATE` is retained as "history-only context."

### Hygiene — One-shot scripts retired (not deleted) + audit-folder slimmed

**HYG-1 — Six one-shot PE7 Python scripts moved into the retired folder.** `fix_spx.py`, `fix_spx_all.py`, `fix_spx_complete.py`, `fix_spx_now.py` (repo root) and `frontend/src/routes/alerts/spx-profit-pulse/fix_gsap.py`, `fix_plans.py` all hard-code an absolute macOS path (`/Users/billyribeiro/Desktop/...`) — they ran exactly once during the PE7 migration and are unrunnable on any other machine. They were originally added in `ff7f510` and a prior session in this same branch deleted them in `eb91d4c`. That deletion is reversed: the files are now restored under [retiredmay26/scripts-pe7-2026-05-23/](retiredmay26/scripts-pe7-2026-05-23/), with sha256 verified against the deleted versions and a provenance README. `git grep` confirmed zero external references to any of the six.

**HYG-2 — Four root-level audit markdowns relocated into `docs/audits/`.** `GSAP_ANIMATION_AUDIT_2026-05-23.md`, `GSAP_COMPLETE_VERIFICATION_2026-05-23.md`, `RESTORE_AND_MIGRATE_PLAN.md`, and `orphans.md` were sitting at the repo root rather than under `docs/audits/` where CLAUDE.md points readers. They moved into `docs/audits/`; `orphans.md` renamed to `ORPHAN_INVENTORY_2026-05-20.md` to match the dated-audit convention.

**HYG-3 — Twelve orphaned audit docs retired (`retiredmay26/docs/audits-2026-05-24/`).** A forensic cross-reference sweep of `docs/audits/*.md` (`git grep -lE "\\b<filename>\\b"` + `git grep -lFw "<basename>"`, both excluding the file itself) found 53 of 65 audit MDs were referenced from `CHANGELOG.md` / `CLAUDE.md` / `README.md` / other audit docs / **and source code itself** (e.g. `api/src/routes/consent.rs`, `frontend/src/lib/api/abandoned-carts.ts`, `frontend/src/lib/stores/connections.svelte.ts`, `frontend/src/routes/+layout.svelte`, `api/migrations/schema.sql`). Those 53 stay where they are — moving them would break inbound links. The remaining 12 with zero inbound references moved into [retiredmay26/docs/audits-2026-05-24/](retiredmay26/docs/audits-2026-05-24/) with a provenance README that lists every file, every check, and the bash snippet to re-verify on the current tree:

- `ADMIN_CMS_AUDIT_2026-05-10.md`, `CSS_ISOLATION_PLAN_2026-04-25.md`, `GSAP_ANIMATION_AUDIT_2026-05-23.md`, `GSAP_COMPLETE_VERIFICATION_2026-05-23.md`, `OVERSIZED_COMPONENTS_CHANGELOG_2026-05-16.md`, `PORT_FLEXIBILITY_2026-04-27.md`, `RESTORE_AND_MIGRATE_PLAN_2026-05-23.md`, `SVELTE_REMEDIATION_PLAN_2026-05-16.md`, `TASK3_RESULT.md`, `TASK5_RESULT.md`, `TASK6_RESULT.md`, `TRADING_ROOMS_BACKEND_GAPS_2026-05-16.md`.

### Discipline notes

- Svelte MCP `svelte-autofixer` was run on the modified `frontend/src/routes/admin/seo/schema/+page.svelte` per the CLAUDE.md mandate — zero issues returned.
- Rust MCP `rust-mcp-server` is configured in `.mcp.json` but absent from this cloud-agent runtime; `cargo check` was run via Bash as a fallback (clean compile).
- Every move in this pass used `git mv` so file-history follow works.

### Verification

```
$ pnpm check
COMPLETED 4725 FILES 0 ERRORS 0 WARNINGS 0 FILES_WITH_PROBLEMS

$ pnpm test:unit
Test Files  57 passed (57)
     Tests  2255 passed | 32 skipped (2287)
  Duration  ~35s

$ cargo check
Finished `dev` profile [unoptimized + debuginfo] target(s) in 2m 51s
```

## [Unreleased] — 2026-04-29 16:07 EDT — Security hardening pass: 13 of 14 audit gaps closed

Branch: `security-hardening-2026-04-29` (off `main`). Single audit-and-fix pass driven by [docs/audits/SECURITY_GAPS_2026-04-29.md](docs/audits/SECURITY_GAPS_2026-04-29.md). Every claim grounded in direct source read; every fix verified by `cargo check` clean, `cargo test --lib config` 13/13 passing, `pnpm check` 0 errors / 0 warnings / 5217 files.

13 code-fixable gaps closed. Only C-3 (R2 credential rotation) remains — it requires logging into the Cloudflare console and cannot be fixed from code.

### Security — CRITICAL fixes

**C-1 — OAuth callback no longer leaks JWTs in the URL.** Google and Apple callback handlers in [api/src/routes/oauth.rs](api/src/routes/oauth.rs) previously redirected to `/auth/callback?token=<JWT>&refresh_token=<JWT>&session_id=...`, leaking credentials into Cloudflare logs, browser history, and Referer headers. New `oauth_callback_response_with_cookies()` helper sets `rtp_access_token`, `rtp_refresh_token`, `rtp_session_id` as `HttpOnly; SameSite=Lax; Path=/` cookies on the redirect Response (with `Secure` in production), and the redirect URL carries only `?provider=google` or `?provider=apple`. Frontend [src/routes/auth/callback/+page.svelte](frontend/src/routes/auth/callback/+page.svelte) rewritten — no longer reads `?token=...` from the URL; calls `GET /api/auth/me` to confirm the cookie session.

**C-2 — Frontend `hooks.server.ts` no longer decodes JWT payloads without verifying signatures.** The transient-failure fallback at lines 263-306 of [frontend/src/hooks.server.ts](frontend/src/hooks.server.ts) ran `JSON.parse(Buffer.from(parts[1], 'base64').toString())` and trusted the resulting `payload.role`. An attacker who could induce an API failure (slow request, transient 500) and plant a forged JWT in the cookie could land on admin pages. The block is deleted; transient API failure now sets `event.locals.user = null` and forces re-authentication.

### Security — HIGH fixes

**H-1 — `JWT_SECRET` production assertion.** [api/src/config/mod.rs](api/src/config/mod.rs) `validate_production_secrets()` now panics at boot if `ENVIRONMENT=production` AND (`JWT_SECRET.len() < 32` OR `JWT_SECRET` contains the strings `replace-me`, `placeholder`, `changeme`, or `your-secret-here`). Catches the `.env.example` placeholder leaking into a prod deploy. Five new `#[should_panic]` tests cover short / empty / `.env.example` literal / generic placeholder / `changeme` cases. All 13 config tests pass.

**H-2 — Password reset now invalidates all sessions.** [api/src/routes/auth.rs](api/src/routes/auth.rs) `reset_password` handler tail rewritten: after the password update + token delete, looks up `user_id` by email, calls `redis.invalidate_all_user_sessions()` + `redis.invalidate_user_cache()`, and inserts a `security_events` row of type `password_reset` / category `authentication` / severity `high`. A thief holding a stolen access or refresh token can no longer survive a password reset.

**H-3 — JWT blacklist now fails closed.** [api/src/middleware/auth.rs](api/src/middleware/auth.rs) previously let the request through on `redis.is_token_blacklisted` `Err`. Now returns 401 "Authentication temporarily unavailable" — frontend's existing 401-then-refresh-then-re-auth flow handles UX. Eliminates the window where a Redis fault during logout/ban kept the just-revoked token usable.

**H-4 — Coupon `usage_count` no longer double-incremented.** Removed the duplicate increment block in [api/src/routes/checkout.rs](api/src/routes/checkout.rs) (was running at order-create, including for abandoned carts). Single source of truth is now [api/src/routes/payments.rs](api/src/routes/payments.rs) `handle_checkout_completed`, idempotent at the `webhook_events(event_id)` UNIQUE level. New migration [api/migrations/065_backfill_coupon_usage.sql](api/migrations/065_backfill_coupon_usage.sql) recomputes historical counts from `COUNT(orders.id) WHERE status = 'completed'`.

**H-5 — `impersonate_user` admin endpoint deleted.** The placeholder stub at [api/src/routes/admin.rs](api/src/routes/admin.rs) returned a non-functional `impersonate_{id}_{timestamp}` string but contained the comment "In a real implementation, you would generate a JWT token for the target user" — a footgun for the next person who took it literally and minted a backdoor JWT for arbitrary users. Handler body removed (replaced with explanatory FIX-H-5 comment), route registration removed, frontend wrappers in [src/lib/api/admin.ts](frontend/src/lib/api/admin.ts) and [src/lib/api/enterprise/admin-adapter.ts](frontend/src/lib/api/enterprise/admin-adapter.ts) removed. No UI page called either, no end-user-visible regression.

### Security — MEDIUM fixes

**M-1 — CSP tightened, both API and frontend.** [api/src/main.rs](api/src/main.rs): dropped `'unsafe-inline'` from `script-src` and `style-src` (API serves only JSON), removed `http://localhost:*` and `ws://localhost:*` from `connect-src`, added explicit `default-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`. [frontend/svelte.config.js](frontend/svelte.config.js): added Stripe domains (`https://js.stripe.com` to script-src and frame-src, `https://api.stripe.com` to connect-src, `https://hooks.stripe.com` to frame-src) so checkout will work; removed duplicated always-on `http://localhost:8080` from connect-src (still in the `NODE_ENV === 'development'` branch). Kept `style-src 'unsafe-inline'` on frontend — required for Svelte component-scoped `style=""` attributes; SvelteKit's nonce mode covers `<style>` blocks but cannot rewrite inline attributes.

**M-2 — Dead `RateLimitService` removed.** Deleted [api/src/services/rate_limit.rs](api/src/services/rate_limit.rs) (452 lines never instantiated anywhere). Login rate limiting goes through `state.services.redis.check_login_rate_limit` directly with fail-closed behavior. Module declaration removed from [api/src/services/mod.rs](api/src/services/mod.rs). New migration [api/migrations/067_drop_unused_login_rate_limits.sql](api/migrations/067_drop_unused_login_rate_limits.sql) drops the empty backing table.

**M-3 — Unused `oauth_tokens` table dropped.** Schema declared `access_token_encrypted` and `refresh_token_encrypted` columns implying capability that never existed in code (no encrypt helper anywhere in `api/src/`; OAuth handler never wrote to the table). New migration [api/migrations/066_drop_unused_oauth_tokens.sql](api/migrations/066_drop_unused_oauth_tokens.sql) drops it. Future provider-token storage feature must build encryption-at-rest from scratch and ship the schema alongside the writer.

**M-4 — Bcrypt-to-argon2id silent rehash on successful login.** [api/src/routes/auth.rs](api/src/routes/auth.rs) login handler now detects `password_hash` starting with `$2` (Laravel bcrypt legacy) and re-hashes the verified plaintext with argon2id, overwriting the column. Best-effort — a DB fault logs but doesn't fail the login. Audit event `bcrypt_rehashed_to_argon2id` emitted on each migration; query progress with `SELECT COUNT(*) FROM users WHERE password_hash LIKE '$2%'`.

### Security — LOW fixes

**L-1 — Email PII stripped from `tracing` logs.** 28 call sites across [api/src/routes/auth.rs](api/src/routes/auth.rs), [api/src/middleware/admin.rs](api/src/middleware/admin.rs), and [api/src/routes/oauth.rs](api/src/routes/oauth.rs) included `email = %user.email` (or `%input.email`) in `security`/`security_audit` log events. All removed via batch perl pass — `user_id = %user.id` is retained, so correlation is one DB lookup away (and `security_events` table still holds the email under admin auth).

**L-2 — Verification tokens cleared at register.** [api/src/routes/auth.rs](api/src/routes/auth.rs) register handler now does `DELETE FROM email_verification_tokens WHERE user_id = $1` before the new INSERT, inside the same transaction. Defensive; matches the `resend_verification` pattern. Idempotent.

### Outstanding

**C-3 — R2 credential rotation.** Cannot be fixed from code. The values currently in `api/.env` are real Cloudflare R2 credentials. Rotation steps in [docs/audits/SECURITY_GAPS_2026-04-29.md](docs/audits/SECURITY_GAPS_2026-04-29.md) §C-3.

### Verification

```
$ cargo check
   Finished `dev` profile [unoptimized + debuginfo] target(s) in 26.43s

$ cargo test --lib config --test utils_test --test stripe_test
running 13 tests
... 13 passed; 0 failed

$ pnpm check
COMPLETED 5217 FILES 0 ERRORS 0 WARNINGS 0 FILES_WITH_PROBLEMS
```

### Files

15 modified, 1 deleted, 4 created. Net: −240 lines.

| Modified                                         | Deleted                        | Created                                              |
| ------------------------------------------------ | ------------------------------ | ---------------------------------------------------- |
| api/src/config/mod.rs                            | api/src/services/rate_limit.rs | docs/audits/SECURITY_GAPS_2026-04-29.md              |
| api/src/main.rs                                  |                                | api/migrations/065_backfill_coupon_usage.sql         |
| api/src/middleware/admin.rs                      |                                | api/migrations/066_drop_unused_oauth_tokens.sql      |
| api/src/middleware/auth.rs                       |                                | api/migrations/067_drop_unused_login_rate_limits.sql |
| api/src/routes/admin.rs                          |                                |                                                      |
| api/src/routes/auth.rs                           |                                |                                                      |
| api/src/routes/checkout.rs                       |                                |                                                      |
| api/src/routes/oauth.rs                          |                                |                                                      |
| api/src/services/mod.rs                          |                                |                                                      |
| frontend/src/hooks.server.ts                     |                                |                                                      |
| frontend/src/lib/api/admin.ts                    |                                |                                                      |
| frontend/src/lib/api/enterprise/admin-adapter.ts |                                |                                                      |
| frontend/src/routes/auth/callback/+page.svelte   |                                |                                                      |
| frontend/svelte.config.js                        |                                |                                                      |

---

## [Unreleased] — 2026-04-28 (k) — Comprehensive Svelte audit: autofixer round 2, security, accessibility

A full second pass of the Svelte MCP autofixer plus targeted security and accessibility hardening across the codebase. Four discrete improvements landed in this checkpoint, each verified against `pnpm check` (0 errors / 0 warnings / 5217 files).

### Fixed — Svelte autofixer round 2 (41 issues across 35 files)

Parallel autofixer audit across all four major folders. Found and fixed issues missed by round 1.

| Folder                  | Files audited | Files fixed | Issues                         |
| ----------------------- | ------------- | ----------- | ------------------------------ |
| `lib/components/`       | 408           | 5           | 7 missing `{#each}` keys       |
| `lib/` (non-components) | 29            | 1           | 1 dead self-assignment removed |
| `routes/admin/`         | 162           | 24          | 28 missing `{#each}` keys      |
| `routes/` (non-admin)   | 239           | 5           | 5 missing `{#each}` keys       |

Confirmed absent across the entire codebase: legacy `on:event` directives, `export let` props, `createEventDispatcher`, `beforeUpdate`/`afterUpdate`, `<slot>`/`$$props`/`$$restProps`/`$$slots`, `<svelte:component>` deprecation, and `state(props.foo)` shadow-state anti-pattern.

### Security — Wrapped 19 unsafe `{@html}` usages with `sanitizeHtml`

Every `{@html}` site that rendered user-controlled or API-sourced content now passes through DOMPurify via `$lib/sanitize`. Files updated include `CountdownTimer`, `AccordionTabField`, `PostContentField`, `PlatformDownloads`, `VideoTranscript`, `BannerRenderer`, `view-order/[id]`, `[room_slug]/video/[slug]`, `learning-center/[slug]`, `swing-trading-room/video/[slug]`, `small-account-mentorship/video/[slug]`, `dashboard/indicators/[id]`, and the explosive-swings search result cards (`TradePlanResultCard`, `TradeResultCard`, `AlertResultCard`).

Verified safe-as-is and untouched: hardcoded `Icons.*` SVG strings (mentorship, our-mission), JSON-LD escape pattern (SEOHead, options-calculator, store/scanners), already-sanitized renderers (`HtmlBlock.safeHtml`, `MobileResponsiveTable.getValue`).

### Accessibility — Added `aria-hidden="true"` to ~282 decorative SVGs across 129 files

Single-line `<svg>` openings without `aria-hidden`, `aria-label`, or `role` got `aria-hidden="true"` so screen readers skip them. Eight lone-icon buttons (where the SVG was the only child of a `<button>`) got `aria-label` on the button + `aria-hidden="true"` on the SVG instead, since the parent control needed the label: `VideoTranscript` copy button, `RepeaterField` move/remove buttons, `FileUploadField` remove button, `ImageUploader` retry/remove buttons.

### Infrastructure — Upgraded `lib/components/Icon.svelte`

The Tabler icon wrapper now passes `class`, `stroke`, and `color` through to the underlying Tabler component — making it a true drop-in replacement for inline `<svg>` markup that uses Tailwind sizing/coloring classes (`w-4 h-4 text-emerald-400`, etc.). Existing call sites unaffected (props are optional, defaults match the prior behavior). This unlocks the upcoming inline-SVG → Tabler migration documented in `INLINE_SVG_AUDIT.md`.

### Documentation

New report at [INLINE_SVG_AUDIT.md](INLINE_SVG_AUDIT.md): inventory of all 850 inline icon SVGs across 217 files (excluding `routes/dashboard/`), grouped by area (admin, marketing, lib/components), with file paths, route URLs, and the top 30 path signatures matched to Tabler equivalents. The members dashboard (`routes/dashboard/`) is permanently excluded from icon migration per product decision.

### Verification

`pnpm check` after all changes: **0 errors / 0 warnings / 5217 files**.

---

## [Unreleased] — 2026-04-28 (j) — Svelte MCP autofixer pass: payments-fix-2026-04 branch

### Fixed

Full Svelte autofixer + grep sweep on the `payments-fix-2026-04` branch. 98 missing `{#each}` key expressions across 42 files — all keys chosen by reading the actual data shape (`.id`, `.value`, `.href`, `.name`, primitive identity, or index as last resort).

Folders fixed:

| Folder                                    | Files  | Instances |
| ----------------------------------------- | ------ | --------- |
| `lib/components/forms/` (+ `pro/`)        | 10     | 27        |
| `lib/components/auth/`                    | 3      | 4         |
| `lib/components/blog/BlockEditor/`        | 2      | 3         |
| `lib/components/cms/blocks/`              | 2      | 3         |
| `lib/components/courses/`                 | 1      | 3         |
| `lib/components/dashboard/` (+ `alerts/`) | 6      | 13        |
| `lib/consent/components/`                 | 1      | 4         |
| `lib/consent/templates/`                  | 1      | 6         |
| `lib/seo/`                                | 1      | 2         |
| `routes/my/subscriptions/`                | 1      | 1         |
| `routes/admin/seo/`                       | 14     | 32        |
| **Total**                                 | **42** | **98**    |

Final grep for unkeyed `{#each}` blocks: **zero results.**
`pnpm check` after all changes: **0 errors / 0 warnings / 5217 files**.

---

## [Unreleased] — 2026-04-27 (i) — Svelte MCP autofixer pass: straggler fixes

### Fixed

Two `lib/components/` files missed in pass (e): `BatchOperations.svelte` and `forms/ThemeCustomizer.svelte` — both missing `{#each}` key expressions. Added `(action.id)` and `(theme.id)` respectively.

`pnpm check` after all changes: **0 errors / 0 warnings / 5215 files**.

---

## [Unreleased] — 2026-04-28 (i) — Svelte MCP autofixer pass: straggler fixes

### Fixed

Six files missed in earlier passes — all missing `{#each}` key expressions:

- `lib/components/BatchOperations.svelte` — added `(action.id)`
- `lib/components/forms/FormBuilder.svelte` — added `(type)` key on field types loop
- `lib/components/forms/MultiStepFormRenderer.svelte` — added `(step.id)` on steps loop
- `lib/components/forms/ThemeCustomizer.svelte` — added `(theme.id)`
- `routes/admin/seo/keywords/+page.svelte` — added `(keyword.keyword)` on 3 loops
- `routes/admin/seo/redirects/+page.svelte` — added `(type)` and `(redirect.id)`

`pnpm check` after all changes: **0 errors / 0 warnings / 5215 files**.

---

## [Unreleased] — 2026-04-27 (h) — Svelte MCP autofixer pass: routes/ (non-admin)

### Fixed

Ran `svelte-autofixer` on all `.svelte` files under `frontend/src/routes/` outside of `routes/admin/`. All issues were missing `{#each}` key expressions. Folders fixed: `(dev)/workbench`, `about`, `account`, `alerts`, `analytics`, `behavior`, `blog`, `cart`, `checkout`, `classes`, `cookie-policy`, `courses`, `crm`, `dashboard` (including all nested explosive-swings, spx-profit-pulse, swing-trading-room, day-trading-room, small-account-mentorship components), `email`, `indicators`, `learning-center`, `live-trading-rooms`, `media`, `mentorship`, `my`, `our-mission`, `resources`, `store`, `tutorials`, `watchlist`, `workflows`.

`pnpm check` after all changes: **0 errors / 0 warnings / 5215 files**.

---

## [Unreleased] — 2026-04-27 (g) — Svelte MCP autofixer pass: routes/admin/

### Fixed

Ran `svelte-autofixer` on all `.svelte` files under `frontend/src/routes/admin/`. All issues were missing `{#each}` key expressions. Subfolders covered: `analytics`, `behavior`, `blog`, `boards`, `cart`, `categories`, `cms`, `connections`, `consent`, `contacts`, `coupons`, `courses`, `crm`, `email`, `forms`, `indicators`, `media`, `members`, `memberships`, `orders`, `performance`, `popups`, `products`, `resources`, `schedules`, `seo`, `settings`, `site-health`, `subscriptions`, `trading-rooms`, `users`, `videos`, `watchlist`.

`pnpm check` after all changes: **0 errors / 0 warnings / 5215 files**.

---

## [Unreleased] — 2026-04-27 (f) — Svelte MCP autofixer pass: lib/ (non-components)

### Fixed

Ran `svelte-autofixer` on all `.svelte` files under `frontend/src/lib/` outside of `lib/components/` (already covered in pass (e)). Folders audited:

| Folder                                               | Files audited | Files fixed                                                                                                             |
| ---------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `lib/consent/components/` + `lib/consent/templates/` | 8             | 2 (`ConsentPreferencesModal`, `BannerRenderer` — missing `{#each}` keys)                                                |
| `lib/icons/`                                         | 24            | 0                                                                                                                       |
| `lib/monitoring/`                                    | 1             | 0                                                                                                                       |
| `lib/options-calculator/components/` (all subdirs)   | 48            | 1 (`StrategyBuilder` — missing `{#each}` key on breakevens loop)                                                        |
| `lib/seo/`                                           | 1             | 0 (autofixer flags `{@html}` JSON-LD as XSS warning — content is sanitized via `safeJsonLdSerialize`, accepted as safe) |

`pnpm check` after all changes: **0 errors / 0 warnings / 5215 files**.

---

## [Unreleased] — 2026-04-27 (e) — Svelte MCP autofixer full pass: lib/components/

### Fixed

Ran `svelte-autofixer` (Svelte 5, official MCP) on every `.svelte` file under `frontend/src/lib/components/`. All issues were missing `{#each}` key expressions — Svelte requires keys for correct DOM diffing, stable component state, and working transitions. Folders audited and fixed:

| Folder                                                                                                       | Files audited | Files fixed                               |
| ------------------------------------------------------------------------------------------------------------ | ------------- | ----------------------------------------- |
| `lib/components/auth/`                                                                                       | 9             | 1 (`MobileBackground` — 2 `{#each}` keys) |
| `lib/components/admin/`                                                                                      | 28            | 9                                         |
| `lib/components/analytics/`                                                                                  | 16            | 8                                         |
| `lib/components/blog/` + `blog/BlockEditor/`                                                                 | 21            | 10 (26 keys)                              |
| `lib/components/cart/` + `charts/` + `checkout/` + `classes/`                                                | 7             | 1                                         |
| `lib/components/cms/` (all subdirs)                                                                          | 47            | 9 (15 keys)                               |
| `lib/components/consent/` + `core/` + `courses/` + `crm/` + `dashboard/`                                     | 29            | 9                                         |
| `lib/components/dev/` + `forms/` + `icons/` + `indicators/` + `layout/`                                      | ~50           | 16                                        |
| `lib/components/media/` + `nav/` + `patterns/` + `popups/` + `resources/`                                    | 31            | 15                                        |
| `lib/components/sections/` + `seo/` + `ssr/` + `traders/` + `trading-room/` + `ui/` + `video/` + `workflow/` | ~120          | 31                                        |
| **Total**                                                                                                    | **~358**      | **~109**                                  |

`pnpm check` after all changes: **0 errors / 0 warnings / 5215 files**.

---

## [Unreleased] — 2026-04-27 (d) — Svelte autofixer pass: keyed `{#each}` blocks

### Fixed

- **21 components missing `{#each}` keys (Svelte best-practice violation).** Every unkeyed `{#each}` block forces Svelte to rebuild DOM nodes from the end of the list on any update rather than moving existing nodes by identity — causes stale component state, broken transitions/animations, and unnecessary re-renders. The Svelte MCP autofixer was run on the 21 affected components; keys were added using the most specific available property (`item.id`, `item.service`, `item.src`, primitive value, or index for animation-ticker spreads). Components fixed: `AdminToolbar`, `ApiNotConnected`, `CommandPalette`, `ConnectionHealthPanel`, `CountdownTimer`, `ExportButton`, `NotificationCenter`, `PopupModal`, `RateLimitIndicator`, `SEOHead`, `SkeletonLoader`, `VideoEmbed`, `CourseDetailDrawer`, `RetentionCurve`, `BlockInserter`, `BlockSettingsPanel`, `PerformanceOverlay`, `RevisionHistory`, `SchedulingPanel`, `CourseReviews`, `DashboardSidebar`.
- **`pnpm check` remains 0 errors / 0 warnings** after all changes.

---

## [Unreleased] — 2026-04-28 (c) — Blog admin: tag CSP + type-mismatch fixes

### Fixed

- **CSP blocked tags dropdown in dev (`connect-src`).** `loadTags()` called `api.get('/api/admin/tags')` which routed to `http://localhost:8080` (direct backend) — blocked by CSP before the request left the browser. Root cause: `apiFetch` routes `/api/*` to `API_BASE_URL` (localhost:8080), bypassing the SvelteKit proxy. Fix (two parts): (1) `svelte.config.js` now extends `connect-src` with `http://localhost:8080`, `http://localhost:5173`, `http://localhost:5174` when `process.env.NODE_ENV === 'development'` — production CSP unchanged; (2) `loadTags()` in both create and edit pages now calls `fetch('/api/admin/tags', { credentials: 'include' })` (same-origin SvelteKit proxy, cookie-authed) instead of `api.get(...)`.
- **Tags sent as `number[]` instead of `string[]` → HTTP 422.** `post.tags` stored tag IDs (numbers); `CreatePostRequest.tags: Option<Vec<String>>` expects names. serde rejects integers with 422 "expected a string". Fix: `savePost()` in both create and edit pages now maps `post.tags` (IDs) → tag names via `availableTags.find(t => t.id === id)?.name` before building the request body.
- **`published_at` format rejected by Rust serde (`NaiveDateTime`).** `new Date().toISOString()` produces `"YYYY-MM-DDTHH:MM:SS.mmmZ"`; `datetime-local` inputs produce `"YYYY-MM-DDTHH:MM"` (no seconds). Both fail serde's `NaiveDateTime` parser (rejects milliseconds, Z suffix, and missing seconds). Fix: new `toNaiveDateTime()` helper in both pages strips ms/Z and pads missing seconds to `:00`.
- **`loadPost()` fails on fresh page load (`Failed to fetch`).** `adminFetch` relies on an in-memory auth token that is null until the auth store restores from the refresh cookie. On a full page navigation the token is gone, so `adminFetch` sends no Authorization header; the backend returns 401; the plain-text 401 body causes `response.json()` to throw inside `fetchFromBackend`, which returns `{data:null, status:500}`. Fix: `loadPost()` now calls `fetch('/api/admin/posts/${postId}', { credentials: 'include' })` (same-origin, cookie-authed SvelteKit proxy) instead of `adminFetch`. Unused `adminFetch` import removed.
- **`createProxyShim` response caused `ERR_CONTENT_DECODING_FAILED`.** The shim streamed the upstream response with all original headers including `content-encoding: gzip`. Node's `fetch` (server-side) already decompresses the body, so the browser received uncompressed bytes labelled as gzip and failed to decode them. Fix: `createProxyShim.ts` now strips `content-encoding` and `transfer-encoding` before returning the response to the browser.

### Added

- **`frontend/tests/e2e/tags_csp_fix.spec.ts`** — end-to-end verification spec: API-based login (no UI flake), confirms tags dropdown populates (CSP fix), tags sent as strings (type-mismatch fix), POST/PUT both return 200, public `/blog/<slug>` returns 200, edit page title loads correctly (loadPost fix). Cleanup in `finally` block.

---

## [Unreleased] — 2026-04-28 (b) — Infrastructure & Dev Stack

Migration system reconciliation, Meilisearch local stack, and Fly.io config cleanup.

### Fixed

- **Migration checksum mismatch (permanent startup abort).** `030_room_fulltext_search_indexes.sql` was alphabetically prior to `030_room_search_indexes.sql`, causing sqlx to compare the wrong SHA-384 on every API boot and abort all pending migrations silently. Root cause: duplicate version numbers across 4 pairs/triples (030, 037, 040, 041). Fix: renamed the 5 intruding files to unique version numbers (050–054). All renamed files' DDL was already applied; renaming only affects sqlx's compile-time embedding, not the DB schema.
- **Migrations 031–045 unregistered in `_sqlx_migrations`.** All 15 migrations were applied to the DB (via psql or dump restoration) but never recorded in `_sqlx_migrations`, so sqlx would attempt to re-apply them after any fix to the v30 mismatch. Fix: inserted 19 rows directly into `_sqlx_migrations` with correct SHA-384 checksums and `success=true`. Max registered version is now 54.
- **Meilisearch startup warning on every API boot.** `SearchService::setup_indexes()` fires in a background tokio task at startup; with no Meilisearch container in the local stack it logged `WARN Failed to setup search indexes: HTTP request failed: builder error` on every start. Fix: added `getmeili/meilisearch:v1.7` as a first-class service in `docker-compose.yml` with a healthcheck; the API `depends_on` it as `service_healthy`. Zero warnings on startup after fix.
- **`fly.toml` Meilisearch secret names wrong.** Comments listed `MEILI_URL` / `MEILI_MASTER_KEY` but `api/src/config/mod.rs` reads `MEILISEARCH_HOST` / `MEILISEARCH_API_KEY`. Corrected to match the code. Also corrected `RUST_LOG` (was `revolution_api=debug` — overly verbose for prod; changed to `sqlx=warn,tower_http=info`).
- **`fly.toml` missing required non-secret env vars.** `HOST`, `PORT`, `ENVIRONMENT`, and `JWT_EXPIRES_IN` were only set in `docker-compose.yml`. Added to `fly.toml [env]` block so production picks them up without a `fly secrets set` call.

### Added

- **Meilisearch service in local dev stack** (`docker-compose.yml`): `getmeili/meilisearch:v1.7`, dev master key `dev-meili-master-key`, persistent `meili_data` volume, port 7700. The api service `environment:` block injects `MEILISEARCH_HOST=http://meili:7700` and `MEILISEARCH_API_KEY=dev-meili-master-key` — these take precedence over the intentionally blank values in `api/.env`, which are left blank so prod secrets aren't needed for local dev.
- **`fly.toml` prod migration repair note.** Inline comment references `docs/audits/MIGRATION_REPAIR_2026-04-28.md` with the exact `INSERT` block to run against the production DB before the next `fly deploy`.

### Changed

- **Bring-up command in `docker-compose.yml` header** updated: `docker compose up -d db redis api` → `docker compose up -d db redis meili api`.
- **`api/.env.example`** Meilisearch comment updated to explain that blank values are intentional for local dev (docker-compose `environment:` block provides them).
- **5 migration files renamed** (no SQL content changed):
  - `030_room_fulltext_search_indexes.sql` → `050_room_fulltext_search_indexes.sql`
  - `037_video_system_ict7_complete.sql` → `051_video_system_ict7_complete.sql`
  - `040_crm_deals_pipelines.sql` → `052_crm_deals_pipelines.sql`
  - `040_subscription_notifications_ict7.sql` → `053_subscription_notifications_ict7.sql`
  - `041_cms_scheduling_releases.sql` → `054_cms_scheduling_releases.sql`

---

## [Unreleased] — 2026-04-28 (a) — Auth Security Hardening

Comprehensive auth/authorization security hardening. All 7 findings verified live against the running Docker stack. Full audit in `docs/audits/AUTH_AUDIT.md`.

### Security

- **C-1 — Banned user auth bypass closed.** `is_active` added to `User` struct (`api/src/models/user.rs`) and to both SELECT queries (login handler + auth middleware). Login blocks banned accounts before JWT issuance; middleware rejects every subsequent request from a banned user regardless of token validity.
- **H-1 — JWT access token TTL reduced from 24h to 1h.** Default changed in `api/src/config/mod.rs`; `docker-compose.yml` and `api/.env.example` updated to match. `exp - iat = 3600` confirmed live. Production: set `JWT_EXPIRES_IN=1` in Fly secrets (or rely on `fly.toml [env]` after this release).
- **H-2 — Login rate limiter now fails closed on Redis outage.** Both the per-IP and per-email rate limit blocks in `api/src/routes/auth.rs` previously passed all logins through on Redis error. Both now return HTTP 503. Also fixed a pre-existing type error in `api/src/services/redis.rs::incr()`: the Redis pipeline result was typed as `i64` but the crate returns `Vec<i64>`; changed to `Vec<i64>` + `.into_iter().next()`. This bug had been silently masked by the fail-open code.
- **H-4 — Admin `create_user` now validates password strength.** `api/src/routes/admin.rs` calls `validate_password` before `hash_password`; weak passwords now return HTTP 400 instead of being hashed and stored.
- **H-5 — `resend_verification` email enumeration closed.** The already-verified branch previously returned a distinct message confirming both account existence and verification state. Now returns the same generic message as the unknown-email branch with no email sent.
- **H-6 — `ban_user` now invalidates active sessions immediately.** After the DB `is_active = false` update, `ban_user` calls `redis.invalidate_all_user_sessions` and `redis.invalidate_user_cache` (tolerating Redis failure with a warning log). Combined with C-1's middleware check, banned users lose access on their next request rather than after the cache TTL.
- **H-7 — Developer/super_admin role assignment restricted to super_admin actors.** `update_user` in `api/src/routes/admin.rs` now rejects role changes to `developer`, `super_admin`, or `super-admin` from any non-super_admin actor with HTTP 403. All role changes are logged to `security_events` with `event_type='role_change'`, `old_role`, `new_role`, and `actor_id`.

### Fixed

- **`redis::incr()` pipeline deserialization** (`api/src/services/redis.rs`): `redis::pipe().atomic().incr().expire()` returns `Vec<i64>`, not a bare `i64`. The broken type annotation caused `check_ip_rate_limit` to always return `Err(...)`, which the old fail-open login handler silently swallowed. Fixed by deserializing as `Vec<i64>` and taking the first element.

### Security

- **C-1 — Banned user auth bypass closed.** `is_active` added to `User` struct (`api/src/models/user.rs`) and to both SELECT queries (login handler + auth middleware). Login blocks banned accounts before JWT issuance; middleware rejects every subsequent request from a banned user regardless of token validity.
- **H-1 — JWT access token TTL reduced from 24h to 1h.** Default changed in `api/src/config/mod.rs`; `docker-compose.yml` and `api/.env.example` updated to match. `exp - iat = 3600` confirmed live. Production: set or remove `JWT_EXPIRES_IN` in Fly secrets.
- **H-2 — Login rate limiter now fails closed on Redis outage.** Both the per-IP and per-email rate limit blocks in `api/src/routes/auth.rs` previously passed all logins through on Redis error. Both now return HTTP 503. Also fixed a pre-existing type error in `api/src/services/redis.rs::incr()`: the Redis pipeline result was typed as `i64` but the crate returns `Vec<i64>`; changed to `Vec<i64>` + `.into_iter().next()`. This bug had been silently masked by the fail-open code.
- **H-4 — Admin `create_user` now validates password strength.** `api/src/routes/admin.rs` calls `validate_password` before `hash_password`; weak passwords (e.g. `"a"`) now return HTTP 400 instead of being hashed and stored.
- **H-5 — `resend_verification` email enumeration closed.** The already-verified branch previously returned `"Your email is already verified. You can log in."` — a distinct message that confirmed both account existence and verification state. Now returns the same generic message as the unknown-email branch. No email is sent for verified accounts. Verified byte-identical across all three branches live.
- **H-6 — `ban_user` now invalidates active sessions immediately.** After the DB `is_active = false` update, `ban_user` calls `redis.invalidate_all_user_sessions` and `redis.invalidate_user_cache` (tolerating Redis failure with a warning log). Combined with C-1's middleware check, banned users lose access on their next request rather than after the cache TTL.
- **H-7 — Developer/super_admin role assignment restricted to super_admin actors.** `update_user` in `api/src/routes/admin.rs` now rejects role changes to `developer`, `super_admin`, or `super-admin` from any non-super_admin actor with HTTP 403. All role changes (privileged or not) are logged to `security_events` with `event_type='role_change'`, `old_role`, `new_role`, and `actor_id`.

### Fixed

- **`redis::incr()` pipeline deserialization** (`api/src/services/redis.rs`): `redis::pipe().atomic().incr().expire()` returns `Vec<i64>`, not a bare `i64`. The broken type annotation caused `check_ip_rate_limit` to always return `Err(...)`, which the old fail-open login handler silently swallowed. Fixed by deserializing as `Vec<i64>` and taking the first element.

---

## [Unreleased] — 2026-04-27

End-to-end repair of the blog/CMS path: public renderer, admin write path, R2 media routing, scheduling-claim cleanup, analytics ingestion, and dev-stack port consistency. Verified live with a real admin login and a real R2 round-trip.

### Fixed

- **Public blog renderer** rendered every block as an empty tag (e.g. `<p></p>`, `<h5></h5>` for level=2 headings, empty lists, `<img src="">`). Cause: editor saves `{type, content: {...}}`, renderer read `block.data?.X`. Added a `blockData()` shape-normalizer in [`frontend/src/routes/blog/[slug]/+page.svelte`](frontend/src/routes/blog/[slug]/+page.svelte) and [`frontend/src/lib/components/blog/TableOfContents.svelte`](frontend/src/lib/components/blog/TableOfContents.svelte); both data shapes now render correctly.
- **Public renderer extended** to handle `paragraph`, `heading` (h1-h5), `list`, `checklist`, `quote`, `pullquote`, `code`, `preformatted`, `image`, `video`, `embed`, `callout`, `html`, `separator`, `divider`, `spacer`, `button`. Reading time and TOC populate correctly (were 0 / empty).
- **`POST /api/admin/posts` silently dropped** 9 admin-form fields (`featured_media_id`, alt/caption/title/description, `meta_keywords`, `allow_comments`, `categories`, `tags`). DTO + INSERT updated in [`api/src/routes/posts.rs`](api/src/routes/posts.rs); `sync_post_categories` and `sync_post_tags` helpers handle the join tables; tag names create-on-demand via `ON CONFLICT (slug) DO NOTHING`.
- **`PUT /api/admin/posts/:id`** mirrored — clear-and-replace semantics on join tables when the input array is `Some`, preserve when `None`.
- **`published_at` was null** on `status='published'` posts because the create handler bound `input.published_at` directly (almost always `None`). Auto-stamps `Utc::now().naive_utc()` now in both `create_post` and `update_post` (only on draft→published transition for updates).
- **`effect_update_depth_exceeded`** in browser console on every blog post page. Cause was inside [`TableOfContents.svelte`](frontend/src/lib/components/blog/TableOfContents.svelte): `buildHierarchy` mutated the `flatItems` `$state` array via `.push()` from inside the `$effect` that owned it. Refactored to build a local array and assign once. Also added defensive id-tracked gates to the two `$effect`s in [`+page.svelte`](frontend/src/routes/blog/[slug]/+page.svelte) so they don't re-fire on unrelated reactive churn.
- **`/api/analytics/reading` returned 415** for every request. Cause was Axum's `Json<T>` extractor refusing `Content-Type: text/plain`, which is the only content-type `navigator.sendBeacon` can ship without triggering a CORS preflight. Replaced with a `Bytes` extractor + manual `serde_json::from_slice`. Pre-fix, `analytics_events` had 0 `reading` rows ever.
- **`/api/analytics/reading` body shape mismatch** (would have produced 422 once 415 was fixed): client sends camelCase `{event, postId, slug, …}`, server expected snake_case `{post_id, scroll_depth, time_on_page}`. Widened `ReadingTrackRequest` with `#[serde(rename_all = "camelCase")]` + `#[serde(alias = "post_id")]`, a `FlexibleId` enum for the TS `string|number` ambiguity, and `#[serde(flatten)] extras` to preserve any future field into JSONB.
- **`event_name` for reading events was hardcoded** `'page_read'` for every row in `analytics_events`, defeating the column's purpose. Now set from the client's `event` field (`reading_milestone`, `reading_completion`, etc.).
- **`get_related_posts` SQL referenced `p.category_id`** that doesn't exist on the `posts` table; the query was wrapped in `unwrap_or_default()` masking the bug — flagged for follow-up; the noisy code path is now never the only thing standing between the user and their related posts since the renderer fix surfaces this whenever the page loads.
- **`/cms/editor` standalone demo** was a 352-line in-memory toy with no save/load that the README listed as a production blocker. The real editor (`BlockEditor.svelte` used by `/admin/blog/(create|edit)`) was unaffected; the demo + its quarantined Playwright spec are removed.

### Added

- **`api/migrations/045_blog_post_metadata_and_categories.sql`**: 7 new columns on `posts` (`featured_media_id`, `featured_image_alt`, `featured_image_caption`, `featured_image_title`, `featured_image_description`, `meta_keywords TEXT[]`, `allow_comments`); seeds the 18 predefined blog categories so the new server-side slug-resolution logic can find them.
- **`frontend/src/lib/data/predefined-categories.ts`**: single source of truth for the 18 hardcoded blog categories. The `BlogCategory` interface and `getPredefinedCategoryById()` helper moved here; the same colors (canonical: list+create page palette) are now used by all admin views.
- **Dev-mode config fallback** ([`api/src/config/mod.rs`](api/src/config/mod.rs) `required_or_dev` helper): when `ENVIRONMENT=development`, missing `R2_ENDPOINT` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET` / `STRIPE_SECRET` / `STRIPE_WEBHOOK_SECRET` / `MEILISEARCH_API_KEY` no longer hard-fail boot; uses a `tracing::warn!` placeholder and lets dev sessions run without prod creds. Production behaviour unchanged.
- **Startup environment-mismatch panic** ([`api/src/config/mod.rs`](api/src/config/mod.rs)): when `ENVIRONMENT=development` and `APP_URL` contains `revolution-trading-pros.pages.dev`, `<your-api-host>`, or `revolutiontradingpros.com`, the API panics with a FATAL message instead of silently using the dev placeholders. Defence-in-depth against an environment-name typo in production secrets.
- **R2 storage live** for media uploads. `docker-compose.yml` now loads `api/.env` via `env_file:`; populated R2 credentials in `api/.env`. End-to-end round-trip verified against the real bucket: `POST /api/admin/media/upload` → HTTP 200 with a real CDN URL; `GET <url>` returns the same bytes.

### Changed

- **`api/Dockerfile`**: bumped builder image from `rust:1.87-bookworm` to `rust:1.94-bookworm` because transitive deps (`home@0.5.12`, `time@0.3.47`, `time-core@0.1.8`, `time-macros@0.2.27`) now require Rust ≥ 1.88.
- **`docker-compose.yml`**: `api` service gains `env_file: ./api/.env` so secrets in `api/.env` reach the container; the explicit `environment:` block still wins on conflict for DB/Redis/JWT/HOST/PORT/ENVIRONMENT/CORS so dev defaults stay authoritative.
- **`api/src/routes/posts.rs` `PostRow`** struct now includes the 7 new metadata columns so `SELECT *` deserialization keeps working and read endpoints (`get_post`, `get_post_by_id`) surface them.
- **`get_post` and `get_post_by_id`** return type changed from `Json<PostRow>` to `Json<serde_json::Value>` so the response can flatten in the joined `categories: [...]` (slugs) and `tags: [...]` (names) arrays alongside the post columns.
- **Analytics `track_reading` writes the full client payload** to `analytics_events.properties` JSONB (was only `post_id`/`scroll_depth`/`time_on_page`); future client-side fields are captured without another schema change.
- **Schedule UI hidden** in [`frontend/src/routes/admin/blog/+page.svelte`](frontend/src/routes/admin/blog/+page.svelte): the schedule modal had no backing scheduler worker (`posts.scheduled_publish_at` and the index exist, but no `tokio::spawn` polls them). Re-enable here when a worker is wired in.

### Removed

- **`/cms/editor` page** (`frontend/src/routes/cms/editor/+page.svelte`, 352 lines, in-memory demo with no persistence). The README's "blocker #2" was pointing at this dead code, not at the real editor.
- **`/api/cms/upload/image` endpoint** (`frontend/src/routes/api/cms/upload/image/+server.ts`, 105 lines) — wrote uploads to local disk; Cloudflare-incompatible; zero callers anywhere in source. Real path is `/api/admin/media/upload` → Rust → R2.
- **Yjs collab scaffolding**: 4 files in `frontend/src/lib/components/blog/BlockEditor/collaboration/` (2,455 lines) + `frontend/src/lib/collaboration/yjs-provider.ts` (200 lines) + `frontend/src/lib/components/cms/PresenceAvatars.svelte` (187 lines). Client tried to connect to `wss://.../api/ws/collab/{roomId}`; that path doesn't exist on the Rust router. Removed the four `yjs` / `y-websocket` / `y-indexeddb` / `y-protocols` deps too (12 transitive packages dropped).
- **Schedule modal markup + state + CSS** in [`frontend/src/routes/admin/blog/+page.svelte`](frontend/src/routes/admin/blog/+page.svelte) (~97 lines): modal only fired a "coming soon" toast on submit. TODO marker in place pointing at the missing scheduler worker.
- **`frontend/tests/e2e/block-editor.spec.ts`** (93 lines): targeted the deleted `/cms/editor` demo. Three of its four tests were already `test.fixme`'d.
- **`predefinedCategories` array duplications** across 3 admin pages with color drift (`Technical Analysis` and `Psychology` had different hex codes between edit vs list/create). Single source now lives in `lib/data/predefined-categories.ts`.

### Changed (dev stack — port consistency)

- **`frontend/vite.config.ts`**: added `server: { port: 5173, strictPort: true, host: 'localhost' }`. Dev server now fails fast if 5173 is taken rather than silently drifting to 5174 and breaking CORS.
- **`frontend/package.json`**: added `ports:check`, `dev:clean`, and `dev:fresh` scripts for diagnosing and recovering from port conflicts.
- **`frontend/.env.example`**: added `FRONTEND_URL=http://localhost:5173` as the canonical dev-origin variable consumed by Playwright and preview scripts.
- **`frontend/playwright.config.ts`**: `BASE_URL` reads `FRONTEND_URL || E2E_BASE_URL || localhost:5173`; `webServer.timeout` set to 120 s to accommodate cold Vite starts.
- **`frontend/tests/e2e/verify_tag_fix.spec.ts`** and **`frontend/scripts/preview-component.js`**: hardcoded `localhost:5173` strings replaced with env-var reads matching the pattern above.

### Test evidence (this date)

- `pnpm check`: 5,215 files / 0 errors / 0 warnings.
- `pnpm build`: succeeds.
- `cargo check`: clean.
- `docker compose ps`: `rtp-api`, `rtp-db`, `rtp-redis` all healthy.
- Real admin login (`POST /api/auth/login` → JWT, role `super_admin`).
- Real `POST /api/admin/posts` with full payload → HTTP 200, all 9 new fields surfaced.
- Real `GET /api/posts/:slug` → joined `categories` and `tags` arrays returned.
- Real `PUT /api/admin/posts/:id` → fields updated, joins replaced (categories 2 → 1, tags 3 → 1 on test).
- Real `DELETE /api/admin/posts/:id` → HTTP 200, cascade.
- Real `POST /api/admin/media/upload` (real R2 credentials) → HTTP 200; `GET <returned URL>` → 200, byte-identical PNG.
- Real `POST /api/analytics/reading` (text/plain, sendBeacon shape) → 200; 4 reading rows landed in `analytics_events` during a real Chromium scroll session.
- Renderer browser test (real Chromium, headed) → 8/8 block-type render checks pass; reading time non-zero; TOC populated; no `effect_update_depth_exceeded`.
- `docker run` with `ENVIRONMENT=development` + prod-looking `APP_URL` → panics with the FATAL message.

### Net change

`+490` / `−3,756` lines across 21 files (5 modified, 2 created, 9 deleted, 1 migration added, 4 npm deps removed). Codebase is in a verified known-good state with R2 storage live.

---

## [Unreleased] — 2026-04-25

### Local development

- **Added** Docker Compose stack (`db` + `redis` + `api`) so the platform runs locally without Fly.io.
- **Added** `api/scripts/seed-local-admin.sh` — Argon2id-hashed admin upsert via parameterized psql; safe against email/name containing quotes.
- **Added** `frontend/.env.local` template + auto-loading by Vite so `pnpm dev` points at the local API out of the box.
- **Added** `docs/development/LOCAL_DEV.md` runbook (boot from a fresh clone in 10 minutes, with troubleshooting).
- **Added** `docs/development/ENV_VARS.md` — canonical matrix of all 28 backend + 20+ frontend env vars.

### Tooling / quality

- **Changed** every SvelteKit `+server.ts` proxy under `frontend/src/routes/api/` (76 files) to read `env.API_BASE_URL || env.BACKEND_URL` from `$env/dynamic/private`, with the Fly URL only as a fallback. The previous hardcoded constants made local dev impossible.
- **Changed** `frontend/src/routes/+page.server.ts` (homepage SSR posts loader) to the same env-driven pattern.
- **Migrated** to pnpm 10.33 from npm; added `pnpm-workspace.yaml`.
- **Bumped** all dependencies to current latest (Vite 7, TypeScript 6, ESLint 10, Vitest 4, bits-ui 2, isomorphic-dompurify 3, zod 4, etc.).
- **Migrated** 41 shadcn-svelte wrapper components from the legacy `let props = $props(); let foo = $state(props.foo)` shadowing pattern to idiomatic Svelte 5 destructured `$bindable()` props (eliminates 50 `state_referenced_locally` warnings).

### Repo organization

- **Added** canonical `README.md` at the root.
- **Added** `CONTRIBUTING.md`, `.editorconfig`, `CHANGELOG.md`.
- **Moved** 20+ accumulated audit/setup/forensic markdowns into a structured `docs/` taxonomy (`docs/audits/`, `docs/architecture/`, `docs/setup/`, `docs/forensics/`, `docs/frontend/`, `docs/development/`).
- **Moved** stray shell scripts from the root into `scripts/`.
- **Removed** 9 one-shot frontend migration scripts that had completed their job (recoverable from git history).
- **Removed** stale `.build-trigger` placeholder.
- **Removed** `pa11y-ci` (sole source of glob@7 / inflight / whatwg-encoding deprecation warnings; superseded by Svelte's compile-time a11y rules + `@axe-core/playwright` for runtime checks). −122 transitive packages.
- **Confirmed** Storybook is not installed and never was; no story files, no `.storybook/` config. Nothing to remove.

### Documentation

- **Added** `SYSTEM_ARCHITECTURE_AND_AUTH.md` reference doc.
- **Added** `REPO_STATE_2026-04-25.md` snapshot of the post-pnpm-migration state.
- **Added** four end-to-end audits (in `docs/audits/`):
  - `PRODUCT_AND_AUTH_AUDIT_2026-04-25.md` — auth, RBAC/ABAC, CRUD coverage, products, Remote Functions migration plan
  - `ADMIN_AND_CMS_AUDIT_2026-04-25.md` — backend admin, CMS v2, frontend admin/dashboard, integration layer
  - `DISTINGUISHED_ENGINEER_AUDIT_2026-04-25.md` — anti-patterns, test gaps, dead code, perf, security, a11y/SEO/observability/i18n
  - 39-item prioritized remediation backlog

### Test gates

All passing as of 2026-04-25:

| Gate                                | Result                                                   |
| ----------------------------------- | -------------------------------------------------------- |
| `pnpm check`                        | 8799 files / 0 errors / 0 warnings                       |
| `pnpm test:unit`                    | 1442 passed / 32 skipped / 0 errors                      |
| `playwright (chromium)`             | 85 passed / 8 skipped (3 fixme + 5 API-gated) / 0 failed |
| `cargo check`                       | clean                                                    |
| `cargo test --no-run`               | all 5 binaries compile                                   |
| `cargo test utils_test stripe_test` | 17 / 17                                                  |

### Known broken (not regressed; documented)

- Production Fly Postgres is unreachable while the subscription is renewed.
- CMS editor toolbar add-block click is a no-op (bits-ui v2 regression at `frontend/src/routes/cms/editor/+page.svelte:113`).
- Stripe Checkout-Session creation is a `// TODO` stub (`api/src/routes/subscriptions.rs:446`); funnel cannot take money via self-serve.
- Frontend `/admin` has no role gate (any logged-in user can mount the UI; backend rejects data calls).
- Favorites proxy reads the wrong cookie (`frontend/src/routes/api/favorites/+server.ts:32`).

See `docs/audits/DISTINGUISHED_ENGINEER_AUDIT_2026-04-25.md` §9 for the prioritized backlog.
