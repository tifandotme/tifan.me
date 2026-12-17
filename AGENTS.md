# Agent Instructions

## Key Conventions

- App code lives in `app/`.
- Content lives in `content/`.
- Draft MDX files are prefixed with `_`.
- Supports GitHub Flavored Markdown.
- Blog post headings start at `h2` and go through `h4`.
- Read TODO comments before making related changes.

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

### Issue tracker

Issues live in Linear. Use Linear MCP in the Citra workspace and Citra (TIF) team; default new issues to Backlog. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the five default triage labels. See `docs/agents/triage-labels.md`.

### Domain docs

Read applicable agent instructions and ADRs; this repo does not use `CONTEXT.md`. See `docs/agents/domain.md`.
