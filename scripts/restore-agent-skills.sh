#!/usr/bin/env bash
# Depoda tutulmayan Taste Skill'i (design-taste-frontend, ~40 MB × 2) skills-lock.json'daki SABİT commit'ten geri yükler.
# Yalnızca eksik klasörü oluşturur; var olan hiçbir beceriye dokunmaz. Kullanım: bash scripts/restore-agent-skills.sh
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
COMMIT=$(node -e 'console.log(require("./skills-lock.json").skills["design-taste-frontend"].commit)')
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
need=0
for d in .claude/skills/design-taste-frontend .agents/skills/design-taste-frontend; do [[ -e "$d" ]] || need=1; done
if [[ $need -eq 0 ]]; then echo "Taste Skill zaten var; değişiklik yok."; exit 0; fi
git init -q "$TMP/ts" && git -C "$TMP/ts" fetch -q --depth 1 https://github.com/Leonxlnx/taste-skill.git "$COMMIT" && git -C "$TMP/ts" checkout -q FETCH_HEAD
test -f "$TMP/ts/skills/taste-skill/SKILL.md" || { echo "Taste Skill kaynağı bulunamadı ($COMMIT)" >&2; exit 1; }
for d in .claude/skills/design-taste-frontend .agents/skills/design-taste-frontend; do
  if [[ -e "$d" ]]; then echo "Var, korunuyor: $d"; else mkdir -p "$(dirname "$d")"; cp -R "$TMP/ts/skills/taste-skill" "$d"; echo "Geri yüklendi: $d ($COMMIT)"; fi
done
