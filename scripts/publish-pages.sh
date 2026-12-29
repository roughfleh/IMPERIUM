#!/usr/bin/env bash
# Пересборка и публикация статической копии на GitHub Pages.
# Использование: bash scripts/publish-pages.sh <ТОКЕН> [ИМЯ_РЕПО]
set -euo pipefail
cd "$(dirname "$0")/.."

TOKEN="${1:?нужен токен с областью repo}"
REPO="${2:-roughfleh/IMPERIUM}"
BASE_PATH="/${REPO##*/}"

echo "→ сборка статики с базовым путём $BASE_PATH"
mv src/app/api /tmp/api-backup-$$
trap 'mv /tmp/api-backup-$$ src/app/api 2>/dev/null || true' EXIT
GITHUB_PAGES=1 NEXT_PUBLIC_BASE_PATH="$BASE_PATH" npx next build
mv /tmp/api-backup-$$ src/app/api
trap - EXIT

echo "→ публикация ветки gh-pages"
rm -rf /tmp/ghp-$$
git init -q -b gh-pages "/tmp/ghp-$$"
cp -r out/. "/tmp/ghp-$$/"
cd "/tmp/ghp-$$"
touch .nojekyll
git add -A
git -c user.name="Imperium Dev" -c user.email="dev@imperium.local" commit -q -m "Статическая сборка игры"
git push -q --force "https://${TOKEN}@github.com/${REPO}.git" gh-pages
cd - >/dev/null
rm -rf "/tmp/ghp-$$"
echo "→ готово: https://${REPO%%/*}.github.io${BASE_PATH}/"
