---
name: visual-quality-gate
description: Run a rigorous visual, responsive, accessibility, and performance review before accepting UI work.
---

# Visual quality gate

- Compare the rendered implementation with the approved design references and current production experience.
- Inspect desktop, iPad/tablet, and narrow iPhone widths. Check horizontal overflow, sticky elements, image crops, typography, spacing, and touch targets.
- Check keyboard-only navigation, visible focus, semantic landmarks, image alternative text, contrast, and prefers-reduced-motion.
- Check network/image weight and avoid loading large media before it is needed.
- Verify all buttons and links perform their stated action, and all external Shopier links point to verified destinations.
- Run `npm run check` and relevant existing browser tests. Do not claim a visual inspection unless screenshots or a running browser were actually inspected.
- Return PASS / FAIL / NOT TESTED for each category, with evidence and file references.
