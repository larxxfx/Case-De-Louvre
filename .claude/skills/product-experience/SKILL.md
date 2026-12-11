---
name: product-experience
description: Plan, implement, and verify premium catalogue and product-detail improvements without changing the approved homepage.
---

# Product experience workflow

1. Read `CLAUDE.md`, `README.md`, the current PR diff, catalogue/page builders, media pipeline, styles, and relevant tests.
2. Ask the brand-director and catalog-auditor agents for independent findings when available. Do not ask multiple agents to edit the same files.
3. Keep the homepage unchanged. Scope work to `/urunler/`, product details, shared components only when necessary, and relevant tests.
4. Improve the real product photography presentation, image hierarchy, gallery controls, product facts, verified Shopier CTA, and mobile layout.
5. Use genuine 360-degree frame sets only. Do not synthesize angles, rotate a still, or label a partial gallery as 360°.
6. Respect keyboard navigation, accessible names, focus visibility, reduced motion, responsive images, and iOS Safari.
7. Run focused browser tests and `npm run check`. Capture desktop/tablet/mobile screenshots when supported.
8. Report files changed, tests actually run, visual findings, and remaining blockers. Do not merge or deploy.
