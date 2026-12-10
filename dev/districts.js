/* ============ РАЙОНЫ 3–9: ОБЩИЙ ДВИЖОК + РАЙОНЫ ============
   Новые районы лежат ниже старой карты: y = 750 + k·124 (k = 0 — Склады, 1 — Деловой квартал, …), высота 120.
   Порядок районов для автопути: Ю-7 → Ржавый ряд → Склады → Деловой → Фонари → Парк → Метро → Шпили → Ядро.
   Каждый район регистрируется через distRegister(): ворота назад/вперёд, станция метро, жители, место Миры.
   Движок (в конце файла) сам делает переходы, автопуть, метро, карту района и отрисовку ворот. */
const DIST_Y0 = 750, DIST_H = 124;
const DORDER = ['u7', 'rust', 'docks', 'biz', 'lantern', 'park', 'metro', 'tower', 'core'];
const DIST_INFO = {}, DREG = {}, MIRA_STEPS = [];
window.NEW_DISTRICTS_REG = [];
const dY0 = id => DIST_Y0 + (DORDER.indexOf(id) - 2) * DIST_H;
const dLoc = id => (x, y) => [x, y + dY0(id)];

// ---- какой район по координате
{ const _d = districtOf; districtOf = function (y) { if (y >= DIST_Y0) { const k = Math.floor((y - DIST_Y0) / DIST_H); return DORDER[2 + k] || 'core'; } return _d(y); }; }
function distMapInfo() { const id = districtOf(P.y), I = DIST_INFO[id]; if (!I) return null; const y0 = dY0(id); return { oy: y0, yEnd: y0 + 120, title: I.n, sub: I.sub }; }

// ---- зоны района
function distZones(list) { for (const [id, name, ground, neon] of list) { Z[id] = ZONES.length; ZONES.push({ id, name, ground, neon }); } }

// ---- вырезать район: пятна-зоны, улицы, постройки-хлам (с проверкой связности)
function distCarve(o) { // { id, seed, blobs, streets, road, keep:[[x,y]], land:[x,y] } — координаты локальные (x 0..171, y 0..119)
  const y0 = dY0(o.id), L = (x, y) => [x, y + y0];
  for (const [k, arr] of Object.entries(o.blobs)) for (const [cx, cy, rx, ry] of arr)
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
      const v = ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2, n = (hash(x + o.seed, y + 31) - 0.5) * 0.35 + (hash((x >> 2) + o.seed, y >> 2) - 0.5) * 0.3, gy = y + y0;
      if (v < 1 + n && x > 1 && x < MW - 1 && y > 0 && y < 119) { grid[idx(x, gy)] = 1; zoneOf[idx(x, gy)] = Z[k]; } }
  for (const line of o.streets) for (let i = 0; i < line.length - 1; i++) { const [ax, ay] = line[i], [bx, by] = line[i + 1], Ln = Math.hypot(bx - ax, by - ay);
    for (let t = 0; t <= Ln; t += 0.4) { const px = ax + (bx - ax) * t / Ln, py = ay + (by - ay) * t / Ln, w = 1.8; for (let y = Math.floor(py - w); y <= py + w; y++) for (let x = Math.floor(px - w); x <= px + w; x++) if (x > 1 && x < MW - 1 && y > 0 && y < 119 && Math.hypot(x + .5 - px, y + .5 - py) <= w) { const j = idx(x, y + y0); if (!grid[j]) { grid[j] = 1; zoneOf[j] = Z[o.road]; } } } }
  const keep = o.keep.map(p => L(p[0], p[1]));
  const reach = () => { const seen = new Uint8Array(MW * 122), st = [[o.land[0], o.land[1]]]; seen[o.land[1] * MW + o.land[0]] = 1; let n = 0;
    while (st.length) { const [x, y] = st.pop(); n++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (ny < 0 || ny > 120 || nx < 0 || nx >= MW) continue; const k2 = ny * MW + nx; if (!seen[k2] && grid[idx(nx, ny + y0)]) { seen[k2] = 1; st.push([nx, ny]); } } } return n; };
  let total = reach(), k = 0;
  for (let t = 0; t < 900 && k < 60; t++) { const x = 4 + Math.floor(hash(t + o.seed, 1777) * 160), y = 4 + Math.floor(hash(1777, t + o.seed) * 110), w = 2 + Math.floor(hash(t, 5 + o.seed) * 3), h = 2 + Math.floor(hash(5 + o.seed, t) * 2);
    let ok = true; for (let yy = y - 1; yy <= y + h && ok; yy++) for (let xx = x - 1; xx <= x + w; xx++) { const i = idx(xx, yy + y0); if (!grid[i] || zoneOf[i] === Z[o.road]) { ok = false; break; } }
    if (!ok || keep.some(p => Math.hypot(p[0] - x - w / 2, p[1] - y0 - y - h / 2) < 4.5)) continue;
    const saved = []; for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) { saved.push(idx(xx, yy + y0)); grid[idx(xx, yy + y0)] = 0; }
    if (reach() !== total - saved.length) { for (const i of saved) grid[i] = 1; } else { total -= saved.length; k++; } }
}

/* distRegister(id, {
     n, sub,                         — название и подпись для карты
     land, back, backTo, backLbl,    — точка прибытия; ворота назад (куда ведут, подпись)
     exit, exitTo, exitLbl, exitOpen, exitClosed — ворота вперёд (exitTo === null — следующего района ещё нет)
     station, stName,                — станция метро (P.stations[id])
     openFrom,                       — с какого задания район открыт на карте мира
     npc: [..], mira: { from, p } }) */
function distRegister(id, o) { DREG[id] = o; DIST_INFO[id] = { n: o.n, sub: o.sub }; window.NEW_DISTRICTS_REG.push({ id, n: o.n, y0: dY0(id), y1: dY0(id) + 120 });
  for (const n of o.npc || []) { Object.assign(n, { dist: id, bub: null, bt: -10, k: 0 }); n.p = snapStand(n.p); NPCS.push(n); }
  if (o.mira) MIRA_STEPS.push({ from: o.mira.from, d: id, p: snapStand(o.mira.p) }); }
// босс с подмогой по порогам здоровья: [[доля, тип, текст], …]
function bossCalls(type, lvl, calls, col) { const _dd = dealDamage; dealDamage = function (m, mult, opts) { const r = _dd.apply(this, arguments);
  if (m && m.type === type && !m.dead) { const f = m.hp / m.maxHp; for (const [th, kind, txt] of calls) if (f < th && !(m.calls || []).includes(th)) {
    (m.calls = m.calls || []).push(th); for (let i = 0; i < 2; i++) { const s = spawnMob(kind, m.x + rnd(-2, 2), m.y + rnd(-2, 2), lvl, null); s.aggro = true; } floatText(m.x, m.y - 1, txt, col || '#ff6a3a', true); } }
  return r; }; }
const NAMED_MOBS = {}; // у вида «mafia» над головой пишется имя
{ const _sm = spawnMob; spawnMob = function (type, x, y, lvl, sp) { const m = _sm.apply(this, arguments); if (m && NAMED_MOBS[type]) m.name = MOBS[type].name; return m; }; }
const inDist = id => districtOf(P.y) === id;

// ---- Ржавый ряд: восточный выезд за Логовом Гана (в порт)
(function () { for (let x = 150; x < MW - 2; x++) for (let y = 96; y <= 100; y++) { const j = idx(x, y + OY2); if (!grid[j]) { grid[j] = 1; zoneOf[j] = Z.canal; } }
  POS.rExit = R(167, 98); POS.rExitLand = R(158, 98); })();

/* =================== РАЙОН 3: СКЛАДЫ (23–33) =================== */
const DK = dLoc('docks');
distZones([['dgate', 'Въезд в порт', '#0d0f14', '#7fd8ff'], ['pier', 'Причалы', '#0a1218', '#2de2e6'], ['cont', 'Контейнерный городок', '#120e0a', '#ff9a3a'],
 ['dstation', 'Станция «Порт»', '#0a1519', '#2de2e6'], ['cranes', 'Кладбище кранов', '#12110a', '#ffd54a'], ['cold', 'Холодильники', '#0b1220', '#7fd8ff'],
 ['rift3', 'Затопленный док · Разлом', '#0c0b1c', '#3d8bff'], ['hq', 'Двор семьи Хэйхэ', '#1a0d08', '#ff6a3a'], ['droad', 'Портовые проезды', '#0b0d12', '#8a5cff']]);
distCarve({ id: 'docks', seed: 611, road: 'droad', land: [14, 60],
  blobs: { dgate: [[10, 60, 9, 7]], pier: [[36, 88, 16, 10], [52, 100, 9, 6], [22, 100, 6, 5]], cont: [[44, 40, 15, 11], [60, 30, 8, 6], [30, 32, 6, 5]],
    dstation: [[78, 62, 9, 6]], cranes: [[108, 36, 16, 11], [124, 24, 8, 6], [96, 22, 6, 5]], cold: [[110, 90, 13, 9], [124, 100, 7, 5]],
    rift3: [[146, 64, 11, 8], [156, 76, 6, 5]], hq: [[150, 28, 12, 9]] },
  streets: [[[18, 60], [30, 48], [36, 44]], [[18, 62], [26, 80], [30, 86]], [[56, 44], [70, 56], [74, 60]], [[50, 90], [66, 74], [74, 66]], [[86, 58], [98, 46], [102, 42]],
    [[86, 66], [100, 80], [104, 86]], [[122, 34], [136, 30], [140, 29]], [[122, 88], [136, 76], [140, 70]], [[146, 56], [150, 40]], [[160, 28], [169, 28]], [[3, 60], [8, 60]]],
  keep: [[14, 60], [5, 60], [78, 62], [40, 86], [112, 30], [112, 92], [150, 28], [146, 64], [44, 40], [167, 28], [158, 28]] });
Object.assign(POS, { dLand: DK(14, 60), dBack: DK(5, 60), dStation: DK(78, 62), dExit: DK(167, 28), dExitLand: DK(157, 28), crane: DK(112, 30), syhei: DK(150, 28) });
Object.assign(ZONE_CENTER, { pier: DK(36, 88), cont: DK(44, 40), cranes: DK(108, 36), cold: DK(110, 90), rift3: DK(146, 64), hq: DK(150, 28) });
Object.assign(CHECKPOINTS, { dgate: DK(14, 60), pier: DK(14, 60), cont: DK(14, 60), droad: DK(14, 60), dstation: DK(78, 62), cranes: DK(78, 62), cold: DK(78, 62), rift3: DK(78, 62), hq: DK(78, 62) });

Object.assign(MOBS, {
  thug: { name: 'Боевик Хэйхэ', hp: 115, dmg: 8, spd: 2.4, range: 1.2, aggro: 5, aint: 1.2, exp: 42, r: 0.4, look: 'android', col: '#ff6a3a' },
  smug: { name: 'Контрабандист', hp: 90, dmg: 8, spd: 2.0, range: 5, aggro: 7, aint: 1.9, exp: 44, r: 0.38, look: 'android', col: '#7fd8ff', ranged: true },
  loader: { name: 'Дрон-грузчик', hp: 100, dmg: 8, spd: 1.9, range: 4.5, aggro: 7, aint: 2.0, exp: 46, r: 0.4, look: 'drone', col: '#ffd54a', ranged: true },
  crane: { name: 'Кран-мех «Журавль-0»', hp: 3200, dmg: 24, spd: 1.6, range: 2.0, aggro: 9, aint: 1.6, exp: 1300, r: 0.85, look: 'mech', col: '#ffd54a', elite: true },
  eel: { name: 'Угорь времени', hp: 100, dmg: 8, spd: 2.8, range: 1.0, aggro: 5, aint: 1.0, exp: 48, r: 0.36, look: 'bug', col: '#3d8bff' },
  syhei: { name: 'Управляющий Сы Хэйхэ', hp: 6800, dmg: 26, spd: 2.1, range: 2.2, aggro: 12, aint: 1.5, exp: 3400, r: 1.1, look: 'mafia', col: '#ff6a3a', boss: true },
});
NAMED_MOBS.syhei = 1;

const QD0 = Q.length;
{ const off = Q.find(q => q.t === 'Визит в MorningStar'); if (off) off.end = [['Мира', 'Они знают, что мы здесь. Хорошо. Пусть боятся.'], ['Мира', 'В бумагах Офиса — накладные на порт. MorningStar возит компоненты через Склады семьи Хэйхэ.'], ['Мира', 'Выезд в порт — на востоке Ржавого ряда, за Логовом Гана. Встретимся там.']]; }
Q.push(
  { t: 'Порт Хэйхэ', type: 'goto', pos: DK(40, 88), lvl: 24,
    d: () => inDist('docks') ? 'Найди докера Лао на Причалах' : 'Выезд в порт — на востоке Ржавого ряда, за Логовом Гана',
    hint: 'Тапни по заданию — автопуть сам доведёт через ворота.',
    start: [['Мира', 'Склады — это порт. Всё, что MorningStar ввозит в город, проходит через руки семьи Хэйхэ.'], ['Мира', 'В порту есть человек, который их ненавидит. Докер Лао. Начни с него.']],
    end: [['Лао', 'Ещё один герой? Последний такой плавает лицом вниз у третьего причала.'], ['Ты', 'Мне нужен порт без Хэйхэ.'], ['Лао', 'Ха. Тогда начни с боевиков. Они берут с нас за каждый ящик — даже за пустой.']] },
  { t: 'Причалы', type: 'kill', mob: 'thug', n: 10, lvl: 25, zone: 'pier', d: q => `Прогони боевиков Хэйхэ с Причалов ${q.c}/10`,
    hint: 'Боевики держатся группами. Втяни их по двое-трое и бей умениями по площади.', reward: () => { P.coins += 2000; } },
  { t: 'Контейнерный городок', type: 'kill', mob: 'smug', n: 8, lvl: 26, zone: 'cont', d: q => `Разгони контрабандистов ${q.c}/8`,
    start: [['Лао', 'В контейнерах живут контрабандисты. Возят для Хэйхэ то, чего нет в накладных.']], hint: 'Контрабандисты стреляют издалека — сокращай дистанцию рывком.',
    reward: () => { P.ess = (P.ess || 0) + 60; P.steel.t1 += 15; } },
  { t: 'Станция «Порт»', type: 'interact', pos: DK(78, 62), lvl: 27, label: 'Запуск станции…', d: () => 'Запусти станцию метро «Порт»',
    end: [['Мира', 'Станция живая. Теперь в порт — через карту мира, без ворот и Гана.']],
    reward: () => { P.stations.docks = 1; toast('Открыта станция «Порт»: карта → «Карта мира» → Склады', 5); } },
  { t: 'Кладбище кранов', type: 'kill', mob: 'loader', n: 8, lvl: 28, zone: 'cranes', d: q => `Сбей дронов-грузчиков ${q.c}/8`,
    start: [['Лао', 'Дроны таскают ящики MorningStar прямо из трюмов. Ночью, без огней.']], reward: () => { P.cells += 25; } },
  { t: 'Журавль-0', type: 'kill', mob: 'crane', n: 1, lvl: 29, zone: 'cranes', d: q => `Сломай кран-мех «Журавль-0» ${q.c}/1`,
    start: [['', 'Старый портовый кран встаёт на ноги. На кабине — свежий логотип утренней звезды.']], hint: 'Журавль бьёт стрелой по площади. Красная зона — уходи рывком.',
    reward: () => { P.cells += 40; giveMod('gun'); } },
  { t: 'Холодильник №7', type: 'interact', pos: DK(112, 92), lvl: 30, label: 'Вскрываю холодильник…', d: () => 'Вскрой холодильник №7 — там кто-то стучит',
    start: [['Лао', 'В седьмом холодильнике кто-то стучит. Третьи сутки. Хэйхэ так «увольняют».']],
    end: [['Тао', 'Свет… Ты не из Хэйхэ? Я механик Тао. Чинил им дроны, пока не увидел, ЧТО они грузят.'], ['Тао', 'Ящики с часами. Настоящие часы, но они идут назад. Это не товар — это сырьё для MorningStar.'], ['Тао', 'Держи. Собрал его здесь, в холоде, из того, что было. Он ледяной — как я сейчас.'], ['Ты', 'Хуа ищет тебя в Ржавом ряду.'], ['Тао', '…Передай ей: живой. Вернусь, когда порт будет свободен.']],
    reward: () => { if (!P.bots.shiro) { giveBot('shiro'); log('Получен Дух — Сиро (Крио)'); } else { giveMod('core'); P.cells += 30; } P.shards += 60; } },
  { t: 'Затопленный док', type: 'kill', mob: 'eel', n: 10, lvl: 31, zone: 'rift3', d: q => `Закрой Разлом в доке: угри времени ${q.c}/10`,
    start: [['Тао', 'Часы из ящиков сбросили в затопленный док. Вода там теперь течёт в прошлое.']], reward: () => { S.rifts++; giveFace(); giveFace(true); P.shards += 60; } },
  { t: 'Управляющий порта', type: 'kill', mob: 'syhei', n: 1, lvl: 32, zone: 'hq', d: q => `Победи Управляющего Сы Хэйхэ ${q.c}/1`,
    start: [['Сы Хэйхэ', 'Охотник. Семья помнит Гана — он был дешёвым. Я — нет.'], ['Сы Хэйхэ', 'Ребята! Гостю — особое обслуживание.']],
    hint: 'Сы зовёт боевиков на 70% и 35% и дронов на 50%. Сначала добивай подмогу, потом — его.',
    end: [['Лао', 'Двор Хэйхэ пустой! Первый раз за двадцать лет порт дышит.'], ['Лао', 'Возьми — это нашли в его кабинете. Сделано для охотников, не для бандитов.']],
    reward: () => { for (const s of DROP_SLOTS) addGear(s === 'weapon' ? makeGear('weapon', 3, 'epic', P.cls, null) : makeGear(s, 3, 'epic', P.gender)); P.coins += 3000; log('Получен комплект снаряжения Р3 (Двор Хэйхэ)'); } },
  { t: 'Накладные', type: 'goto', pos: DK(84, 60), lvl: 33, d: () => 'Принеси Мире накладные Хэйхэ — она у станции «Порт»',
    end: [['Мира', 'Получатель всех ящиков — один адрес. Деловой квартал, башня с утренней звездой.'], ['Мира', 'Офис был витриной. Настоящие дела — там.'], ['Мира', 'Проход в Деловой квартал — на востоке порта, за Двором Хэйхэ. Догоняй.']] },
);
for (let i = QD0; i < Q.length; i++) qs.push({ c: 0, stage: 0, started: false });
{ const _ss = setupSpawners; setupSpawners = function () { _ss();
  const A = (x0, y0, x1, y1) => { const b = dY0('docks'); return [x0, y0 + b, x1, y1 + b]; };
  addSpawner({ type: 'thug', lvl: 24, max: 6, area: A(24, 80, 52, 104), re: 6, on: () => qi >= QD0 });
  addSpawner({ type: 'smug', lvl: 25, max: 5, area: A(32, 28, 62, 52), re: 7, on: () => qi >= QD0 + 2 });
  addSpawner({ type: 'thug', lvl: 26, max: 4, area: A(32, 28, 62, 52), re: 10, on: () => qi >= QD0 + 3 });
  addSpawner({ type: 'loader', lvl: 27, max: 6, area: A(94, 24, 126, 48), re: 6, on: () => qi >= QD0 + 4 });
  addSpawner({ type: 'crane', lvl: 28, max: 1, pts: [snapStand(POS.crane)], re: 3, on: () => qi === QD0 + 5 && qs[QD0 + 5].c < 1 });
  addSpawner({ type: 'smug', lvl: 29, max: 4, area: A(100, 84, 126, 100), re: 9, on: () => qi >= QD0 + 6 });
  addSpawner({ type: 'eel', lvl: 30, max: 7, area: A(138, 56, 158, 78), re: 4, on: () => qi >= QD0 + 7 });
  addSpawner({ type: 'syhei', lvl: 31, max: 1, pts: [snapStand(POS.syhei)], re: 3, on: () => qi === QD0 + 8 && qs[QD0 + 8].c < 1 });
}; }
bossCalls('syhei', 29, [[0.7, 'thug', 'РЕБЯТА, СЮДА!'], [0.5, 'loader', 'ДРОНЫ — В ВОЗДУХ!'], [0.35, 'thug', 'ВСЕ КО МНЕ!']]);

distRegister('docks', { n: 'Склады', sub: 'Росток · район 3 · ур. 23–33',
  land: () => POS.dLand, back: () => POS.dBack, backTo: () => POS.rExitLand, backLbl: 'Ржавый ряд',
  exit: () => POS.dExit, exitTo: () => POS.bLand, exitLbl: 'Деловой квартал', exitOpen: () => qi >= QB0, exitClosed: 'Проход в Деловой квартал закрыт: сначала освободи порт',
  station: () => POS.dStation, stName: 'Порт', openFrom: () => QD0, mira: { from: () => QD0, p: DK(84, 58) },
  npc: [
    { n: 'Докер Лао', r: 'Причалы', p: DK(40, 86), c: '#2de2e6', look: 'old',
      l: () => qi <= QD0 + 1 ? ['Каждый ящик — налог Хэйхэ. Даже пустой.', 'Не стой столбом у воды. Тут падают «случайно».'] : ['Причалы снова наши. Ребята спрашивают, как тебя звать.', qi > QD0 + 8 ? 'Порт без Хэйхэ… Я и не думал, что доживу.' : 'Двор семьи — на северо-востоке. Туда без нужды не ходят.'] },
    { n: 'Таможенник Гэ', r: 'Въезд в порт', p: DK(20, 56), c: '#8a5cff', look: 'man',
      l: () => ['Документы? …Ладно, проходи. Я сегодня добрый. Ну, и Хэйхэ далеко.', 'Мне платят двое: город и семья. Угадай, кто больше.', 'Из Ржавого ряда? Там говорят, Гана какой-то чужак разобрал.'] },
    { n: 'Контрабандистка Мэй-Мэй', r: 'Контейнерный городок', p: DK(30, 36), c: '#ff7ac0', look: 'woman',
      l: () => qi <= QD0 + 2 ? ['Я ничего не вожу. Я — путешественница. С большим багажом.', 'Хэйхэ забирают половину. MorningStar — вторую. Мне остаётся риск.'] : ['Ты распугал моих коллег. Спасибо — теперь я тут единственная.', 'Часы, которые идут назад? Видела такие. Не трогай голыми руками.'] },
    { n: 'Бабушка Сунь', r: 'пирожки у станции', p: DK(72, 66), c: '#ffb547', look: 'old',
      l: () => ['Пирожок с рыбой? С какой рыбой — не спрашивай. Порт же.', 'Внучок, ты худенький. Охотникам надо кушать.', (P.stations && P.stations.docks) ? 'Метро заработало — ко мне теперь весь город за пирожками!' : 'Станция стоит третий год. Кому-то это выгодно.'] },
    { n: 'Крановщица Ни', r: 'Кладбище кранов', p: DK(96, 44), c: '#ffd54a', look: 'woman',
      l: () => qi <= QD0 + 5 ? ['Мой кран ночью ходит сам. На ногах. Я не пьяная, честно.', 'Грузчики-дроны слушают не меня, а какую-то утреннюю звезду.'] : ['Журавль больше не ходит. Буду скучать… нет, не буду.', 'Хочешь, научу управлять краном? Шучу. Он сломан. Тобой.'] },
    { n: 'Механик Тао', r: 'Холодильники', p: DK(104, 86), c: '#7fd8ff', look: 'man', from: () => qi > QD0 + 6,
      l: () => ['Руки до сих пор не отогрелись. Зато голова ясная.', 'Сиро слушается тебя? Он упрямый. Весь в меня.', 'Скажи Хуа, чтобы не продавала мастерскую. Я вернусь.'] },
  ] });

/* =================== РАЙОН 4: ДЕЛОВОЙ КВАРТАЛ (34–44) =================== */
const BZ = dLoc('biz');
distZones([['bgate', 'Въезд в Сити', '#0b0d18', '#8a5cff'], ['plaza', 'Стеклянная площадь', '#0b1020', '#2de2e6'], ['mall', 'ТЦ «Сфера»', '#140b1a', '#ff3ea5'],
 ['bstation', 'Станция «Сити»', '#0a1519', '#2de2e6'], ['servers', 'Серверная ферма', '#0a1412', '#3ddc84'], ['garage', 'Подземный паркинг', '#0e0e12', '#ffd54a'],
 ['rift4', 'Атриум · Разлом', '#100b1e', '#9ff7f9'], ['bhq', 'Вестибюль башни MorningStar', '#16120a', '#ffd54a'], ['bwalk', 'Неоновые проспекты', '#0c0b18', '#b07cff']]);
distCarve({ id: 'biz', seed: 1423, road: 'bwalk', land: [14, 90],
  blobs: { bgate: [[10, 90, 9, 7]], plaza: [[38, 86, 16, 11], [54, 100, 8, 6], [24, 76, 6, 5]], mall: [[40, 40, 14, 11], [26, 30, 7, 6], [56, 28, 7, 5]],
    bstation: [[80, 66, 9, 6]], servers: [[112, 92, 15, 10], [128, 104, 7, 5]], garage: [[110, 44, 14, 10], [96, 32, 6, 5]],
    rift4: [[146, 76, 10, 8], [156, 88, 5, 4]], bhq: [[150, 30, 13, 10], [160, 46, 6, 5]] },
  streets: [[[18, 90], [28, 88]], [[16, 86], [26, 62], [34, 48]], [[52, 86], [68, 74], [76, 70]], [[52, 44], [68, 58], [76, 62]], [[88, 68], [100, 80], [104, 86]],
    [[88, 62], [100, 52], [104, 48]], [[124, 44], [136, 36], [140, 32]], [[126, 90], [138, 82], [142, 80]], [[148, 68], [152, 54], [154, 46]], [[162, 30], [169, 30]], [[3, 90], [8, 90]]],
  keep: [[14, 90], [5, 90], [80, 66], [38, 84], [40, 40], [112, 92], [110, 44], [146, 76], [150, 30], [167, 30], [157, 30], [86, 62]] });
Object.assign(POS, { bLand: BZ(14, 90), bBack: BZ(5, 90), bStation: BZ(80, 66), bExit: BZ(167, 30), bExitLand: BZ(157, 30), audit: BZ(110, 44), wen: BZ(150, 30) });
Object.assign(ZONE_CENTER, { plaza: BZ(38, 86), mall: BZ(40, 40), servers: BZ(112, 92), garage: BZ(110, 44), rift4: BZ(146, 76), bhq: BZ(150, 30) });
Object.assign(CHECKPOINTS, { bgate: BZ(14, 90), plaza: BZ(14, 90), mall: BZ(14, 90), bwalk: BZ(14, 90), bstation: BZ(80, 66), servers: BZ(80, 66), garage: BZ(80, 66), rift4: BZ(80, 66), bhq: BZ(80, 66) });

Object.assign(MOBS, {
  guard: { name: 'Охранник MorningStar', hp: 125, dmg: 9, spd: 2.3, range: 1.3, aggro: 5, aint: 1.2, exp: 56, r: 0.4, look: 'android', col: '#ffd54a' },
  courier: { name: 'Дрон-курьер', hp: 105, dmg: 9, spd: 2.6, range: 4.5, aggro: 7, aint: 1.8, exp: 58, r: 0.38, look: 'drone', col: '#ff3ea5', ranged: true },
  cmage: { name: 'Маг корпорации', hp: 100, dmg: 10, spd: 1.9, range: 6, aggro: 8, aint: 2.2, exp: 64, r: 0.38, look: 'android', col: '#b07cff', ranged: true, puddle: true },
  audit: { name: 'Охранный мех «Аудит»', hp: 3800, dmg: 27, spd: 1.7, range: 2.0, aggro: 9, aint: 1.6, exp: 1700, r: 0.9, look: 'mech', col: '#ff3ea5', elite: true, shielded: true },
  moth: { name: 'Стеклянный мотылёк', hp: 110, dmg: 9, spd: 2.9, range: 1.0, aggro: 5, aint: 1.0, exp: 62, r: 0.36, look: 'bug', col: '#9ff7f9' },
  wen: { name: 'Вице-президент Вэнь', hp: 8200, dmg: 29, spd: 2.1, range: 2.2, aggro: 12, aint: 1.5, exp: 4600, r: 1.1, look: 'mafia', col: '#ffd54a', boss: true },
});
NAMED_MOBS.wen = 1;

const QB0 = Q.length;
Q.push(
  { t: 'Деловой квартал', type: 'goto', pos: BZ(38, 88), lvl: 35,
    d: () => inDist('biz') ? 'Найди клерка Чэня на Стеклянной площади' : 'Проход в Деловой квартал — на востоке порта, за Двором Хэйхэ',
    hint: 'Тапни по заданию — автопуть доведёт через порт.',
    start: [['Мира', 'Деловой квартал. Стекло, неон и люди, которые никогда не смотрят вниз.'], ['Мира', 'У нас там свой человек — клерк Чэнь. Он сам нашёл меня. Говорит, ему страшно.']],
    end: [['Чэнь', 'Тише! Не здесь… Ладно, здесь. Всё равно камеры видят всё.'], ['Чэнь', 'Я веду бухгалтерию поставок. Порт, часы, «сырьё»… Цифры не сходятся. Слишком много денег за старые часы.'], ['Чэнь', 'Охрана меня уже подозревает. Убери их с площади — и я покажу, что нашёл.']] },
  { t: 'Стеклянная площадь', type: 'kill', mob: 'guard', n: 10, lvl: 36, zone: 'plaza', d: q => `Убери охрану MorningStar с площади ${q.c}/10`,
    hint: 'Охрана слабее по одному. Не дай им окружить себя.', reward: () => { P.coins += 3000; } },
  { t: 'ТЦ «Сфера»', type: 'kill', mob: 'courier', n: 8, lvl: 37, zone: 'mall', d: q => `Сбей дронов-курьеров ${q.c}/8`,
    start: [['Чэнь', 'Курьеры возят флешки из ТЦ в башню. Внутри — данные покупателей. Всех, кто платил картой, сканируют.']],
    reward: () => { P.ess = (P.ess || 0) + 80; P.steel.t1 += 20; } },
  { t: 'Станция «Сити»', type: 'interact', pos: BZ(80, 66), lvl: 38, label: 'Запуск станции…', d: () => 'Запусти станцию метро «Сити»',
    end: [['Мира', 'Станция «Сити» в сети. Теперь отсюда до порта и Ю-7 — один прыжок.']],
    reward: () => { P.stations.biz = 1; toast('Открыта станция «Сити»: карта → «Карта мира» → Деловой квартал', 5); } },
  { t: 'Маги корпорации', type: 'kill', mob: 'cmage', n: 6, lvl: 39, zone: 'servers', d: q => `Останови магов корпорации у серверной ${q.c}/6`,
    start: [['', 'У серверной фермы воздух звенит. Люди в белых костюмах чертят в воздухе знаки — и знаки светятся.'], ['Мира', 'Маги. У MorningStar есть маги. Это… плохая новость.']],
    hint: 'Маги оставляют на земле лужи энергии. Не стой в них.', reward: () => { P.cells += 30; } },
  { t: 'Архив серверной', type: 'interact', pos: BZ(112, 92), lvl: 40, label: 'Копирую архив…', d: () => 'Скопируй архив с серверной фермы',
    end: [['Чэнь', 'Есть! Тут… «Проект Искра». Магию выкачивают из Разломов и часов и превращают в топливо для имплантов.'], ['Мира', 'Вот зачем им сырьё. Каждый имплант MorningStar работает на украденном времени.'], ['Чэнь', 'Стойте. Тут ещё файл. «Цель: охотники из будущего». С вашими лицами.'], ['Мира', 'Значит, теперь охотятся и на нас.']],
    reward: () => { P.shards += 80; } },
  { t: 'Паркинг', type: 'kill', mob: 'audit', n: 1, lvl: 41, zone: 'garage', d: q => `Отключи охранный мех «Аудит» ${q.c}/1`,
    start: [['', 'В паркинге загораются фары. Все разом. Из темноты выходит мех с надписью «АУДИТ».']], hint: '«Аудит» под щитом: сначала пробей щит умениями, потом бей.',
    reward: () => { P.cells += 45; giveMod('drive'); } },
  { t: 'Разлом в атриуме', type: 'kill', mob: 'moth', n: 10, lvl: 42, zone: 'rift4', d: q => `Закрой Разлом в атриуме: стеклянные мотыльки ${q.c}/10`,
    start: [['Мира', 'В атриуме Разлом — прямо под башней. Они его не закрывают. Они его доят.']], reward: () => { S.rifts++; giveFace(); giveFace(true); P.shards += 80; } },
  { t: 'Вице-президент', type: 'kill', mob: 'wen', n: 1, lvl: 43, zone: 'bhq', d: q => `Победи вице-президента Вэня ${q.c}/1`,
    start: [['Вэнь', 'Охотник. В отчётах ты — «расходы прошлого квартала». Пора списать.'], ['Вэнь', 'Охрана! Турели! Отдел магии — на выход!']],
    hint: 'Вэнь зовёт охрану на 70%, ставит турели на 50% и магов на 30%. Турели не двигаются — ломай их первыми.',
    end: [['Чэнь', 'Вэнь… просто вице-президент. Над ним ещё этажи. Сотня этажей.'], ['Чэнь', 'Возьмите из его сейфа. Корпоративный стандарт — но вам пригодится больше, чем им.']],
    reward: () => { for (const s of DROP_SLOTS) addGear(s === 'weapon' ? makeGear('weapon', 4, 'epic', P.cls, null) : makeGear(s, 4, 'epic', P.gender)); P.coins += 4500; log('Получен комплект снаряжения Р4 (сейф Вэня)'); } },
  { t: 'Охота началась', type: 'goto', pos: BZ(86, 64), lvl: 44, d: () => 'Вернись к Мире у станции «Сити»',
    end: [['Мира', 'Теперь MorningStar знает о нас всё. Будут ждать на каждом шагу.'], ['Мира', 'Но у нас есть «Проект Искра». Чэнь нашёл, откуда берут магию для опытов: храмы Квартала Фонарей.'], ['', 'Конец района 4 в бете. Следующий — «Квартал Фонарей».']] },
);
for (let i = QB0; i < Q.length; i++) qs.push({ c: 0, stage: 0, started: false });
{ const _ss = setupSpawners; setupSpawners = function () { _ss();
  const A = (x0, y0, x1, y1) => { const b = dY0('biz'); return [x0, y0 + b, x1, y1 + b]; };
  addSpawner({ type: 'guard', lvl: 35, max: 6, area: A(24, 76, 54, 98), re: 6, on: () => qi >= QB0 });
  addSpawner({ type: 'courier', lvl: 36, max: 5, area: A(28, 30, 54, 52), re: 7, on: () => qi >= QB0 + 2 });
  addSpawner({ type: 'guard', lvl: 37, max: 4, area: A(28, 30, 54, 52), re: 10, on: () => qi >= QB0 + 3 });
  addSpawner({ type: 'cmage', lvl: 38, max: 5, area: A(100, 84, 126, 100), re: 7, on: () => qi >= QB0 + 4 });
  addSpawner({ type: 'guard', lvl: 39, max: 4, area: A(98, 36, 122, 52), re: 9, on: () => qi >= QB0 + 5 });
  addSpawner({ type: 'audit', lvl: 40, max: 1, pts: [snapStand(POS.audit)], re: 3, on: () => qi === QB0 + 6 && qs[QB0 + 6].c < 1 });
  addSpawner({ type: 'moth', lvl: 41, max: 7, area: A(138, 70, 156, 88), re: 4, on: () => qi >= QB0 + 7 });
  addSpawner({ type: 'wen', lvl: 42, max: 1, pts: [snapStand(POS.wen)], re: 3, on: () => qi === QB0 + 8 && qs[QB0 + 8].c < 1 });
}; }
bossCalls('wen', 40, [[0.7, 'guard', 'ОХРАНА!'], [0.5, 'turret', 'ТУРЕЛИ — АКТИВАЦИЯ'], [0.3, 'cmage', 'ОТДЕЛ МАГИИ — НА ВЫХОД!']], '#ffd54a');

distRegister('biz', { n: 'Деловой квартал', sub: 'Росток · район 4 · ур. 34–44',
  land: () => POS.bLand, back: () => POS.bBack, backTo: () => POS.dExitLand, backLbl: 'Склады',
  exit: () => POS.bExit, exitTo: null, exitLbl: 'Квартал Фонарей',
  station: () => POS.bStation, stName: 'Сити', openFrom: () => QB0, mira: { from: () => QB0, p: BZ(86, 62) },
  npc: [
    { n: 'Клерк Чэнь', r: 'бухгалтерия MorningStar', p: BZ(38, 86), c: '#7fd8ff', look: 'man',
      l: () => qi <= QB0 + 1 ? ['Не смотри на меня. Смотри в телефон, как все.', 'Камеры на каждом столбе. Я считаю — сорок две на площади.'] : qi <= QB0 + 5 ? ['Архив — на серверной ферме. Без него нам никто не поверит.', 'Я впервые в жизни делаю что-то важное. И мне очень страшно.'] : ['Меня уволили. Задним числом. Год назад. Корпорация умеет и так.', 'Я теперь бухгалтер сопротивления. Звучит гордо, платят плохо.'] },
    { n: 'Бариста Лю', r: 'кофе на вынос', p: BZ(72, 72), c: '#ffb547', look: 'woman',
      l: () => ['Капучино с овсяным? Здесь все пьют с овсяным. И все одинаково несчастны.', 'Сотрудники MorningStar берут кофе ровно в 8:59. Каждый день. Как роботы.', (P.stations && P.stations.biz) ? 'Метро открыли — теперь очередь до самого ТЦ!' : 'Станция закрыта «на реконструкцию». Пятый год.'] },
    { n: 'Курьер Бай', r: 'ТЦ «Сфера»', p: BZ(30, 44), c: '#ff3ea5', look: 'kid',
      l: () => qi <= QB0 + 2 ? ['Дроны забрали всю работу. Я теперь доставляю то, что дроны боятся.', 'Хочешь, отнесу письмо? Только не в башню. В башню никто не носит.'] : ['Дронов нет — заказы снова мои! Ты лучший.', 'Видел, как из башни выносили ящики с часами. Тяжёлые, как будто внутри годы.'] },
    { n: 'Художница Ко', r: 'граффити', p: BZ(62, 54), c: '#3ddc84', look: 'woman',
      l: () => ['Я рисую утреннюю звезду с трещиной. Охрана стирает. Я рисую снова.', 'Искусство — это когда тебя пытаются стереть, а ты остаёшься.', qi > QB0 + 8 ? 'Вэня больше нет? Нарисую в честь тебя. Только лицо размою — для безопасности.' : 'Говорят, в башне есть этаж, которого нет на плане.'] },
    { n: 'Охранник Пэн', r: 'Подземный паркинг', p: BZ(98, 48), c: '#ffd54a', look: 'man',
      l: () => qi <= QB0 + 6 ? ['Проход закрыт. …Ладно, проходи. Только я тебя не видел.', 'Ночью мех «Аудит» ходит по паркингу и сканирует номера. Даже мой.'] : ['Аудит сломан, я свободен. Пойду в охрану к бабушке Сунь в порт. Там пирожки.', 'Корпорация платила хорошо. Но совесть стоит дороже. Вроде бы.'] },
    { n: 'Агент «Чёрная роза»', r: 'BlackRose', p: BZ(126, 84), c: '#ff3c5a', look: 'woman', from: () => qi > QB0 + 5,
      l: () => ['Не удивляйся. BlackRose прыгнула раньше вас. Мы давно в этом городе.', 'Мира не всё тебе рассказала. Спроси её про первый прыжок.', 'Мы поможем. Когда придёт время. А пока — ты нас не видел.'] },
  ] });

/* =================== ДВИЖОК: переходы, автопуть, метро, карта, отрисовка =================== */
// Мира — там, куда дошёл сюжет
placeMira = function () { let st = null; for (const s of MIRA_STEPS) if (qi >= s.from()) st = s; const d = st ? st.d : miraDistrict(); if (d === miraAt) return; miraAt = d;
  const p = st ? st.p : d === 'rust' ? MIRA_RUST : MIRA_U7; POS.mira[0] = p[0]; POS.mira[1] = p[1]; buildMinimap(); };
// последнее «к Мире» в районе — ровно к ней; все точки заданий новых районов — на проходимые клетки
for (const s of MIRA_STEPS) { const q = Q.slice(0).reverse().find(q => q.type === 'goto' && q.pos && districtOf(q.pos[1]) === s.d && /Мир/.test(q.d({}))); if (q) q.pos = [s.p[0], s.p[1] + 1.7]; }
for (const q of Q) if ((q.type === 'goto' || q.type === 'interact') && q.pos && q.pos[1] >= DIST_Y0) q.pos = snapStand(q.pos);

// ворота
const rustExitOpen = () => !!P.admin || qi >= QD0 || !!(P.stations && P.stations.docks);
const NEWD_LINKS = [{ at: () => POS.rExit, to: () => POS.dLand, on: rustExitOpen, msg: 'Склады · порт · 23–33 ур.', closed: 'Выезд в порт закрыт: сначала разберись с Офисом MorningStar' }];
for (const id in DREG) { const o = DREG[id], nxt = DORDER[DORDER.indexOf(id) + 1];
  NEWD_LINKS.push({ at: o.back, to: o.backTo, on: () => true, msg: o.backLbl });
  if (o.exitTo) NEWD_LINKS.push({ at: o.exit, to: o.exitTo, on: () => !!P.admin || o.exitOpen() || !!(P.stations && P.stations[nxt]), msg: DIST_INFO[nxt] ? DIST_INFO[nxt].n + ' · ' + DIST_INFO[nxt].sub.split(' · ').pop() : o.exitLbl, closed: o.exitClosed }); }
{ const _qu = questUpdate; let warn = 0; questUpdate = function (dt) {
  if (S.time > tpCd && !P.dead && !inDungeon()) for (const L of NEWD_LINKS) { const a = L.at(); if (!a || dist(P.x, P.y, a[0], a[1]) >= 2) continue;
    if (L.on()) { tpTo(L.to(), L.msg); break; } else if (S.time > warn) { warn = S.time + 4; toast(L.closed || 'Проход закрыт', 2.5); } }
  _qu(dt); }; }

// автопуть через несколько районов
const NEWD_EXIT = { u7: () => POS.u7Gate, rust: () => POS.rExit }, NEWD_BACK = { rust: () => POS.rBack };
for (const id in DREG) { NEWD_BACK[id] = DREG[id].back; if (DREG[id].exitTo) NEWD_EXIT[id] = DREG[id].exit; }
{ const _qt = questTarget; questTarget = function () {
  const raw = _questTargetR(); if (!raw) return _qt();
  const a = districtOf(P.y), b = districtOf(raw.y); if (a === 'sklad') return raw;
  if (DORDER.indexOf(a) < 2 && DORDER.indexOf(b) < 2) return _qt(); // старые районы — как было
  if (a === b) return raw;
  const fwd = DORDER.indexOf(b) > DORDER.indexOf(a), f = fwd ? NEWD_EXIT[a] : NEWD_BACK[a], g = f ? f() : null;
  return g ? { x: g[0], y: g[1] } : raw; }; }

// метро и карта мира
for (const id in DREG) { const o = DREG[id], d = DISTRICTS.find(x => x.id === id); if (d) Object.defineProperty(d, 'open', { get: () => qi >= o.openFrom() || districtOf(P.y) === id || !!(P.stations && P.stations[id]), configurable: true }); }
{ const _st = stationTravel; stationTravel = function (id) { const o = DREG[id]; if (!o) return _st(id);
  if (districtOf(P.y) === id) return toast('Ты уже здесь', 1.5); if (!P.stations[id]) return toast(`Сначала запусти станцию «${o.stName}» (${o.n}, по сюжету)`, 2.5);
  closeMap(); const p = o.station(); tpTo([p[0], p[1] + 1.5], 'Станция метро · ' + o.n); }; }
{ const _ab = adminBoost; adminBoost = function () { _ab(); P.stations = P.stations || {}; for (const id in DREG) P.stations[id] = 1; }; }

// цели на карте района: только своего района
{ const _mt = mapTargets; mapTargets = function () { const here = districtOf(P.y), L = _mt().filter(t => t.k === 'quest' || districtOf(t.y) === here), o = DREG[here];
  if (o) { const b = o.back(); L.push({ k: 'gate', n: 'Ворота · ' + o.backLbl, s: 'Назад', x: b[0], y: b[1], c: '#ffb547', g: '⇠' });
    if (o.exitTo) { const e = o.exit(), op = !!P.admin || o.exitOpen(); L.push({ k: 'gate', n: 'Проход · ' + o.exitLbl, s: op ? 'Дальше по сюжету' : 'Закрыт — откроется по сюжету', x: e[0], y: e[1], c: op ? '#7fd8ff' : '#ff3ea5', g: '⇢' }); }
    const s = o.station(); L.push({ k: 'npc', n: 'Станция «' + o.stName + '»', s: P.stations[here] ? 'Телепорт: карта мира' : 'Не запущена', x: s[0], y: s[1] + 1.5, c: '#2de2e6', g: 'M' });
    for (const n of o.npc || []) if (!n.from || n.from()) L.push({ k: 'npc', n: n.n, s: 'NPC · ' + n.r, x: n.p[0], y: n.p[1], c: n.c, g: n.n[0] }); }
  if (here === 'rust') L.push({ k: 'gate', n: 'Выезд · Склады', s: rustExitOpen() ? 'Переход в порт' : 'Закрыт — откроется по сюжету', x: POS.rExit[0], y: POS.rExit[1], c: '#7fd8ff', g: '⇢' });
  return L; }; }

// отрисовка ворот и станций
{ const _da = drawAim; drawAim = function () {
  const pil = (p, col, lbl) => { const a = proj(p[0], p[1], 0), b = proj(p[0], p[1], 2.4); if (Math.abs(a[0] - W / 2) > W || Math.abs(a[1] - H / 2) > H) return; ctx.save(); ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.beginPath(); ctx.ellipse(a[0], a[1], 18, 18 * cam.k, 0, 0, TAU); ctx.stroke(); ctx.font = "700 11px 'Exo 2'"; ctx.textAlign = 'center'; ctx.fillStyle = col; ctx.fillText(lbl, b[0], b[1] - 6); ctx.restore(); };
  const here = districtOf(P.y), o = DREG[here];
  if (here === 'rust') pil(POS.rExit, rustExitOpen() ? '#7fd8ff' : '#ff3ea5', rustExitOpen() ? '⇢ Склады' : 'Выезд закрыт');
  if (o) { pil(o.back(), '#ffb547', '⇠ ' + o.backLbl); pil(o.station(), P.stations[here] ? '#2de2e6' : '#4a4f6a', P.stations[here] ? 'Метро · ' + o.stName : 'Станция (выкл.)');
    const op = o.exitTo && (!!P.admin || o.exitOpen()); pil(o.exit(), !o.exitTo ? '#4a4f6a' : op ? '#7fd8ff' : '#ff3ea5', !o.exitTo ? o.exitLbl + ' · скоро' : op ? '⇢ ' + o.exitLbl : o.exitLbl + ' · закрыто'); }
  _da(); }; }
window.STORY_END = (() => { const ids = Object.keys(DREG), last = ids[ids.length - 1], nxt = DORDER[DORDER.indexOf(last) + 1]; return { done: DREG[last].n, next: (DISTRICTS.find(d => d.id === nxt) || { n: 'Новый район' }).n }; })();
Object.assign(window.CHRONO, { QD0, QB0, districtOf, DORDER, DREG });
