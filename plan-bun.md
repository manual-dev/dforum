# Migration Prescription: Node 26 to Bun 1.5

## Context & Constraints

- **Target Runtime:** Bun 1.5 (released December 18–19, 2026) on WSL2 (Linux x64).
- **Goal:** Migrate the `dforum` backend infrastructure, tooling, and custom build pipeline from Node 26 to Bun 1.5 native APIs while removing redundant dependencies.
- **Git Safety:** The repository is on a clean, committed state. You have full freedom to modify files locally. **Do not run any `git` commands** (no commits, checkouts, resets, etc.).
- **Out of Scope for This Phase:** Single-executable packaging (`bun compile` / `--trim` / `--asset`). Focus strictly on the runtime, tooling, build pipeline, and test suite migration.
- **Core Architectural Principle:** Preserve strict **per-route / per-view asset isolation** for the browser. Do **not** merge views into a single global client JS/CSS bundle or introduce Webpack-style shared chunk splitting. Each view loads only its own script/stylesheet plus the lightweight shared client shell (WebSocket + `morphdom`).

---

## Phase 1: Install & Verify Bun 1.5 on WSL2

Before modifying project files, ensure Bun 1.5 is installed and available on `PATH` inside WSL2:

1. Check if Bun is already present (`bun --version`).
2. If missing or older than `1.5.0`, install or upgrade:
   ```bash
   curl -fsSL https://bun.sh/install | bash
   ```
   _(Or `bun upgrade` if an older version is already installed.)_
3. Reload the shell profile if needed and verify `bun --version` reports `1.5.x`.

---

## Phase 2: Dependency Cleanup & Consolidation

### Immediate Removals

Remove these packages from `package.json` and replace them with Bun 1.5 built-ins:

- **`oxlint`** → Replace with `bun lint` (supports existing `.oxlintrc.json` configs, `--type-aware`, `--staged`, and `oxlint-disable` comments).
  - _Note:_ If no `.oxlintrc.json` exists yet, verify rule defaults via `bun lint --doctor`.
- **`prettier`** → Replace with `bun fmt` (handles JS/TS/JSX/CSS/HTML/JSON/Markdown and existing prettier configs/ignores).
- **`esbuild`** → Replace with `Bun.build()`.

### Runtime API Consolidation (Evaluate & Migrate)

- **`ws` & `@types/ws`** → Migrate server WebSocket handling to `Bun.serve()`'s built-in WebSocket support.
- **`mime-types` & `@types/mime-types`** → Replace file-based MIME lookups with `Bun.file(path).type` and `BuildArtifact.type` in the build output loop. Keep `mime-types` only if arbitrary extension-string lookups without a file or artifact remain necessary.
- **`sharp`** → Evaluate replacing with `Bun.Image` (statically linked, zero native `libvips` dependency, supports JPEG/PNG/WebP resizing, rotation, `maxBytes`, and thumbhash).
  - _Constraint check:_ `Bun.Image` on Linux does not support AVIF/HEIC/TIFF or `cover`/crop fit modes (`fill` and `inside` only). If the codebase requires those right now, keep `sharp` for now. If using `Bun.Image` on user uploads, set an explicit `maxPixels` limit.

### Dependencies to Keep

- **`stylelint` & `stylelint-config-standard`** (`bun lint` only covers JS/TS/JSX).
- **`typescript`** (keep for IDE language server support; use `bun check` for terminal/CI type checking).
- **`@types/node`** (if any `node:*` imports remain) + **install `@types/bun`**.
- **`@playwright/test`** (invoke with `bunx --bun playwright test` when running under Bun).
- **`markdown-it`** (keep for plugin compatibility and parser stability).
- **`@formatjs/intl`**, **`http-status-codes`**, **`canvas-confetti`**, **`morphdom`**.

---

## Phase 3: Restructure the `dforum` Build Pipeline (`Bun.build()`)

Replace the esbuild script with a clean **two-pass flat architecture** that removes `buildSync()` inside `onLoad()` and removes `context()`/`watch()`.

### 1. Pass One: Browser Assets (Standalone, Splitting Off)

- Build the shared client shell (`client/index.ts` containing WebSocket + `morphdom`) into the static output directory.
- Pre-scan `src/app/views/` for each view's `browser.ts`/`browser.js` and `style.css`.
- Build each view's assets with `Bun.build({ target: 'browser', format: 'esm', minify: true, sourcemap: 'external', splitting: false, ... })` using `files` (in-memory virtual entry map) instead of esbuild's unsupported `stdin`.
- Use Bun's `naming: { entry: '[hash].[ext]', asset: '[hash].[ext]' }` (note that `[ext]` is required in Bun).
- **Compression:** Use `Bun.zstdCompressSync(bytes, { level: 19 })` directly on the returned in-memory `BuildArtifact` bytes to write `.zst` siblings without re-reading files from disk.
- **Manifest:** Emit a clean JSON manifest mapping each view directory (`apiScope`) to its hashed `browserScript`, `stylesheet`, and preloaded `assets` (derived directly from `artifact.type` rather than `mime-types` or `metafile`).

### 2. Pass Two: Server Bundle

- Replace `platform: 'node'` with `target: 'bun'`.
- Replace `outfile` with `outdir` (or write in-memory `BuildArtifact` outputs directly).
- Update JSX config from `jsx: 'automatic'` / `jsxImportSource: '#jsx'` to `jsx: { runtime: 'automatic', importSource: '#jsx' }`.
- Remove the `dforum-asset` `onResolve`/`onLoad` plugin hooks (rely on Bun's built-in `file` loader and `publicPath: '/static'`).
- Remove the `dforum-view` `onLoad` mutation hack (`Object.assign(View, metadata)`). Instead, read view metadata from the generated JSON manifest (and consider `import.meta.glob('./views/**/index.tsx', { eager: true })` for static view discovery).
- Double-check `#` framework imports (`#http`, `#i18n`, `#live`, `#jsx/jsx-runtime`, `#database`, `#media`) because `packages: 'external'` in Bun also treats `#imports` as external.

### 3. Watch Mode Replacement

- `Bun.build()` does not expose `context()` or a programmatic `watch()` API.
- Replace `watchAppBundle` with a debounced `fs.watch(..., { recursive: true })` over `src/app` and the framework directory:
  - When a view's `browser.ts`/`style.css` changes, re-run that view's browser build and update the manifest.
  - Re-run the server `Bun.build()` and invoke `onRebuild(client)` directly (removing `notifyPlugin`, `onEnd`, and `isFirstBuild`).

---

## Phase 4: Runtime & Script Updates

1. **Database:** Swap `node:sqlite` usage (if present) to `bun:sqlite` as appropriate for the `dforum` server layer.
2. **HTTP & Static Assets:** Update the server entry point to run on `Bun.serve()`, leveraging `routes` for static asset serving (or direct `Response` caching with `ETag` and `Accept-Encoding: zstd` handling).
3. **`package.json` Scripts:**
   - Replace Prettier/Oxlint/TSC scripts with `bun fmt`, `bun lint`, and `bun check`.
   - Update dev/build/test scripts to use `bun run`, `bun build`, and `bun test`.

---

## Verification Checklist

After completing the migration:

- [ ] `bun --version` returns `1.5.x`.
- [ ] `bun lint` passes (with no `oxlint` installed).
- [ ] `bun fmt --check` passes (with no `prettier` installed).
- [ ] `bun check` passes against `tsconfig.json`.
- [ ] `bun test` passes.
- [ ] Browser build emits isolated per-view JS/CSS bundles (no shared chunk splitting), `.zst` compressed siblings, and a valid view manifest.
- [ ] Server boots cleanly on `Bun.serve()`, serves HTML with the correct per-view asset tags, handles SQLite queries, and completes the WebSocket ping → reload/morph loop.
