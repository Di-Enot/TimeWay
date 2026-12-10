/* ============ РАЙОНЫ 3–9: ОБЩИЙ ДВИЖОК + РАЙОН 3: СКЛАДЫ (23–33 ур.) ============
   Новые районы лежат ниже старой карты: y = 750 + k·124 (k = 0 — Склады, 1 — Деловой квартал, …), высота 120.
   Порядок районов для автопути: Ю-7 → Ржавый ряд → Склады → Деловой → Фонари → Парк → Метро → Шпили → Ядро.
   Переходы — ворота: выход на востоке района ведёт ко въезду следующего, въезд — обратно. Плюс станции метро. */
const DIST_Y0 = 750, DIST_H = 124;
const DORDER = ['u7', 'rust', 'docks', 'biz', 'lantern', 'park', 'metro', 'tower', 'core'];
const DIST_INFO = { // для карты района
  docks: { n: 'Склады', sub: 'Росток · район 3 · ур. 23–33' },
};
const NEWD_LINKS = []; // { at, to, on(), msg }
const NEWD_EXIT = { u7: () => POS.u7Gate, rust: () => POS.rExit }, NEWD_BACK = { rust: () => POS.rBack };
window.NEW_DISTRICTS_REG = [];
const dY0 = id => DIST_Y0 + (DORDER.indexOf(id) - 2) * DIST_H;

// ---- какой район по координате
{ const _d = districtOf; districtOf = function (y) { if (y >= DIST_Y0) { const k = Math.floor((y - DIST_Y0) / DIST_H); return DORDER[2 + k] || 'core'; } return _d(y); }; }
function distMapInfo() { const id = districtOf(P.y), I = DIST_INFO[id]; if (!I) return null; const y0 = dY0(id); return { oy: y0, yEnd: y0 + 120, title: I.n, sub: I.sub }; }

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
  const reach = () => { const seen = new Uint8Array(MW * 122), s0x = o.land[0], s0y = o.land[1], st = [[s0x, s0y]]; seen[s0y * MW + s0x] = 1; let n = 0;
    while (st.length) { const [x, y] = st.pop(); n++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (ny < 0 || ny > 120 || nx < 0 || nx >= MW) continue; const k2 = ny * MW + nx; if (!seen[k2] && grid[idx(nx, ny + y0)]) { seen[k2] = 1; st.push([nx, ny]); } } } return n; };
  let total = reach(), k = 0;
  for (let t = 0; t < 900 && k < 60; t++) { const x = 4 + Math.floor(hash(t + o.seed, 1777) * 160), y = 4 + Math.floor(hash(1777, t + o.seed) * 110), w = 2 + Math.floor(hash(t, 5 + o.seed) * 3), h = 2 + Math.floor(hash(5 + o.seed, t) * 2);
    let ok = true; for (let yy = y - 1; yy <= y + h && ok; yy++) for (let xx = x - 1; xx <= x + w; xx++) { const i = idx(xx, yy + y0); if (!grid[i] || zoneOf[i] === Z[o.road]) { ok = false; break; } }
    if (!ok || keep.some(p => Math.hypot(p[0] - x - w / 2, p[1] - y0 - y - h / 2) < 4.5)) continue;
    const saved = []; for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) { saved.push(idx(xx, yy + y0)); grid[idx(xx, yy + y0)] = 0; }
    if (reach() !== total - saved.length) { for (const i of saved) grid[i] = 1; } else { total -= saved.length; k++; } }
  window.NEW_DISTRICTS_REG.push({ id: o.id, n: (DIST_INFO[o.id] || {}).n || o.id, y0, y1: y0 + 120 });
}

// ---- Ржавый ряд: восточный выезд за Логовом Гана (в порт)
(function () { const y0 = OY2; for (let x = 150; x < MW - 2; x++) for (let y = 96; y <= 100; y++) { const j = idx(x, y + y0); if (!grid[j]) { grid[j] = 1; zoneOf[j] = Z.canal; } }
  POS.rExit = R(167, 98); POS.rExitLand = R(158, 98); })();

/* =================== РАЙОН 3: СКЛАДЫ =================== */
const DK = (x, y) => [x, y + dY0('docks')];
[['dgate', 'Въезд в порт', '#0d0f14', '#7fd8ff'], ['pier', 'Причалы', '#0a1218', '#2de2e6'], ['cont', 'Контейнерный городок', '#120e0a', '#ff9a3a'],
 ['dstation', 'Станция «Порт»', '#0a1519', '#2de2e6'], ['cranes', 'Кладбище кранов', '#12110a', '#ffd54a'], ['cold', 'Холодильники', '#0b1220', '#7fd8ff'],
 ['rift3', 'Затопленный док · Разлом', '#0c0b1c', '#3d8bff'], ['hq', 'Двор семьи Хэйхэ', '#1a0d08', '#ff6a3a'], ['droad', 'Портовые проезды', '#0b0d12', '#8a5cff']]
  .forEach(([id, name, ground, neon]) => { Z[id] = ZONES.length; ZONES.push({ id, name, ground, neon }); });
distCarve({ id: 'docks', seed: 611, road: 'droad', land: [14, 60],
  blobs: { dgate: [[10, 60, 9, 7]], pier: [[36, 88, 16, 10], [52, 100, 9, 6], [22, 100, 6, 5]], cont: [[44, 40, 15, 11], [60, 30, 8, 6], [30, 32, 6, 5]],
    dstation: [[78, 62, 9, 6]], cranes: [[108, 36, 16, 11], [124, 24, 8, 6], [96, 22, 6, 5]], cold: [[110, 90, 13, 9], [124, 100, 7, 5]],
    rift3: [[146, 64, 11, 8], [156, 76, 6, 5]], hq: [[150, 28, 12, 9]] },
  streets: [[[18, 60], [30, 48], [36, 44]], [[18, 62], [26, 80], [30, 86]], [[56, 44], [70, 56], [74, 60]], [[50, 90], [66, 74], [74, 66]], [[86, 58], [98, 46], [102, 42]],
    [[86, 66], [100, 80], [104, 86]], [[122, 34], [136, 30], [140, 29]], [[122, 88], [136, 76], [140, 70]], [[146, 56], [150, 40]], [[160, 28], [169, 28]], [[3, 60], [8, 60]]],
  keep: [[14, 60], [5, 60], [78, 62], [40, 86], [112, 30], [112, 92], [150, 28], [146, 64], [44, 40], [167, 28]] });
Object.assign(POS, { dLand: DK(14, 60), dBack: DK(5, 60), dStation: DK(78, 62), dExit: DK(167, 28), crane: DK(112, 30), syhei: DK(150, 28) });
Object.assign(ZONE_CENTER, { pier: DK(36, 88), cont: DK(44, 40), cranes: DK(108, 36), cold: DK(110, 90), rift3: DK(146, 64), hq: DK(150, 28) });
Object.assign(CHECKPOINTS, { dgate: DK(14, 60), pier: DK(14, 60), cont: DK(14, 60), droad: DK(14, 60), dstation: DK(78, 62), cranes: DK(78, 62), cold: DK(78, 62), rift3: DK(78, 62), hq: DK(78, 62) });
NEWD_EXIT.docks = () => null; NEWD_BACK.docks = () => POS.dBack; // выход на восток откроется с районом 4
DIST_INFO.docks.n = 'Склады';

// ---- враги
Object.assign(MOBS, {
  thug: { name: 'Боевик Хэйхэ', hp: 115, dmg: 8, spd: 2.4, range: 1.2, aggro: 5, aint: 1.2, exp: 42, r: 0.4, look: 'android', col: '#ff6a3a' },
  smug: { name: 'Контрабандист', hp: 90, dmg: 8, spd: 2.0, range: 5, aggro: 7, aint: 1.9, exp: 44, r: 0.38, look: 'android', col: '#7fd8ff', ranged: true },
  loader: { name: 'Дрон-грузчик', hp: 100, dmg: 8, spd: 1.9, range: 4.5, aggro: 7, aint: 2.0, exp: 46, r: 0.4, look: 'drone', col: '#ffd54a', ranged: true },
  crane: { name: 'Кран-мех «Журавль-0»', hp: 3200, dmg: 24, spd: 1.6, range: 2.0, aggro: 9, aint: 1.6, exp: 1300, r: 0.85, look: 'mech', col: '#ffd54a', elite: true },
  eel: { name: 'Угорь времени', hp: 100, dmg: 8, spd: 2.8, range: 1.0, aggro: 5, aint: 1.0, exp: 48, r: 0.36, look: 'bug', col: '#3d8bff' },
  syhei: { name: 'Управляющий Сы Хэйхэ', hp: 6800, dmg: 26, spd: 2.1, range: 2.2, aggro: 12, aint: 1.5, exp: 3400, r: 1.1, look: 'mafia', col: '#ff6a3a', boss: true },
});
{ const _sm = spawnMob; spawnMob = function (type, x, y, lvl, sp) { const m = _sm.apply(this, arguments); if (m && type === 'syhei') m.name = MOBS.syhei.name; return m; }; }

// ---- задания (23–33)
const QD0 = Q.length;
{ const off = Q.find(q => q.t === 'Визит в MorningStar'); if (off) off.end = [['Мира', 'Они знают, что мы здесь. Хорошо. Пусть боятся.'], ['Мира', 'В бумагах Офиса — накладные на порт. MorningStar возит компоненты через Склады семьи Хэйхэ.'], ['Мира', 'Выезд в порт — на востоке Ржавого ряда, за Логовом Гана. Встретимся там.']]; }
const inDocks = () => districtOf(P.y) === 'docks';
Q.push(
  { t: 'Порт Хэйхэ', type: 'goto', pos: [DK(40, 86)[0], DK(40, 86)[1] + 1.5], lvl: 24,
    d: () => inDocks() ? 'Найди докера Лао на Причалах' : 'Выезд в порт — на востоке Ржавого ряда, за Логовом Гана',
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
  { t: 'Накладные', type: 'goto', pos: [DK(84, 58)[0], DK(84, 58)[1] + 1.7], lvl: 33, d: () => 'Принеси Мире накладные Хэйхэ — она у станции «Порт»',
    end: [['Мира', 'Получатель всех ящиков — один адрес. Деловой квартал, башня с утренней звездой.'], ['Мира', 'Офис был витриной. Настоящие дела — там.'], ['', 'Конец района 3 в бете. Следующий — «Деловой квартал».']] },
);
for (let i = QD0; i < Q.length; i++) qs.push({ c: 0, stage: 0, started: false });

// ---- спавнеры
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
// Сы Хэйхэ: боевики на 70% и 35%, дроны на 50%
{ const _dd = dealDamage; dealDamage = function (m, mult, opts) { const r = _dd.apply(this, arguments);
  if (m && m.type === 'syhei' && !m.dead) { const f = m.hp / m.maxHp;
    for (const [th, kind, txt] of [[0.7, 'thug', 'РЕБЯТА, СЮДА!'], [0.5, 'loader', 'ДРОНЫ — В ВОЗДУХ!'], [0.35, 'thug', 'ВСЕ КО МНЕ!']]) if (f < th && !(m.calls || []).includes(th)) {
      (m.calls = m.calls || []).push(th); for (let i = 0; i < 2; i++) { const s = spawnMob(kind, m.x + rnd(-2, 2), m.y + rnd(-2, 2), 29, null); s.aggro = true; } floatText(m.x, m.y - 1, txt, '#ff6a3a', true); } }
  return r; }; }

// ---- жители
const DOCK_NPC = [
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
];
for (const n of DOCK_NPC) { Object.assign(n, { dist: 'docks', bub: null, bt: -10, k: 0 }); n.p = snapStand(n.p); NPCS.push(n); }

// ---- Мира: в порту, когда сюжет туда дошёл
const MIRA_DOCKS = snapStand(DK(84, 58));
placeMira = function () { const d = qi >= QD0 ? 'docks' : miraDistrict(); if (d === miraAt) return; miraAt = d;
  const p = d === 'docks' ? MIRA_DOCKS : d === 'rust' ? MIRA_RUST : MIRA_U7; POS.mira[0] = p[0]; POS.mira[1] = p[1]; buildMinimap(); };
Q[Q.length - 1].pos = snapStand([MIRA_DOCKS[0], MIRA_DOCKS[1] + 1.7]);
{ const lao = DOCK_NPC[0]; Q[QD0].pos = snapStand([lao.p[0], lao.p[1] + 1.5]); Q[QD0 + 3].pos = snapStand(Q[QD0 + 3].pos); Q[QD0 + 6].pos = snapStand(Q[QD0 + 6].pos); }

// ---- переходы: Ржавый ряд ⇄ Склады
const rustExitOpen = () => !!P.admin || qi >= QD0 || !!(P.stations && P.stations.docks);
NEWD_LINKS.push({ at: () => POS.rExit, to: () => POS.dLand, on: rustExitOpen, msg: 'Склады · порт · 23–33 ур.', closed: 'Выезд в порт закрыт: сначала разберись с Офисом MorningStar' });
NEWD_LINKS.push({ at: () => POS.dBack, to: () => POS.rExitLand, on: () => true, msg: 'Ржавый ряд · Логово Гана' });
{ const _qu = questUpdate; let warn = 0; questUpdate = function (dt) {
  if (S.time > tpCd && !P.dead && !inDungeon()) for (const L of NEWD_LINKS) { const a = L.at(); if (!a || dist(P.x, P.y, a[0], a[1]) >= 2) continue;
    if (L.on()) { const t = L.to(); tpTo(t, L.msg); break; } else if (S.time > warn) { warn = S.time + 4; toast(L.closed || 'Проход закрыт', 2.5); } }
  _qu(dt); }; }

// ---- автопуть через несколько районов
{ const _qt = questTarget; questTarget = function () {
  const raw = _questTargetR(); if (!raw) return _qt();
  const a = districtOf(P.y), b = districtOf(raw.y); if (a === 'sklad') return raw;
  if (DORDER.indexOf(a) < 2 && DORDER.indexOf(b) < 2) return _qt(); // старые районы — как было
  if (a === b) return raw;
  const fwd = DORDER.indexOf(b) > DORDER.indexOf(a), f = fwd ? NEWD_EXIT[a] : NEWD_BACK[a], g = f ? f() : null;
  return g ? { x: g[0], y: g[1] } : raw; }; }

// ---- метро и карта мира
{ const d = DISTRICTS.find(x => x.id === 'docks'); Object.defineProperty(d, 'open', { get: () => qi >= QD0 || districtOf(P.y) === 'docks' || !!(P.stations && P.stations.docks), configurable: true }); }
{ const _st = stationTravel; stationTravel = function (id) {
  if (id === 'docks') { if (districtOf(P.y) === 'docks') return toast('Ты уже здесь', 1.5); if (!P.stations.docks) return toast('Сначала запусти станцию «Порт» в Складах (по сюжету)', 2.5);
    closeMap(); return tpTo([POS.dStation[0], POS.dStation[1] + 1.5], 'Станция метро · Склады'); }
  return _st(id); }; }
{ const _ab = adminBoost; adminBoost = function () { _ab(); P.stations = Object.assign(P.stations || {}, { docks: 1 }); }; }

// ---- цели на карте района: только своего района
{ const _mt = mapTargets; mapTargets = function () { const here = districtOf(P.y), L = _mt().filter(t => t.k === 'quest' || districtOf(t.y) === here);
  if (here === 'docks') { L.push({ k: 'gate', n: 'Ворота · Ржавый ряд', s: 'Назад к Логову Гана', x: POS.dBack[0], y: POS.dBack[1], c: '#ffb547', g: '⇠' });
    L.push({ k: 'npc', n: 'Станция «Порт»', s: P.stations.docks ? 'Телепорт: карта мира' : 'Не запущена', x: POS.dStation[0], y: POS.dStation[1] + 1.5, c: '#2de2e6', g: 'M' });
    for (const n of DOCK_NPC) if (!n.from || n.from()) L.push({ k: 'npc', n: n.n, s: 'NPC · ' + n.r, x: n.p[0], y: n.p[1], c: n.c, g: n.n[0] }); }
  if (here === 'rust') L.push({ k: 'gate', n: 'Выезд · Склады', s: rustExitOpen() ? 'Переход в порт' : 'Закрыт — откроется по сюжету', x: POS.rExit[0], y: POS.rExit[1], c: '#7fd8ff', g: '⇢' });
  return L; }; }

// ---- отрисовка: ворота и станции новых районов
{ const _da = drawAim; drawAim = function () {
  const pil = (p, col, lbl) => { const a = proj(p[0], p[1], 0), b = proj(p[0], p[1], 2.4); if (Math.abs(a[0] - W / 2) > W || Math.abs(a[1] - H / 2) > H) return; ctx.save(); ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.beginPath(); ctx.ellipse(a[0], a[1], 18, 18 * cam.k, 0, 0, TAU); ctx.stroke(); ctx.font = "700 11px 'Exo 2'"; ctx.textAlign = 'center'; ctx.fillStyle = col; ctx.fillText(lbl, b[0], b[1] - 6); ctx.restore(); };
  const here = districtOf(P.y);
  if (here === 'rust') pil(POS.rExit, rustExitOpen() ? '#7fd8ff' : '#ff3ea5', rustExitOpen() ? '⇢ Склады' : 'Выезд закрыт');
  if (here === 'docks') { pil(POS.dBack, '#ffb547', '⇠ Ржавый ряд'); pil(POS.dStation, P.stations.docks ? '#2de2e6' : '#4a4f6a', P.stations.docks ? 'Метро · Порт' : 'Станция (выкл.)'); pil(POS.dExit, '#4a4f6a', 'Деловой квартал · скоро'); }
  _da(); }; }
Object.assign(window.CHRONO, { QD0, districtOf, DORDER });
