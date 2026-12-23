#!/usr/bin/env python3
"""Сборка игры с новыми районами.

  python3 dev/build.py beta   -> beta.html  (отдельное хранилище, плашка БЕТА)
  python3 dev/build.py main   -> index.html (основная игра с районами)

Источник — dev/base.html (игра без районов; правки общего кода — туда, затем сборка обоих). Новое: dev/districts.js (движок районов + районы), правки ниже.
"""
import sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
mode = sys.argv[1] if len(sys.argv) > 1 else 'beta'
src = (ROOT / 'dev' / 'base.html').read_text(encoding='utf-8')
if 'РАЙОНЫ 3–9: ОБЩИЙ ДВИЖОК' in src:
    sys.exit('dev/base.html уже содержит районы — это должен быть исходник без них')
s = src

def rep(a, b, n=1):
    global s
    c = s.count(a)
    if c != n:
        sys.exit(f'Правка не применилась ({c} совпадений вместо {n}): {a[:80]!r}')
    s = s.replace(a, b)

# 1) карта вдвое длиннее: место под районы 3–9 (y 750..1619)
rep('const MW = 172, MH = 745, OY = 52, OY2 = 184;', 'const MW = 172, MH = 1800, OY = 52, OY2 = 184;')  # 1620..1800 — соло-события (dev/events.js)

# 2) поиск пути: буферы переиспользуются (карта большая, не выделяем 2,5 МБ на каждый путь)
rep('  const N = MW * MH, g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);',
    '  const N = MW * MH; if (!FP_BUF || FP_BUF.N !== N) FP_BUF = { N, g: new Float32Array(N).fill(1e9), from: new Int32Array(N).fill(-1), closed: new Uint8Array(N), t: [] };\n'
    '  const g = FP_BUF.g, from = FP_BUF.from, closed = FP_BUF.closed, tch = FP_BUF.t; for (let k = 0; k < tch.length; k++) { const i = tch[k]; g[i] = 1e9; from[i] = -1; closed[i] = 0; } tch.length = 0;')
rep('function findPath(sx, sy, tx, ty) {', 'let FP_BUF = null;\nfunction findPath(sx, sy, tx, ty) {')
rep('g[si] = 0; push(H(s[0], s[1]), si);', 'g[si] = 0; tch.push(si); push(H(s[0], s[1]), si);')
rep('if (ng < g[ni]) { g[ni] = ng; from[ni] = ci; push(ng + H(nx, ny), ni); }', 'if (ng < g[ni]) { g[ni] = ng; from[ni] = ci; tch.push(ni); push(ng + H(nx, ny), ni); }')

# 3) карта района: новые районы
rep("const RUST = typeof districtOf === 'function' && districtOf(P.y) === 'rust'; WM.oy = RUST ? OY2 : OY; const yEnd = RUST ? 304 : OY2 - 4;\n"
    "  $('wmTitle').textContent = RUST ? 'Ржавый ряд' : 'Ю-7'; $('wmSub').textContent = (RUST ? 'Росток · район 2 · ур. 12–22' : 'Росток · район 1 · ур. 1–11') + ' · тап по карте — идти';",
    "const MI = typeof distMapInfo === 'function' ? distMapInfo() : null, RUST = !MI && typeof districtOf === 'function' && districtOf(P.y) === 'rust'; WM.oy = MI ? MI.oy : RUST ? OY2 : OY; const yEnd = MI ? MI.yEnd : RUST ? 304 : OY2 - 4;\n"
    "  $('wmTitle').textContent = MI ? MI.title : RUST ? 'Ржавый ряд' : 'Ю-7'; $('wmSub').textContent = (MI ? MI.sub : RUST ? 'Росток · район 2 · ур. 12–22' : 'Росток · район 1 · ур. 1–11') + ' · тап по карте — идти';")

# 6) конец сюжета: текст по последнему готовому району
rep("l.innerHTML = '<div class=\"qitem\"><span class=\"t\" style=\"color:#3ddc84\">[Сюжет] Глава 2 завершена</span><br><span class=\"d\">Доки — в следующей версии</span></div>';",
    "l.innerHTML = '<div class=\"qitem\"><span class=\"t\" style=\"color:#3ddc84\">[Сюжет] ' + (window.STORY_END ? STORY_END.done + ' — пройдено' : 'Глава 2 завершена') + '</span><br><span class=\"d\">' + (window.STORY_END ? STORY_END.next + ' — в следующей версии' : 'Доки — в следующей версии') + '</span></div>';")
rep("'Ю-7 и Ржавый ряд за нами. Пока ищу следующий сигнал — не сиди без дела.'",
    "(window.STORY_END ? STORY_END.done + ' за нами' : 'Ю-7 и Ржавый ряд за нами') + '. Пока ищу следующий сигнал — не сиди без дела.'")

rep("['', 'Сюжет главы 2 пройден. Следующий район — Доки Сиоми, в новой версии.']",
    "['', window.STORY_END ? (P.storyDone ? 'Сюжет ступени «Танэ» пройден. Впереди — Война Эпох и новые ступени.' : 'Сюжет района «' + STORY_END.done + '» пройден. Следующий — «' + STORY_END.next + '», в новой версии.') : 'Сюжет главы 2 пройден. Следующий район — Доки Сиоми, в новой версии.']")

# 5) код районов — сразу после жителей и Миры
dist = (ROOT / 'dev' / 'districts.js').read_text(encoding='utf-8')
anchor = 'const NPCS = ['
i = s.index(anchor); j = s.index('</script>', i) + len('</script>')
s = s[:j] + '\n<script>\n' + dist + '\n</script>' + s[j:]

# 7) поздние системы (главы районов, ежедневные цепочки, тайники, плотность мобов) — в самом конце, когда всё уже объявлено
extra = (ROOT / 'dev' / 'extras.js').read_text(encoding='utf-8')
k = s.rindex('</body>')
s = s[:k] + '<script>\n' + extra + '\n</script>\n' + s[k:]

# 8) гибкая админка — в обеих сборках (работает только при P.admin)
adm = (ROOT / 'dev' / 'admin.js').read_text(encoding='utf-8')
k = s.rindex('</body>')
s = s[:k] + '<script>\n' + adm + '\n</script>\n' + s[k:]

# 9) Часовая башня и импланты с 110 ур. (в основной игре с 11.12)
tw = (ROOT / 'dev' / 'tower.js').read_text(encoding='utf-8')
k = s.rindex('</body>')
s = s[:k] + '<script>\n' + tw + '\n</script>\n' + s[k:]

# 10) соло-события: Арена героя и Королевская битва (11.12.2026)
ev = (ROOT / 'dev' / 'events.js').read_text(encoding='utf-8')
k = s.rindex('</body>')
s = s[:k] + '<script>\n' + ev + '\n</script>\n' + s[k:]

# 11) сюжетные арки после 100 ур. (11.12.2026) — после башни и событий: нужны CHRONO.tw*, renderObs, renderZodiac
arcs = (ROOT / 'dev' / 'arcs.js').read_text(encoding='utf-8')
k = s.rindex('</body>')
s = s[:k] + '<script>\n' + arcs + '\n</script>\n' + s[k:]

# 12) уровни умений, культивация, ранги Знаков (14.12.2026) — последним: оборачивает castSkill, dealDamage, renderKata, награды
skl = (ROOT / 'dev' / 'skills.js').read_text(encoding='utf-8')
k = s.rindex('</body>')
s = s[:k] + '<script>\n' + skl + '\n</script>\n' + s[k:]

# 13) валюты: Ŧ Таймбаксы (донат) и ⏣ Тики (основная), глич-иконки, пополнение, перенос старых сохранений (23.12.2026) — после skills.js: оборачивает SKUP.tower и epResolve
cur = (ROOT / 'dev' / 'currency.js').read_text(encoding='utf-8')
k = s.rindex('</body>')
s = s[:k] + '<script>\n' + cur + '\n</script>\n' + s[k:]

# 14) Фантомы 2.0 (6 шт., с 250 ур., поверх основных питомцев) и новое окно «Отряд» (15.12.2026)
pt = (ROOT / 'dev' / 'pets2.js').read_text(encoding='utf-8')
k = s.rindex('</body>')
s = s[:k] + '<script>\n' + pt + '\n</script>\n' + s[k:]

if mode == 'beta':
    shim = (ROOT / 'dev' / 'beta_shim.js').read_text(encoding='utf-8')
    rep('<meta charset="utf-8">', '<meta charset="utf-8">\n<script>\n' + shim + '</script>')
    rep('<title>TimeWay</title>', '<title>TimeWay · бета</title>')
    out = ROOT / 'beta.html'
elif mode == 'main':
    out = ROOT / 'index.html'
else:
    sys.exit('режим: beta или main')
out.write_text(s, encoding='utf-8')
print('собрано:', out.name, len(s), 'байт')
