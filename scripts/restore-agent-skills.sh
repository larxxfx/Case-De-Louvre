#!/usr/bin/env bash
# Depoda tutulmayan (büyük) ajan becerilerini skills-lock.json'daki SABİT commit'lerden geri yükler.
# Şu an yalnızca Taste Skill (design-taste-frontend, ~40 MB × 2) Git dışında tutuluyor; diğer beceriler depoda.
# Var olan beceri klasörlerine dokunmaz (--force kullanılmaz). Kullanım: bash scripts/restore-agent-skills.sh
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
export DISABLE_TELEMETRY=1   # skills CLI kullanım verisi göndermesin
npx --yes skills@1.11.0 install --frozen-lockfile -a claude-code -a codex -y
for d in .claude/skills/design-taste-frontend .agents/skills/design-taste-frontend; do
  test -f "$d/SKILL.md" && echo "OK $d" || { echo "EKSİK $d" >&2; exit 1; }
done
