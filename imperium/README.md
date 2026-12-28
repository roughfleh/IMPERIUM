# IMPERIUM

Пиксельная RPG для браузера. Next.js, Canvas 2D, прогресс в LocalStorage, летопись рекордов в PostgreSQL.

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

## Как добавить контент

- **Раса**: запись в `RACES` (`data/races.ts`). Поле `painter` выбирает готовый силуэт. Новый силуэт рисуется в `render/characters.ts`.
- **Класс**: запись в `CLASSES` (`data/classes.ts`). Поле `abilities` ссылается на приёмы из `ABILITIES`. Когда появится спецификация способностей, допишите их в `ABILITIES`, укажите в классе и снимите `provisional`.
- **Предмет**: запись в `data/items.ts`, иконка из `ICONS` в `scripts/build-art.mjs`. Чтобы предмет продавался, добавьте его id в `stock` лавки.
- **Противник**: запись в `data/foes.ts`. На карте его ставит вызов `foe(...)` в `maps.ts`.
- **Житель**: запись в `NPCS` (`data/npcs.ts`) и диалог с тем же ключом в `data/dialogues.ts`.
- **Задание**: запись в `QUESTS` (`data/quests.ts`). Этап закрывается событием `goal` или вызовом `api.stage` из диалога.
- **Локация**: запись в `ROOMS` или новый строитель в `BUILDERS` (`world/maps.ts`), выход к ней добавляет `building(...)` или `exits`.
- **Спрайт**: строка в `SPRITES` (`scripts/build-art.mjs`), затем `node scripts/build-art.mjs`.
