# Agent design toolkit

This repository uses seven upstream specialist systems as an opt-in, locally installed toolchain, plus the shared Design Intelligence engine from the creative-system repository. The integration keeps upstream code in its own repositories and installs the skills into the local agent workspace; it does not vendor or silently fork their source.

## Upstream systems and roles

| System | Upstream | Role in this project |
|---|---|---|
| Design DNA | https://github.com/zanwei/design-dna | Extract reference screenshots/pages into reusable design tokens, qualitative style and effects profile. |
| Anthropic Skills | https://github.com/anthropics/skills | Use the `frontend-design`, `webapp-testing` and `skill-creator` skills as focused workflows. |
| Taste Skill | https://github.com/Leonxlnx/taste-skill | Frontend art direction, authentic imagery, layout and browser-based quality gates. |
| Scroll Craft | https://github.com/nateherkai/scroll-craft | Selective scroll-led storytelling, depth planning, responsive motion and scroll verification. |
| Impeccable | https://github.com/pbakaus/impeccable | Design critique, interface polish, audits and project-aware frontend guidance. |
| GSAP Skills | https://github.com/greensock/gsap-skills | Official GSAP API, timelines, ScrollTrigger, framework integration and animation performance. |
| Three.js Skills | https://github.com/CloudAI-X/threejs-skills | Current Three.js API, 3D scenes, PBR materials, lighting, loaders, interaction and performance. |
| Design Intelligence | https://github.com/larxxfx/design-case-de-luevra-creative-system- | Project-aware audits, profiles, evidence-backed reports and portfolio quality tracking. |

## Install

From the repository root, run:

```bash
bash scripts/install-agent-toolkit.sh
```

The installer uses the Agent Skills CLI for Design DNA, Taste Skill, Impeccable, GSAP Skills, Three.js Skills and the selected Anthropic skills; it also runs Impeccable's project installer for its supported native setup. It also places the complete Scroll Craft skill folder in both Claude Code and Codex project skill directories. It requires Git, Node.js/npm and network access. Review upstream repositories and licenses before updating; rerun the installer to refresh.

## Required execution order

1. Read this file and the project's `CLAUDE.md` before changing implementation.
2. For a visual reference task, use Design DNA first and save the resulting profile under `design/` only when the task calls for a reusable profile.
3. Use Taste Skill for page-level art direction and implementation critique.
4. Use Scroll Craft only when the brief benefits from scroll-driven storytelling; it is not a mandate to add complex motion to every page.
5. Use Anthropic `frontend-design` for distinctive UI decisions and `webapp-testing` for browser verification. Use `skill-creator` only when creating or tuning agent skills.
6. Run the project's existing checks and browser tests. Report commands actually run and their results.

## Project-specific precedence and safety

The existing product, brand, content, architecture, accessibility and performance requirements always outrank generic upstream skill defaults. In particular:

- Preserve the approved burgundy velvet visual identity, editorial typography and restrained champagne-gold accents.
- Do not introduce gradients, glows, cartoon/AI-looking imagery, gratuitous 3D, generic template sections or motion that harms clarity.
- Do not redesign or replace approved pages unless explicitly requested.
- Preserve verified product data, Shopier-only checkout, honest 360-degree availability and the static/dependency-light architecture.
- Honor reduced-motion preferences and separately art-direct/test phone and iPad layouts.
- Never treat an upstream skill's example content, asset, palette or page layout as this brand's approved design.
- Never merge, deploy, alter DNS/production settings or spend money without explicit approval.

The Design Intelligence skill and Case De Luevra project profile are committed in .claude/skills/design-intelligence, .agents/skills/design-intelligence and .design-intelligence/project.yml, so they are available in this repository checkout. The seven upstream systems still require the installer to be run in each local checkout/agent environment. A GitHub PR alone does not install software on a developer device.


## Mandatory automatic specialist routing

Automatically select and invoke relevant installed helpers for each task without asking the user which one to use. Use Design DNA for reference analysis and design tokens; Taste Skill for visual direction and frontend polish; Anthropic frontend-design for frontend work; webapp-testing for browser verification; Scroll Craft only for meaningful scroll-led storytelling; skill-creator only for skill authoring. Read CLAUDE.md and the project instructions first. The approved Case De Luevra identity and product constraints take precedence. Never claim a skill ran unless it was actually invoked. Report which specialists were used and why.

The user's permission covers automatic specialist selection and use for analysis, design, coding assistance and testing. It does not authorize destructive changes, paid API usage, purchases, secrets disclosure, production data changes, DNS/domain/hosting changes, merging, deployment or publishing. Preserve existing files and customizations.


## Additional specialist routing — Impeccable, GSAP and Three.js

- **Impeccable:** use for design critique, audit, polish and frontend quality improvements. Run /impeccable init when setting up a fresh project after installation. Its generic recommendations must never override the approved brand or product constraints.
- **GSAP Skills:** use the relevant gsap-core, gsap-timeline, gsap-scrolltrigger, gsap-react, gsap-plugins, gsap-performance, gsap-utils or gsap-frameworks skill when implementing or reviewing motion. Prefer GSAP only when it fits the existing stack; do not add the GSAP runtime package just because the skill is installed.
- **Three.js Skills:** use relevant threejs-* skills only for a justified 3D scene, product viewer, lighting, materials, asset pipeline or performance task. Do not add Three.js/React Three Fiber dependencies or a 3D scene just because the skills are installed.
- **Design Intelligence:** use the shared project profile and read-only audit workflow for cross-project quality audits. Keep project profiles isolated.

Use reduced-motion alternatives, mobile/tablet fallbacks and performance budgets. 3D and scroll effects are opt-in per task, not global defaults.

## Marketing skills — copywriting, social, product-marketing, offers

Source: [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) at `90606af` (2026-12-17), MIT (`.claude/skills/LICENSE-marketingskills`). Copied unchanged into `.claude/skills/`; to update, copy again from the same source instead of editing in place.

- **copywriting:** product page, collection and landing copy for Case De Luevra.
- **social:** Instagram posts, captions and short-form video plans (see `pazarlama/instagram`).
- **product-marketing:** positioning and the product-marketing context file the other three read.
- **offers:** campaign and offer design.

The upstream repository also lists paid partner tools (schedulers, ad managers, analytics). Those are not part of this project; ask the user before suggesting any paid service. The approved brand, product and pricing rules in CLAUDE.md take precedence over generic marketing advice, and no claim about a product goes into copy unless it is supported by the product data.

## Shared skills across all projects

These are copied unchanged into `.claude/skills/` so every project has the same set. Sources and licenses:

- claude-md-improver and the `/revise-claude-md` command (`.claude/commands/`): [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) `plugins/claude-md-management` at `c9308d8` (2026-12-18), Apache-2.0 (`.claude/skills/LICENSE-claude-md-management`). Keeps CLAUDE.md in line with the code.
- yt-package, yt-retention, yt-shorts, yt-viral, yt-script, yt-edit: [Jakeschincariol/youtube-agent-skill](https://github.com/Jakeschincariol/youtube-agent-skill) at `a2feb21` (2026-09-16), MIT (`.claude/skills/LICENSE-youtube-agent-skill`). Video packaging and analysis; nothing is published.
- humanizer: [blader/humanizer](https://github.com/blader/humanizer) at `772ddef` (2026-12-20), MIT (`.claude/skills/LICENSE-humanizer`). English prose only.
- insecure-defaults: [trailofbits/skills](https://github.com/trailofbits/skills), CC-BY-SA-4.0, enabled as a plugin in `.claude/settings.json` (not copied). It runs many parallel sweeps, so use it only for work that touches security settings. Loading in the iPad cloud session has not been tested yet.

## Social media and browser skills (added 2026-12-22)

- playwright-cli: [microsoft/playwright-cli](https://github.com/microsoft/playwright-cli) `skills/playwright-cli` at `e21cc1f` (2026-12-21), Apache-2.0 (`.claude/skills/LICENSE-playwright-cli`). Drives a browser from the command line: navigate, click, fill, screenshots, page video. The command comes from the `@playwright/cli` npm package (`npx -y @playwright/cli@0.1.27 <command>` if it is not installed). It needs Chromium in the session; without it, use `webapp-testing`. Use it to check casedelouvre.com pages, Shopier product links and responsive layouts.
- social-media-manager and social-media-analyzer: [alirezarezvani/claude-skills](https://github.com/alirezarezvani/claude-skills) `marketing-skill/skills` at `40b19f3` (2026-12-03), MIT (`.claude/skills/LICENSE-claude-skills`). Content calendar and platform strategy for the CASE DE LUEVRA Instagram and TikTok accounts; engagement rate, reach and platform comparison from exported metrics or the vidIQ connector. Scripts use only the Python standard library, make no network calls and publish nothing.
- Ask Emir before using playwright-cli to sign in, submit a form, post or buy anything. No scraping of social platforms. Copied unchanged; to update, copy again from the same source.

## Cook (added 2026-12-22, manual only)

- cook: [Leonxlnx/cook](https://github.com/Leonxlnx/cook) at `5e321f1` (2026-12-19), MIT (`.claude/skills/LICENSE-cook`). Loops build, render, compare against reference images and fix until a numeric bar is met. Only change: `disable-model-invocation: true` in its front matter, so it runs only on `/cook`. Runs for many hours and uses limits fast; `scripts/side-by-side.mjs` only runs local ffmpeg. Same author as Taste Skill. Its own publishing permissions never override this project's approval rules.

## Video tools (added 2026-12-23)

- brainstorming, writing-plans, executing-plans, subagent-driven-development, test-driven-development, systematic-debugging, verification-before-completion, requesting-code-review: [obra/superpowers](https://github.com/obra/superpowers) `skills/` at `522986d` (2026-12-22), MIT (`.claude/skills/LICENSE-superpowers`). Copied without the plugin's session-start hook. `superpowers:<name>` references point to the skill of that name here; missing ones are skipped.
- graphify: [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) `skills/graphify` at `2229fd5` (2026-12-20), Apache-2.0 with older MIT contributions (`.claude/skills/LICENSE-graphify`). Installs the `graphifyy` PyPI package on first run; the code graph is local and free, docs and images use the session model. Output goes to `graphify-out/`. The paid Graphify Cloud offer is not used.
- caveman: [JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman) `skills/caveman` at `95227c7` (2026-12-23), Apache-2.0 with older MIT contributions (`.claude/skills/LICENSE-caveman`).
- ponytail, ponytail-review: [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) `skills/` at `c018488` (2026-12-14), MIT (`.claude/skills/LICENSE-ponytail`).
- andrej-karpathy-skills: enabled as a plugin from [larxxfx/andrej-karpathy-skills](https://github.com/larxxfx/andrej-karpathy-skills) pinned at `2c60614`. The source repo has no licence, so its text is not copied.
- Only skill files were taken: no hooks, no graphify MCP server, no ponytail task board or webhook. The only edit is `disable-model-invocation: true` in the graphify and caveman front matter, so they run only on `/graphify` and `/caveman`.
- claude-mem was not installed: it needs hooks on every tool call, a background local server and extra model usage for summaries, and its database is wiped with each cloud session. Waiting for Emir's decision.
