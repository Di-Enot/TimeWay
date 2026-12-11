/* ============ ГЛАВЫ РАЙОНОВ · ЕЖЕДНЕВНЫЕ ЦЕПОЧКИ · ТАЙНИКИ · ПЛОТНОСТЬ МОБОВ (10.12.2026) ============
   Подключается в самом конце страницы (dev/build.py), когда объявлены все системы игры.
   1) Глава в каждом из 9 районов стоит у станции. У него: ежедневная цепочка района (5 шагов), тайники района, услуги клана-владельца.
   2) Ежедневная цепочка: открывается, когда сюжет района пройден. Сброс в 00:00 МСК. Прогресс — P.dch[район].
   3) Тайники: по 8 на район, в глухих закутках у стен. Видно только вплотную, открыть — постоять рядом 1 с.
      Награды: за тайник, за все 8 в районе, за все 72 — 💎1000 и титул «Хранитель тайн». Раз на персонажа (P.hid).
   4) Плотность мобов: в районе, где стоит герой, обычных мобов в стаях ×1,8, возрождение почти сразу (0,5 с). */
/* ---------- миграция нумерации заданий ---------- */
// 10.12: подземелья открываются в конце Складов и Делового — в сюжет добавлены 2 задания («Склад Хэйхэ», «Визит в MorningStar»).
// Старые сохранения, стоящие дальше этих мест, сдвигаем на 1–2 задания вперёд (P.qv2 — сохранение уже в новой нумерации).
{ const blank = () => ({ c: 0, stage: 0, started: false });
  const _lg = loadGame; loadGame = function (d) {
    try { if (d && d.P && !d.P.qv2 && typeof d.qi === 'number' && Array.isArray(d.qs)) {
      if (d.qi >= CHRONO.QB0 - 1) { d.qs.splice(CHRONO.QB0 - 1, 0, blank()); d.qi++; }
      if (d.qi >= CHRONO.QL0 - 1) { d.qs.splice(CHRONO.QL0 - 1, 0, blank()); d.qi++; } } } catch (e) {}
    const r = _lg.apply(this, arguments); P.qv2 = 1; return r; };
  const _sg = startGame; startGame = function () { const r = _sg.apply(this, arguments); P.qv2 = 1; return r; }; }

(function () {
  const DIDS = ['u7', 'rust', 'docks', 'biz', 'lantern', 'park', 'metro', 'tower', 'core'];
  const DN = { u7: 'Ю-7', rust: 'Ржавый ряд', docks: 'Склады', biz: 'Деловой квартал', lantern: 'Квартал Фонарей', park: 'Мёртвый парк', metro: 'Глубокое метро', tower: 'Шпили MorningStar', core: 'Хроно-ядро' };
  const DG = { u7: 'Ю-7', rust: 'Ржавого ряда', docks: 'Складов', biz: 'Делового квартала', lantern: 'Квартала Фонарей', park: 'Мёртвого парка', metro: 'Глубокого метро', tower: 'Шпилей', core: 'Хроно-ядра' };
  const DHK = d => (d === 'tower' ? 'spires' : d); // ключ района у Стратега и Глав
  const TOP = { u7: 11, rust: 22, docks: 33, biz: 44, lantern: 55, park: 66, metro: 77, tower: 88, core: 99 };
  const C = window.CHRONO || {};
  const storyPast = { u7: () => qi >= QR0, rust: () => qi >= C.QD0, docks: () => qi >= C.QB0, biz: () => qi >= C.QL0, lantern: () => qi >= C.QP0,
    park: () => qi >= C.QM0, metro: () => qi >= C.QT0, tower: () => qi >= C.QC0, core: () => !!P.storyDone };
  const MOBT = { docks: ['thug', 'smug', 'loader', 'eel'], biz: ['guard', 'courier', 'cmage', 'moth'], lantern: ['triad', 'knife', 'wisp', 'centi'], park: ['warden', 'wildyk', 'spore', 'tbug'],
    metro: ['cyworker', 'tdrone', 'imag', 'techo'], tower: ['storm', 'sniper', 'sdrone', 'tshard'], core: ['legion', 'chound', 'cwatch', 'pshard'] };
  const ELITE = { u7: ['hound', () => POS.hound], rust: ['golem', () => POS.golem], docks: ['crane', () => POS.crane], biz: ['audit', () => POS.audit], lantern: ['shishi', () => POS.shishi],
    park: ['gardener', () => POS.gardener], metro: ['krot', () => POS.krot], tower: ['titan', () => POS.titan], core: ['vorb', () => POS.vorb] };
  const dOf = y => { try { return districtOf(y); } catch (e) { return ''; } };
  const here = () => { const d = dOf(P.y); return d === 'sklad' ? 'u7' : d; };
  const day = () => (typeof DL_DAY === 'function' ? DL_DAY() : new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10));
  const hsh = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  const say1 = (who, t) => { try { S.dlgQueue.push([who, t]); if (typeof pumpDialog === 'function' && !S.dialog) pumpDialog(); } catch (e) {} };
  const stationOf = d => { try { if (d === 'u7') return POS.u7Station; if (d === 'rust') return POS.rStation; const R = C.DREG && C.DREG[d]; return R && R.station ? R.station() : null; } catch (e) { return null; } };

  /* ---------- 4) плотность мобов ---------- */
  { const _as = addSpawner; addSpawner = function (sp) {
      const d0 = MOBS[sp.type] || {};
      if (sp.area && !d0.elite && !d0.boss && !sp.dch) { const bm = sp.max, br = sp.re, cy = (sp.area[1] + sp.area[3]) / 2;
        Object.defineProperty(sp, 'max', { configurable: true, get: () => (S.started && dOf(cy) === dOf(P.y) ? Math.ceil(bm * 1.8) : bm), set: v => {} });
        Object.defineProperty(sp, 're', { configurable: true, get: () => (S.started && dOf(cy) === dOf(P.y) ? Math.min(br, 0.5) : br), set: v => {} }); }
      return _as.call(this, sp); }; }

  /* ---------- 2) ежедневные цепочки ---------- */
  function plan(d) { const r = hsh(d + day()); const T = MOBT[d];
    const dd = y => (dOf(y) === 'sklad' ? 'u7' : dOf(y)), vis = n => { try { return npcVisible(n); } catch (e) { return true; } };
    const npcs = NPCS.filter(n => n.p && dd(n.p[1]) === d && !n.head && !/^Глава/.test(n.n) && vis(n));
    const res = npcs.length ? npcs[Math.floor(r * 997) % npcs.length].n : null;
    const a = T ? T[Math.floor(r * 4)] : null, b = T ? T[(Math.floor(r * 4) + 1 + Math.floor(r * 31) % 3) % 4] : null;
    const st = [];
    st.push(a ? { k: 'kill', t: a, n: 25 } : { k: 'kill', t: null, n: 25 });
    st.push(b ? { k: 'kill', t: b, n: 25 } : { k: 'kill', t: null, n: 30 });
    if (res) st.push({ k: 'talk', npc: res, n: 1 });
    st.push({ k: 'elite', t: ELITE[d][0], n: 1 });
    st.push({ k: 'kill', t: null, n: 40 });
    return st; }
  function CH(d) { const A = P.dch || (P.dch = {}); let c = A[d]; if (!c || c.d !== day()) c = A[d] = { d: day(), st: 0, c: 0, done: false, plan: plan(d) }; return c; }
  const open = d => { try { return storyPast[d](); } catch (e) { return false; } };
  const mobN = t => (t && MOBS[t] ? MOBS[t].name : 'монстров');
  function stepTxt(d, s) { if (!s) return '';
    if (s.k === 'kill') return s.t ? `Убей: ${mobN(s.t)} ×${s.n}` : `Зачисти район: убей ${s.n} монстров`;
    if (s.k === 'talk') return `Отнеси весточку: ${s.npc}`;
    if (s.k === 'elite') return `Победи элиту района: ${mobN(s.t)}`; return ''; }
  const expK = d => Math.max(0.25, Math.min(1, (TOP[d] + 15 - P.lvl) / 15));
  const stepExp = d => Math.max(20, Math.round(expNeed(P.lvl) * 0.03 * expK(d)));
  const FINAL = { u7: [['cells', 20]], rust: [['scrap', 150]], docks: [['t1', 15]], biz: [['t2', 10]], lantern: [['t2', 15]], park: [['t3', 6]], metro: [['t3', 10], ['cata', 1]], tower: [['t3', 14], ['cata', 1]], core: [['t4', 4], ['cata', 1], ['elix', 1]] };
  const MAT = { cells: '⚡ энергоячейки', scrap: '🔩 сталь', t1: 'хроносталь', t2: 'очищенная хроносталь', t3: 'звёздная хроносталь', t4: 'хроносталь Разлома', cata: 'катализатор горна', elix: 'хроно-эликсир' };
  function giveMat(k, n) { if (k === 'cells') P.cells = (P.cells || 0) + n; else if (k === 'scrap') P.scrap = (P.scrap || 0) + n; else if (k === 'cata') P.cata = (P.cata || 0) + n;
    else if (k === 'elix') P.elix = (P.elix || 0) + n; else if (/^t\d$/.test(k)) { P.steel = P.steel || {}; P.steel[k] = (P.steel[k] || 0) + n; } return `${MAT[k]} ×${n}`; }
  function next(d) { const c = CH(d); if (c.done) return; const ex = stepExp(d); try { addExp(ex); addCoins(Math.round(800 * (1 + TOP[d] / 20))); } catch (e) {}
    c.st++; c.c = 0;
    if (c.st >= c.plan.length) { c.done = true; const out = [];
      try { addExp(Math.round(expNeed(P.lvl) * 0.15 * expK(d))); } catch (e) {} P.gems = (P.gems || 0) + 10; out.push('💎10');
      for (const [k, n] of FINAL[d]) out.push(giveMat(k, n)); try { if (typeof dlBox === 'function') out.push(dlBox()); } catch (e) {}
      say1(headName(d), 'Район тебе обязан. Завтра будут новые дела — заходи.');
      if (BOSS[d] && MOBS[BOSS[d][0]]) say1(headName(d), `И ещё. ${MOBS[BOSS[d][0]].name} снова поднял голову. Хочешь настоящей драки — реванш в списке заданий.`);
      toast(`🏁 Ежедневная цепочка «${DN[d]}» выполнена: ${out.join(' · ')}`, 5); try { SFX.play('win'); } catch (e) {} }
    else toast(`✔ ${DN[d]} · шаг ${c.st}/${c.plan.length} · опыт +${ex}. Дальше: ${stepTxt(d, c.plan[c.st])}`, 3);
    try { renderQuest(); saveGame(true); } catch (e) {} if (S.panel && S.panel.startsWith('首')) openHead(d); }
  const cur = d => { const c = CH(d); return c.done ? null : c.plan[c.st]; };
  // учёт убийств
  { const _km = killMob; killMob = function (m) { const was = m && !m.dead; const r = _km.apply(this, arguments);
      try { if (was && m.dead && S.started) { const d = dOf(m.y) === 'sklad' ? 'u7' : dOf(m.y); if (DIDS.includes(d) && open(d)) { const s = cur(d);
        if (s && ((s.k === 'kill' && (!s.t || s.t === m.type) && !(m.d && m.d.boss)) || (s.k === 'elite' && m.type === s.t))) { const c = CH(d); c.c++; if (c.c >= s.n) next(d); else renderQuest(); } } } } catch (e) {}
      return r; }; }
  // «весточка» — подойти к жителю
  setInterval(() => { try { if (!S.started || P.dead) return; const d = here(); if (!DIDS.includes(d) || !open(d)) return; const s = cur(d); if (!s || s.k !== 'talk') return;
    const n = NPCS.find(x => x.n === s.npc); if (n && dist(n.p[0], n.p[1], P.x, P.y) < 2.6) { say1(n.n, 'От Главы? Спасибо, передам своим. Скажи ему — всё спокойно.'); next(d); } } catch (e) {} }, 600);
  // элита района на шаг «элита»; в Ю-7 и Ржавом ряду — свои стаи для шагов «убей»
  { const _ss = setupSpawners; setupSpawners = function () { _ss.apply(this, arguments);
      for (const d of DIDS) { const [t, pf] = ELITE[d]; if (!MOBS[t]) continue;
        addSpawner({ type: t, lvl: TOP[d], max: 1, pts: [snapStand(pf())], re: 4, dch: 1, on: () => { if (!S.started || !open(d)) return false; const s = cur(d); return !!s && s.k === 'elite' && here() === d; } }); }
      const zb = zid => { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; const zi = Z[zid]; if (zi == null) return null; for (let i = 0; i < grid.length; i++) if (zoneOf[i] === zi && grid[i] === 1) { const x = i % MW, y = (i / MW) | 0; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } return x1 < 0 ? null : [x0, y0, x1, y1]; };
      for (const [d, t, zid] of [['u7', 'bug', 'play'], ['u7', 'scout', 'hub'], ['rust', 'scav', 'market'], ['rust', 'welder', 'works']]) { const a = zb(zid); if (!a) continue;
        addSpawner({ type: t, lvl: TOP[d] - 1, max: 6, area: a, re: 1, dch: 1, on: () => { if (!S.started || !open(d) || here() !== d) return false; const s = cur(d); return !!s && s.k === 'kill'; } }); } }; }
  function go(d) { const s = cur(d); if (!s) return; closePanel();
    let tgt = null;
    if (s.k === 'talk') { const n = NPCS.find(x => x.n === s.npc); if (n) tgt = [n.p[0], n.p[1] + 1.2]; }
    else if (s.k === 'elite') tgt = ELITE[d][1]();
    else { let best = null, bd = 1e9; for (const sp of S.spawners) { if (!sp.area || !sp.on()) continue; if (s.t && sp.type !== s.t) continue; const cx = (sp.area[0] + sp.area[2]) / 2, cy = (sp.area[1] + sp.area[3]) / 2; if ((dOf(cy) === 'sklad' ? 'u7' : dOf(cy)) !== d) continue; const dd = dist(cx, cy, P.x, P.y); if (dd < bd) { bd = dd; best = [cx, cy]; } } tgt = best; }
    if (here() !== d) { toast(`Сначала доберись до района «${DN[d]}»: карта → «Карта мира»`, 3); if (!tgt) return; }
    if (!tgt) { S.auto = true; renderAuto(); return toast('Бей врагов рядом — автобой включён', 2); }
    S.autoQuest = false; P.target = null; P.attackIntent = false; S.manualUntil = S.time + 2; S.auto = s.k !== 'talk'; try { renderAuto(); } catch (e) {}
    try { moveTo(tgt[0], tgt[1]); } catch (e) { try { subGo = tgt; subWalk(); } catch (e2) {} } }
  // строка в панели заданий — для района, где стоит герой
  { const _rq = renderQuest; renderQuest = function () { _rq.apply(this, arguments); try { const l = $('qlist'); if (!l || !S.started || (typeof inDungeon === 'function' && inDungeon())) return;
      const d = here(); if (!DIDS.includes(d) || !open(d)) return; const c = CH(d); if (c.done) return; const s = c.plan[c.st], b = document.createElement('button'); b.className = 'qitem'; b.style.borderColor = '#7fd8ff';
      b.innerHTML = `<span class="t" style="color:#7fd8ff">[Ежедневно · ${DN[d]}] ${c.st + 1}/${c.plan.length}</span><br><span class="d">${stepTxt(d, s)}${s.k === 'talk' ? '' : ' ' + c.c + '/' + s.n}</span>`;
      b.onclick = () => go(d); l.appendChild(b); } catch (e) {} }; }

  /* ---------- 2б) реванш с боссом района (11.12.2026) ----------
     Открывается, когда ежедневная цепочка района на сегодня выполнена. Босс встаёт на свою сюжетную точку
     на уровне героя (не ниже сюжетного), победа — раз в день: 20% уровня опыта, 💎15, кредиты, материалы района.
     Отметка «побеждён сегодня» — CH(d).boss, сбрасывается вместе с цепочкой в 00:00 МСК. */
  const BOSS = { u7: ['k9', () => POS.k9, 10], rust: ['ganzo', () => POS.ganzo, 20], docks: ['syhei', () => POS.syhei, 31], biz: ['wen', () => POS.wen, 42],
    lantern: ['lunhun', () => POS.lunhun, 53], park: ['sairen', () => POS.sairen, 64], metro: ['gulei', () => POS.gulei, 75], tower: ['semin', () => POS.semin, 86], core: ['aurora', () => POS.aurora, 96] };
  const rmLvl = d => Math.max(BOSS[d][2], Math.min(500, P.lvl || 1));
  const rmOpen = d => { try { if (!open(d) || !BOSS[d] || !MOBS[BOSS[d][0]]) return false; const c = CH(d); return c.done && !c.boss; } catch (e) { return false; } };
  function rmWin(d) { const c = CH(d); if (c.boss) return; c.boss = true; const out = [];
    try { const ex = Math.round(expNeed(P.lvl) * 0.2); addExp(ex); out.push('опыт +' + ex); addCoins(Math.round(1500 * (1 + TOP[d] / 20))); } catch (e) {}
    P.gems = (P.gems || 0) + 15; out.push('💎15'); for (const [k, n] of FINAL[d]) out.push(giveMat(k, n));
    say1(headName(d), `${MOBS[BOSS[d][0]].name} повержен ещё раз. Район спит спокойно — до завтра.`);
    toast(`👑 Реванш · ${DN[d]}: ${out.join(' · ')}`, 5); try { SFX.play('win'); } catch (e) {}
    try { renderQuest(); saveGame(true); } catch (e) {} }
  { const _ss = setupSpawners; setupSpawners = function () { _ss.apply(this, arguments);
      for (const d of DIDS) { if (!BOSS[d] || !MOBS[BOSS[d][0]]) continue; let pt; try { pt = snapStand(BOSS[d][1]()); } catch (e) { continue; } if (!pt) continue;
        const sp = { type: BOSS[d][0], lvl: BOSS[d][2], max: 1, pts: [pt], re: 4, dch: 1, rm: d, on: () => !!S.started && here() === d && rmOpen(d) };
        Object.defineProperty(sp, 'lvl', { configurable: true, get: () => rmLvl(d), set: v => {} });
        addSpawner(sp); } }; }
  { const _km = killMob; killMob = function (m) { const was = m && !m.dead; const r = _km.apply(this, arguments);
      try { if (was && m.dead && m.sp && m.sp.rm && S.started) rmWin(m.sp.rm); } catch (e) {} return r; }; }
  { const _rq = renderQuest; renderQuest = function () { _rq.apply(this, arguments); try { const l = $('qlist'); if (!l || !S.started || (typeof inDungeon === 'function' && inDungeon())) return;
      const d = here(); if (!DIDS.includes(d) || !rmOpen(d)) return; const b = document.createElement('button'); b.className = 'qitem'; b.style.borderColor = '#ff3ea5';
      b.innerHTML = `<span class="t" style="color:#ff3ea5">[Реванш · ${DN[d]}]</span><br><span class="d">Победи: ${MOBS[BOSS[d][0]].name} · ур. ${rmLvl(d)}</span>`;
      b.onclick = () => { closePanel(); S.autoQuest = false; P.target = null; P.attackIntent = false; S.manualUntil = S.time + 2; S.auto = true; try { renderAuto(); } catch (e) {}
        const p = BOSS[d][1](); try { moveTo(p[0], p[1]); } catch (e) {} };
      l.appendChild(b); } catch (e) {} }; }

  /* ---------- 3) тайники ---------- */
  const PER = 8, SEE = 2.6, REACH = 1.25, HOLD = 1.0;
  const REGS = () => [{ id: 'u7', y0: OY, y1: OY2, land: POS.respawn }, { id: 'rust', y0: OY2, y1: 304, land: POS.rLand || POS.rStation }]
    .concat((window.NEW_DISTRICTS_REG || []).map(r => ({ id: r.id, y0: r.y0, y1: r.y1, land: C.DREG && C.DREG[r.id] && C.DREG[r.id].land ? C.DREG[r.id].land() : null })));
  const CL = []; let built = false;
  function build() { if (built) return; built = true;
    const SKIP = { block: 1, sklad: 1, skarena: 1, torii: 1 };
    const avoid = []; // жители, точки заданий, ворота, станции
    for (const n of NPCS) if (n.p) avoid.push([n.p[0], n.p[1], 7]);
    for (const q of Q) if (q.pos) avoid.push([q.pos[0], q.pos[1], 6]);
    for (const k in POS) { const p = POS[k]; if (Array.isArray(p) && typeof p[0] === 'number') avoid.push([p[0], p[1], 5]); }
    for (const R of REGS()) { if (!R.land) continue;
      // достижимые клетки района (заливка от точки въезда)
      const seen = new Uint8Array(MW * (R.y1 - R.y0)), qx = [], s0 = [Math.floor(R.land[0]), Math.floor(R.land[1])];
      const ok = (x, y) => x > 0 && x < MW - 1 && y >= R.y0 && y < R.y1 && grid[idx(x, y)] === 1;
      if (!ok(s0[0], s0[1])) { let f = false; for (let r = 1; r < 5 && !f; r++) for (let dy = -r; dy <= r && !f; dy++) for (let dx = -r; dx <= r && !f; dx++) if (ok(s0[0] + dx, s0[1] + dy)) { s0[0] += dx; s0[1] += dy; f = true; } }
      qx.push(s0); seen[(s0[1] - R.y0) * MW + s0[0]] = 1; const cand = [];
      while (qx.length) { const [x, y] = qx.pop();
        const z = ZONES[zoneOf[idx(x, y)]], road = z && /road|^bwalk$|^tgal$/.test(z.id);
        if (z && !SKIP[z.id] && !z.id.startsWith('ia_') && !gateTile[idx(x, y)] && !road) {
          let w = 0, w1 = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { if (!dx && !dy) continue; const wall = grid[idx(x + dx, y + dy)] !== 1; if (wall) { w++; if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) w1++; } }
          if (w >= 11 && w1 >= 3 && w1 <= 6) cand.push([x, y, w + hsh(x + ':' + y) * 2]); }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!ok(nx, ny)) continue; const k = (ny - R.y0) * MW + nx; if (seen[k]) continue; seen[k] = 1; qx.push([nx, ny]); } }
      cand.sort((a, b) => b[2] - a[2]); const pick = [];
      for (let gap = 16; gap >= 8 && pick.length < PER; gap -= 4) for (const c of cand) { if (pick.length >= PER) break;
        if (avoid.some(a => dist(a[0], a[1], c[0] + 0.5, c[1] + 0.5) < a[2])) continue; if (pick.some(p => dist(p[0], p[1], c[0], c[1]) < gap)) continue; pick.push(c); }
      for (const [x, y] of pick) CL.push({ x: x + 0.5, y: y + 0.5, k: R.id + ':' + x + '_' + y, r: R.id, z: zoneOf[idx(x, y)] }); } }
  const HS = () => { const h = P.hid || (P.hid = { f: {}, rd: {}, all: 0 }); h.f = h.f || {}; h.rd = h.rd || {}; return h; };
  const found = c => !!HS().f[c.k];
  const regCnt = rid => { build(); const L = CL.filter(c => c.r === rid); return [L.filter(found).length, L.length]; };
  const allCnt = () => { build(); return [CL.filter(found).length, CL.length]; };
  try { if (typeof TITLES === 'object' && !TITLES.tainik) TITLES.tainik = { n: 'Хранитель тайн', st: { atk: 60, hp: 600, def: 30 }, src: 'найти все тайники 9 районов' }; } catch (e) {}
  const REGB = { u7: [['cells', 30]], rust: [['scrap', 300]], docks: [['t1', 30]], biz: [['t2', 25]], lantern: [['t2', 35]], park: [['t3', 15]], metro: [['t3', 25]], tower: [['t3', 35], ['cata', 1]], core: [['t4', 10], ['cata', 2]] };
  function openCache(c) { const h = HS(); if (h.f[c.k]) return; h.f[c.k] = Date.now();
    const lv = P.lvl || 1, cr = 400 + lv * 25, ex = Math.max(15, Math.round(expNeed(lv) * 0.04)), out = ['кредиты +' + cr.toLocaleString('ru-RU'), 'опыт +' + ex];
    try { addCoins(cr); addExp(ex); } catch (e) {} if (hsh(c.k) < 0.35) { P.gems = (P.gems || 0) + 10; out.push('💎10'); }
    const [rf, rt] = regCnt(c.r), [af, at] = allCnt();
    try { floatText(c.x, c.y - 0.3, '宝 ТАЙНИК', '#ffd36a', true); if (window.VFX) { const s2 = { fl: 'spark', c: '#ffd36a', c2: '#fff6d8' }; VFX.vRing(c.x, c.y, 1.2, s2, 0.45, 1); VFX.spk(c.x, c.y, 0.4, 16, 3, s2); } } catch (e) {}
    try { SFX.play('loot'); } catch (e) {}
    let msg = `宝 Тайник найден · ${DN[c.r]} ${rf}/${rt} · ${out.join(', ')}`;
    if (rf === rt && !h.rd[c.r]) { h.rd[c.r] = 1; const big = 8000 + lv * 300, o2 = ['💎150', 'кредиты +' + big.toLocaleString('ru-RU')]; P.gems = (P.gems || 0) + 150; try { addCoins(big); } catch (e) {}
      for (const [k, n] of REGB[c.r]) o2.push(giveMat(k, n)); msg = `🏆 Все тайники района «${DN[c.r]}» найдены! ${o2.join(' · ')}`; try { SFX.play('win'); } catch (e) {} }
    if (af === at && !h.all) { h.all = 1; P.gems = (P.gems || 0) + 1000; try { grantTitle('tainik'); } catch (e) {} msg = `👑 Найдены ВСЕ ${at} тайников города! 💎1000 и титул «Хранитель тайн»`; try { SFX.play('level'); } catch (e) {} }
    toast(msg, 5); try { log(msg); renderHud(); saveGame(true); } catch (e) {} }
  // обыск: постоять рядом HOLD секунд
  let srch = null, tk = 0, lx = 0, ly = 0;
  { const _u = update; update = function (dt) { _u.apply(this, arguments); tk += dt; if (tk < 0.1) return; const st = tk; tk = 0;
      try { if (!S.started || P.dead || (typeof inInstance === 'function' && inInstance())) { srch = null; return; } build(); const h = HS();
        const moved = Math.hypot(P.x - lx, P.y - ly) > 0.05; lx = P.x; ly = P.y; let near = null;
        for (const c of CL) { if (h.f[c.k]) continue; if (dist(c.x, c.y, P.x, P.y) < REACH) { near = c; break; } }
        if (!near) { srch = null; return; } if (!srch || srch.c !== near || moved) srch = { c: near, t: 0 };
        srch.t += st; if (srch.t >= HOLD) { srch = null; openCache(near); } } catch (e) {} }; }
  const _cd = window.cacheDraw; window.cacheDraw = function (R) { try { if (_cd) _cd(R); if (!S.started) return; build(); const h = HS(), tm = S.time;
      for (const c of CL) { if (h.f[c.k]) continue; const d = dist(c.x, c.y, P.x, P.y); if (d > SEE) continue;
        const a = Math.min(1, (SEE - d) / 1.6), pul = 0.5 + 0.5 * Math.sin(tm * 5 + c.x);
        ctx.globalAlpha = a * (0.25 + 0.35 * pul); circleG(c.x, c.y, 0.3 + 0.08 * pul, 'rgba(255,211,106,0.18)', '#ffd36a', 1);
        ctx.globalAlpha = 1; } } catch (e) { ctx.globalAlpha = 1; } };
  // подпись поверх стен — только вплотную
  if (typeof drawAim === 'function') { const _da = drawAim; drawAim = function () { _da.apply(this, arguments); try { if (!S.started) return; const h = HS();
      for (const c of CL) { if (h.f[c.k]) continue; const d = dist(c.x, c.y, P.x, P.y); if (d > REACH + 0.5) continue; const p = proj(c.x, c.y, 1.6);
        ctx.font = "800 12px 'Exo 2', sans-serif"; ctx.textAlign = 'center'; const tx = srch && srch.c === c ? `宝 Обыскиваю… ${Math.round(srch.t / HOLD * 100)}%` : '宝 Тайник рядом — постой секунду';
        ctx.fillStyle = '#000'; ctx.fillText(tx, p[0] + 1, p[1] + 1); ctx.fillStyle = '#ffd36a'; ctx.fillText(tx, p[0], p[1]); } } catch (e) {} }; }
  { const _rh = renderHud; renderHud = function () { const r = _rh.apply(this, arguments); try { const el = document.getElementById('mmLabel'), d = here(); if (el && DIDS.includes(d) && !/宝/.test(el.textContent)) { const [f, n] = regCnt(d); if (n) el.textContent += ` · 宝 ${f}/${n}`; } } catch (e) {} return r; }; }
  function sideOf(c) { const z = ZONES[c.z]; let sx = 0, sy = 0, n = 0; for (let i = 0; i < grid.length; i += 3) if (zoneOf[i] === c.z) { sx += i % MW; sy += (i / MW) | 0; n++; }
    if (!n) return ''; const dx = c.x - sx / n, dy = c.y - sy / n; if (Math.hypot(dx, dy) < 4) return 'в середине'; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'на востоке' : 'на западе') : (dy > 0 ? 'на юге' : 'на севере'); }
  const zn = c => (ZONES[c.z] ? ZONES[c.z].name : '?');

  /* ---------- 1) главы районов ---------- */
  const headName = d => { const H = typeof DH === 'object' ? DH[DHK(d)] : null; return 'Глава ' + (H ? H.n : DG[d]); };
  function openHead(d) { const c = open(d) ? CH(d) : null, H = typeof DH === 'object' ? DH[DHK(d)] : null, [rf, rt] = regCnt(d), [af, at] = allCnt(), h = HS();
    let x = `<p class="hk-note">Глава ${DG[d]}${H ? ' — <b>' + H.n + '</b>' : ''}. Каждый день — новые дела для района, а ещё он знает, где горожане прячут тайники.</p>`;
    x += `<div class="kt-h">Ежедневная цепочка · ${DN[d]}</div>`;
    if (!c) x += `<p class="hk-note">Откроется, когда пройдёшь сюжет района «${DN[d]}».</p>`;
    else { x += c.plan.map((s, i) => `<div class="ci-card" style="opacity:${i < c.st || c.done ? 0.55 : 1}">${i < c.st || c.done ? '✓' : i === c.st ? '▶' : '·'} ${i + 1}. ${stepTxt(d, s)}${i === c.st && !c.done && s.k !== 'talk' ? ` — ${c.c}/${s.n}` : ''}</div>`).join('');
      x += `<p class="hk-note">За шаг — опыт и кредиты. За всю цепочку: 💎10, ${FINAL[d].map(([k, n]) => MAT[k] + ' ×' + n).join(', ')} и сундук. Сброс в 00:00 МСК.</p>`;
      x += c.done ? `<p class="hk-note" style="color:#3ddc84">Сегодня всё сделано. Завтра — новые дела.</p>` : `<button class="btnN gold" id="hdGo">▶ К делу: ${stepTxt(d, c.plan[c.st])}</button>`; }
    x += `<div class="kt-h">宝 Тайники района · ${rf}/${rt}</div>`;
    x += `<p class="hk-note">Тайники спрятаны в глухих закутках у стен — с дороги их не видно. Подойди вплотную и постой секунду. За все ${rt} в районе: 💎150, кредиты и ${REGB[d].map(([k, n]) => MAT[k] + ' ×' + n).join(', ')}. За все ${at} в городе: 💎1000 и титул «Хранитель тайн». Найдено в городе: ${af}/${at}.</p>`;
    const L = CL.filter(q => q.r === d && !h.f[q.k]); if (L.length) x += `<p class="hk-note">Слухи: ${L.map(q => `«${zn(q)}» — ${sideOf(q)}`).join(' · ')}</p>`; else if (rt) x += `<p class="hk-note" style="color:#3ddc84">Все тайники района найдены.</p>`;
    if (H && typeof renderDH === 'function') x += `<button class="btnN" id="hdClan">首 Услуги для клана-владельца района</button>`;
    openPanel('首 ' + headName(d), x); const g = $('hdGo'); if (g) g.onclick = () => go(d); const k = $('hdClan'); if (k) k.onclick = () => renderDH(DHK(d)); }
  function placeHeads() { for (const d of DIDS) { const ex = NPCS.find(n => n.dist === d && /^Глава/.test(n.n) || n.head === d);
      if (ex) { ex.head = d; ex.act = () => openHead(d); ex.r = 'глава района · ежедневные дела · тайники'; ex.l = () => [open(d) ? (CH(d).done ? 'Сегодня ты район выручил. Завтра заходи.' : 'Есть дела для района. Подойди — расскажу.') : 'Пройди сюжет района — тогда поговорим о делах.']; continue; }
      const st = stationOf(d); if (!st) continue; const H = typeof DH === 'object' ? DH[DHK(d)] : null; let p = st;
      for (const [dx, dy] of [[3, 2], [-3, 2], [3, -2], [-3, -2], [4, 0], [-4, 0], [0, 3]]) { const q = [st[0] + dx, st[1] + dy]; if (canStand(q[0], q[1], 0.4)) { p = q; break; } }
      NPCS.push({ n: 'Глава ' + DG[d] + (H ? ' ' + H.n : ''), r: 'глава района · ежедневные дела · тайники', dist: d, head: d, p: snapStand(p), c: '#ffd36a', look: 'old', bub: null, bt: -10, k: 0,
        l: () => [open(d) ? 'Есть дела для района. Подойди — расскажу.' : 'Пройди сюжет района — тогда поговорим о делах.'], act: () => openHead(d) }); } }
  placeHeads();
  // карта Стратега: Главы новых районов теперь стоят на местах
  if (typeof renderTR === 'function') { const _tr = renderTR; renderTR = function () { _tr.apply(this, arguments); try { $('panelBody').querySelectorAll('.tr-d').forEach((el, i) => { const D = TR_D[i]; const id = D.id === 'spires' ? 'tower' : D.id; const old = el.onclick;
        el.onclick = () => { if (here() === id) return openHead(id); toast(`${headName(id)} ждёт в районе «${D.n}» у станции`, 3); if (old && !dOf(P.y)) old(); }; }); } catch (e) {} }; }
  // значок 首 над Главой, у которого есть невыполненные дела
  { const _dn = typeof drawAim === 'function' ? drawAim : null; if (_dn) drawAim = function () { _dn.apply(this, arguments); try { if (!S.started) return; const d = here(); if (!DIDS.includes(d) || !open(d) || CH(d).done) return;
      const n = NPCS.find(x => x.head === d); if (!n || dist(n.p[0], n.p[1], P.x, P.y) > 22) return; const p = proj(n.p[0], n.p[1], 2.4 + Math.sin(S.time * 4) * 0.1);
      ctx.font = "800 18px 'Russo One', sans-serif"; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText('!', p[0] + 1, p[1] + 1); ctx.fillStyle = '#7fd8ff'; ctx.fillText('!', p[0], p[1]); } catch (e) {} }; }

  window.CACHE = { get list() { build(); return CL; }, regCnt, allCnt, REG: REGS() };
  Object.assign(window.CHRONO || (window.CHRONO = {}), { openHead, dchGo: go, dchCH: CH, dchOpen: open, dchNext: next, cacheOpen: openCache, cacheBuild: build });
})();
