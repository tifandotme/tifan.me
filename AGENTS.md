# Agent Instructions

## Key Conventions

- App code lives in `app/`.
- Content lives in `content/`.
- Draft MDX files are prefixed with `_`.
- Supports GitHub Flavored Markdown.
- Blog post headings start at `h2` and go through `h4`.
- Read TODO comments before making related changes.
- Images are served from Cloudflare R2 on `img.tifan.me`; read `docs/cloudflare-images-migration.md` before changing image delivery.

## Tooling and validation

```sh
vp run check
vp test run
vp run build
```

- Use the Vite+ and Bun versions declared in `package.json`.
- Bun manages dependencies only; Node.js runs tools and the application.
- `.node-version` sets the exact Node.js version for Vite+ locally and for setup-vp in CI. Vercel reads only `engines.node` (major only), so change both, plus `@types/node`, when moving to a new Node.js major.
- The `vite` devDependency and override alias Vite+'s core (`@voidzero-dev/vite-plus-core`). Never replace them with the published `vite` package; bump them together with `vite-plus`.
- `@effect/tsgo` supports only specific oxlint versions. Before bumping `vite-plus`, check that the oxlint version it pins is supported, or `vp run check` fails.
- `postcss.config.js` and `experimental.typedEnv` in `next.config.js` are still required in Next.js 16.5; do not remove them as stale.
- Keep lint, format, and test settings in `vite.config.ts`. `vp run check` runs `effect-tsgo vp check`: formatting, type-aware linting, type checking and Effect language service diagnostics (configured in the `tsconfig.json` plugin entry), instead of a standalone `tsc` command. Plain `vp check` skips the Effect diagnostics.
- Use `vp run dev`, `vp run build`, and `vp run start` for Next.js. Built-in `vp dev` and `vp build` run Vite instead.
- Keep agent workflows in `AGENTS.md`; keep `README.md` focused on human-facing development bootstrap instructions.

## Learning more about Effect

This repository uses the Effect TypeScript library. Use the latest Effect v4 release.

Before writing any Effect code, first read `node_modules/effect/AGENTS.md` **completely**, and follow the links in the file when required.

If you need to learn more about particular Effect APIs and concepts that the guide does not cover, search through the source code in `node_modules/effect/src`.

## Agent skills

### ui-sdk

- Before using ui-sdk, follow the `ui-sdk` skill if installed and read `node_modules/@ui-sdk/react/docs/llms.txt`.
- When building a new ui-sdk component, also search `node_modules/@ui-sdk/react/docs/core.md` by heading and read `node_modules/@ui-sdk/react/docs/rendering.md`.

### Issue tracker

Issues live in Linear. Use Linear MCP in the Citra workspace and Citra (TIF) team; default new issues to Backlog. See `docs/agents/issue-tracker.md`.

When a change replaces behavior that an open issue describes, update that issue in the same task, or ask to close it.

### Triage labels

Use the five default triage labels. See `docs/agents/triage-labels.md`.

### Domain docs

Read applicable agent instructions and ADRs; this repo does not use `CONTEXT.md`. See `docs/agents/domain.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
