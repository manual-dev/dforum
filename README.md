# dforum

a most excellent and manually coded forum software.

for now, this is limited to `linux_amd64`.

run with `npm start`.

### caddy and node

- [x] caddy binary, pinned linux release, cached in the project, not npm
- [x] process startup, node watch covers app and framework, caddy proxies requests
- [ ] caddy release checks, verify downloaded archive against pinned checksum
- [ ] runtime configuration, host port and tls settings passed through start options

## framework checklist

### requests and views

- [x] node server, starts on the private port behind caddy
- [x] request context, async local storage carries request and response
- [x] urlpattern router, first matching route wins, trailing slashes go away early
- [x] route paramters, pathname and search groups already parsed by the pattern
- [x] app routes, a plain object of path strings and views
- [x] framework routes, app routes spread beside stylesheet, script and not found handlers
- [x] view handler, renders the view inside document, owns the page response
- [x] component rendering, functions return jsx, no document or status work
- [x] document view, app-wide wrapper, page styles and scripts added around the result
- [x] framework views, not found lives outside the app, sets its own 404
- [x] normal view status, response status wins, otherwise 200
- [x] unsupported view methods, get only, other methods get 405
- [x] unknown route, last view handles it, not found page sets the status
- [x] uncaught errors, one plain internal error response, status 500
- [x] async request scope, handler work keeps context through awaits
- [ ] api handlers, methods and query patterns, responses outside page rendering
- [ ] api dispatch, only explicit api paths, method and query choose the handler
- [ ] action dispatch, post requests separated from page routes by the manifest
- [ ] not found action response, bodyless 404 uses the app not found view
- [ ] early hints, send route styles fonts and scripts before the page body
- [ ] response variation, navigation and full page responses describe their cache keys
- [ ] request ids, caddy creates one, response headers and logs use the same value
- [ ] forwarded request details, trusted host, origin and client address from caddy
- [ ] request cookies, helpers to read and write explicit cookie attributes
- [ ] origin checks, allow same origin posts, reject unexpected cross-site actions
- [ ] request reporting, status duration response size, without logging bodies or query strings

### jsx and html

- [x] jsx route files, transformed when node loads them, no app build step
- [x] unit jsx tests, same loader as the server, syntax inline in test files
- [x] test jsx, unit runner uses the same node loader for inline jsx
- [x] jsx runtime, fragments, nested values, boolean attributes, escaped text
- [x] html attribute names, class and for stay literal, no react aliases
- [x] void elements, input and link close without child tags
- [x] event attributes, handler ids become data-on markers, functions never leak into html
- [x] escaping, text and attributes escape ampersands quotes and angle brackets
- [x] fragments and arrays, nested view results add no wrapper nodes
- [ ] aria values, preserve explicit false while omitting other false attributes
- [ ] full boolean attributes, empty strings and hidden follow html rules
- [ ] style attributes, serialize custom properties and numeric values safely
- [ ] form action attributes, bind server functions, reject ordinary functions
- [ ] head extraction, nested head content moves into document head in source order
- [ ] document head content, per-view title, description and other head tags
- [ ] document language, set html lang from the selected locale
- [ ] accessibility lint, labels, buttons and native controls checked at build time
- [ ] raw html escape hatch, explicit unsafe markup for trusted content
- [ ] streamed responses, large pages without building one full string

### browser behavior

- [x] colocated browser module, bundled separately from the server
- [x] browser handler references, same exported name resolves to its id on both sides
- [x] native event listeners, click and other browser events bind when elements appear
- [x] connect handlers, run when an element enters the document, cleanup on removal
- [x] disconnect handlers, fire before listeners are removed
- [x] visible handlers, intersection observer dispatches when an element appears onscreen
- [x] event cleanup, abort listeners when nodes leave or change their event marker
- [x] conection cleanup, returned function runs when its element disconnects
- [ ] render handlers after navigation, update existing elements after a page morph
- [ ] navigation limits, hashes downloads external links and reloads stay native
- [ ] client navigation, navigation api intercepts links, back and forward stay native
- [ ] document morphing, keep unchanged dom, focus, scroll and in-progress edits
- [ ] page focus, focus main after navigation, restore focus on same-page updates
- [ ] persistent subtrees, data-persist leaves browser-owned controls alone
- [ ] incoming page modules, preload css and scripts, execute after insertion
- [ ] form submissions in place, reset successful forms without losing newer edits
- [ ] action fallback, ordinary browser post and redirect when javascript is unavailable
- [ ] shared browser runtime, preload once, reuse across routes
- [x] live page topics, subscribe while rendering, publish by topic
- [x] topic ownership, each rendered document collects its own nested subscriptions
- [x] reconnect behavior, full page reload restores the current subscriptions
- [ ] private live topics, bind user topics to the session at websocket handshake
- [x] live reload, node watch restarts the server, open tabs reload on reconnect
- [ ] browser error recovery, failed build details while existing tabs stay put
- [ ] background refresh, update current page from a browser handler, keep scroll and focus

### styles and assets

- [x] colocated scoped css, local class names and css are built in memory
- [x] document and page styles, each view gets its imported stylesheet links
- [x] stylesheet ids, esbuild hashes output, one endpoint serves from memory
- [x] stylesheet lookup, registry hidden behind get and register functions
- [x] immutable stylesheet response, one year cache, css content type
- [x] browser bundle ids, esbuild hash, script content kept in memory
- [x] script endpoint, immutable cache, javascript content type
- [x] public directory, caddy serves plain files from app public
- [x] asset caching, one year immutable headers on id-addressed output
- [ ] named build files, public urls contain output names instead of query ids
- [ ] shared chunks, each compiled dependency once per url, drop unreachable output
- [ ] browser imported files, hashed images, fonts and other file assets
- [ ] css asset graph, collect fonts and images reached through imported stylesheets
- [ ] font preloads, reachable fonts only, correct type and crossorigin
- [ ] image preloads, synchronous images ready before an in-app page update
- [ ] lazy images, keep them out of navigation's blocking asset set
- [ ] image uploads, multipart files, original download and prepared sizes
- [ ] responsive images, width variants, metadata and browser selection
- [ ] public media, avif variants, private originals, owner-only downloads
- [ ] icon sprite, collect used icons once, reference local symbols
- [ ] asset graph, share chunks, drop unused imports, retain only reachable files
- [ ] asset tags, preloads, stable link ids and updates without a blank page
- [ ] app and page asset blocks, shared document assets separate from route assets
- [ ] conditional asset delivery, omit shared block on in-app navigation
- [ ] asset version header, reload a tab when its shared bundle changes
- [ ] compression, precompressed javascript css svg and maps, zstd negotiation
- [ ] validators and ranges, caddy serves immutable files with normal file semantics

### actions and data

- [x] server actions, import server functions into views, forms point at their endpoint
- [ ] action ids, derive from view and exported function, ignore unused actions
- [x] form parsing, url encoded and multipart, repeated fields keep their order
- [ ] form limits, reject unsupported types and oversized bodies
- [ ] urlencoded size cap, allow up to one million bytes
- [ ] multipart size cap, allow ten mib plus the multipart envelope
- [ ] action responses, json values, 204 for empty, 303 for redirects
- [ ] validation errors, return plain text to the form, preserve its values
- [ ] referring page context, action gets the route and parameters that submitted it
- [ ] internal response headers, remove timing and route details before sending to browser
- [x] sqlite connection, cached statements, named params and direct database access
- [x] sql modules, mode comment picks all get or run, bind params on each call
- [ ] sqlite modes, wal enabled, persistent data directory, clean close on shutdown
- [x] migrations, ordered sql files, user version, rollback failed startup
- [ ] seed data, run only for a fresh database inside the migration transaction
- [ ] isolated databases in tests, private database per run, snapshot between cases
- [ ] sessions, hashed tokens, secure cookie, expiry and logout
- [ ] authorization, check the current user inside every action
- [ ] passphrase hashing, argon2id and random salt per account
- [ ] account cookie, host-only secure http-only same-site lax, seven day expiry
- [ ] logging, request records, searchable filters, source locations on errors
- [ ] log storage, sqlite writer worker, read-only query worker, bounded retention
- [ ] log privacy, omit request bodies and strip common secret fields
- [ ] request groups, endpoint counts, p95 and 5xx views, related event timelines

### language, builds and tests

- [x] unit tests, named as unit tests and colocated with the unit
- [x] browser tests, colocated as e2e.jsx, playwright discovers that exact name
- [x] separate smoke script, quick checks stay outside the test runner
- [x] memory-only esbuild output, server stays native node, browser and css only bundled
- [x] hashed browser output, no generated build directory
- [x] caddy routes dynamic framework assets to node, public files stay static
- [ ] local https, caddy certificate for loopback, no system trust changes at startup
- [x] app and framework watch paths, node restarts when either changes
- [ ] app discovery, scan views, browser files, styles, public assets and locales
- [ ] app directory layout, nested view files and shared views resolved by imports
- [ ] typed source analysis, resolve view imports, event exports and form targets
- [ ] view analysis, collect icons actions server imports and browser handlers once
- [ ] incremental app builds, rebuild the same graph without restarting node
- [x] module boundaries, reject server imports from browser code
- [ ] generated css declarations, editor completion and go to definition
- [ ] generated asset declarations, imported files have editor-known url types
- [ ] asset manifest, route modules, asset graph, preload links and response metadata
- [ ] build publication, atomic manifest swap, remove files no longer reachable
- [ ] build failures, keep old tabs, fail new page requests with the source diagnostic
- [ ] source maps, local browser maps and original server locations
- [ ] translations, extract messages, compile catalogs, select from accept-language
- [ ] translation fallback, unsupported locale and missing message use english
- [ ] app test harness, temporary checkout, test server, browser runner and cleanup
- [ ] test isolation, snapshot sqlite between cases, no shared app database
- [ ] test coverage and checks, lint, types, dead exports and full suite
- [ ] build notifications, local listeners, successful rebuild and live topic updates
- [ ] release layout, private server modules, public web root, reproducible deploy command

### app features

- [ ] installable web app, manifest, icons and launch handling
- [ ] installed window, standalone toolbar, history and title bar controls
- [ ] navigation palette, keyboard shortcuts and destinations
- [ ] share and copy links, native share sheet with clipboard fallback
- [ ] account flows, registration, login, profile and session management
- [ ] admin access, grouped tools, narrow screen menu and local-only boundaries
- [ ] media library, upload, inspect, download and delete
- [ ] media search, owner and filename, usage links, public previews and srcset
- [ ] admin database studio, query, browse rows and inspect schema
- [ ] row editing, foreign keys, stale write protection and readonly tables
- [ ] sql console, completions, one read-only query, isolated process timeuot
- [ ] request log viewer, filters, timelines and request details
- [ ] request details, caddy timings, related errors and raw event data
- [ ] route and asset dashboards, source files, counts and transfer estimates
- [ ] runtime status, heap spaces, event loop utilization and sqlite state
- [ ] local test runner, group or file selection, live output and rerun failures
- [ ] accessibility, skip target, focus behavior, language, reflow and contrast
