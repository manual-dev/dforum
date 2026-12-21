# dforum

a most excellent and manually coded forum software.

run with `bun run start`.

## framework checklist

### requests and views

- [x] bun server, one server for pages, actions, static files and the live socket
- [x] request context, async local storage carries request and response through async work
- [x] urlpattern routes, routable views export a route, trailing slashes are cleaned before matching
- [x] route params, pathname and search groups come from the urlpattern match
- [x] view modules, bun loads `app/views/**/index.tsx` and the default export is the view
- [x] nested view parts, imported view functions collect their own browser scripts, styles and assets
- [x] document view, the `@Root` view wraps pages and sets the html language
- [x] not found view, the app catch-all renders its own page and sets 404
- [x] view responses, views can set a status through request context and otherwise use 200
- [x] view methods, page routes accept get and answer other methods with 405
- [x] uncaught errors, one plain 500 response from the request handler
- [x] same-host websocket origin, checked before bun accepts a connection
- [ ] api routing, explicit api methods and query patterns with consistent 404 responses
- [ ] early hints, preload known page files before html starts
- [ ] forwarded request details, trust only the proxy fields we actually configure
- [ ] request logs, method route status and timing, without bodies or secret values

### jsx and html

- [x] jsx route files, bun runs tsx directly, no server build or custom loader
- [x] jsx runtime, nested values, arrays, fragments and escaped text
- [x] html attribute names, `class` and `for` stay as written
- [x] void elements, inputs and links close without child tags
- [x] boolean attributes, true is present and false or null is left out
- [x] form defaults, forms use post unless a method is supplied
- [x] form actions, named functions become api urls when attached to a form
- [x] csrf tokens, bun makes and checks a token on action forms
- [ ] aria false values, retain explicit false for aria attributes
- [ ] style attributes, safe handling for object values and numeric lengths
- [ ] head content, nested views can add title, description and other head tags
- [ ] streaming, send large pages without assembling one full html string

### actions and data

- [x] view actions, regular functions and imports can be used by form elements
- [x] action ids, view scope and function name register when the form renders
- [x] form data, urlencoded and multipart fields, repeated names keep their values
- [x] action responses, returned responses pass through, values become json, empty actions use 204 or 303
- [x] no-js actions, empty posts redirect back to the referring page
- [x] bun sqlite, regular query strings with `?` placeholders and bound values
- [x] database setup, wal, foreign keys and close on shutdown
- [x] migrations, ordered sql files run in a transaction and track `user_version`
- [x] database demo, query rows and insert through a form
- [x] media uploads, hash originals, make responsive webp variants and save them on disk
- [x] media library demo, list, upload and delete files, download the original
- [x] bun file routes, serve hashed media variants with bun's mime and cache validators
- [ ] action validation, useful field errors and values kept in the form
- [ ] database seed data, fixtures only when a fresh database is created
- [ ] user sessions, account ownership and authorization inside each action
- [ ] media ownership, private originals and access checks before download
- [ ] forum data, persistent threads, replies, users and moderation

### browser behavior

- [x] shared client, one small framework bundle for navigation and live updates
- [x] view browser files, each colocated `browser.ts` gets its own browser bundle
- [x] navigation api, same-origin links load through navigation and history
- [x] native forms, action forms submit normally, no fetch-based form interception
- [x] document morphing, morphdom updates the full document including the head
- [x] script reuse, unchanged page scripts stay put and new scripts run after a morph
- [x] live topics, views subscribe while rendering and actions publish by topic
- [x] one live socket, connect to the current page url and upgrade in bun's fetch handler
- [x] live refresh, topic messages refresh through the navigation api
- [ ] socket reconnect, recover subscriptions after a dropped connection
- [ ] persistent elements, keep browser-owned controls across morphs when asked
- [ ] background update policy, settle scroll and focus behavior for each navigation kind
- [ ] live access rules, scope private topics to authenticated users

### styles and assets

- [x] colocated css, vanilla css nesting and ordinary class attributes
- [x] view css, each view's sibling `style.css` is built with its browser files
- [x] imported view assets, bun's bundler hashes images and other imported files
- [x] static output, hashed files live in the cache directory and bun serves the directory
- [x] shared document css, `@Root` css lives in `app-assets`, page css lives in `main`
- [x] asset discovery, image and font outputs are recorded with their view
- [ ] early preload links, send collected image and font hints before the page body
- [ ] long cache headers, give immutable names a long browser lifetime
- [ ] asset cleanup, remove stale files from the cache after a rebuild
- [ ] page asset transitions, avoid flashes when styles change during navigation
- [ ] image formats, choose output formats and responsive sizes from real browser support
- [ ] upload limits, useful per-file errors alongside bun's request body limit

### language and tests

- [x] type checking, `bun check` uses the bun checker without a typescript package
- [x] message formatting, `@formatjs/intl` with view-local `copy` dictionaries
- [x] english and spanish catalogs, english fallback and spanish json messages
- [x] manual language choice, locale cookie drives the picker and html `lang`
- [x] unit tests, tsx unit files run with bun's test runner
- [ ] e2e discovery, script points at a missing config path, root config targets parent `src` and `e2e.jsx` but dforum tests are local `e2e.tsx` files
- [ ] test isolation, temporary database and server for each run
- [ ] smoke checks, a small command separate from unit and browser tests
- [ ] full checks, lint, typecheck, unit tests and the discovered browser tests

## app checklist

- [x] forum surface, `/forum` and `/hangout` are interface demos for now
- [x] live demo, two tabs can see a published refresh
- [x] media demo, try image upload and responsive variants
- [x] database demo, inspect a few sqlite rows and add one
- [ ] real forum, thread list, thread pages, replies and durable data
- [ ] accounts, profiles, sign in and session management
- [ ] moderation, reports, admin tools and audit trail
- [ ] search, useful filters, sort order and pagination
