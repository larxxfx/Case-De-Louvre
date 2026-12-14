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

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
git clone --depth 1 https://github.com/nateherkai/scroll-craft.git "$TMP_DIR/scroll-craft"
SCROLL_SKILL="$TMP_DIR/scroll-craft/plugins/nateherk-design/skills/scroll-craft"
test -f "$SCROLL_SKILL/SKILL.md" || { echo "Scroll Craft skill source not found." >&2; exit 1; }

mkdir -p .claude/skills .agents/skills
rm -rf .claude/skills/scroll-craft .agents/skills/scroll-craft
cp -R "$SCROLL_SKILL" .claude/skills/scroll-craft
cp -R "$SCROLL_SKILL" .agents/skills/scroll-craft

echo
echo "Agent toolkit installation completed."
echo "Restart Claude Code/Codex sessions so newly installed skills are discovered."
echo "Run the project checks before accepting any generated implementation."
