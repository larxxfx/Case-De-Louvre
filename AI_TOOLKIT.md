# Agent design toolkit

This repository uses four upstream agent systems as an opt-in, locally installed toolchain. The integration keeps upstream code in its own repositories and installs the skills into the local agent workspace; it does not vendor or silently fork their source.

## Upstream systems and roles

| System | Upstream | Role in this project |
|---|---|---|
| Design DNA | https://github.com/zanwei/design-dna | Extract reference screenshots/pages into reusable design tokens, qualitative style and effects profile. |
| Anthropic Skills | https://github.com/anthropics/skills | Use the `frontend-design`, `webapp-testing` and `skill-creator` skills as focused workflows. |
| Taste Skill | https://github.com/Leonxlnx/taste-skill | Frontend art direction, authentic imagery, layout and browser-based quality gates. |
| Scroll Craft | https://github.com/nateherkai/scroll-craft | Selective scroll-led storytelling, depth planning, responsive motion and scroll verification. |

## Install

From the repository root, run:

```bash
bash scripts/install-agent-toolkit.sh
```

The installer uses the Agent Skills CLI for Design DNA, Taste Skill and the selected Anthropic skills. It also places the complete Scroll Craft skill folder in both Claude Code and Codex project skill directories. It requires Git, Node.js/npm and network access. Review upstream repositories and licenses before updating; rerun the installer to refresh.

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

These are integration references, not a claim that skills have already been installed on every developer machine. The installer must be run in each local checkout/agent environment.


## Mandatory automatic specialist routing

Automatically select and invoke relevant installed helpers for each task without asking the user which one to use. Use Design DNA for reference analysis and design tokens; Taste Skill for visual direction and frontend polish; Anthropic frontend-design for frontend work; webapp-testing for browser verification; Scroll Craft only for meaningful scroll-led storytelling; skill-creator only for skill authoring. Read CLAUDE.md and the project instructions first. The approved Case De Luevra identity and product constraints take precedence. Never claim a skill ran unless it was actually invoked. Report which specialists were used and why.

The user's permission covers automatic specialist selection and use for analysis, design, coding assistance and testing. It does not authorize destructive changes, paid API usage, purchases, secrets disclosure, production data changes, DNS/domain/hosting changes, merging, deployment or publishing. Preserve existing files and customizations.
