#!/usr/bin/env bash
# Публикация игры на GitHub Pages через ветку gh-pages.
#
# Запуск из корня проекта:
#   GH_TOKEN=<токен с правом repo> bash scripts/publish-pages.sh
# Без GH_TOKEN git спросит логин и пароль сам (или возьмёт сохранённые).
# DRY_RUN=1 собирает сайт, но ничего не отправляет.
#
# Что делает: собирает статическую копию игры, кладёт её в ветку gh-pages
# и отправляет на GitHub. Ветка gh-pages содержит только результат сборки
# и перезаписывается целиком при каждой публикации. Ветку main скрипт не трогает.
set -euo pipefail

cd "$(dirname "$0")/.."
ROOT=$(pwd)
REPO_URL=$(git remote get-url origin)
NAME=$(basename -s .git "$REPO_URL")

# Сайт лежит по адресу <логин>.github.io/<имя репозитория>/, регистр важен.
BASE="/$NAME"
case "$NAME" in *.github.io) BASE="" ;; esac

# GitHub Pages отдаёт только статику, поэтому серверные маршруты (летопись,
# проверка здоровья) на время сборки убираются и возвращаются при любом исходе.
BACKUP=$(mktemp -d)
restore() {
  if [ -d "$BACKUP/api" ]; then mv "$BACKUP/api" "$ROOT/src/app/api"; fi
}
trap restore EXIT
mv src/app/api "$BACKUP/api"
rm -rf out
GITHUB_PAGES=1 NEXT_PUBLIC_BASE_PATH="$BASE" npx next build
restore
trap - EXIT

# Без .nojekyll GitHub пропускает папки, начинающиеся с подчёркивания (_next),
# и игра открывается пустой страницей.
touch out/.nojekyll

SITE=$(mktemp -d)
cp -r out/. "$SITE"/
cd "$SITE"
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C "$ROOT" config user.name || echo imperium)" \
    -c user.email="$(git -C "$ROOT" config user.email || echo imperium@localhost)" \
    commit -q -m "Сборка сайта из $(git -C "$ROOT" rev-parse --short HEAD)"

if [ -n "${DRY_RUN:-}" ]; then
  echo "Пробный запуск: сборка лежит в $SITE, отправка пропущена"
  exit 0
fi

if [ -n "${GH_TOKEN:-}" ]; then
  git -c credential.helper='!f() { echo username=x-access-token; echo "password=$GH_TOKEN"; }; f' \
      push --force "$REPO_URL" gh-pages
else
  git push --force "$REPO_URL" gh-pages
fi

echo "Опубликовано: ветка gh-pages, базовый путь '$BASE'"
