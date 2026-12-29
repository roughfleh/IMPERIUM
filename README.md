# IMPERIUM

Пиксельная RPG для браузера. Next.js, Canvas 2D, прогресс в LocalStorage, летопись рекордов в PostgreSQL.

## Передача проекта

Краткий бриф для того, кто продолжит работу: `HANDOFF.md`.

## Где что лежит

| Папка | Что внутри |
| --- | --- |
| `src/game/data` | Расы, классы, приёмы, предметы, лавки, противники, жители, диалоги, задания |
| `src/game/world/maps.ts` | Локации, помещения и генератор ярусов руин |
| `src/game/battle` | Правила пошагового боя и ИИ |
| `src/game/core` | Формулы, случайность, сохранения |
| `src/game/render` | Земля, свет, погода, сборщик персонажей, поле боя |
| `src/game/engine.ts` | Игровой цикл, задания, торговля, ввод |
| `src/components/game` | Интерфейс |

## Публикация на GitHub Pages (бесплатно)

Игра собирается в статику и публикуется автоматически при каждом push в `main`
(см. `.github/workflows/deploy.yml`). Нужен только аккаунт GitHub.

1. Создайте пустой репозиторий на github.com/new (например, `imperium`), **без** README и лицензии.
2. В папке проекта выполните:
   ```
   git remote add origin https://github.com/<ваш_логин>/imperium.git
   git branch -M main
   git push -u origin main
   ```
3. На странице репозитория: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Дождитесь зелёного запуска в вкладке **Actions**. Ссылка появится там же и будет вида
   `https://<ваш_логин>.github.io/imperium/`.

Что работает на GitHub Pages: вся игра, текстуры, шрифты, звук, сохранения в браузере.
Что не работает: общая **Летопись** рекордов — ей нужна база данных, а Pages отдаёт только
статику. Игра честно пишет «Летопись сейчас недоступна» и продолжает работать.
Если летопись нужна, выложите проект на Vercel (бесплатно) и подключите бесплатную
PostgreSQL на Neon — серверная сборка для этого уже готова.

Локальная проверка статической копии:
```
mv src/app/api /tmp/api-backup
GITHUB_PAGES=1 NEXT_PUBLIC_BASE_PATH=/imperium npx next build
mv /tmp/api-backup src/app/api
```

## Как добавить контент

- **Раса**: запись в `RACES` (`data/races.ts`). Поле `painter` выбирает готовый силуэт. Новый силуэт рисуется в `render/characters.ts`.
- **Класс**: запись в `CLASSES` (`data/classes.ts`). Поле `abilities` ссылается на приёмы из `ABILITIES`. Когда появится спецификация способностей, допишите их в `ABILITIES`, укажите в классе и снимите `provisional`.
- **Предмет**: запись в `data/items.ts`, иконка из `ICONS` в `scripts/build-art.mjs`. Чтобы предмет продавался, добавьте его id в `stock` лавки.
- **Противник**: запись в `data/foes.ts`. На карте его ставит вызов `foe(...)` в `maps.ts`.
- **Житель**: запись в `NPCS` (`data/npcs.ts`) и диалог с тем же ключом в `data/dialogues.ts`.
- **Задание**: запись в `QUESTS` (`data/quests.ts`). Этап закрывается событием `goal` или вызовом `api.stage` из диалога.
- **Локация**: запись в `ROOMS` или новый строитель в `BUILDERS` (`world/maps.ts`), выход к ней добавляет `building(...)` или `exits`.
- **Спрайт**: строка в `SPRITES` (`scripts/build-art.mjs`), затем `node scripts/build-art.mjs`.
