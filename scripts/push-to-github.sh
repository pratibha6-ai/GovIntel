#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Push GovIntel to a fresh GitHub repository.
#
#   ./scripts/push-to-github.sh <github-username> [repo-name]
#
# Requires either the GitHub CLI (`gh auth login`) or a manually created repo.
# ---------------------------------------------------------------------------
set -euo pipefail

USER_NAME="${1:-}"
REPO_NAME="${2:-govintel}"

if [[ -z "$USER_NAME" ]]; then
  echo "Usage: ./scripts/push-to-github.sh <github-username> [repo-name]" >&2
  exit 1
fi

cd "$(dirname "$0")/.."

if [[ ! -d .git ]]; then
  git init -b main
  git add -A
  git commit -m "Initial commit: GovIntel procurement intelligence platform"
fi

if command -v gh >/dev/null 2>&1; then
  echo "==> Creating repository with GitHub CLI"
  gh repo create "$USER_NAME/$REPO_NAME" --public --source=. --remote=origin --push
else
  echo "==> GitHub CLI not found."
  echo "    1. Create an empty repo at https://github.com/new named '$REPO_NAME'"
  echo "    2. Then run:"
  echo ""
  echo "       git remote add origin https://github.com/$USER_NAME/$REPO_NAME.git"
  echo "       git branch -M main"
  echo "       git push -u origin main"
  echo ""
  read -r -p "Press Enter once the empty repo exists to attempt the push, or Ctrl-C to stop… "
  git remote remove origin 2>/dev/null || true
  git remote add origin "https://github.com/$USER_NAME/$REPO_NAME.git"
  git branch -M main
  git push -u origin main
fi

echo ""
echo "==> Done. Next: import the repo at https://vercel.com/new"
