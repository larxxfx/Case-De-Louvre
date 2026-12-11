---
name: release-readiness
description: Prepare a safe, evidence-based pull request and release review for Case De Louvre.
---

# Release readiness workflow

1. Inspect the current branch, base branch, PR, complete diff, and CI status.
2. Run `npm run check` and the relevant browser tests. Review CI artifacts/screenshots where available.
3. Ask the independent QA reviewer to inspect the diff and challenge the implementation.
4. Confirm homepage design protection, catalogue data integrity, real-media/360° rules, SEO, security headers, accessibility, and mobile behavior.
5. Check for accidental secrets, generated build artifacts, unrelated edits, and dependency changes.
6. Update the PR description with scope, design impact, tests run, visual evidence, and limitations.
7. Never merge, deploy, change production DNS, or modify live Cloudflare configuration without explicit user approval.
