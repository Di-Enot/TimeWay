/* ============ УРОВНИ УМЕНИЙ, КУЛЬТИВАЦИЯ И ЗНАКИ v2 — этап 1 (решение Димы 14.12.2026, план — TimeWay-умения.md) ============
   Уровни умений 1–10: Свитки 卷 + кредиты, порог по уровню героя (с 28 до 150). Только после выбора пути на 25 ур.
   Уровень 11 — после выбора Мо/Сянь (Пробуждение V), уровень 12 — после Пробуждения VIII; нужны Талисманы 符 и Ядра 丹.
   Мо 魔: урон +25%, шанс крита +15%, вампиризм 6%, ульта — кровотечение. Сянь 仙: урон +10%, откат −15%, эффекты +40%, ульта — щит. На 12 — ×1,5.
   Знаки: ранги R/SR/SSR/UR (×1/×1,5/×2,2/×3), уровень качается Пылью ✦, 3 Знака +10 → ранг выше. Ключ в P.mons: 't:lv' (R) или 't:lv:r'.
   Гнёзда: огранка 0–10 (+5% силы Знака за уровень, Резцы 刻), 4-е гнездо — с 11 уровня умения. Печать теперь усиливает оглушения, замедления и баффы новых умений. */
(function () {
  const SKL_HERO = [0, 1, 28, 35, 45, 55, 70, 85, 100, 125, 150];
  const SKL_SCROLL = [0, 0, 1, 2, 3, 5, 7, 10, 14, 18, 24, 60, 120]; // цена перехода НА уровень L
  /* кредиты: ~1 час охоты на мобах (2 + 0,6 × ур.) × 600 убийств на уровне, где открывается шаг; 11 и 12 — крупные (доход на 250–400 ур. ~300–450 тыс. в день) */
  const SKL_COIN = L => L <= 10 ? Math.round((2 + 0.6 * SKL_HERO[L]) * 400 * (1 + L / 5) / 100) * 100 : L === 11 ? 600000 : 1500000;
  const CU_COST = { 11: { tal: 40, core: 3 }, 12: { tal: 100, core: 8 } };
  const RK = ['R', 'SR', 'SSR', 'UR'], RKK = { R: 1, SR: 1.5, SSR: 2.2, UR: 3 }, RKC = { R: '#b8bdd0', SR: '#3d8bff', SSR: '#c07cff', UR: '#ffb547' };
  const DUST_V = { R: 3, SR: 8, SSR: 20, UR: 50 }, DUST_UP = { R: 5, SR: 10, SSR: 20, UR: 40 };
  const NM = { scroll: '卷 Свиток умения', tal: '符 Талисман культивации', core: '丹 Ядро культивации', dust: '✦ Пыль знаков', cut: '刻 Резец' };
  const R = () => { const r = P.skr || (P.skr = {}); for (const k in NM) if (typeof r[k] !== 'number') r[k] = 0; return r; };
  const LV = sid => { if (!Array.isArray(P.skl)) P.skl = [1, 1, 1, 1, 1, 1]; return P.skl[sid] || 1; };
  const CUTS = () => { if (!Array.isArray(P.sockCut)) P.sockCut = [[], [], [], [], [], []]; return P.sockCut; };
  const CUT = (sid, j) => (CUTS()[sid] || [])[j] || 0;
  const cult = () => P.fl && (P.fl.col === 'r' || P.fl.col === 'b') ? P.fl.col : null;
  const pathOn = () => P.sub != null && !P.subTry;
  const cuK = sid => { const L = LV(sid); return L >= 12 ? 1.5 : L >= 11 ? 1 : 0; };
  const pk = k => { const [t, lv, r] = k.split(':'); return { t, lv: +lv, r: r || 'R' }; };
  const mk = (t, lv, r) => t + ':' + lv + (r && r !== 'R' ? ':' + r : '');
  const pow = (lv, r, cut) => lv * (RKK[r || 'R'] || 1) * (1 + 0.05 * (cut || 0));
  const monTxt = (t, v) => t === 'dmg' ? `урон умения +${Math.round(v * 2)}%` : t === 'cd' ? `откат −${(v * 1.5).toFixed(1)}%` : `сила эффекта +${Math.round(v * 3)}%`;

  // ---- бонусы уровня умения и культивации
  function lvDmg(sid) { const L = LV(sid), c = cuK(sid), s = cult(); return (1 + 0.08 * (Math.min(L, 10) - 1)) * (1 + c * (s === 'r' ? 0.25 : s === 'b' ? 0.10 : 0)); }
  function lvCd(sid) { const L = LV(sid); return (L >= 5 ? 0.95 : 1) * (L >= 10 ? 0.95 : 1) * (cult() === 'b' ? 1 - 0.15 * cuK(sid) : 1); }
  function lvEff(sid) { return 1 + (cult() === 'b' ? 0.4 * cuK(sid) : 0); }
  const okSid = sid => typeof sid === 'number' && sid >= 0 && sid < 6;
  { const _d = skDmgK; skDmgK = function (sid) { return _d(sid) * (okSid(sid) ? lvDmg(sid) : 1); }; }
  { const _c = skCdK; skCdK = function (sid) { return _c(sid) * (okSid(sid) ? lvCd(sid) : 1); }; }
  { const _e = skEffK; skEffK = function (sid) { return _e(sid) * (okSid(sid) ? lvEff(sid) : 1); }; }

  // ---- Знаки: ранг и огранка в силе, 4-е гнездо
  { const _so = sockOpen; sockOpen = function (sid, j) { return j === 3 ? sid < P.unlocked && LV(sid) >= 11 : _so(sid, j); }; }
  monSum = function (sid, t) { return (P.monSock[sid] || []).reduce((a, m, j) => a + (m && m.t === t && sockOpen(sid, j) ? pow(m.lv, m.r, CUT(sid, j)) : 0), 0); };
  addMon = function (t, lv, n, r) { const k = mk(t, lv, r); P.mons[k] = (P.mons[k] || 0) + (n || 1); };
  const takeMon = k => { P.mons[k]--; if (P.mons[k] <= 0) delete P.mons[k]; };

  // ---- какое умение сейчас бьёт (для Печати и бонусов Мо)
  let CUR = -1;
  const withSid = (sid, fn, self, args) => { const p = CUR; CUR = sid; try { return fn.apply(self, args); } finally { CUR = p; } };
  { const _r = skRun; skRun = function (tp, ctx) { return withSid(ctx && okSid(ctx.sid) ? ctx.sid : CUR, _r, this, arguments); }; }
  { const _h = skHit; skHit = function (o, mult, X) { return withSid(X && okSid(X.sid) ? X.sid : CUR, _h, this, arguments); }; }
  { const _l = skLater; skLater = function (d, fn) { const s = CUR; return _l.call(this, d, function () { return withSid(s, fn, this, arguments); }); }; }
  { const _cs = castSkill; castSkill = function (slot) { const sid = P.slots[slot], c = okSid(sid) ? cuK(sid) : 0;
      const r = withSid(okSid(sid) ? sid : -1, _cs, this, arguments);
      if (r && sid === 5 && c && cult() === 'b') { P.shield = Math.max(P.shield || 0, P.maxHp * 0.15 * c); P.shieldT = Math.max(P.shieldT || 0, 5); floatText(P.x, P.y - .6, '仙 ЩИТ', '#3d8bff'); }
      return r; }; }
  // Печать (и Сянь): длительность оглушений, замедлений и баффов новых умений
  { const _s = skStun; skStun = function (o, t) { return _s.call(this, o, okSid(CUR) ? t * skEffK(CUR) : t); }; }
  { const _s = skSlow; skSlow = function (o, t) { return _s.call(this, o, okSid(CUR) ? t * skEffK(CUR) : t); }; }
  { const _b = skBuff; skBuff = function (k, t, v) { return _b.call(this, k, okSid(CUR) ? t * skEffK(CUR) : t, v); }; }
  // Мо: крит, вампиризм, кровотечение ульты
  { const _dd = dealDamage; dealDamage = function (m, mult, opts) {
      const sid = CUR, c = okSid(sid) ? cuK(sid) : 0;
      if (!c || cult() !== 'r' || !m || m.dead || (opts && (opts.dot || opts.basic))) return _dd.apply(this, arguments);
      const hp0 = m.hp; P.crit += 15 * c; let r; try { r = _dd.apply(this, arguments); } finally { P.crit -= 15 * c; }
      const done = Math.max(0, hp0 - Math.max(0, m.hp || 0));
      if (done > 0 && !P.dead) P.hp = Math.min(P.maxHp, P.hp + done * 0.06 * c);
      if (done > 0 && sid === 5 && !m.dead) m.cuBl = { u: S.time + 4, per: done * 0.3 * c / 8, acc: 0 };
      return r; }; }
  { const _u = update; update = function (dt) { const r = _u.apply(this, arguments);
      try { for (const m of S.mobs) { const b = m.cuBl; if (!b) continue; if (m.dead || S.time > b.u) { m.cuBl = null; continue; }
        b.acc += dt; while (b.acc >= 0.5 && !m.dead) { b.acc -= 0.5; dealDamage(m, b.per / Math.max(1, P.atk), { dot: 1, col: '#ff3e5e' }); } } } catch (e) {}
      return r; }; }

  // ---- ресурсы и награды
  function give(list, why) { const out = []; for (const [k, n] of list) if (n > 0) { R()[k] += n; out.push(NM[k] + ' ×' + n); }
    if (out.length) log((why ? why + ': ' : '') + out.join(', ')); return out; }
  function giveMon(r, why) { const t = ['dmg', 'cd', 'eff'][Math.floor(Math.random() * 3)]; addMon(t, 1, 1, r); const s = `Знак ${r} «${MON[t].n}»`; log((why ? why + ': ' : '') + s); toast(s, 2.5); return s; }
  { const _k = killMob; killMob = function (m) { const was = m && m.dead; const r = _k.apply(this, arguments);
      try { if (m && !was && m.dead) { const dc = dayCnt();
        if (m.dboss) { if ((m.fl || 0) > 0) give([['scroll', Math.random() < 0.5 ? 1 : 0], ['cut', Math.random() < 0.3 ? 1 : 0]], 'Босс подземелья'); } /* сюжетный 1-й этаж без выносливости — без наград */
        else if (m.d && (m.d.elite || m.d.boss) && !m.ep && (dc.skEl || 0) < 5 && Math.random() < 0.2) { dc.skEl = (dc.skEl || 0) + 1; give([['scroll', 1]]); } } } catch (e) {}
      return r; }; }
  { const _cq = completeQuest; completeQuest = function () { const i = qi, q = Q[i]; const r = _cq.apply(this, arguments);
      try { if (q && qs[i] && qs[i].done && !q.noExp) give([['scroll', 2]], 'Задание'); } catch (e) {} return r; }; }
  { const _ls = loopSweep; loopSweep = function () { const n0 = dayCnt().loop || 0; const r = _ls.apply(this, arguments);
      try { if ((dayCnt().loop || 0) > n0) { give([['scroll', 2]], 'Хронопетля'); if (Math.random() < 0.15) giveMon('SR', 'Хронопетля'); } } catch (e) {} return r; }; }
  { const _er = epResolve; epResolve = function (id) { const s = EW.L[id], was = s && s.res; const r = _er.apply(this, arguments);
      try { const l = EP_LOC.find(x => x.id === id), dc = dayCnt(); /* раз в день: первая взятая Гавань или Город; Город — шанс Ядра */
        if (s && !was && s.res && s.own === 'A' && l && l.t >= 1 && !dc.skEw) { dc.skEw = 1; give([['tal', 1], ['cut', 1], ['core', id === 'C' && Math.random() < 0.25 ? 1 : 0]], 'Война Эпох'); if (Math.random() < 0.1) giveMon('SSR', 'Война Эпох'); } } catch (e) {} return r; }; }
  window.SKUP = {
    tower(f) { if (f % 9) return []; /* только боссы Часов (каждый 9-й этаж), первое прохождение за карту недели */
      if (f === 108) giveMon('UR', 'Вершина Башни'); else if (Math.random() < 0.3) giveMon('SSR', 'Босс Часа'); else giveMon('SR', 'Босс Часа');
      return give([['scroll', 3], ['cut', 1], ['tal', f >= 54 ? 2 : 0], ['core', f >= 72 ? 1 : 0]], `Башня, босс ${f / 9}-го Часа`); },
    place(pl) { if (pl > 15) return [];
      const out = give([['scroll', 5], ['tal', pl <= 3 ? 5 : 2], ['core', pl === 1 ? 1 : 0]], 'Событие');
      out.push(giveMon(pl === 1 ? 'UR' : pl <= 3 ? 'SSR' : 'SR', 'Событие')); return out; },
    give, giveMon, R, LV,
  };

  // ---- прокачка умения
  function upInfo(sid) { const L = LV(sid), to = L + 1, R0 = R();
    if (!pathOn()) return { why: 'Уровни умений открываются после выбора пути на 25 ур.' };
    if (L >= 12) return { max: true };
    if (to === 11 && !cult()) return { why: 'Уровень 11 — после выбора культивации Мо или Сянь (Пробуждение V, 250 ур.)' };
    if (to === 12 && (P.awk || 0) < 8) return { why: 'Уровень 12 — после Пробуждения VIII (400 ур.)' };
    const need = { scroll: SKL_SCROLL[to], coins: SKL_COIN(to), tal: (CU_COST[to] || {}).tal || 0, core: (CU_COST[to] || {}).core || 0, hero: to <= 10 ? SKL_HERO[to] : 0 };
    const lack = [];
    if (need.hero && P.lvl < need.hero) lack.push(`ур. героя ${need.hero}`);
    if (R0.scroll < need.scroll) lack.push('Свитки');
    if (R0.tal < need.tal) lack.push('Талисманы');
    if (R0.core < need.core) lack.push('Ядра');
    if (P.coins < need.coins) lack.push('кредиты');
    return { to, need, lack }; }
  function doUp(sid) { const u = upInfo(sid); if (!u.to || u.lack.length) return toast(u.why || 'Не хватает: ' + u.lack.join(', '), 2.5);
    const R0 = R(); R0.scroll -= u.need.scroll; R0.tal -= u.need.tal; R0.core -= u.need.core; addCoins(-u.need.coins);
    P.skl[sid] = u.to; toast(`${CLS[P.cls].sk[sid]} — уровень ${u.to}${u.to === 11 ? ' (' + (cult() === 'r' ? '魔 Мо' : '仙 Сянь') + ')' : ''}`, 2.5);
    try { SFX.play('level'); } catch (e) {} saveGame(true); renderSkills(); renderKata(); }

  // ---- Знаки: Пыль, усиление, ранг
  const upCost = (lv, r) => DUST_UP[r] * lv;
  const dustOf = (lv, r) => Math.round(DUST_V[r] + 0.7 * DUST_UP[r] * lv * (lv - 1) / 2);
  function monRow(k) { const m = pk(k), M = MON[m.t], n = P.mons[k];
    const canRk = m.lv >= MON_MAX && m.r !== 'UR' && n >= 3;
    return `<div class="skrow"><div class="ic" style="border-color:${RKC[m.r]};color:${M.c}">${M.g}</div><div class="tx"><b style="color:${RKC[m.r]}">${m.r}</b> <b style="color:${M.c}">${M.n} +${m.lv}</b> ×${n}<br><span style="color:#9aa0b8">${monTxt(m.t, pow(m.lv, m.r))}</span></div>
      <button class="btnN gold" data-mon2="${k}">Вставить</button>${m.lv < MON_MAX ? `<button class="btnN" data-mupk="${k}">✦${upCost(m.lv, m.r)}</button>` : ''}<button class="btnN" data-mdis="${k}">→✦${dustOf(m.lv, m.r)}</button>${canRk ? `<button class="btnN gold" data-mrk="${k}">3→${RK[RK.indexOf(m.r) + 1]}</button>` : ''}</div>`; }
  monPicker = function (sid, j) {
    const cur = (P.monSock[sid] || [])[j], cut = CUT(sid, j), R0 = R(), keys = Object.keys(P.mons).filter(k => P.mons[k] > 0)
      .sort((a, b) => { const x = pk(a), y = pk(b); return RK.indexOf(y.r) - RK.indexOf(x.r) || y.lv - x.lv || (x.t < y.t ? -1 : 1); });
    let h = `<div class="kt-pick"><div class="kt-h">Гнездо ${j + 1} · огранка ${cut}/10 (+${cut * 5}% к Знаку)</div>`;
    h += cut < 10 ? `<div class="skrow"><div class="ic">刻</div><div class="tx">Огранка до ${cut + 1}: 刻 ×${cut + 1} (есть ${R0.cut}) · 💰 ${(8000 * (cut + 1)).toLocaleString('ru-RU')}<br><span style="color:#9aa0b8">Остаётся у гнезда, Знаки можно менять</span></div><button class="btnN gold" id="sockCut">Огранить</button></div>` : '<p class="hk-note">Огранка гнезда максимальная.</p>';
    if (cur) { const r = cur.r || 'R', M = MON[cur.t];
      h += `<div class="skrow" style="border:1px solid ${RKC[r]}"><div class="ic" style="border-color:${RKC[r]};color:${M.c}">${M.g}</div><div class="tx">В гнезде: <b style="color:${RKC[r]}">${r}</b> <b style="color:${M.c}">${M.n} +${cur.lv}</b><br><span style="color:#9aa0b8">${monTxt(cur.t, pow(cur.lv, r, cut))}</span></div>${cur.lv < MON_MAX ? `<button class="btnN gold" id="monUpS">✦${upCost(cur.lv, r)}</button>` : ''}<button class="btnN" id="monOff2">Снять</button></div>`; }
    h += `<p class="hk-note">✦ Пыль знаков: <b>${R0.dust}</b>. Ненужный Знак растворяется в Пыль, Пылью Знак качается до +10. Три Знака одного вида и ранга на +10 → Знак ранга выше.</p>`;
    h += keys.length ? keys.map(monRow).join('') : '<p style="color:#6b7090">Знаков нет. Они падают с элиты, боссов, подземелий, Хронопетли, Башни, событий и Войны Эпох.</p>';
    return h + '</div>'; };
  function bindPick(B) { const sid = ktSel, j = ktSock, sk = P.monSock[sid] || (P.monSock[sid] = []), R0 = R();
    const q = (s, f) => B.querySelectorAll(s).forEach(b => b.onclick = () => { f(b); saveGame(true); renderKata(); });
    q('[data-mon2]', b => { const k = b.dataset.mon2, m = pk(k), old = sk[j]; if (old) addMon(old.t, old.lv, 1, old.r); takeMon(k); sk[j] = { t: m.t, lv: m.lv, r: m.r }; ktSock = -1; });
    q('[data-mupk]', b => { const k = b.dataset.mupk, m = pk(k), c = upCost(m.lv, m.r); if (R0.dust < c) return toast('Не хватает Пыли знаков', 2); R0.dust -= c; takeMon(k); addMon(m.t, m.lv + 1, 1, m.r); });
    q('[data-mdis]', b => { const k = b.dataset.mdis, m = pk(k), d = dustOf(m.lv, m.r); takeMon(k); R0.dust += d; toast('✦ Пыль знаков +' + d, 1.5); });
    q('[data-mrk]', b => { const k = b.dataset.mrk, m = pk(k), nr = RK[RK.indexOf(m.r) + 1]; if (!nr || P.mons[k] < 3) return; P.mons[k] -= 3; if (!P.mons[k]) delete P.mons[k]; addMon(m.t, 1, 1, nr); toast(`Знак ${nr} «${MON[m.t].n}»!`, 2.5); });
    q('#monUpS', () => { const m = sk[j], r = m.r || 'R', c = upCost(m.lv, r); if (R0.dust < c) return toast('Не хватает Пыли знаков', 2); R0.dust -= c; m.lv++; });
    q('#monOff2', () => { const old = sk[j]; if (old) addMon(old.t, old.lv, 1, old.r); sk[j] = null; ktSock = -1; });
    q('#sockCut', () => { const c = CUT(sid, j), n = c + 1, cr = 8000 * n; if (c >= 10) return; if (R0.cut < n) return toast('Не хватает Резцов 刻', 2); if (P.coins < cr) return toast('Не хватает кредитов', 2);
      R0.cut -= n; addCoins(-cr); (CUTS()[sid] || (CUTS()[sid] = []))[j] = n; toast(`Огранка гнезда ${j + 1}: ${n}/10`, 2); }); }

  // ---- окно «Умения»: уровень, культивация, ранги, 4-е гнездо
  const st = document.createElement('style');
  st.textContent = '.kt-sock.s3{left:50%;bottom:-8px;transform:translateX(-50%)}.kt-tri{margin-bottom:14px}.kt-sock .rk{font-size:8px;font-weight:700}.sk-lvb{border:1px solid #3a3e58;padding:8px;margin:8px 0;background:rgba(18,15,42,.6)}.sk-lvb .row{margin:2px 0}.kt-lv{font-size:10px;color:#ffd36a;margin-left:4px}';
  document.head.appendChild(st);
  function lvBlock(sid) { const L = LV(sid), u = upInfo(sid), s = cult(), R0 = R(), c = cuK(sid);
    let h = `<div class="sk-lvb"><div class="kt-h" style="margin-top:0">Уровень умения: ${L} / ${L >= 10 ? 12 : 10}</div>`;
    h += `<div class="row"><span>Урон от уровня</span><b>+${Math.round((lvDmg(sid) - 1) * 100)}%</b></div><div class="row"><span>Откат от уровня</span><b>−${Math.round((1 - lvCd(sid)) * 100)}%</b></div>`;
    if (c) h += `<div class="row"><span>Культивация</span><b style="color:${s === 'r' ? '#ff3e5e' : '#3d8bff'}">${s === 'r' ? `魔 Мо: крит +${15 * c}%, вампиризм ${6 * c}%${sid === 5 ? ', кровотечение' : ''}` : `仙 Сянь: эффекты +${40 * c}%${sid === 5 ? `, щит ${15 * c}% ОЗ` : ''}`}</b></div>`;
    else if (L >= 10) h += `<p class="hk-note" style="margin:4px 0">11 ур. — культивация: Мо 魔 (урон +25%, крит, вампиризм) или Сянь 仙 (откат −15%, эффекты +40%, щит на ульте).</p>`;
    if (u.max) h += '<p class="hk-note" style="margin:4px 0">Умение на максимуме.</p>';
    else if (u.why) h += `<p style="color:#ffb547;margin:4px 0">${u.why}</p>`;
    else { const n = u.need, cl = ok => ok ? '#3ddc84' : '#ff5470';
      h += `<div style="font-size:11.5px;margin:4px 0">До ${u.to}: ${n.hero ? `<span style="color:${cl(P.lvl >= n.hero)}">ур. ${n.hero}</span> · ` : ''}<span style="color:${cl(R0.scroll >= n.scroll)}">卷 ${n.scroll}</span>${n.tal ? ` · <span style="color:${cl(R0.tal >= n.tal)}">符 ${n.tal}</span> · <span style="color:${cl(R0.core >= n.core)}">丹 ${n.core}</span>` : ''} · <span style="color:${cl(P.coins >= n.coins)}">💰 ${n.coins.toLocaleString('ru-RU')}</span></div>
        <button class="btnN ${u.lack.length ? '' : 'gold'}" id="skUp">Улучшить до ${u.to}</button>`; }
    h += `<div style="font-size:10.5px;color:#8a90a8;margin-top:6px">卷 ${R0.scroll} · 符 ${R0.tal} · 丹 ${R0.core} · ✦ ${R0.dust} · 刻 ${R0.cut}</div></div>`;
    return h; }
  { const _rk = renderKata; renderKata = function () { _rk.apply(this, arguments); if (kataSec === 'yk') return;
      try { const B = $('panelBody'), i = ktSel, lk = i >= P.unlocked; if (!B) return;
        B.querySelectorAll('[data-kt]').forEach(e => { const n = e.querySelector('.kt-nm b'), L = LV(+e.dataset.kt); if (n && L > 1) n.insertAdjacentHTML('beforeend', `<span class="kt-lv">ур.${L}</span>`); });
        const det = B.querySelector('.kt-det'); if (!det) return;
        const hs = [...det.querySelectorAll('.kt-h')].find(e => e.textContent.indexOf('Гнёзда') >= 0);
        if (hs) hs.insertAdjacentHTML('beforebegin', lvBlock(i)); else if (!lk) det.insertAdjacentHTML('beforeend', lvBlock(i));
        const up = $('skUp'); if (up) up.onclick = () => doUp(i);
        const tri = det.querySelector('.kt-tri');
        if (tri && !lk) { tri.querySelectorAll('.kt-sock').forEach(e => { const j = [0, 1, 2].find(n => e.classList.contains('s' + n)); const m = (P.monSock[i] || [])[j];
            if (m) e.innerHTML = `${MON[m.t].g}<small><span class="rk" style="color:${RKC[m.r || 'R']}">${m.r || 'R'}</span>+${m.lv}</small>`; if (CUT(i, j)) e.title = 'Огранка ' + CUT(i, j); });
          const m3 = (P.monSock[i] || [])[3], o3 = sockOpen(i, 3);
          tri.insertAdjacentHTML('beforeend', `<div class="kt-sock s3 ${o3 ? '' : 'lock'} ${ktSock === 3 ? 'sel' : ''}" ${o3 ? 'data-sock4="3"' : ''} style="${m3 ? `border-color:${MON[m3.t].c};color:${MON[m3.t].c}` : ''}">${m3 ? `${MON[m3.t].g}<small><span class="rk" style="color:${RKC[m3.r || 'R']}">${m3.r || 'R'}</span>+${m3.lv}</small>` : o3 ? '+' : '🔒<small>ум.11</small>'}</div>`);
          const s4 = tri.querySelector('[data-sock4]'); if (s4) s4.onclick = () => { ktSock = ktSock === 3 ? -1 : 3; renderKata(); };
          const eff = det.querySelector('.kt-eff'); if (eff) { const L = (P.monSock[i] || []).map((m, j) => m && sockOpen(i, j) ? `<div style="color:${MON[m.t].c}">◆ <b style="color:${RKC[m.r || 'R']}">${m.r || 'R'}</b> ${MON[m.t].n} +${m.lv}${CUT(i, j) ? ` · огранка ${CUT(i, j)}` : ''}: ${monTxt(m.t, pow(m.lv, m.r, CUT(i, j)))}</div>` : '').join('');
            eff.innerHTML = L || '<span style="color:#6b7090">Гнёзда пусты. Тапни «+», чтобы вставить Знак.</span>'; } }
        if (ktSock >= 0 && !lk) bindPick(B);
      } catch (e) { console.error(e); } }; }

  // ---- админ: ресурсы для теста
  { const _ab = adminBoost; adminBoost = function () { const r = _ab.apply(this, arguments);
      Object.assign(R(), { scroll: 3000, tal: 800, core: 60, dust: 20000, cut: 300 });
      for (const t of ['dmg', 'cd', 'eff']) { addMon(t, 1, 3, 'SR'); addMon(t, 1, 2, 'SSR'); addMon(t, 1, 1, 'UR'); }
      return r; }; }
})();
