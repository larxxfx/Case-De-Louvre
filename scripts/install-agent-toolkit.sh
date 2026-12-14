#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

command -v git >/dev/null 2>&1 || { echo "Git is required." >&2; exit 1; }
command -v npx >/dev/null 2>&1 || { echo "Node.js/npm (npx) is required." >&2; exit 1; }

install_skill() {
  local repo="$1"
  local skill="$2"
  echo "Installing $skill from $repo for Claude Code..."
  npx --yes skills add "$repo" --skill "$skill" -a claude-code -y
  echo "Installing $skill from $repo for Codex..."
  npx --yes skills add "$repo" --skill "$skill" -a codex -y
}

install_skill "zanwei/design-dna" "design-dna"
install_skill "Leonxlnx/taste-skill" "design-taste-frontend"
install_skill "anthropics/skills" "frontend-design"
install_skill "anthropics/skills" "webapp-testing"
install_skill "anthropics/skills" "skill-creator"

# Impeccable installs its project-scoped skill and supported native design hook.
npx --yes impeccable install --providers=claude,codex --scope=project

# Official GSAP and Three.js skill collections.
install_all_skills() {
  local repo="$1"
  echo "Installing all skills from $repo for Claude Code..."
  npx --yes skills add "$repo" -a claude-code -y
  echo "Installing all skills from $repo for Codex..."
  npx --yes skills add "$repo" -a codex -y
}

install_all_skills "https://github.com/greensock/gsap-skills"
install_all_skills "https://github.com/CloudAI-X/threejs-skills"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
git clone --depth 1 https://github.com/nateherkai/scroll-craft.git "$TMP_DIR/scroll-craft"
SCROLL_SKILL="$TMP_DIR/scroll-craft/plugins/nateherk-design/skills/scroll-craft"
test -f "$SCROLL_SKILL/SKILL.md" || { echo "Scroll Craft skill source not found." >&2; exit 1; }

for destination in ".claude/skills/scroll-craft" ".agents/skills/scroll-craft"; do
  if [[ -e "$destination" ]]; then
    echo "Existing $destination found; preserving it."
  else
    mkdir -p "$(dirname "$destination")"
    cp -R "$SCROLL_SKILL" "$destination"
  fi
done

RULES_TEXT=$(cat <<'EOF'
<!-- BEGIN SHARED AGENT TOOLKIT RULES -->
## Automatic specialist routing

For every relevant task, automatically select and use installed specialists without asking which one to invoke: Design DNA for approved reference analysis and tokens; Taste Skill for art direction and frontend polish; Anthropic frontend-design for frontend design; webapp-testing for browser verification; Scroll Craft only for meaningful scroll-led storytelling; skill-creator only for authoring skills. Read AI_TOOLKIT.md and this project's instructions first. The approved project identity and product constraints always win. Never claim a skill ran unless it was actually invoked.

This permission covers specialist selection and use for analysis, design, coding assistance and testing. It does not authorize destructive file changes, paid API usage, purchases, production data changes, DNS/domain/hosting changes, merging, deployment or publishing. Preserve existing files and customizations.
<!-- END SHARED AGENT TOOLKIT RULES -->
EOF
)
for instruction_file in "CLAUDE.md" "AGENTS.md"; do
  if [[ -f "$instruction_file" ]]; then
    if ! grep -Fq "BEGIN SHARED AGENT TOOLKIT RULES" "$instruction_file"; then
      printf '\n%s\n' "$RULES_TEXT" >> "$instruction_file"
    fi
  else
    printf '%s\n' "$RULES_TEXT" > "$instruction_file"
  fi
done

echo
echo "Agent toolkit installation completed."
echo "Restart Claude Code/Codex sessions so newly installed skills are discovered."
echo "Run the project checks before accepting any generated implementation."
