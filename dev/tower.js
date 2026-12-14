/* ============ ЧАСОВАЯ БАШНЯ (108 этажей) + ИМПЛАНТЫ С 110 УР. (решения Димы 10.12.2026) ============
   Вход и Старец Шидай — в Хроно-ядре у станции. Открывается вместе с Имплантами: с 110 ур., задание «Старец Шидай».
   Неделя: сброс в среду 00:00 МСК (ночь со вторника на среду). Старец выдаёт карту со стартовыми очками (+15% к нужному на 1-й этаж).
   При входе — окно: очки в атаку / ОЗ / защиту / крит. Выход из башни — очки возвращаются на карту, при новом входе распределяешь заново.
   Этаж: тёмная квадратная арена, герой появляется в углу, задание включается в светящемся круге в центре.
   Задания: волна, охота, выживание, пилоны по порядку, элита со щитом; каждый 9-й этаж — босс «Часа».
   После этажа — 6 капсул на выбор (после босса — 2). Затем «Следующий этаж» или «Выйти».
   Сигнал Хроносети — на 55 и 108 этаже. Рейтинг «Часовая башня» — время прохождения всех 108 этажей за неделю (сумма времени этажей).
   Карта — P.tw, импланты — P.implOpen. */
(function () {
  if (typeof irStart !== 'function') return;
  const TW_LV = 110, FLOORS = 108;
  const C = window.CHRONO || {};
  const implOk = () => !!(P.implOpen || P.admin);
  const twOpen = () => P.lvl >= TW_LV && implOk();

  /* ---------- импланты с 110 ур. ---------- */
  { const _os = ofudaStats; ofudaStats = function () { if (!implOk()) return { atkP: 0, hpP: 0, defP: 0, mdefP: 0, crit: 0, critDmg: 0, eva: 0, acc: 0, ten: 0, cd: 0, steal: 0, boss: 0, ult: 0 }; return _os.apply(this, arguments); }; }
  ofEquipped = function () { const L = [], n = ofSlots(); for (const z of OF_ZONES) for (const id of (ofPage()[z.id] || []).slice(0, n)) { const c = chipById(id); if (c) L.push(c); } return L; };
  ofSlots = function () { return 2 + (P.lvl >= 130 ? 1 : 0) + (P.lvl >= 150 ? 1 : 0); };
  { const _ro = renderOfuda; renderOfuda = function () { if (!implOk()) return openPanel('芯 Импланты', `<p class="hk-note">Импланты открываются с <b>${TW_LV} уровня</b>: задание «Старец Шидай» в Хроно-ядре.${(P.chips || []).length ? ` Добытые чипы (${P.chips.length}) ждут на складе и заработают после открытия.` : ''}</p>`); return _ro.apply(this, arguments); }; }
  try { const t = TUT_FEATS.find(x => x.id === 'implants'); if (t) t.when = () => implOk(); } catch (e) {}

  /* ---------- неделя: сброс в среду 00:00 МСК ---------- */
  const WEEK = () => { const d = Math.floor((Date.now() + 3 * 3600e3) / 864e5), wd = (d + 4) % 7; return d - ((wd - 3 + 7) % 7); }; // 3 = среда
  const nextReset = () => (WEEK() + 7) * 864e5 - 3 * 3600e3;
  const card = () => { const t = P.tw; return t && t.wk === WEEK() ? t : null; };

  /* ---------- сложность и очки ---------- */
  const F = f => 1.6 * (1 + 0.05 * (f - 1) + 0.0004 * (f - 1) * (f - 1)); // сила этажа против героя без очков
  const NEED = f => Math.max(0, Math.round(100 * (Math.pow(F(f), 2 / 3) - 1))); // столько очков (поровну в атаку/ОЗ/защиту) делают этаж «как обычный бой»
  const START = () => Math.ceil(NEED(1) * 1.15);                            // карта: +15% к нужному на 1-й этаж
  // 11.12 (Дима): за каждый этаж очки даются В ЛЮБОМ СЛУЧАЕ — ровно столько, сколько растёт «нужно»; так запас очков держится одинаковым
  // по всей башне (≈ +15% от карты), а не «тяжело в начале — легко в конце». Бонусные очки — в 1 капсуле из 6 (повезло — чуть легче).
  const DELTA = f => Math.max(1, NEED(f + 1) - NEED(f));
  const PTS_FLOOR = f => Math.max(2, Math.round(DELTA(f) * (ftype(f) === 'boss' ? 1.4 : 1.0)));
  const PTS_BONUS = f => Math.max(3, Math.round(DELTA(f) * 1.5) + 1);
  const ST = { atk: ['Атака', '+3% атаки', '#ff6a3a'], hp: ['Здоровье', '+3% ОЗ', '#3ddc84'], def: ['Защита', '−3% урона по тебе (в башне)', '#2de2e6'], crit: ['Крит', '+0,5% шанса и +1% силы крита', '#ffd36a'] };
  const used = t => t.alloc.atk + t.alloc.hp + t.alloc.def + t.alloc.crit;
  const free = t => t.pts - used(t);
  // бафф действует только внутри башни
  { const _rc = recalc; recalc = function () { const r = _rc.apply(this, arguments); try { const t = card(); if (TW.on && t) { const a = t.alloc;
        P.atk = Math.round(P.atk * (1 + 0.03 * a.atk)); const k = P.hp / Math.max(1, P.maxHp); P.maxHp = Math.round(P.maxHp * (1 + 0.03 * a.hp)); P.hp = Math.min(P.maxHp, Math.round(P.maxHp * k)); P.crit = (P.crit || 0) + 0.5 * a.crit; P.critDmg = (P.critDmg || 0) + a.crit; } } catch (e) {} return r; }; }

  /* ---------- арена ---------- */
  const AR = (() => { const W = 26; for (const [x0, y0] of [[124, 604], [100, 604], [124, 640], [40, 640], [8, 600]]) { let ok = true;
      for (let y = y0 - 2; y < y0 + W + 2 && ok; y++) for (let x = x0 - 2; x < x0 + W + 2; x++) if (grid[idx(x, y)] !== 0) { ok = false; break; }
      if (ok) return { x0, y0, W }; } return { x0: 124, y0: 604, W }; })();
  Z.ia_tower = ZONES.length; ZONES.push({ id: 'ia_tower', name: 'Часовая башня', ground: '#07070d', neon: '#6b5cff' });
  for (let y = AR.y0; y < AR.y0 + AR.W; y++) for (let x = AR.x0; x < AR.x0 + AR.W; x++) { grid[idx(x, y)] = 1; zoneOf[idx(x, y)] = Z.ia_tower; }
  const CEN = [AR.x0 + AR.W / 2, AR.y0 + AR.W / 2], CORN = [[AR.x0 + 2.5, AR.y0 + 2.5], [AR.x0 + AR.W - 2.5, AR.y0 + 2.5], [AR.x0 + 2.5, AR.y0 + AR.W - 2.5], [AR.x0 + AR.W - 2.5, AR.y0 + AR.W - 2.5]];
  const rpt = (r) => { for (let k = 0; k < 20; k++) { const a = Math.random() * Math.PI * 2, d = rnd(r * 0.4, r), x = CEN[0] + Math.cos(a) * d, y = CEN[1] + Math.sin(a) * d; if (canStand(x, y, 0.4)) return [x, y]; } return CEN.slice(); };

  /* ---------- 12 Часов: враги, элита, босс ---------- */
  const SETS = [['thug', 'smug', 'loader'], ['guard', 'courier', 'cmage'], ['triad', 'knife', 'wisp'], ['warden', 'wildyk', 'spore'], ['cyworker', 'tdrone', 'imag'], ['storm', 'sniper', 'sdrone'], ['legion', 'chound', 'cwatch'],
    ['eel', 'moth', 'centi'], ['tbug', 'techo', 'tshard'], ['knife', 'imag', 'sniper'], ['chound', 'storm', 'wisp'], ['legion', 'cwatch', 'pshard']].map(s => s.filter(t => MOBS[t]));
  const HOURS = ['Час ржавых шестерён', 'Час полуночного курьера', 'Час фонарей', 'Час мёртвого сада', 'Час последнего поезда', 'Час рассвета', 'Час легиона', 'Час прилива', 'Час сломанных часов', 'Час теней', 'Час колокола', 'Час Хозяина'];
  const BOSS = [['Часовщик Ржавых шестерён', '#ff9a3a'], ['Курьер Полуночи', '#2de2e6'], ['Фонарщица Хуа Мин', '#ff3ea5'], ['Садовник Безвременья', '#3ddc84'], ['Машинист Последнего поезда', '#8a5cff'], ['Директор Рассвета', '#ffd54a'],
    ['Легат Будущего', '#ff2340'], ['Повелитель Прилива', '#7fd8ff'], ['Песочная Лиса', '#ffcf5a'], ['Зеркальный охотник', '#c8f0ff'], ['Колокол Эпох', '#b07cff'], ['Хозяин Часов', '#ffffff']];
  BOSS.forEach(([n, c], i) => { MOBS['twb' + i] = { name: n, hp: 1, dmg: 1, spd: 2.0, range: 2.0, aggro: 14, aint: 1.5, exp: 0, r: 0.9, look: 'mafia', col: c, boss: true }; });
  MOBS.twelite = { name: 'Страж этажа', hp: 1, dmg: 1, spd: 1.8, range: 2.0, aggro: 14, aint: 1.5, exp: 0, r: 0.85, look: 'mech', col: '#b07cff', elite: true, shielded: true };
  MOBS.twpyl = { name: 'Пилон часов', hp: 1, dmg: 1, spd: 0, range: 7, aggro: 8, aint: 3.2, exp: 0, r: 0.5, look: 'turret', col: '#6b5cff' };
  const TYPES = { 1: 'wave', 2: 'hunt', 3: 'surv', 4: 'pyl', 5: 'wave', 6: 'elite', 7: 'surv', 8: 'pyl', 0: 'boss' };
  const TNAME = { wave: 'Волны', hunt: 'Охота', surv: 'Выживание', pyl: 'Пилоны по порядку', elite: 'Страж со щитом', boss: 'Босс Часа' };
  const TIME = { wave: 120, hunt: 90, surv: 30, pyl: 100, elite: 120, boss: 180 };
  const ftype = f => TYPES[f % 9];
  const hourOf = f => Math.floor((f - 1) / 9);

  /* ---------- состояние ---------- */
  const TW = { bAtk: 100, bHp: 1000, bDef: 0, dmgAcc: 0, actT: 0, on: false, f: 0, st: 'wait', t0: 0, haz: [], need: 1, wave: 0, target: null, bossCalls: [], pyl: [] };
  window.TWS = TW;
  const K = () => F(TW.f) * (1 - 0.025 * hourOf(TW.f)); // механики усложняются по Часам — цифры за это чуть ниже, темп ровный
  // сила врагов — от собственной силы героя без очков башни (у всех одинаково тяжело): обычный враг ≈ 4 удара, бьёт ≈ 1,5% ОЗ
  // «удар» героя = 0,6 с его реального урона в башне (замеряется по этажам, без бонуса очков) — так у вкачанного с критами, умениями и духами враги не тают
  const unit = () => { const t = card(), d = t && t.dps ? t.dps : TW.bAtk * 1.67; return Math.max(TW.bAtk * 0.5, d * 0.6); };
  // плоская защита героя (−0,4×защита с удара) почти не обнуляет урон: к удару добавлено 0,32×защита
  function mk(type, x, y, hpK, dmgK, mod) { const m = irSpawn(type, x, y, P.lvl, mod); m.maxHp = m.hp = Math.round(4 * unit() * K() * (hpK || 1)); m.dmg = (0.012 * TW.bHp * K() + 0.32 * TW.bDef) * (dmgK || 1); m.exp = 0; m.d = Object.assign({}, m.d, { exp: 0 }); return m; }
  const set = () => SETS[hourOf(TW.f) % SETS.length];
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function startFloor() { const f = TW.f, ty = ftype(f); S.mobs = S.mobs.filter(m => !m.ir); TW.st = 'wait'; TW.jT = 8; TW.shT = 15; TW.ewT = 7; TW.brT = 9; TW.dmgAcc = 0; TW.actT = 0; TW.haz = []; TW.target = null; TW.bossCalls = []; TW.pyl = []; TW.wave = 0;
    const c = CORN[f % 4]; P.x = c[0]; P.y = c[1]; P.path = null; P.target = null; cam.x = P.x; cam.y = P.y; for (const bp of P.botPos || []) { bp.x = P.x; bp.y = P.y; }
    P.hp = P.maxHp; IR.t = 300; IR.next = CEN; IR.title = `塔 Часовая башня · этаж ${f}/${FLOORS}`; renderQuest();
    toast(`Этаж ${f}: ${TNAME[ty]}${ty === 'boss' ? ' — ' + BOSS[hourOf(f)][0] : ''}. Встань в светящийся круг в центре`, 3.5); }
  function activate() { const f = TW.f, ty = ftype(f), S3 = set(); TW.st = 'run'; TW.t0 = S.time; IR.next = null; IR.t = TIME[ty]; TW.ty = ty;
    if (ty === 'wave') nextWave();
    else if (ty === 'hunt') { for (let i = 0; i < 9; i++) { const p = rpt(10); mk(pick(S3), p[0], p[1]); } const p = rpt(10); TW.target = mk(pick(S3), p[0], p[1], 3, 1.2, m => { m.twMark = 1; }); }
    else if (ty === 'surv') { for (let i = 0; i < 3; i++) { const p = rpt(10); mk(pick(S3), p[0], p[1]); } TW.hzT = 0; }
    else if (ty === 'pyl') { const ord = [1, 2, 3, 4].sort(() => Math.random() - 0.5); TW.need = 1;
      [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(([dx, dy], i) => { const m = mk('twpyl', CEN[0] + dx, CEN[1] + dy, 1.6, 0.6); m.twN = ord[i]; m.twPyl = 1; TW.pyl.push(m); });
      for (let i = 0; i < 4; i++) { const p = rpt(10); mk(pick(S3), p[0], p[1]); } }
    else if (ty === 'elite') { mk('twelite', CEN[0], CEN[1] - 3, 3.5, 1.2); TW.addT = 12; }
    else if (ty === 'boss') { const h = hourOf(f), b = mk('twb' + h, CEN[0], CEN[1] - 4, 14, 1.4, m => { m.name = BOSS[h][0]; m.twBoss = 1; }); TW.target = b; TW.hzT = 4; }
    toast(`Этаж ${f}: ${goalTxt()}`, 2.5); renderQuest(); }
  function nextWave() { TW.wave++; const h = hourOf(TW.f), n = 5 + Math.min(3, h); for (let i = 0; i < n; i++) { const p = rpt(11); mk(pick(set()), p[0], p[1]); }
    if (h >= 4) { const p = rpt(9); mk(pick(set()), p[0], p[1], 3, 1.3, m => { m.twChamp = 1; m.name = 'Чемпион ' + (MOBS[m.type] ? MOBS[m.type].name : ''); }); } toast(`Волна ${TW.wave}/3`, 1.5); }
  function goalTxt() { const ty = ftype(TW.f), alive = S.mobs.filter(m => m.ir && !m.dead).length;
    if (TW.st === 'wait') return 'Встань в светящийся круг в центре';
    if (ty === 'wave') return `Волна ${TW.wave}/3 · врагов: ${alive}`;
    if (ty === 'hunt') return 'Найди и убей искажённого врага (фиолетовая метка)';
    if (ty === 'surv') return `Продержись: ${Math.max(0, Math.ceil(IR.t))} с · уходи из красных кругов`;
    if (ty === 'pyl') return `Ломай пилоны по номерам: следующий — ${TW.need}/4`;
    if (ty === 'elite') return 'Победи Стража (щит гасит урон — бей, когда щит спадёт)';
    if (ty === 'boss') { const b = TW.target; return b && !b.dead ? `${b.name}: ${Math.round(b.hp / b.maxHp * 100)}%${TW.pyl.some(m => !m.dead) ? ' · ЩИТ от пилонов' : ''}` : 'Босс повержен'; }
    return ''; }
  function hazard(x, y, r, dmgK) { TW.haz.push({ x, y, r, t: 0, k: dmgK || 1 }); }
  function floorWin() { if (TW.st !== 'run') return; TW.st = 'done'; IR.t = 99999; const t = card(), dur = Math.max(1, S.time - TW.t0);
    if (TW.actT > 3 && TW.dmgAcc > 0) { const d = TW.dmgAcc / TW.actT / (1 + 0.03 * t.alloc.atk); t.dps = t.dps ? t.dps * 0.6 + d * 0.4 : d; }
    S.mobs.filter(m => m.ir && !m.dead).forEach(m => { m.dead = true; }); TW.haz = [];
    const gp = PTS_FLOOR(TW.f); t.pts += gp; TW.lastGp = gp; toast(`塔 Этаж ${TW.f} пройден: +${gp} очков башни`, 2.5);
    try { if (window.SKUP && TW.f > t.floor) SKUP.tower(TW.f); } catch (e) {} /* Свитки, Талисманы, Знаки — только за первое прохождение этажа */
    t.floor = Math.max(t.floor, TW.f); t.time = (t.time || 0) + dur; t.ft = t.ft || {}; t.ft[TW.f] = Math.round(dur);
    try { SFX.play(TW.f % 9 ? 'level' : 'win'); } catch (e) {}
    if ((TW.f === 55 || TW.f === FLOORS) && !t['sig' + TW.f]) { t['sig' + TW.f] = 1; try { rareCast(TW.f === FLOORS ? 'покорение всех 108 этажей' : 'покорение 55-го этажа', 'Часовая башня'); } catch (e) {} }
    if (TW.f === FLOORS) { t.done = 1; t.best = Math.round(t.time); if (!P.twBest || t.best < P.twBest) P.twBest = t.best; }
    try { saveGame(true); } catch (e) {} setTimeout(() => capsules(), 700); }

  /* ---------- капсулы ---------- */
  function rollCaps(f) { const boss = ftype(f) === 'boss', lv = P.lvl, nd = () => Math.max(1, Math.round(expNeed(lv) * (boss ? 0.06 : 0.025))), L = [];
    L.push({ k: 'pts', n: PTS_BONUS(f), t: '塔 Бонус-очки' });
    const pool = [() => ({ k: 'exp', n: nd(), t: '✦ Опыт' }), () => ({ k: 'cr', n: Math.round((3000 + lv * 120) * (boss ? 2.5 : 1)), t: '💰 Кредиты' }),
      () => ({ k: 't3', n: boss ? 6 : 2, t: 'Звёздная хроносталь' }), () => ({ k: 't4', n: boss ? 2 : 1, t: 'Хроносталь Разлома' }), () => ({ k: 'seal', n: boss ? 3 : 1, t: 'Печать кузнеца' }),
      () => ({ k: 'cata', n: 1, t: 'Катализатор горна' }), () => ({ k: 'ess', n: boss ? 120 : 40, t: '芯 Ци-эссенция' }),
      () => ({ k: 'chip', n: Math.min(2, Math.floor(Math.random() * (1 + f / 40 + (boss ? 1 : 0)))), t: '芯 Имплант' })];
    while (L.length < 6) { const it = pick(pool)(); if (L.some(x => x.k === it.k)) continue; L.push(it); }
    if (Math.random() < (boss ? 0.6 : 0.03) && (P.neuro || 0) < 6) L[2 + Math.floor(Math.random() * 4)] = { k: 'neuro', n: 1, t: '脑 Нейрогель' };
    return L.sort(() => Math.random() - 0.5); }
  const TIERN = ['Обычный', 'Высший', 'Истинный'];
  const capTxt = c => c.k === 'chip' ? `${c.t} (${TIERN[c.n]})` : c.k === 'pts' ? `${c.t} +${c.n}` : `${c.t} ×${c.n.toLocaleString('ru-RU')}`;
  function give(c) { const t = card();
    if (c.k === 'pts') t.pts += c.n; else if (c.k === 'exp') addExp(c.n); else if (c.k === 'cr') addCoins(c.n);
    else if (c.k === 't3' || c.k === 't4') P.steel[c.k] = (P.steel[c.k] || 0) + c.n; else if (c.k === 'seal') P.seal = (P.seal || 0) + c.n; else if (c.k === 'cata') P.cata = (P.cata || 0) + c.n;
    else if (c.k === 'ess') P.ess = (P.ess || 0) + c.n; else if (c.k === 'chip') { const ks = Object.keys(OF_SCH); newChip(pick(ks), c.n); if (c.n === 2) try { rareCast('Истинный имплант', 'Часовая башня'); } catch (e) {} }
    else if (c.k === 'neuro') { P.neuro = (P.neuro || 0) + 1; recalc(); } }
  function modal(html) { let m = $('twModal'); if (!m) { m = document.createElement('div'); m.id = 'twModal'; document.body.appendChild(m); } m.innerHTML = `<div class="tw-box">${html}</div>`; m.classList.remove('hidden'); return m; }
  const closeModal = () => { const m = $('twModal'); if (m) m.classList.add('hidden'); };
  // капсулы закрыты: что внутри — узнаёшь, только открыв. После выбора показываем, что было в остальных
  function capsules() { if (!TW.on) return; const f = TW.f, boss = ftype(f) === 'boss', L = rollCaps(f); let left = boss ? 2 : 1, shown = false;
    const ico = c => (c.k === 'pts' ? '塔' : c.k === 'neuro' ? '脑' : c.k === 'chip' || c.k === 'ess' ? '芯' : '宝');
    const draw = () => { const m = modal(`<div class="tw-h">Этаж ${f} пройден · ${left ? (boss ? `босс: открой ${left === 2 ? '2 капсулы' : 'ещё 1 капсулу'}` : 'открой 1 капсулу') : 'что было в капсулах'}</div>
      <div class="tw-caps">${L.map((c, i) => c.taken ? `<button class="tw-cap got k-${c.k}" disabled><i>${ico(c)}</i><span>${capTxt(c)}</span></button>`
        : shown ? `<button class="tw-cap miss k-${c.k}" disabled><i>${ico(c)}</i><span>${capTxt(c)}</span></button>`
        : `<button class="tw-cap shut" data-c="${i}"><i>?</i><span>Капсула ${i + 1}</span></button>`).join('')}</div>
      <div class="tw-sub">${shown ? 'Зелёные — твои. Остальное было в закрытых.' : `За этаж уже начислено +${TW.lastGp || 0} очков. В капсулах: бонус-очки (в 1 из 6), опыт, кредиты, материалы, импланты, Ци, иногда Нейрогель.`} Очки на карте: ${card().pts}.</div>`);
      m.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const c = L[+b.dataset.c]; if (c.taken || !left || shown) return; c.taken = 1; left--; give(c); toast('Капсула: ' + capTxt(c), 2.2); try { SFX.play(c.k === 'pts' || c.k === 'neuro' ? 'level' : 'loot'); } catch (e) {}
        if (!left) { shown = true; draw(); setTimeout(after, 1800); } else draw(); }); };
    draw(); }
  function after() { const f = TW.f, t = card();
    if (f >= FLOORS) { modal(`<div class="tw-h">👑 Все ${FLOORS} этажей пройдены!</div><div class="tw-sub">Время этажей: ${fmtT(t.time)}. Результат — в Рейтингах («Часовая башня»).</div><div class="tw-btns"><button class="btnN gold" id="twExit">Выйти из башни</button></div>`); $('twExit').onclick = () => { closeModal(); leave(); }; return; }
    modal(`<div class="tw-h">Этаж ${f} пройден</div><div class="tw-sub">Дальше — этаж ${f + 1}: ${TNAME[ftype(f + 1)]}${ftype(f + 1) === 'boss' ? ' · ' + BOSS[hourOf(f + 1)][0] : ''}. Свободных очков: ${free(t)}.</div>
      <div class="tw-btns"><button class="btnN" id="twAl">Распределить очки</button><button class="btnN gold" id="twNx">Следующий этаж ▶</button><button class="btnN" id="twEx">Выйти из башни</button></div>`);
    $('twNx').onclick = () => { closeModal(); TW.f = f + 1; startFloor(); }; $('twEx').onclick = () => { closeModal(); leave(); }; $('twAl').onclick = () => alloc(() => after()); }
  const fmtT = s => { s = Math.round(s || 0); const h = s / 3600 | 0, m = (s % 3600) / 60 | 0, x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

  /* ---------- распределение очков ---------- */
  function alloc(done) { const t = card(); const draw = () => { const m = modal(`<div class="tw-h">塔 Очки башни: свободно <b>${free(t)}</b> из ${t.pts}</div>
      <div class="tw-sub">Нужно примерно ${NEED(Math.max(1, (TW.on ? TW.f : t.floor + 1)))} очков на этаж ${TW.on ? TW.f : t.floor + 1}. 1 очко: атака +3%, ОЗ +3%, защита −3% урона, крит +0,5% шанса и +1% силы. Надёжнее всего — поровну в атаку, ОЗ и защиту.</div>
      ${Object.entries(ST).map(([k, [n, d, c]]) => `<div class="tw-row"><b style="color:${c}">${n}</b><small>${d}</small><button data-m="${k}">−</button><em>${t.alloc[k]}</em><button data-p="${k}">+1</button><button data-p10="${k}">+10</button></div>`).join('')}
      <div class="tw-btns"><button class="btnN" id="twEven">Поровну</button><button class="btnN" id="twRs">Сбросить</button><button class="btnN gold" id="twGo">Готово</button></div>`);
      m.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const k = b.dataset.m; if (t.alloc[k] > 0) { t.alloc[k]--; draw(); } });
      m.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { if (free(t) > 0) { t.alloc[b.dataset.p]++; draw(); } });
      m.querySelectorAll('[data-p10]').forEach(b => b.onclick = () => { t.alloc[b.dataset.p10] += Math.min(10, free(t)); draw(); });
      $('twRs').onclick = () => { t.alloc = { atk: 0, hp: 0, def: 0, crit: 0 }; draw(); };
      $('twEven').onclick = () => { let n = free(t); const ks = ['atk', 'hp', 'def']; let i = 0; while (n-- > 0) t.alloc[ks[i++ % 3]]++; draw(); };
      $('twGo').onclick = () => { closeModal(); recalc(); P.hp = P.maxHp; if (done) done(); }; };
    draw(); }

  /* ---------- вход и выход ---------- */
  let backPos = null;
  function enter() { const t = card(); if (!twOpen()) return toast(`Башня откроется с ${TW_LV} ур. (задание «Старец Шидай»)`, 3); if (!t) return toast('Сначала возьми у Старца карту этой недели', 2.5);
    if (t.floor >= FLOORS) return toast('На этой неделе башня пройдена. Новая карта — в среду с 00:00', 3);
    if (IR) return toast('Сначала закончи текущий бой', 2);
    alloc(() => { backPos = [P.x, P.y]; TW.on = false; recalc(); TW.bAtk = Math.max(1, P.atk); TW.bHp = Math.max(1, P.maxHp); TW.bDef = Math.max(0, P.def || 0); TW.on = true; TW.f = t.floor + 1; recalc(); P.hp = P.maxHp;
      irStart({ kind: 'tower', title: `塔 Часовая башня · этаж ${TW.f}/${FLOORS}`, col: '#8a7bff', icon: '塔', t: 300, spawn: CORN[0], back: backPos, hello: 'Часовая башня', goal: () => goalTxt(), hud: () => goalTxt(),
        tick: tick, onKill: onKill, drawX: drawX, onEnd: onEnd });
      startFloor(); }); }
  function leave() { if (IR && IR.kind === 'tower') irEnd('leave'); }
  function onEnd(f, res) { const t = card(), fl = TW.f; TW.on = false; TW.haz = []; closeModal(); if (t) t.alloc = { atk: 0, hp: 0, def: 0, crit: 0 }; recalc(); try { saveGame(true); } catch (e) {}
    const s = [`Пройдено этажей за неделю: ${t ? t.floor : 0}/${FLOORS}`, `Очки вернулись на карту: ${t ? t.pts : 0}`];
    if (res === 'dead') s.unshift(`Повержен на ${fl} этаже — попробуй снова: войди к Старцу и распредели очки иначе`); if (res === 'time') s.unshift(`Время на ${fl} этаже вышло`);
    return s; }

  /* ---------- бой: тик, убийства, отрисовка ---------- */
  function onKill(f, m) { if (!TW.on || TW.st !== 'run') return; const ty = TW.ty, alive = S.mobs.filter(x => x.ir && !x.dead);
    if (ty === 'wave' && !alive.length) { if (TW.wave >= 3) floorWin(); else nextWave(); }
    else if (ty === 'hunt') { if (m === TW.target) floorWin(); }
    else if (ty === 'pyl' && m.twPyl) { TW.need++; if (TW.need > 4) floorWin(); }
    else if (ty === 'elite' && m.type === 'twelite') floorWin();
    else if (ty === 'boss' && m === TW.target) floorWin();
    renderQuest(); }
  // пилоны: бить можно только «следующий»; в бою с боссом — щит ×0,25, пока жив хоть один его пилон
  { const _dd = dealDamage; dealDamage = function (m, mult, opts) {
      if (m && m.twPyl && TW.on && TW.ty === 'pyl' && m.twN !== TW.need) { if (!m.twLk || S.time > m.twLk) { m.twLk = S.time + 1; floatText(m.x, m.y - 1, `сначала №${TW.need}`, '#ff5470'); } return; }
      if (m && m.twBoss && TW.pyl.some(p => !p.dead)) mult = (mult == null ? 1 : mult) * 0.25;
      const h0 = m ? m.hp : 0, r = _dd.call(this, m, mult, opts); if (m && m.ir && TW.on && TW.st === 'run' && !m.twPyl && !m.twGuard) TW.dmgAcc += Math.max(0, h0 - Math.max(0, m.hp)); return r; }; }
  { const _hp = hurtPlayer; hurtPlayer = function (dmg, src) { if (TW.on && TW.st !== 'run') return; if (TW.on) { const t = card(); if (t) dmg = dmg / (1 + 0.03 * t.alloc.def); } return _hp.call(this, dmg, src); }; } // между этажами урона нет
  function tick(f, dt) { if (!TW.on) return; const t = card(); if (!t) return;
    if (TW.st === 'wait') { if (dist(P.x, P.y, CEN[0], CEN[1]) < 2.6) activate(); return; }
    if (TW.st !== 'run') return;
    if (S.mobs.some(m => m.ir && !m.dead && !m.twPyl)) TW.actT += dt;
    const h = hourOf(TW.f);
    // автобой бьёт нужную цель: искажённого, пилон по номеру, пилоны щита босса
    if (S.auto && !P.dead) { let want = null; if (TW.ty === 'hunt') want = TW.target; else if (TW.ty === 'pyl') want = TW.pyl.find(m => !m.dead && m.twN === TW.need); else if (TW.ty === 'boss') want = TW.pyl.find(m => !m.dead) || null;
      if (want && !want.dead && P.target !== want) { P.target = want; P.attackIntent = true; } }
    // красные круги
    for (const h of TW.haz) { h.t += dt; if (h.t >= 1.0 && !h.boom) { h.boom = 1; if (dist(P.x, P.y, h.x, h.y) < h.r) hurtPlayer(Math.round(TW.bHp * 0.035 * K() * h.k + 0.32 * TW.bDef)); S.fx.push({ type: 'ring', x: h.x, y: h.y, r: 0, max: h.r, col: '#ff2340', life: 0.35, t: 0 }); } }
    TW.haz = TW.haz.filter(h => h.t < 1.3);
    if (TW.ty === 'surv') { TW.hzT -= dt; if (TW.hzT <= 0) { TW.hzT = Math.max(0.8, 1.5 - h * 0.06); if (h >= 8 && Math.random() < 0.3) { const p = rpt(10); hazard(p[0], p[1], 2.4); } if (Math.random() < 0.65) hazard(P.x + rnd(-0.8, 0.8), P.y + rnd(-0.8, 0.8), 1.7); else { const p = rpt(10); hazard(p[0], p[1], 2.4); } }
      if (IR.t <= 0.3) { floorWin(); return; } }
    if (TW.ty === 'hunt' && h >= 6 && TW.target && !TW.target.dead) { TW.jT = (TW.jT || 8) - dt; if (TW.jT <= 0) { TW.jT = 8; const p = rpt(11); floatText(TW.target.x, TW.target.y - 1, 'исчез!', '#b07cff'); TW.target.x = p[0]; TW.target.y = p[1]; } }
    if (TW.ty === 'pyl' && h >= 8) { TW.shT = (TW.shT || 15) - dt; if (TW.shT <= 0) { TW.shT = 15; const live = TW.pyl.filter(m => !m.dead), ns = live.map(m => m.twN).sort(() => Math.random() - 0.5); live.forEach((m, i) => m.twN = ns[i]); toast('Пилоны сменили номера!', 1.5); } }
    if (TW.ty === 'elite' && h >= 5) { const el = S.mobs.find(m => m.type === 'twelite' && !m.dead); TW.ewT = (TW.ewT || 7) - dt; if (el && TW.ewT <= 0) { TW.ewT = 7; for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2], [0, 0]]) hazard(el.x + dx, el.y + dy, 1.6); } }
    if (TW.ty === 'elite') { TW.addT -= dt; if (TW.addT <= 0) { TW.addT = 15; for (let i = 0; i < 3; i++) { const p = rpt(10); mk(pick(set()), p[0], p[1]); } } }
    if (TW.ty === 'boss') { const b = TW.target; if (!b || b.dead) return; const fr = b.hp / b.maxHp, h = hourOf(TW.f);
      for (const th of [0.7, 0.4]) if (fr < th && !TW.bossCalls.includes(th)) { TW.bossCalls.push(th); for (let i = 0; i < 3; i++) mk(pick(set()), b.x + rnd(-2, 2), b.y + rnd(-2, 2)); floatText(b.x, b.y - 1.2, 'ПОДМОГА!', '#ff6a3a', true); }
      if (h >= 3 && fr < 0.5 && !TW.bossCalls.includes('pyl')) { TW.bossCalls.push('pyl'); for (const [dx, dy] of [[-7, 0], [7, 0], [0, 7]]) { const m = mk('twpyl', CEN[0] + dx, CEN[1] + dy, 1.2, 0.5); m.twGuard = 1; TW.pyl.push(m); } floatText(b.x, b.y - 1.2, 'ЩИТ ЧАСОВ!', '#8a7bff', true); }
      if (h >= 6) { TW.brT = (TW.brT || 9) - dt; if (TW.brT <= 0) { TW.brT = 9; for (let a = 0; a < 6; a++) hazard(b.x + Math.cos(a * 1.047) * 2.4, b.y + Math.sin(a * 1.047) * 2.4, 1.5); } }
      if (h >= 9 && fr < 0.25 && !TW.bossCalls.includes('rage')) { TW.bossCalls.push('rage'); b.dmg *= 1.35; floatText(b.x, b.y - 1.2, 'ЯРОСТЬ!', '#ff2340', true); }
      TW.hzT -= dt; if (TW.hzT <= 0) { TW.hzT = Math.max(3, 6 - h * 0.25) * (TW.bossCalls.includes('rage') ? 0.6 : 1); for (let i = 0; i < 3; i++) hazard(P.x + rnd(-2.5, 2.5), P.y + rnd(-2.5, 2.5), 1.9, 1); } }
    if (S.time - (TW.rq || 0) > 0.5) { TW.rq = S.time; renderQuest(); } }
  function drawX() { if (!TW.on) return; const tm = S.time; const te = $('irTimer'); if (te) te.style.display = TW.st === 'done' ? 'none' : '';
    if (TW.st === 'wait') { const a = 0.45 + 0.25 * Math.sin(tm * 4); ctx.globalAlpha = a; circleG(CEN[0], CEN[1], 2.6, 'rgba(138,123,255,0.22)', '#8a7bff', 2.5); ctx.globalAlpha = 1;
      const p = proj(CEN[0], CEN[1], 1.2); ctx.font = "800 13px 'Exo 2', sans-serif"; ctx.textAlign = 'center'; ctx.fillStyle = '#c8bfff'; ctx.fillText('塔 Встань в круг', p[0], p[1]); }
    for (const h of TW.haz) { const k = Math.min(1, h.t / 1.0); ctx.globalAlpha = 0.25 + 0.5 * k; circleG(h.x, h.y, h.r * (0.4 + 0.6 * k), 'rgba(255,35,64,0.25)', '#ff2340', 2); ctx.globalAlpha = 1; }
    ctx.font = "800 16px 'Russo One', sans-serif"; ctx.textAlign = 'center';
    for (const m of S.mobs) { if (!m.ir || m.dead) continue; if (m.twPyl && TW.ty === 'pyl') { const p = proj(m.x, m.y, 1.8); ctx.fillStyle = m.twN === TW.need ? '#3ddc84' : '#9aa0b8'; ctx.fillText('№' + m.twN, p[0], p[1]); }
      if (m.twMark) { const p = proj(m.x, m.y, 1.9 + 0.1 * Math.sin(tm * 6)); ctx.fillStyle = '#b07cff'; ctx.fillText('◆', p[0], p[1]); } } }

  /* ---------- Старец Шидай и вход (Хроно-ядро) ---------- */
  const st = (C.DREG && C.DREG.core && C.DREG.core.station) ? C.DREG.core.station() : POS.cStation;
  const GATE = snapStand([st[0] - 6, st[1] - 3]), ELDER = snapStand([GATE[0] + 1.6, GATE[1] + 1.2]);
  const ELDER_N = 'Старец Шидай';
  function openElder() { const t = card(), lvOk = P.lvl >= TW_LV;
    if (!lvOk) return say(ELDER_N, `Ты ещё молод для Башни. Приходи, когда тебе будет ${TW_LV}.`);
    if (!implOk()) { P.implOpen = 1; if (!(P.chips || []).length) for (let i = 0; i < 3; i++) randChip(0); P.ess = (P.ess || 0) + 100; recalc();
      S.dlgQueue.push([ELDER_N, 'Время в этом городе сломано, охотник. Но ты научился держаться за него.'], [ELDER_N, 'Вот чипы и Ци-эссенция. Импланты вживляются в шесть зон тела — без них в Башне делать нечего.'],
        [ELDER_N, 'За моей спиной — Часовая башня. Сто восемь этажей. Каждую среду я выдаю новую карту силы. Возьми её, когда будешь готов.']);
      try { pumpDialog(); } catch (e) {} toast('Открыты Импланты и Часовая башня', 4); log('Открыты Импланты и Часовая башня'); renderQuest(); try { saveGame(true); } catch (e) {} return; }
    const res = Math.max(0, nextReset() - Date.now()), d = res / 864e5 | 0, h = (res % 864e5) / 36e5 | 0;
    let x = `<p class="hk-note">Часовая башня — ${FLOORS} этажей, каждые 9 — новый «Час» и его босс. Карта даёт очки силы, которые действуют только внутри. Выйдешь — очки вернутся на карту. Новая неделя — в среду в 00:00 (через ${d} д ${h} ч).</p>`;
    if (!t) x += `<button class="btnN gold" id="twCard">Взять карту недели (${START()} очков)</button>`;
    else x += `<div class="ci-card">Карта недели: очков <b>${t.pts}</b> · пройдено этажей <b>${t.floor}/${FLOORS}</b> · время ${fmtT(t.time)}${t.done ? ' · 👑 башня пройдена' : ''}</div>
      ${t.floor < FLOORS ? `<button class="btnN gold" id="twIn">Войти: этаж ${t.floor + 1} (${TNAME[ftype(t.floor + 1)]})</button>` : ''}`;
    x += `<p class="hk-note">${HOURS.map((n, i) => `${i + 1}. ${n}`).join(' · ')}</p>`;
    if (P.twBest) x += `<p class="hk-note">Лучшее время всех 108 этажей: ${fmtT(P.twBest)}.</p>`;
    x += `<button class="btnN" id="twRk">榜 Рейтинг башни</button>`;
    openPanel('塔 ' + ELDER_N, x);
    const c = $('twCard'); if (c) c.onclick = () => { P.tw = { wk: WEEK(), pts: START(), alloc: { atk: 0, hp: 0, def: 0, crit: 0 }, floor: 0, time: 0 }; toast(`Карта недели: ${START()} очков`, 3); try { saveGame(true); } catch (e) {} openElder(); };
    const i = $('twIn'); if (i) i.onclick = () => { closePanel(); enter(); };
    const r = $('twRk'); if (r) r.onclick = () => { try { rkTab = 'srv'; rkCat = 'tw'; renderRanks(); } catch (e) {} }; }
  NPCS.push({ n: ELDER_N, r: 'Часовая башня · импланты', dist: 'core', p: ELDER, c: '#c8bfff', look: 'old', bub: null, bt: -10, k: 0, from: () => !!P.storyDone || P.lvl >= TW_LV,
    l: () => [P.lvl < TW_LV ? 'Башня ждёт сильных. Возвращайся позже.' : 'Подойди — поговорим о Башне.'], act: openElder });
  // врата башни: светящийся обелиск
  { const _da = drawAim; drawAim = function () { _da.apply(this, arguments); try { if (!S.started || TW.on || dist(P.x, P.y, GATE[0], GATE[1]) > 24) return; const tm = S.time, b = proj(GATE[0], GATE[1], 0), top = proj(GATE[0], GATE[1], 3.4 + 0.1 * Math.sin(tm * 2));
      ctx.save(); ctx.strokeStyle = '#8a7bff'; ctx.shadowColor = '#8a7bff'; ctx.shadowBlur = 16; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b[0] - 10, b[1]); ctx.lineTo(top[0], top[1]); ctx.lineTo(b[0] + 10, b[1]); ctx.stroke();
      ctx.font = "800 14px 'Russo One', sans-serif"; ctx.textAlign = 'center'; ctx.fillStyle = '#c8bfff'; ctx.fillText('塔 Часовая башня', top[0], top[1] - 8); ctx.restore(); } catch (e) {} }; }

  /* ---------- строка в заданиях ---------- */
  function goElder() { closePanel(); if (here() !== 'core') { if (P.stations && P.stations.core && typeof stationTravel === 'function') stationTravel('core'); else return toast('Доберись до Хроно-ядра (карта мира → метро)', 3); }
    S.autoQuest = false; S.manualUntil = S.time + 2; try { moveTo(ELDER[0], ELDER[1] + 1.2); } catch (e) {} }
  const here = () => { try { return districtOf(P.y); } catch (e) { return ''; } };
  { const _rq = renderQuest; renderQuest = function () { _rq.apply(this, arguments); try { if (!S.started || IR || (typeof inDungeon === 'function' && inDungeon())) return; const l = $('qlist'); if (!l || P.lvl < TW_LV) return;
      const t = card(); let txt = null;
      if (!implOk()) txt = ['[Новое] Старец Шидай', 'Импланты и Часовая башня: поговори со Старцем в Хроно-ядре'];
      else if (!t) txt = ['[Башня] Новая неделя', 'Возьми у Старца Шидая карту башни'];
      else if (t.floor < FLOORS) txt = [`[Башня] Этаж ${t.floor + 1}/${FLOORS}`, `${TNAME[ftype(t.floor + 1)]} · очков на карте ${t.pts}`];
      if (!txt) return; const b = document.createElement('button'); b.className = 'qitem'; b.style.borderColor = '#8a7bff';
      b.innerHTML = `<span class="t" style="color:#c8bfff">${txt[0]}</span><br><span class="d">${txt[1]}</span>`; b.onclick = goElder; l.insertBefore(b, l.children[1] || null); } catch (e) {} }; }

  /* ---------- рейтинг «Часовая башня» ---------- */
  try {
    RK_CATS.srv.push(['tw', 'Часовая башня · неделя', '塔', '#8a7bff', 'tw']); RK_CATS.cross.push(['tw', 'Часовая башня · неделя', '塔', '#8a7bff', 'tw']);
    const _rp = rkPlayers; rkPlayers = function (cross) { const L = _rp.apply(this, arguments);
      L.forEach((r, i) => { if (r.me) { const t = card(); r.tw = t && t.done ? 1e7 - t.best : 0; return; } const h = ktHash(i * 53 + (cross ? 7 : 3)); r.tw = (h % 100) < 35 ? 1e7 - Math.round(3600 * (2.2 + i * 0.012 + (h % 50) / 25)) : 0; });
      return L; };
    const _rl = rkList; rkList = function (tab, cat, cls) { const L = _rl.apply(this, arguments); return cat === 'tw' ? L.filter(r => r.val > 0 || r.me) : L; };
    const _rf = rkFmt; rkFmt = function (cat, v) { return cat === 'tw' ? (v > 0 ? '⏱ ' + fmtT(1e7 - v) : 'не пройдена') : _rf.apply(this, arguments); };
  } catch (e) {}

  /* ---------- стили ---------- */
  const css = document.createElement('style'); css.textContent = `#twModal{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(4,4,10,.55)}#twModal.hidden{display:none}
  .tw-box{width:min(92vw,420px);background:#0d0b1c;border:1px solid #8a7bff;border-radius:14px;padding:14px;box-shadow:0 0 30px rgba(138,123,255,.35);color:#e6e3ff;font-family:'Exo 2',sans-serif}
  .tw-h{font:800 15px 'Russo One',sans-serif;color:#c8bfff;margin-bottom:8px;text-align:center}.tw-sub{font-size:12px;color:#9aa0b8;margin:8px 0;text-align:center}
  .tw-caps{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.tw-cap{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 4px;border-radius:12px;border:1px solid #3a3366;background:linear-gradient(#1a1533,#0f0c22);color:#e6e3ff;font-size:11px;min-height:78px}
  .tw-cap i{font-style:normal;font-size:20px;color:#ffd36a}.tw-cap.k-pts i{color:#8a7bff}.tw-cap.k-neuro{border-color:#ff3ea5}.tw-cap.got{border-color:#3ddc84;background:#12301f}.tw-cap.miss{opacity:.45}.tw-cap.shut{border-color:#8a7bff;background:radial-gradient(#2a2160,#0f0c22);cursor:pointer}.tw-cap.shut i{color:#c8bfff;font-size:26px}
  .tw-row{display:grid;grid-template-columns:1fr auto 30px 34px 34px 40px;align-items:center;gap:5px;margin:6px 0}.tw-row small{font-size:10px;color:#9aa0b8;grid-column:1/2}.tw-row b{grid-column:1/2}
  .tw-row button{background:#1a1533;border:1px solid #3a3366;color:#e6e3ff;border-radius:8px;padding:4px 0}.tw-row em{font-style:normal;text-align:center;font-weight:800}
  .tw-btns{display:flex;gap:8px;justify-content:center;margin-top:10px;flex-wrap:wrap}`; document.head.appendChild(css);

  Object.assign(window.CHRONO || (window.CHRONO = {}), { twEnter: enter, twLeave: leave, twElder: openElder, twCard: card, twNeed: NEED, twStart: START, twF: F, twWin: () => floorWin(), twAR: AR, twGate: GATE, twElderPos: ELDER, twRoll: rollCaps, twWeek: WEEK });
})();
