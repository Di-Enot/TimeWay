/* ============ СОЛО-ИВЕНТЫ (решение Димы 11.12.2026) ============
   Арена героя — ВТ и ВС 19:00 (сбор 5 мин). Группы по 4 (бывает по 3), у каждого одно возрождение, двое выживших проходят.
     Так до 32 человек (если пришло меньше 32 — до 8), дальше сетка на выбывание 1×1, перерыв между боями 60 с. С 50 ур.
   Королевская битва — ЧТ и ВС 20:00 (сбор 3 мин). Все равны по силе: свои характеристики события, шмот не считается.
     До 50 человек на карте (больше — открывается ещё карта). Буря сжимает поле. Ядра силы: +10% ко всему, максимум 25.
   Награды: опыт за место (доля уровня, HZ_XP / BR_XP), Знаки славы (誉, своя лавка), снаряжение, материалы синтеза, Нейрогель, титулы.
   Пока сервера нет, остальные участники — боты сервера; в живом бою — только твоя группа / твоя карта. */
(function () {
  const $$ = id => document.getElementById(id);
  const mskNow = () => new Date(Date.now() + 3 * 3600e3);
  const mskMin = () => { const m = mskNow(); return m.getUTCHours() * 60 + m.getUTCMinutes(); };
  const HZ_LV = 50, BR_LV = 50;
  const HZ_DAYS = [2, 0], HZ_H = 19, HZ_M = 0, HZ_GATHER = 300, HZ_FIGHT = 120, HZ_BREAK = 60, HZ_RESP = 3;
  const BR_DAYS = [4, 0], BR_H = 20, BR_M = 0, BR_GATHER = 180, BR_MAP = 50, BR_MAXU = 25;
  const BR_HP = 12000, BR_ATK = 1200, BR_DEF = 60; // общая база Королевской битвы

  // ---------------- карта: под районами (MH поднят до 1800 в build.py) ----------------
  const LOB = [24, 1642], RING = [62, 1642], RING_R = 8, LOB_R = 10;
  const BRX0 = 26, BRY0 = 1668, BRS = 120, BRC = [BRX0 + BRS / 2, BRY0 + BRS / 2];
  Z.hz_lobby = ZONES.length; ZONES.push({ id: 'hz_lobby', name: 'Зал ожидания', ground: '#0d0a18', neon: '#ffd36a' });
  Z.hz_ring = ZONES.length; ZONES.push({ id: 'hz_ring', name: 'Арена героя', ground: '#140a10', neon: '#ff5470' });
  Z.br_field = ZONES.length; ZONES.push({ id: 'br_field', name: 'Королевская битва', ground: '#0a1410', neon: '#5dff8f' });
  const disc = (cx, cy, r, z) => { for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r) { grid[idx(x, y)] = 1; zoneOf[idx(x, y)] = z; } };
  disc(LOB[0], LOB[1], LOB_R, Z.hz_lobby); disc(RING[0], RING[1], RING_R, Z.hz_ring);
  for (let y = BRY0; y < BRY0 + BRS; y++) for (let x = BRX0; x < BRX0 + BRS; x++) { grid[idx(x, y)] = 1; zoneOf[idx(x, y)] = Z.br_field; }
  const zid = () => { const z = zoneAt(P.x, P.y); return ZONES[z] && ZONES[z].id; };

  // ---------------- общее: участники-боты, сохранение, награды ----------------
  const SY = ['Лэй', 'Мэй', 'Кай', 'Юнь', 'Тао', 'Фэн', 'Цзин', 'Шэн', 'Лин', 'Бай', 'Сяо', 'Жуй', 'Хэй', 'Ло', 'Вэй', 'Лун', 'Нэо', 'Мира', 'Аки', 'Рэн'];
  const TG = ['', '_7', 'X', '228', '-гэ', ' Тень', '_ю7', ' Neon', '99', ' Ли', 'Fox', ' Ворон'];
  const h32 = n => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return (n ^ (n >>> 15)) >>> 0; };
  const daySeed = () => { const d = DAYKEY(); let s = 0; for (const ch of d) s = s * 31 + ch.charCodeAt(0) | 0; return s; };
  function roster(n, seed) { const L = [], used = new Set([P.name]); for (let i = 0; L.length < n; i++) { const h = h32(seed * 977 + i * 131);
      let nm = SY[h % SY.length] + (h % 3 ? ' ' + SY[(h >>> 5) % SY.length] : '') + TG[(h >>> 10) % TG.length]; if (used.has(nm)) nm += ' ' + (i % 90 + 10); used.add(nm);
      const r = 0.62 + ((h >>> 14) % 100) / 100 * 0.8; L.push({ id: 'b' + i, name: nm, pow: r }); } return L; }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function EVS() { return P.sev || (P.sev = { glory: 0, hz: { best: 0, hist: [] }, br: { best: 0, hist: [] } }); }
  Object.assign(TITLES, {
    hz1: { n: 'Герой Арены', st: { atk: 25, hp: 400 }, src: '1 место · Арена героя' },
    hz2: { n: 'Гроза Арены', st: { atk: 18, hp: 280 }, src: '2 место · Арена героя' },
    hz3: { n: 'Призёр Арены', st: { atk: 12, hp: 180 }, src: '3 место · Арена героя' },
    br1: { n: 'Око бури', st: { atk: 25, def: 10 }, src: '1 место · Королевская битва' },
    br2: { n: 'Переживший бурю', st: { atk: 16, def: 7 }, src: '2 место · Королевская битва' },
  });
  function gear(rar) { const slot = SLOTS[Math.floor(Math.random() * SLOTS.length)], rank = Math.max(maxRankWorn(), Math.max(5, Math.min(15, 5 + Math.floor(P.lvl / 45)))); const g = makeGear(slot, rank, rar); addGear(g); return g.name + ' Р' + rank; }
  function giveRw(o) { const E = EVS(), out = []; // o: { glory, gems, coins, scrap, gear, mat:[id,n], neuro, title }
    if (o.lv) { const ex = Math.round(expNeed(P.lvl) * o.lv); addExp(ex); out.push('Опыт +' + ex.toLocaleString('ru-RU')); } // доля уровня героя (решение Димы 11.12: события закрывают разрывы между арками)
    if (o.sk && window.SKUP) out.push(...SKUP.place(o.sk)); /* топ-15: Свитки, Талисманы, Ядра, Знаки (14.12.2026) */
    if (o.glory) { E.glory += o.glory; out.push('誉 Знаки славы ×' + o.glory); }
    if (o.gems) { P.gems += o.gems; out.push('Ŧ ×' + o.gems); }
    if (o.tick) { P.frag = (P.frag || 0) + o.tick; out.push('⏣ Тики ×' + o.tick.toLocaleString('ru-RU')); } /* 14.12.2026: режимы платят Тиками, донат-валюту не раздают */
    if (o.coins) { addCoins(o.coins); out.push('Кредиты ×' + o.coins); }
    if (o.scrap) { P.scrap = (P.scrap || 0) + o.scrap; out.push('Лом ×' + o.scrap); }
    if (o.mat) { SR()[o.mat[0]] += o.mat[1]; out.push(SRES[o.mat[0]].g + ' ' + SRES[o.mat[0]].n + ' ×' + o.mat[1]); }
    if (o.gear) out.push(gear(o.gear));
    if (o.neuro) { if ((P.neuro || 0) < 6) { P.neuro = (P.neuro || 0) + 1; out.push('脑 Нейрогель ×1'); } else { E.glory += 300; out.push('誉 +300 (Нейрогель уже 6/6)'); } }
    if (o.title) { grantTitle(o.title); out.push('称 Титул «' + TITLES[o.title].n + '»'); }
    recalc(); saveGame(); return out; }
  const placeTxt = (a, b) => a === b ? a + ' место' : a + '–' + b + ' место';

  // боты в живом бою: мобы с флагом hz, ходят и бьют сами (как бойцы Битвы флагов)
  MOBS.hzbot = { name: 'Боец', hp: 1, dmg: 0, spd: 3, range: 2, aggro: 0, aint: 9, exp: 0, r: 0.4, look: 'android', col: '#ff5470' };
  MOBS.brmob = Object.assign({}, MOBS.scout || MOBS.hzbot, { name: 'Дикий дрон', hp: 1, dmg: 0, exp: 0, col: '#5dff8f', boss: false, elite: false });
  function mkBot(o, x, y) { const m = spawnMob('hzbot', x, y, P.lvl, null); Object.assign(m, o, { hz: true, sx: x, sy: y, swing: 0.6 + Math.random() * 0.6 }); m.hp = m.maxHp; return m; }
  const _km = killMob; killMob = function (m) { if (m && m.hz) return unitDown(m, P); if (m && m.brm) return brMobDown(m); return _km.apply(this, arguments); };
  const _mu = mobUpdate; mobUpdate = function (m, dt) { if (m.hz) { m.bob = (m.bob || 0) + dt * 3; m.hurtT = Math.max(0, (m.hurtT || 0) - dt); return; } return _mu.apply(this, arguments); };
  // в событиях нет «воскреснуть здесь»: на арене своя жизнь, в буре смерть = выбыл
  const _die = die; die = function () { _die.apply(this, arguments); if (hzLive() || brLive()) { P.reviveOffer = false; const b = $$('revBtn'); if (b) b.remove(); P.deadT = 99; } };

  function hit(t, dmg, by) { if (t === P) return hurtPlayer(dmg, by); if (t.dead) return; t.hp -= dmg * rnd(0.9, 1.1); t.hurtT = 0.15; if (t.hp <= 0) unitDown(t, by); }
  function moveTo(u, tx, ty, sp) { const d = dist(u.x, u.y, tx, ty); if (d < 0.2) return; u.face = Math.atan2(ty - u.y, tx - u.x); const s = Math.min(sp, d), nx = u.x + (tx - u.x) / d * s, ny = u.y + (ty - u.y) / d * s;
    if (isOpen(Math.floor(nx), Math.floor(ny))) { u.x = nx; u.y = ny; } else if (isOpen(Math.floor(nx), Math.floor(u.y))) u.x = nx; else if (isOpen(Math.floor(u.x), Math.floor(ny))) u.y = ny; u.walk = (u.walk || 0) + s; }
  function unitDown(m, by) { if (m.dead) return; m.dead = true; m.hp = 0; S.fx.push({ type: 'burst', x: m.x, y: m.y, col: '#ff5470', life: 0.5, t: 0 });
    if (by === P) { m.byMe = true; floatText(m.x, m.y, 'повержен', '#ffd36a'); }
    if (HF && HF.units.includes(m)) { m.lives--; if (m.lives > 0) m.respT = Date.now() + HZ_RESP * 1000; }
    else if (BR && BR.units.includes(m)) brDown(m); }
  function drawBar(u, col) { const p = proj(u.x, u.y, 1.9); ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(p[0] - 15, p[1], 30, 4); ctx.fillStyle = col; ctx.fillRect(p[0] - 15, p[1], 30 * Math.max(0, u.hp / u.maxHp), 4);
    ctx.save(); ctx.font = "700 9px 'Exo 2'"; ctx.textAlign = 'center'; ctx.fillStyle = '#e8ecff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 3; ctx.fillText(u.name + (u.lives != null ? ' ' + '♥'.repeat(Math.max(0, u.lives)) : '') + (u.upg ? ' ⬆' + u.upg : ''), p[0], p[1] - 4); ctx.restore(); }
  const _dm = drawMob; drawMob = function (m) { _dm.apply(this, arguments); if (m.hz && !m.dead) drawBar(m, '#ff5470'); };
  function goBack(back) { const b = back || POS.respawn; P.x = b[0]; P.y = b[1]; cam.x = P.x; cam.y = P.y; P.path = null; P.target = null; P.dead = false; P.hp = P.maxHp; P.inv = 2; $('death').classList.add('hidden'); for (const bp of P.botPos || []) { bp.x = P.x; bp.y = P.y; } }
  function tele(x, y) { P.x = x; P.y = y; cam.x = x; cam.y = y; P.path = null; P.target = null; S.autoQuest = false; S.bikeOn = false; for (const bp of P.botPos || []) { bp.x = x; bp.y = y; } }
  function safeBack() { const z = zid(); return (z === 'hz_lobby' || z === 'hz_ring' || z === 'br_field') ? null : [P.x, P.y]; }
  function hud(html) { let h = $$('sevHud'); if (!h) { h = document.createElement('div'); h.id = 'sevHud'; $('ui').appendChild(h); } if (html == null) { h.classList.add('hidden'); return; } h.classList.remove('hidden'); h.innerHTML = html; const lb = $$('sevLeave'); if (lb) lb.onclick = leave; }
  const css = document.createElement('style'); css.textContent = `
#sevHud{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 58px);transform:translateX(-50%);width:min(92vw,340px);padding:7px 10px;border-radius:10px;background:rgba(8,6,20,.84);border:1px solid #ffd36a88;color:#e8ecff;font-size:11px;z-index:30;pointer-events:auto}
#sevHud.hidden{display:none}#sevHud b{color:#ffd36a}#sevHud .r{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:3px}#sevHud button{padding:3px 8px;font-size:10.5px;border-radius:6px;background:#2a1830;color:#ffb3c2;border:1px solid #ff547088}
#sevHud .pl{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}#sevHud .pl span{padding:1px 6px;border-radius:5px;background:rgba(255,255,255,.07)}#sevHud .pl span.out{opacity:.4;text-decoration:line-through}
#brStorm{position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 90px 30px rgba(176,124,255,.55);z-index:20}
.sev-c{padding:8px 10px;margin-bottom:8px;border-radius:10px;background:rgba(255,255,255,.04);border-left:3px solid var(--cc,#ffd36a)}.sev-c b{color:var(--cc,#ffd36a)}
.sev-row{display:flex;justify-content:space-between;gap:6px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:11.5px}.sev-row:last-child{border:0}
.sev-shop{display:grid;grid-template-columns:1fr 1fr;gap:6px}.sev-shop button{padding:7px 4px;font-size:11px}`;
  document.head.appendChild(css);
  const tfmt = ms => { const v = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); };

  // =====================================================================
  //                              АРЕНА ГЕРОЯ
  // =====================================================================
  // HZ — турнир. R — все участники { id, name, pow, me?, out?, place? }.
  // Этапы: 'groups' (бои по 4/3, проходят двое) → 'bracket' (bx — сетка по порядку, пары 0-1, 2-3…) → бронза (HZ.bronze) и финал.
  let HZ = null, HF = null; // HF — живой бой игрока
  const hzOn = () => !!HZ && !HZ.done;
  const hzLive = () => !!HF && !HF.over;
  const KT = () => (HZ && HZ.test ? 0.2 : 1); // в тесте перерывы короче
  function hzOpen(test) {
    if (hzOn()) return toast('Арена героя уже идёт', 2);
    const n = test ? 40 : 34 + h32(daySeed() + 7) % 63; // 34–96 участников с сервера
    HZ = { test, phase: 'gather', tGo: Date.now() + (test ? 20000 : HZ_GATHER * 1000), R: roster(n - 1, daySeed() + (test ? Date.now() % 9999 : 0)), joined: false, done: false, round: 0, stage: 'groups', bronze: null };
    srvAnnounce(`⚔ <b>Арена героя</b>: сбор 5 минут! С ${HZ_LV} ур.`, '#ffd36a', 'Арена героя: сбор 5 минут');
    renderQuest(); if (S.panel === 'Арена героя') renderHZ();
  }
  function hzJoin() { if (!hzOn() || HZ.phase !== 'gather') return toast('Сбор на Арену сейчас закрыт', 2); if (P.lvl < HZ_LV && !P.admin) return toast(`Арена героя — с ${HZ_LV} ур.`, 2); if (brOn() && BR.joined) return toast('Ты уже записан(а) на Королевскую битву', 2);
    if (!HZ.joined) { HZ.joined = true; HZ.back = safeBack() || HZ.back; HZ.R.push({ id: 'me', name: P.name, pow: 1, me: true }); }
    closePanel(); tele(LOB[0] + rnd(-3, 3), LOB[1] + rnd(-3, 3)); toast('⚔ Ты в зале ожидания. Бой начнётся после сбора', 3); }
  const hzMe = () => HZ && HZ.R.find(p => p.me);
  const inPlay = () => HZ.R.filter(p => !p.out);
  // группы: выбываем не больше половины и не ниже цели (32 или 8); лишние проходят без боя
  function makeGroups(L, target) { const n = L.length, e = Math.min(n - target, Math.floor(n / 2)), g4 = Math.floor(e / 2), g3 = e % 2, A = shuffle(L.slice()), G = [];
    for (let i = 0; i < g4; i++) G.push(A.splice(0, 4)); if (g3) G.push(A.splice(0, 3)); return G; }
  // исход чужого боя — по силе с разбросом; keep — сколько проходят
  function simFight(g, keep) { const sc = g.map(p => ({ p, s: p.pow * p.pow * rnd(0.55, 1.45) })).sort((a, b) => b.s - a.s); return sc.slice(0, keep).map(o => o.p); }
  // раунд: собираем бои, свой бой — живой, остальные досчитаются в hzResolve
  function hzRound() {
    HZ.round++; const L = inPlay();
    if (HZ.stage === 'groups' && L.length <= HZ.target) { HZ.stage = 'bracket'; HZ.bx = shuffle(L.slice()); }
    if (HZ.stage === 'groups') { HZ.fights = makeGroups(L, HZ.target).map(g => ({ g, keep: 2 })); }
    else { const B = HZ.bx; HZ.fights = []; for (let i = 0; i + 1 < B.length; i += 2) HZ.fights.push({ g: [B[i], B[i + 1]], keep: 1 }); if (HZ.bronze) HZ.fights.push({ g: HZ.bronze, keep: 1, bronze: true }); }
    const mine = HZ.fights.find(f => f.g.some(p => p.me));
    if (mine) return hzFight(mine);
    const me = hzMe(); if (me && !me.out) toast('⚔ В этом раунде у тебя проход без боя', 3);
    HZ.phase = 'wait'; HZ.tRes = Date.now() + 30000 * KT(); HZ.pending = true; // раунд без меня — итоги через 30 с
  }
  function hzResolve(myFight, myWin) {
    const bracket = HZ.stage === 'bracket', sz = bracket ? HZ.bx.length : 0, next = [], lost = [];
    for (const f of HZ.fights) { const W = f === myFight ? myWin : simFight(f.g, f.keep); for (const p of f.g) if (!W.includes(p)) { p.out = true; if (bracket && !f.bronze) lost.push(p); }
      if (f.bronze) { f.g.forEach(p => { p.out = true; p.place = W.includes(p) ? 3 : 4; }); } else if (bracket) next.push(W[0]); }
    if (bracket) { HZ.bronze = null;
      if (sz === 2) { next[0].place = 1; lost[0].place = 2; }
      else if (sz === 4) { HZ.bronze = lost.map(p => { p.out = false; return p; }); }
      else for (const p of lost) p.place = sz / 2 + 1; // 17, 9, 5 — нижняя граница группы мест
      HZ.bx = next; }
    if (bracket && sz === 2) return hzFinish();
    const me = hzMe(); if (me && me.out) return hzFinishFor(me);
    HZ.phase = 'wait'; HZ.tRes = Date.now() + HZ_BREAK * 1000 * KT(); HZ.pending = false;
  }
  // живой бой: группа (одно возрождение у каждого) или дуэль (одна жизнь)
  function hzFight(f) {
    const foes = f.g.filter(p => !p.me), n = foes.length, duel = f.keep === 1; HZ.phase = 'fight';
    tele(RING[0], RING[1] + 5); CHECKPOINTS.hz_ring = [RING[0], RING[1] + 4];
    const units = foes.map((p, i) => { const a = Math.PI * 2 * (i + 1) / (n + 1) + Math.PI / 2, r = p.pow;
      return mkBot({ name: p.name, ref: p, i, lives: duel ? 1 : 2, maxHp: Math.round(P.maxHp * 0.85 * Math.pow(r, 0.6)), dps: P.atk * Math.pow(r, 0.6) }, RING[0] + Math.cos(a) * 5, RING[1] + Math.sin(a) * 5); });
    HF = { f, units, tEnd: Date.now() + HZ_FIGHT * 1000, myLives: duel ? 1 : 2, keep: f.keep, pd: 0, over: false };
    P.hp = P.maxHp; P.dead = false;
    toast(duel ? `⚔ ${f.bronze ? 'Матч за 3 место' : HZ.bx.length === 2 ? 'ФИНАЛ' : 'Дуэль'}: ${foes[0].name}. Одна жизнь!` : `⚔ Бой ${f.g.length}: у каждого одно возрождение, проходят двое`, 4);
    renderQuest();
  }
  function hzStep(dt) { const now = Date.now(), U = HF.units;
    for (const u of U) { if (u.dead) { if (u.lives > 0 && now >= u.respT) { u.dead = false; u.hp = u.maxHp; const a = Math.random() * 6.28; u.x = RING[0] + Math.cos(a) * 6; u.y = RING[1] + Math.sin(a) * 6; if (!S.mobs.includes(u)) S.mobs.push(u); } continue; }
      let tgt = null, td = 1e9; for (const o of U) if (o !== u && !o.dead) { const d = dist(u.x, u.y, o.x, o.y) * (0.85 + (u.i % 3) * 0.12); if (d < td) { td = d; tgt = o; } }
      if (!P.dead && HF.myLives > 0) { const d = dist(u.x, u.y, P.x, P.y); if (d < td * 1.1) { td = d; tgt = P; } }
      if (!tgt) continue;
      if (dist(u.x, u.y, tgt.x, tgt.y) <= 1.9) { u.face = Math.atan2(tgt.y - u.y, tgt.x - u.x); u.atkT = S.time; u.swing -= dt; if (u.swing <= 0) { u.swing = 1; hit(tgt, u.dps, u); } }
      else moveTo(u, tgt.x, tgt.y, 3.4 * dt); }
    if (P.dead && !HF.pd) { HF.pd = 1; HF.myLives--; if (HF.myLives > 0) { P.deadT = HZ_RESP; toast('Последняя жизнь!', 2); } else P.deadT = 99; }
    if (!P.dead) HF.pd = 0;
    if (!P.dead && zid() !== 'hz_ring') { HF.myLives = 0; toast('Ты покинул(а) арену — бой проигран', 2.5); }
    const live = U.filter(u => u.lives > 0).length + (HF.myLives > 0 ? 1 : 0);
    if (live <= HF.keep || now >= HF.tEnd || HF.myLives <= 0) hzEndFight(); }
  function hzEndFight() { if (!HF || HF.over) return; HF.over = true; const me = hzMe();
    // по таймеру проходят те, у кого больше жизней, затем больше ОЗ
    const sc = HF.units.map(u => ({ p: u.ref, s: u.lives > 0 ? u.lives * 10 + (u.dead ? 0 : u.hp / u.maxHp) : -1 + Math.random() * 0.1 }));
    sc.push({ p: me, s: HF.myLives > 0 ? HF.myLives * 10 + (P.dead ? 0 : P.hp / P.maxHp) + 0.001 : -2 });
    sc.sort((a, b) => b.s - a.s); const W = sc.slice(0, HF.keep).map(o => o.p);
    for (const u of HF.units) u.dead = true; S.mobs = S.mobs.filter(m => !m.hz);
    P.dead = false; P.hp = P.maxHp; $('death').classList.add('hidden');
    const won = W.includes(me); toast(won ? '⚔ Проходишь дальше! Перерыв 60 с' : '⚔ Бой проигран', 3.5);
    if (won) tele(LOB[0], LOB[1]);
    hzResolve(HF.f, W);
  }
  // вылет игрока (или конец сбора без него): остальной турнир досчитывается сразу
  function hzFinishFor(me) {
    let guard = 0; while (!HZ.done && guard++ < 50) { HZ.round++; const L = inPlay();
      if (HZ.stage === 'groups' && L.length <= HZ.target) { HZ.stage = 'bracket'; HZ.bx = shuffle(L.slice()); }
      if (HZ.stage === 'groups') HZ.fights = makeGroups(L, HZ.target).map(g => ({ g, keep: 2 }));
      else { const B = HZ.bx; HZ.fights = []; for (let i = 0; i + 1 < B.length; i += 2) HZ.fights.push({ g: [B[i], B[i + 1]], keep: 1 }); if (HZ.bronze) HZ.fights.push({ g: HZ.bronze, keep: 1, bronze: true }); }
      const sz = HZ.stage === 'bracket' ? HZ.bx.length : 0; hzResolveSim(); if (sz === 2) break; }
    hzFinish(me); }
  function hzResolveSim() { const bracket = HZ.stage === 'bracket', sz = bracket ? HZ.bx.length : 0, next = [], lost = [];
    for (const f of HZ.fights) { const W = simFight(f.g, f.keep); for (const p of f.g) if (!W.includes(p)) { p.out = true; if (bracket && !f.bronze) lost.push(p); }
      if (f.bronze) f.g.forEach(p => { p.out = true; p.place = W.includes(p) ? 3 : 4; }); else if (bracket) next.push(W[0]); }
    if (bracket) { HZ.bronze = null; if (sz === 2) { next[0].place = 1; lost[0].place = 2; } else if (sz === 4) HZ.bronze = lost.map(p => { p.out = false; return p; }); else for (const p of lost) p.place = sz / 2 + 1; HZ.bx = next; } }
  // опыт за место — в долях текущего уровня; хвост (не прошёл отбор) тоже получает немного за участие
  const HZ_XP = pl => pl === 1 ? 1.5 : pl === 2 ? 1.2 : pl === 3 ? 1 : pl === 4 ? 0.8 : pl <= 8 ? 0.6 : pl <= 16 ? 0.45 : pl <= 32 ? 0.3 : 0.15;
  const BR_XP = pl => pl === 1 ? 1.5 : pl === 2 ? 1.2 : pl <= 5 ? 0.8 : pl <= 10 ? 0.6 : pl <= 15 ? 0.45 : 0.2;
  function hzRewards(pl) { const big = HZ.target === 32, c = Math.round(P.lvl * 40);
    if (pl === 1) return { glory: 300, tick: 1500, gear: 'legend', mat: ['obsid', 3], neuro: 1, title: 'hz1' };
    if (pl === 2) return { glory: 220, tick: 1000, gear: 'legend', mat: ['quartz', 3], title: 'hz2' };
    if (pl === 3) return { glory: 180, tick: 700, gear: 'epic', mat: ['alloy', 3], title: 'hz3' };
    if (pl === 4) return { glory: 140, tick: 400, coins: c * 3, scrap: 60, mat: ['alloy', 1] };
    if (pl <= 8) return { glory: 100, tick: 300, coins: c * 2, scrap: 40 };
    if (pl <= 16 && big) return { glory: 70, tick: 200, coins: Math.round(c * 1.5), scrap: 25 };
    if (pl <= 32 && big) return { glory: 40, tick: 120, coins: c, scrap: 15 };
    return { tick: 50, coins: Math.round(c * 0.3) }; }
  function hzFinish(me) { if (HZ.done) return; HZ.done = true; HZ.phase = 'done'; hud(null); if (HF) { HF.over = true; S.mobs = S.mobs.filter(m => !m.hz); }
    me = me || hzMe(); const champ = HZ.R.find(p => p.place === 1);
    if (champ) srvAnnounce(`⚔ <b>Арена героя</b>: победитель — <b>${champ.name}</b>!`, '#ffd36a', 'Арена героя: победитель ' + champ.name);
    if (me && me.me && HZ.joined) { const big = HZ.target === 32, pl = me.place || (big ? 33 : 9);
      const shown = pl <= 4 ? placeTxt(pl, pl) : pl <= 8 ? placeTxt(5, 8) : pl <= 16 && big ? placeTxt(9, 16) : pl <= 32 && big ? placeTxt(17, 32) : (big ? 'не прошёл(ла) в топ-32' : 'не прошёл(ла) в топ-8');
      const R = giveRw(Object.assign(hzRewards(pl), { lv: HZ_XP(pl), sk: pl })), E = EVS(); E.hz.hist.unshift({ t: Date.now(), pl, n: HZ.R.length }); E.hz.hist.length = Math.min(E.hz.hist.length, 8); if (!E.hz.best || pl < E.hz.best) E.hz.best = pl;
      HZ.res = { shown, R }; toast(`⚔ Арена героя: ${shown}`, 4);
      setTimeout(() => { if (zid() === 'hz_lobby' || zid() === 'hz_ring') goBack(HZ.back); renderHZ(); }, 1500); }
    renderQuest(); }
  function hzTick() { if (!hzOn()) return; const now = Date.now();
    if (HZ.phase === 'gather' && now >= HZ.tGo) { const me = hzMe();
      if (!me || zid() !== 'hz_lobby') { if (me) { HZ.R = HZ.R.filter(p => !p.me); HZ.joined = false; toast('Ты не в зале ожидания — Арена прошла без тебя', 3); } return hzFinishFor(null); }
      HZ.target = HZ.R.length >= 32 ? 32 : 8; return hzRound(); }
    if (HZ.phase === 'wait' && now >= HZ.tRes) { if (HZ.pending) { HZ.pending = false; hzResolve(null, null); return; } HF = null; hzRound(); } }
  setInterval(() => { try { hzTick(); } catch (e) { console.error(e); } }, 500);
  // расписание: ВТ и ВС 19:00 — сбор, 19:05 — бои
  setInterval(() => { if (!S.started || hzOn()) return; const m = mskNow(), mm = mskMin(); if (!HZ_DAYS.includes(m.getUTCDay())) return;
    if (mm >= HZ_H * 60 + HZ_M && mm < HZ_H * 60 + HZ_M + 4 && EVS().hzDay !== DAYKEY()) { EVS().hzDay = DAYKEY(); hzOpen(false); HZ.tGo = mskStart(0, HZ_H, HZ_M + 5); } }, 5000);

  function hzHud() { if (!hzOn() || !HZ.joined) return null; const me = hzMe(), now = Date.now();
    let h = `<div class="r"><b>⚔ Арена героя</b><span>${HZ.stage === 'bracket' ? (HZ.bx.length === 2 ? 'финал' : 'сетка · ' + HZ.bx.length) : 'раунд ' + HZ.round} · в игре ${inPlay().length}</span></div>`;
    if (HZ.phase === 'gather') h += `<div class="r"><span>Сбор: участников ${HZ.R.length}</span><span>старт через <b>${tfmt(HZ.tGo - now)}</b></span></div>`;
    else if (hzLive()) h += `<div class="r"><span>Жизни: <b>${'♥'.repeat(Math.max(0, HF.myLives))}</b> · ${HF.keep === 1 ? 'дуэль' : 'проходят двое'}</span><span>${tfmt(HF.tEnd - now)}</span></div><div class="pl">${HF.units.map(u => `<span class="${u.lives <= 0 ? 'out' : ''}">${u.name} ${'♥'.repeat(Math.max(0, u.lives))}</span>`).join('')}</div>`;
    else if (HZ.phase === 'wait') h += `<div class="r"><span>${me && !me.out ? (HZ.pending ? 'Проход без боя' : 'Ты проходишь дальше') : 'Ожидание'}</span><span>${HZ.pending ? 'итоги раунда' : 'следующий бой'} через <b>${tfmt(HZ.tRes - now)}</b></span></div>`;
    return h + `<div class="r"><span></span><button id="sevLeave">Покинуть</button></div>`; }

  function renderHZ() { const E = EVS(), lock = P.lvl < HZ_LV && !P.admin, on = hzOn();
    let h = `<div class="sev-c" style="--cc:#ffd36a"><b>⚔ Арена героя</b><br><small>ВТ и ВС · 19:00 МСК · сбор 5 мин · с ${HZ_LV} ур. · на своём сервере</small>
      <p class="hk-note">Всех переносит в зал ожидания. Бои по 4 (иногда по 3): у каждого одно возрождение, дальше проходят двое выживших. Так до 32 игроков (если пришло меньше 32 — до 8), потом сетка 1 на 1 до победителя, между боями 60 с.</p></div>`;
    if (HZ && HZ.res) h += `<div class="sev-c" style="--cc:#5dff8f"><b>Твой итог: ${HZ.res.shown}</b><br>${HZ.res.R.map(x => '• ' + x).join('<br>') || 'Без наград'}</div>`;
    h += `<div class="sev-c"><div class="sev-row"><span>Статус</span><b>${on ? (HZ.phase === 'gather' ? 'идёт сбор' : 'идут бои') : 'не идёт'}</b></div><div class="sev-row"><span>Лучшее место</span><b>${E.hz.best || '—'}</b></div><div class="sev-row"><span>Знаки славы</span><b>誉 ${E.glory}</b></div></div>`;
    h += `<div class="sev-c" style="--cc:#b07cff"><b>Награды</b><br><small>Опыт за место: 1-е — 1,5 уровня, 2-е — 1,2, 3-е — 1, 4-е — 0,8, 5–8 — 0,6, 9–16 — 0,45, 17–32 — 0,3, участие — 0,15.<br>1 место: Нейрогель, оранжевое снаряжение, Обсидиан Разлома ×3, Ŧ100, титул «Герой Арены».<br>2 место: оранжевое снаряжение, Квантовый кварц ×3, Ŧ60, титул «Гроза Арены».<br>3 место: фиолетовое снаряжение, Нейросплав ×3, Ŧ40, титул «Призёр Арены».<br>4–32 места: Знаки славы, кредиты, лом — чем выше, тем больше.</small></div>`;
    h += `<div style="display:flex;gap:6px;flex-wrap:wrap">${on && HZ.phase === 'gather' && !lock && !HZ.joined ? '<button class="btnN gold" id="hzJoin">Войти в зал</button>' : ''}${P.admin && !on ? '<button class="btnN" id="hzTest">Тест: начать сейчас</button>' : ''}<button class="btnN" id="sevShop">誉 Лавка славы</button></div>`;
    openPanel('Арена героя', h); const j = $$('hzJoin'); if (j) j.onclick = hzJoin; const t = $$('hzTest'); if (t) t.onclick = () => { hzOpen(true); renderHZ(); }; $$('sevShop').onclick = renderShop; }

  // =====================================================================
  //                           КОРОЛЕВСКАЯ БИТВА
  // =====================================================================
  let BR = null;
  const brOn = () => !!BR && !BR.done;
  const brLive = () => brOn() && BR.phase === 'fight' && BR.in;
  function brOpen(test) { if (brOn()) return toast('Королевская битва уже идёт', 2);
    const total = test ? 50 : 38 + h32(daySeed() + 11) % 80, maps = Math.ceil(total / BR_MAP), here = Math.ceil(total / maps);
    BR = { test, phase: 'gather', tGo: Date.now() + (test ? 20000 : BR_GATHER * 1000), total, maps, here, joined: false, done: false, upg: 0, units: [], orbs: [], kills: 0 };
    srvAnnounce(`🌀 <b>Королевская битва</b>: сбор 3 минуты! С ${BR_LV} ур.`, '#5dff8f', 'Королевская битва: сбор 3 минуты'); renderQuest(); if (S.panel === 'Королевская битва') renderBR(); }
  function brJoin() { if (!brOn() || BR.phase !== 'gather') return toast('Сбор на Королевскую битву закрыт', 2); if (P.lvl < BR_LV && !P.admin) return toast(`Королевская битва — с ${BR_LV} ур.`, 2); if (hzOn() && HZ.joined) return toast('Ты уже на Арене героя', 2);
    if (!BR.joined) { BR.joined = true; BR.back = safeBack() || BR.back; } closePanel(); tele(LOB[0] + rnd(-3, 3), LOB[1] + rnd(-3, 3)); toast('🌀 Ты в зале ожидания. Высадка после сбора', 3); }
  const STORM = [[35, 20, 0.66], [30, 18, 0.64], [25, 16, 0.62], [22, 14, 0.6], [18, 12, 0.58], [15, 10, 0.5], [15, 10, 0.4]]; // ожидание, сжатие (с), доля радиуса
  function brStart() {
    BR.phase = 'fight'; BR.in = true; BR.t0 = Date.now(); BR.upg = 0; recalc(); P.hp = P.maxHp;
    const k = BR.test ? 0.35 : 1, R0 = BRS * 0.72; BR.st = { c: BRC.slice(), r: R0, nc: BRC.slice(), nr: R0 * STORM[0][2], i: -1, tNext: Date.now() + STORM[0][0] * 1000 * k, shrinking: false, k };
    const spot = () => [BRX0 + 4 + Math.random() * (BRS - 8), BRY0 + 4 + Math.random() * (BRS - 8)];
    const me = spot(); tele(me[0], me[1]);
    const L = roster(BR.here - 1, daySeed() + 3 + (BR.test ? Date.now() % 9999 : 0));
    BR.units = L.map((p, i) => { let s; do { s = spot(); } while (dist(s[0], s[1], me[0], me[1]) < 10); const sk = 0.85 + p.pow * 0.2; // «руки» у ботов разные, база одна
      return mkBot({ name: p.name, upg: 0, i, skill: sk, maxHp: Math.round(BR_HP * 0.85), dps: BR_ATK * sk, wx: s[0], wy: s[1] }, s[0], s[1]); });
    BR.orbs = []; for (let i = 0; i < 70; i++) BR.orbs.push(spot());
    for (let i = 0; i < 36; i++) { const s = spot(); const m = spawnMob('brmob', s[0], s[1], P.lvl, null); m.brm = true; m.maxHp = m.hp = Math.round(BR_HP * 0.3); m.dmg = BR_ATK * 0.22; }
    toast(`🌀 Высадка! На карте ${BR.here} игроков${BR.maps > 1 ? ` (карта ${1 + h32(daySeed()) % BR.maps} из ${BR.maps}, всего ${BR.total})` : ''}. Собирай ядра силы, держись в круге`, 5); renderQuest(); }
  const brAlive = () => BR.units.filter(u => !u.out).length + (BR.in ? 1 : 0);
  function setU(u, n) { n = Math.max(0, Math.min(BR_MAXU, n)); const f = (1 + 0.1 * n) / (1 + 0.1 * (u.upg || 0)); u.upg = n; u.maxHp = Math.round(u.maxHp * f); u.hp = Math.min(u.maxHp, u.hp * f); u.dps = BR_ATK * u.skill * (1 + 0.1 * n); }
  function brDown(u) { u.out = true; const n = Math.max(1, Math.ceil((u.upg || 0) * 0.6)); for (let i = 0; i < n; i++) BR.orbs.push([u.x + rnd(-1.5, 1.5), u.y + rnd(-1.5, 1.5)]); u.place = brAlive() + 1; if (u.byMe) BR.kills++; if (BR.in && brAlive() <= 1) setTimeout(() => brEnd(1), 600); }
  function brMobDown(m) { if (m.dead) return; m.dead = true; S.fx.push({ type: 'burst', x: m.x, y: m.y, col: '#5dff8f', life: 0.5, t: 0 }); if (BR) BR.orbs.push([m.x, m.y]); floatText(m.x, m.y, '+ ядро', '#5dff8f'); }
  // свои характеристики события: шмот, импланты и уровень не считаются — у всех одна база
  const _rc = recalc; recalc = function () { const r = _rc.apply(this, arguments); if (brLive()) { const k = 1 + 0.1 * BR.upg; P.maxHp = Math.round(BR_HP * k); P.atk = Math.round(BR_ATK * k); P.def = Math.round(BR_DEF * k); P.crit = 8; P.eva = 4; P.bm = Math.round(P.atk * 14 + P.maxHp * 1.6 + P.def * 11); if (P.hp > P.maxHp) P.hp = P.maxHp; } return r; };
  function brStorm(dt) { const S0 = BR.st, now = Date.now();
    if (!S0.shrinking && now >= S0.tNext && S0.i + 1 < STORM.length) { S0.i++; const [, sh, f] = STORM[S0.i]; const nr = Math.max(4, S0.r * f), a = Math.random() * 6.28, off = Math.random() * (S0.r - nr) * 0.8;
      S0.nc = [S0.c[0] + Math.cos(a) * off, S0.c[1] + Math.sin(a) * off]; S0.nr = nr; S0.from = { c: S0.c.slice(), r: S0.r }; S0.shrinking = true; S0.ts = now; S0.te = now + sh * 1000 * S0.k; toast('🌀 Буря сжимается!', 2.5); }
    if (S0.shrinking) { const q = Math.min(1, (now - S0.ts) / (S0.te - S0.ts)); S0.r = S0.from.r + (S0.nr - S0.from.r) * q; S0.c = [S0.from.c[0] + (S0.nc[0] - S0.from.c[0]) * q, S0.from.c[1] + (S0.nc[1] - S0.from.c[1]) * q];
      if (q >= 1) { S0.shrinking = false; const nx = STORM[S0.i + 1]; S0.tNext = now + (nx ? nx[0] : 30) * 1000 * S0.k; if (nx) { S0.nr = Math.max(4, S0.r * nx[2]); S0.nc = S0.c.slice(); } } }
    const out = (x, y) => dist(x, y, S0.c[0], S0.c[1]) > S0.r;
    if (!P.dead && out(P.x, P.y)) { P.hp -= P.maxHp * 0.07 * dt; if (P.hp <= 0) die(); }
    for (const u of BR.units) if (!u.out && !u.dead && out(u.x, u.y)) { u.hp -= u.maxHp * 0.07 * dt; if (u.hp <= 0) unitDown(u, null); }
    let fx = $$('brStorm'); const isOut = !P.dead && out(P.x, P.y); if (isOut && !fx) { fx = document.createElement('div'); fx.id = 'brStorm'; document.body.appendChild(fx); } if (!isOut && fx) fx.remove(); }
  function brStep(dt) { const S0 = BR.st, now = Date.now();
    brStorm(dt); if (!brLive()) return;
    for (let i = BR.orbs.length - 1; i >= 0; i--) { const o = BR.orbs[i];
      if (!P.dead && dist(P.x, P.y, o[0], o[1]) < 1.3) { BR.orbs.splice(i, 1); if (BR.upg < BR_MAXU) { BR.upg++; const hp = P.hp / P.maxHp; recalc(); P.hp = P.maxHp * hp; floatText(P.x, P.y, `+10% · ${BR.upg}/${BR_MAXU}`, '#5dff8f'); } continue; }
      for (const u of BR.units) if (!u.out && !u.dead && dist(u.x, u.y, o[0], o[1]) < 1.3) { BR.orbs.splice(i, 1); setU(u, u.upg + 1); break; } }
    for (const u of BR.units) { if (u.out || u.dead) continue;
      if (Math.random() < dt * 0.012) setU(u, u.upg + 1); // где-то за кадром выбил ядро из дрона
      let tgt = null, td = 6; for (const o of BR.units) if (o !== u && !o.out && !o.dead) { const d = dist(u.x, u.y, o.x, o.y); if (d < td) { td = d; tgt = o; } }
      if (!P.dead) { const d = dist(u.x, u.y, P.x, P.y); if (d < Math.min(td, 8)) { td = d; tgt = P; } }
      const outside = dist(u.x, u.y, S0.c[0], S0.c[1]) > S0.r - 2, nOut = dist(u.x, u.y, S0.nc[0], S0.nc[1]) > S0.nr - 1;
      if (tgt && !outside) { if (td <= 1.9) { u.face = Math.atan2(tgt.y - u.y, tgt.x - u.x); u.atkT = S.time; u.swing -= dt; if (u.swing <= 0) { u.swing = 1; hit(tgt, tgt === P ? u.dps : u.dps * 0.55, u); } } else moveTo(u, tgt.x, tgt.y, 3.4 * dt); continue; } // друг друга боты бьют слабее — иначе вымирают раньше бури
      if (outside || (S0.shrinking && nOut)) { moveTo(u, S0.nc[0], S0.nc[1], 3.6 * dt); continue; }
      let ob = null, od = 14; for (const o of BR.orbs) { const d = dist(u.x, u.y, o[0], o[1]); if (d < od) { od = d; ob = o; } }
      if (ob) { moveTo(u, ob[0], ob[1], 3.2 * dt); continue; }
      if (dist(u.x, u.y, u.wx, u.wy) < 1 || now > (u.wT || 0)) { const a = Math.random() * 6.28, r = Math.random() * S0.r * 0.8; u.wx = S0.c[0] + Math.cos(a) * r; u.wy = S0.c[1] + Math.sin(a) * r; u.wT = now + 8000; }
      moveTo(u, u.wx, u.wy, 2.6 * dt); }
    if (P.dead) return brEnd(brAlive());
    if (zid() !== 'br_field') { toast('Ты покинул(а) поле — выбыл(а)', 2.5); brEnd(brAlive()); }
  }
  function brRewards(pl) { const c = Math.round(P.lvl * 40);
    if (pl === 1) return { glory: 300, tick: 1500, gear: 'legend', mat: ['obsid', 2], title: 'br1' };
    if (pl === 2) return { glory: 220, tick: 1000, gear: 'legend', mat: ['quartz', 2], title: 'br2' };
    if (pl <= 15) return { glory: 150 - (pl - 3) * 8, tick: 500 - (pl - 3) * 25, coins: Math.round(c * (2 - pl / 15)), scrap: 30 - pl };
    return { tick: 50, coins: Math.round(c * 0.3) }; }
  function brEnd(pl) { if (!brOn() || !BR.in) return; BR.in = false; BR.done = true; BR.phase = 'done'; hud(null); const fx = $$('brStorm'); if (fx) fx.remove();
    for (const u of BR.units) u.dead = true; S.mobs = S.mobs.filter(m => !m.hz && !m.brm); recalc();
    const R = giveRw(Object.assign(brRewards(pl), { lv: BR_XP(pl), sk: pl })), E = EVS(); E.br.hist.unshift({ t: Date.now(), pl, n: BR.here, k: BR.kills }); E.br.hist.length = Math.min(E.br.hist.length, 8); if (!E.br.best || pl < E.br.best) E.br.best = pl;
    BR.res = { pl, R }; toast(pl === 1 ? '🌀 ПОБЕДА! Ты последний(яя) в буре' : `🌀 Ты выбыл(а): ${pl} место из ${BR.here}`, 4.5);
    if (pl <= 2) srvAnnounce(`🌀 <b>Королевская битва</b>: ${pl === 1 ? 'победитель' : '2 место'} — <b>${P.name}</b>!`, '#5dff8f', 'Королевская битва: итоги');
    setTimeout(() => { goBack(BR.back); renderBR(); }, 1800); renderQuest(); }
  function brTick() { if (!brOn()) return; if (BR.phase === 'gather' && Date.now() >= BR.tGo) { if (!BR.joined || zid() !== 'hz_lobby') { BR.done = true; BR.phase = 'done'; if (BR.joined) toast('Ты не в зале ожидания — Королевская битва прошла без тебя', 3); renderQuest(); return; } brStart(); } }
  setInterval(() => { try { brTick(); } catch (e) { console.error(e); } }, 500);
  setInterval(() => { if (!S.started || brOn()) return; const m = mskNow(), mm = mskMin(); if (!BR_DAYS.includes(m.getUTCDay())) return;
    if (mm >= BR_H * 60 + BR_M && mm < BR_H * 60 + BR_M + 2 && EVS().brDay !== DAYKEY()) { EVS().brDay = DAYKEY(); brOpen(false); BR.tGo = mskStart(0, BR_H, BR_M + 3); } }, 5000);
  function brHud() { if (!brOn() || !BR.joined) return null; const now = Date.now();
    if (BR.phase === 'gather') return `<div class="r"><b>🌀 Королевская битва</b><span>высадка через <b>${tfmt(BR.tGo - now)}</b></span></div><div class="r"><span></span><button id="sevLeave">Покинуть</button></div>`;
    if (!BR.in) return null; const S0 = BR.st;
    return `<div class="r"><b>🌀 Живых ${brAlive()}/${BR.here}</b><span>Ядра <b>${BR.upg}/${BR_MAXU}</b> · убийств ${BR.kills}</span></div><div class="r"><span>${S0.shrinking ? 'Буря сжимается!' : S0.i + 1 < STORM.length ? 'Буря через <b>' + tfmt(S0.tNext - now) + '</b>' : 'Последний круг'}</span><button id="sevLeave">Покинуть</button></div>`; }
  function renderBR() { const E = EVS(), lock = P.lvl < BR_LV && !P.admin, on = brOn();
    let h = `<div class="sev-c" style="--cc:#5dff8f"><b>🌀 Королевская битва</b><br><small>ЧТ и ВС · 20:00 МСК · сбор 3 мин · с ${BR_LV} ур.</small>
      <p class="hk-note">Все равны: снаряжение, импланты и уровень не считаются, у всех одна база. Большая карта, до ${BR_MAP} человек (больше — открывается ещё карта). Буря сжимает поле, за её краем ОЗ быстро тают. Ядра силы — на карте, в дронах и у поверженных игроков: +10% ко всем характеристикам, максимум ${BR_MAXU}. Возрождения нет.</p></div>`;
    if (BR && BR.res) h += `<div class="sev-c" style="--cc:#ffd36a"><b>Твой итог: ${BR.res.pl} место</b><br>${BR.res.R.map(x => '• ' + x).join('<br>') || 'Без наград'}</div>`;
    h += `<div class="sev-c"><div class="sev-row"><span>Статус</span><b>${on ? (BR.phase === 'gather' ? 'идёт сбор' : 'идёт бой') : 'не идёт'}</b></div><div class="sev-row"><span>Лучшее место</span><b>${E.br.best || '—'}</b></div><div class="sev-row"><span>Знаки славы</span><b>誉 ${E.glory}</b></div></div>`;
    h += `<div class="sev-c" style="--cc:#b07cff"><b>Награды</b><br><small>Опыт за место: 1-е — 1,5 уровня, 2-е — 1,2, 3–5 — 0,8, 6–10 — 0,6, 11–15 — 0,45, остальные — 0,2.<br>1 место: оранжевое снаряжение, Обсидиан Разлома ×2, Ŧ100, титул «Око бури».<br>2 место: оранжевое снаряжение, Квантовый кварц ×2, Ŧ60, титул «Переживший бурю».<br>3–15 места: Знаки славы и кредиты — чем выше, тем больше.</small></div>`;
    h += `<div style="display:flex;gap:6px;flex-wrap:wrap">${on && BR.phase === 'gather' && !lock && !BR.joined ? '<button class="btnN gold" id="brJoin">Войти в зал</button>' : ''}${P.admin && !on ? '<button class="btnN" id="brTest">Тест: начать сейчас</button>' : ''}<button class="btnN" id="sevShop">誉 Лавка славы</button></div>`;
    openPanel('Королевская битва', h); const j = $$('brJoin'); if (j) j.onclick = brJoin; const t = $$('brTest'); if (t) t.onclick = () => { brOpen(true); renderBR(); }; $$('sevShop').onclick = renderShop; }

  // =====================================================================
  //                       ЛАВКА СЛАВЫ, ВХОДЫ, ОТРИСОВКА
  // =====================================================================
  const SHOP = [
    { n: '⏣ 300', p: 100, give: () => { P.frag = (P.frag || 0) + 300; } },
    { n: '龙 Нейросплав ×1', p: 150, give: () => { SR().alloy++; } },
    { n: '晶 Квантовый кварц ×1', p: 250, give: () => { SR().quartz++; } },
    { n: '裂 Обсидиан Разлома ×1', p: 400, give: () => { SR().obsid++; } },
    { n: '卷 Свитки умения ×10', p: 300, give: () => { SKUP.give([['scroll', 10]], 'Лавка славы'); } },
    { n: '刻 Резцы ×3', p: 250, give: () => { SKUP.give([['cut', 3]], 'Лавка славы'); } },
    { n: '符 Талисманы культивации ×5', p: 900, give: () => { SKUP.give([['tal', 5]], 'Лавка славы'); } },
    { n: '丹 Ядро культивации ×1', p: 2500, give: () => { SKUP.give([['core', 1]], 'Лавка славы'); } },
    { n: '脑 Нейрогель ×1', p: 1500, ok: () => (P.neuro || 0) < 6, give: () => { P.neuro = (P.neuro || 0) + 1; recalc(); } },
  ];
  function renderShop() { const E = EVS(); openPanel('Лавка славы', `<p class="hk-note">Знаки славы 誉 дают Арена героя и Королевская битва. У тебя: <b>${E.glory}</b></p><div class="sev-shop">${SHOP.map((s, i) => `<button class="btnN ${E.glory >= s.p && (!s.ok || s.ok()) ? 'gold' : ''}" data-ss="${i}">${s.n}<br><small>誉 ${s.p}${s.ok && !s.ok() ? ' · максимум' : ''}</small></button>`).join('')}</div>`);
    document.querySelectorAll('[data-ss]').forEach(b => b.onclick = () => { const s = SHOP[+b.dataset.ss]; if (s.ok && !s.ok()) return toast('Уже максимум', 1.5); if (E.glory < s.p) return toast('Не хватает Знаков славы', 1.5); E.glory -= s.p; s.give(); saveGame(); toast('Куплено: ' + s.n, 2); renderShop(); }); }
  function leave() {
    if (hzOn() && HZ.joined) { if (hzLive()) { HF.myLives = 0; return; } const me = hzMe();
      if (HZ.phase === 'gather') { HZ.R = HZ.R.filter(p => !p.me); HZ.joined = false; goBack(HZ.back); toast('Ты вышел(ла) из зала', 2); hud(null); return; }
      if (me && !me.out) { me.out = true; if (HZ.bronze && HZ.bronze.includes(me)) me.place = 4; hzFinishFor(me); } return; }
    if (brOn() && BR.joined) { if (BR.phase === 'gather') { BR.joined = false; goBack(BR.back); toast('Ты вышел(ла) из зала', 2); hud(null); return; } if (BR.in) brEnd(brAlive()); } }
  // отрисовка: шаг живых боёв, буря, ядра, HUD
  let lt = 0, hudN = 0;
  const _da = drawAim; drawAim = function () { _da.apply(this, arguments); const dt = Math.min(0.1, Math.max(0, S.time - (lt || S.time))); lt = S.time;
    try { if (hzLive()) hzStep(dt); if (brLive()) brStep(dt); } catch (e) { console.error(e); }
    if (brLive() && BR.st) { const S0 = BR.st; circleG(S0.c[0], S0.c[1], S0.r, null, '#b07cffcc', 4, 0); if (S0.shrinking || S0.i + 1 < STORM.length) circleG(S0.nc[0], S0.nc[1], S0.nr, null, '#ffffff55', 2, 0);
      ctx.save(); for (const o of BR.orbs) { if (Math.abs(o[0] - P.x) > 16 || Math.abs(o[1] - P.y) > 22) continue; const p = proj(o[0], o[1], 0.5 + Math.sin(S.time * 3 + o[0]) * 0.15); ctx.fillStyle = '#5dff8f'; ctx.shadowColor = '#5dff8f'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 7); ctx.lineTo(p[0] + 5, p[1]); ctx.lineTo(p[0], p[1] + 7); ctx.lineTo(p[0] - 5, p[1]); ctx.closePath(); ctx.fill(); } ctx.restore(); }
    if (++hudN % 6 === 0) { const h = hzHud() || brHud(); const el = $$('sevHud'); if (h || (el && !el.classList.contains('hidden'))) hud(h); } };
  const _dmm = drawMinimap; drawMinimap = function () { _dmm.apply(this, arguments); if (!brLive() || !BR.st) return; const c = $('mm').getContext('2d'), sz = 184, sc = 4.2 * 0.35, S0 = BR.st;
    c.save(); c.strokeStyle = '#b07cff'; c.lineWidth = 2; c.beginPath(); c.arc(sz / 2 + (S0.c[0] - P.x) * sc, sz / 2 + (S0.c[1] - P.y) * sc, S0.r * sc, 0, 6.29); c.stroke(); c.strokeStyle = '#ffffff88'; c.lineWidth = 1; c.beginPath(); c.arc(sz / 2 + (S0.nc[0] - P.x) * sc, sz / 2 + (S0.nc[1] - P.y) * sc, S0.nr * sc, 0, 6.29); c.stroke(); c.restore(); };
  // строка в задачах во время сбора
  const _rq = renderQuest; renderQuest = function () { _rq.apply(this, arguments); const l = $('qlist'); if (!l || (typeof ptTab !== 'undefined' && ptTab)) return;
    const add = (txt, col, fn) => { const b = document.createElement('button'); b.className = 'qitem'; b.style.cssText = `border-color:${col};color:${col}`; b.textContent = txt; b.onclick = fn; l.prepend(b); };
    if (brOn() && BR.phase === 'gather' && !BR.joined && (P.lvl >= BR_LV || P.admin)) add('🌀 Королевская битва · сбор → войти', '#5dff8f', renderBR);
    if (hzOn() && HZ.phase === 'gather' && !HZ.joined && (P.lvl >= HZ_LV || P.admin)) add('⚔ Арена героя · сбор → войти', '#ffd36a', renderHZ); };
  // «Режимы»: блок соло-событий
  const _rm = renderModes; renderModes = function () { _rm.apply(this, arguments); const B = $('panelBody'); if (!B || typeof modeCard !== 'function') return; const box = document.createElement('div');
    box.innerHTML = '<div class="kt-h">Соло-события</div>' + modeCard({ g: '⚔', c: '#ffd36a', n: 'Арена героя', sub: 'Бои по 4, затем сетка 1×1 до победителя', meta: (hzOn() ? '<b>Идёт</b>' : 'ВТ и ВС · 19:00') + ` · с ${HZ_LV} ур.`, btns: '<button class="btnN gold" id="mdHZ">Открыть</button>' })
      + modeCard({ g: '🌀', c: '#5dff8f', n: 'Королевская битва', sub: 'Все равны, буря, ядра силы, выживает один', meta: (brOn() ? '<b>Идёт</b>' : 'ЧТ и ВС · 20:00') + ` · с ${BR_LV} ур.`, btns: '<button class="btnN gold" id="mdBR">Открыть</button>' });
    B.appendChild(box); $$('mdHZ').onclick = renderHZ; $$('mdBR').onclick = renderBR; };
  // календарь событий
  window.CAL_EXTRA = (window.CAL_EXTRA || []).concat([
    { id: 'hz', n: 'Арена героя', ic: '⚔', c: '#ffd36a', days: HZ_DAYS, h: HZ_H, m: HZ_M, dur: 40, need: 'lvl', lv: HZ_LV, d: 'Соло: бои по 4, затем сетка 1×1.' },
    { id: 'br', n: 'Королевская битва', ic: '🌀', c: '#5dff8f', days: BR_DAYS, h: BR_H, m: BR_M, dur: 20, need: 'lvl', lv: BR_LV, d: 'Соло: все равны, буря, ядра силы.' },
  ]);
  window.SEV = { hzOpen, brOpen, renderHZ, renderBR, renderShop, hzJoin, brJoin, get HZ() { return HZ; }, get HF() { return HF; }, get BR() { return BR; }, hzEndFight, brEnd };
})();
