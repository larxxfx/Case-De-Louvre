# Case De Louvre — Claude Code operating guide

## Non-negotiable brand and product decisions
- Treat the existing approved homepage as the source of truth. Preserve its burgundy velvet identity, editorial luxury typography, restrained champagne-gold accents, and established layout. Do not redesign or replace the homepage unless the user explicitly requests it.
- The homepage is a brand experience, not the product catalogue. Keep product discovery and shopping on `/urunler/` and individual `/urunler/<slug>/` pages.
- Maintain a premium, photographic, tactile aesthetic: real materials, believable lighting, restrained motion, responsive layouts. Avoid generic AI-looking visuals, gradients/glows, cartoon styling, gratuitous 3D, and decorative effects that reduce clarity.
- Never invent product photography, product specifications, prices, availability, materials, or Shopier URLs. Use verified product data only.
- Never fake a 360° experience by rotating a still image or synthesizing missing frames. Only enable the viewer when genuine, complete 36- or 72-frame product photography exists; otherwise explain that 360° photography is not yet available.
- Shopier is the checkout destination. This site has no cart, payment processing, or order capture. Preserve the existing verified Shopier routing and honest unavailable-data states.
- Keep the site static and dependency-light unless a clearly justified proposal is approved.

## Working method
1. Inspect the current branch, recent commits, open PR, relevant implementation, design references, and tests before changing code. Do not assume old PR notes describe the current state.
2. For substantial work, plan first. Use the configured specialist agents for independent review or genuinely separable tasks; avoid parallel edits to the same files. Use Agent Teams only when cross-agent communication materially helps.
3. Prefer small, coherent, reviewable changes. Do not overwrite unrelated user work or rewrite whole files when a focused patch is possible.
4. Keep mobile Safari/iPhone and iPad Safari first-class. Check keyboard access, focus states, reduced-motion preferences, semantic HTML, contrast, image loading, and responsive behavior.
5. Preserve SEO metadata, canonical URLs, structured data, security headers, and accessibility checks.
6. Never expose, commit, print, or overwrite secrets, tokens, credentials, or private environment files. Do not add credentials to GitHub workflows or MCP config.
7. Do not merge PRs, change production DNS/domains, publish a production deployment, alter Cloudflare production settings, or spend money without explicit user approval.

## Verified project commands
- Build and static checks: `npm run check` (runs the build and `tools/check.mjs`).
- Main browser test: `npm test` (runs `tests/catalog.e2e.cjs`; confirm required local dependencies are available).
- Screenshot suite: `npm run shots` (requires Playwright/Chromium).
- CI also runs homepage showcase, carousel, boutique, and 360° performance checks. Inspect `.github/workflows/ci.yml` for the exact current matrix.
- Runtime requirement: Node.js 20+; CI and Cloudflare use Node 22.

## Definition of done
- State the user-visible outcome and the files changed.
- Run the narrowest relevant tests, then `npm run check`; run browser tests when the environment supports them.
- Inspect the rendered result at desktop, iPad, and phone widths when the change affects UI.
- Report actual command output. Never claim tests, deployment, or visual verification that did not happen.
- Keep changes on the current feature branch and open/update a PR for human review. Do not merge it automatically.

## Agent design toolkit
- The four upstream systems and their responsibilities are documented in `AI_TOOLKIT.md`. Read it before visual/design work.
- Install the project-scoped skills with `bash scripts/install-agent-toolkit.sh` when setting up a fresh local checkout. This is a local setup step; a GitHub commit alone does not install software on a developer's device.
- For reference-led visual work: Design DNA → Taste Skill → (only when justified) Scroll Craft. Use Anthropic `frontend-design` for UI direction, `webapp-testing` for browser verification and `skill-creator` only for skill authoring.
- The project's existing brand/product constraints in this file are the highest-priority rules. Upstream defaults never authorize redesigning approved pages, inventing product assets/data, adding gratuitous 3D/scroll effects, changing checkout, or weakening mobile/reduced-motion/accessibility requirements.
- Do not merge the toolkit PR or deploy/publish anything without explicit user approval.


## Automatic specialist routing

Do not ask the user which helper to use. For every relevant task, automatically select and invoke the installed specialists:
- Design DNA for approved reference analysis and design-token extraction.
- Taste Skill for art direction, visual hierarchy, typography, layout, imagery and frontend polish.
- Anthropic frontend-design for frontend design work.
- Anthropic webapp-testing for browser interaction, responsive and regression checks.
- Scroll Craft only when scroll-led storytelling materially serves the brief.
- Anthropic skill-creator only when creating or refining reusable skills.

Read AI_TOOLKIT.md before design/frontend tasks. This project's approved brand, product, architecture and responsive constraints always take precedence. Use only relevant specialists, report which ones were actually invoked, and never claim a skill ran when it did not. The user authorizes automatic specialist selection and invocation without asking; this does not authorize destructive changes, paid API usage, purchases, production data changes, DNS/domain/hosting changes, merging, deployment or publishing.


## Additional specialist systems
- Use Impeccable for design critique, audits and polish; run /impeccable init during fresh project setup. Brand and product rules in this file outrank generic recommendations.
- Use GSAP Skills for relevant animation API guidance, timelines, ScrollTrigger and performance. Do not add GSAP runtime dependencies unless implementation requires them.
- Use Three.js Skills for justified 3D scenes, product viewing, materials, lighting, loaders and performance. Do not introduce 3D or dependencies merely because the skills are installed.
- Use the committed Design Intelligence skill in .claude/skills/design-intelligence/SKILL.md for profile-aware, read-only audits and evidence-backed reports. Read .design-intelligence/project.yml before auditing.
- Use the marketing skills (`copywriting`, `social`, `product-marketing`, `offers`) for store copy, Instagram content and campaign offers. See the marketing section of AI_TOOLKIT.md; brand and product rules in this file outrank them.
- The shared skills (`frontend-design`, `webapp-testing`, `claude-md-improver`, `/insecure-defaults:audit`, `yt-*`, `humanizer`, `copywriting`, `social`, `product-marketing`, `offers`, `playwright-cli`, `social-media-manager`, `social-media-analyzer`) are used without asking the user whenever the task fits one. This does not change the approval rules for merging, deployment, publishing or paid services.
- For every motion/3D change, check mobile/iPad fallbacks, reduced motion, accessibility and performance. Use only specialists relevant to the task.

- `cook` ([Leonxlnx/cook](https://github.com/Leonxlnx/cook) `5e321f1`, MIT, `.claude/skills/LICENSE-cook`) runs only when Emir types `/cook` (`disable-model-invocation: true` was added to its front matter; nothing else changed). It is not in the use-without-asking list: it runs for hours and uses limits fast, so never start or suggest it on your own. Approval rules for publishing, merging and deployment still apply while it runs.

## Video tools (added 2026-12-23)
Sources and licences are in `AI_TOOLKIT.md`. Use them without asking when the work fits, except graphify and caveman, which run only when Emir types them.
- Superpowers flow: for a new feature or a large change, `brainstorming` → `writing-plans` → `test-driven-development` → `executing-plans` → `requesting-code-review` → `verification-before-completion`; for bugs, `systematic-debugging`. Skip the flow for small edits. Use `subagent-driven-development` only when the work really splits into parallel parts; subagents are not required. Check finished work once with `npm run check`.
- `ponytail`: before writing code, look for code in the project that already does the job and reuse it; add no unrequested features, options or abstractions. `ponytail-review` finds bloat and duplication.
- `graphify`: dependency graph of the project files. Runs only on `/graphify`, because it installs the `graphifyy` Python package and takes a while on a large repo. If `graphify-out/` exists, answer "what does X depend on" questions from its `GRAPH_REPORT.md` and `graph.json` first.
- `caveman`: on only after `/caveman`, off with "stop caveman" or "normal mode". When off, replies stay in full sentences as usual.
- Working rules (Karpathy): think first, state assumptions, ask when unclear; pick the simplest solution; touch only the lines the task needs; write the success check up front and verify it with a test or check command. Details in the `andrej-karpathy-skills` plugin (`.claude/settings.json`).
- These tools do not change the approval rules (merge, deploy, publish, payment, deletion).

## Ortak ajan ve beceri seti (29 Aralık 2026)
Emir'in isteğiyle bütün projelerdeki ortak set buraya da kuruldu. İş uyuyorsa sormadan kullanılır; kaynak ve lisanslar `.claude/skills/KAYNAKLAR-ortak-set.md` içinde.

| İş | Beceri ya da ajan |
|---|---|
| Video ve Instagram | `explainer-video`, `video-editing-skill`, `ig-reel`, `ig-carousel`, `ig-profile` |
| Müşteri sitesi, Google, satış | `walk-in`, `seo-audit`, `cro`, `sales-enablement` |
| Altyapı | `supabase`, `supabase-postgres-best-practices` |

- Bu projenin kendi marka kimliği, renkleri ve kuralları becerilerdeki genel önerilerden önce gelir.
- `ig-reel` puanlayıcısı İngilizce kelimelere bakar, Türkçe metinde ölçü alınmaz. `explainer-video` için Chrome ya da Chromium gerekir.
- Onay kuralları (birleştirme, canlıya alma, yayın, ödeme, silme) değişmez.
