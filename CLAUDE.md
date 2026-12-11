# TimeWay — заметки для Claude

Браузерная RPG (мобильная, тач), свой движок: чистый JavaScript + Canvas 2D, без Phaser, PixiJS и three.js.
Публикуется через GitHub Pages: https://di-enot.github.io/TimeWay/

## Как устроен код

- `index.html` (основная игра) и `beta.html` (бета) — **собранные** файлы, руками их не правим.
- Исходники: `dev/base.html` (общий код игры без районов), `dev/districts.js` (районы 3–9),
  `dev/tower.js`, `dev/admin.js`, `dev/extras.js`, `dev/beta_shim.js`.
- Сборка: `python3 dev/build.py main` → `index.html`, `python3 dev/build.py beta` → `beta.html`.
  Правка общего кода — в `dev/base.html`, затем собрать оба файла.
- Звуки в `sfx/`, музыка в `music/`, источники ассетов в `CREDITS.md`.

## Игровые навыки (плагин gamedev)

Плагин `gamedev@awesome-gamedev-agent-skills` включён в `.claude/settings.json` этого репозитория.
При любой задаче по игре начинай с `gamedev:router`. Движок кастомный, поэтому роутер не подключает
навыки чужих движков (Phaser, Godot и т. п.), а переносит идеи из навыков-дисциплин на наш код.

Какие навыки к чему подходят:

| Задача в TimeWay | Навык |
|---|---|
| Статы, уровни и опыт, снаряжение, импланты, квесты | `gamedev:rpg` |
| Мобы, боссы, поиск пути по карте | `gamedev:game-ai`, `gamedev:ai-behavior-trees-utility-ai` |
| Районы, их наполнение и проходимость | `gamedev:level-design` |
| Башня, капсулы с лутом, таблицы дропа | `gamedev:procedural-gen`, `gamedev:roguelike` |
| Ощущение ударов: тряска, хит-стоп, анимации | `gamedev:game-feel` |
| HUD, меню, админка, телефоны и safe area | `gamedev:game-ui-ux` |
| Тач-управление | `gamedev:input-systems` |
| Звук, шаги, музыка, громкость | `gamedev:audio-design` |
| Диалоги NPC | `gamedev:dialogue-systems` |
| FPS и подтормаживания на телефонах | `gamedev:performance-optimization` |
| Арт, иконки, спрайты | `gamedev:create-game-assets` |
| Сохранения (когда до них дойдём; сейчас `localStorage`) | `gamedev:save-systems` |
