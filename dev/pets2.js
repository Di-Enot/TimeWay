/* ===== ФАНТОМЫ 2.0 и окно «Отряд» (15.12.2026, решения Димы) =====
   Фантом — редкий «облик» поверх ОСНОВНОГО питомца (2 слота): меняет вид, заменяет умение и усиливает статы робота.
   Всего 6 Фантомов, открываются с 250 ур., добываются только в донат-ивентах (гача Фантомов — позже; сейчас — админка).
   Старый «Протокол-фантом» (любой робот как донор) выключен: поле b.ph очищается.
   Хранение: P.fans = { id: { st: 1..3, dup } }, P.fanOn = [id|null, id|null] — по слотам основных. */
(function () {
  const FAN_LV = 250, ROM = ['', 'I', 'II', 'III'];
  const ST_K = [0, 0.3, 0.5, 0.8], ST_CRIT = [0, 2, 3, 5], ST_DMG = [0, 1, 1.35, 1.8], ST_NEED = [0, 0, 1, 2]; // копий на следующую ступень
  const FANS = {
    f_ash: { n: 'Пепельный Феникс', el: 'plasma', c: '#ff7a3a', g: '凤', sk: 'Пепельный вихрь', d: 'взрыв вокруг цели', fx: 'aoe', m: 4.5, r: 3.5, cd: 18 },
    f_moon: { n: 'Лунный Шифр', el: 'cryo', c: '#7fd8ff', g: '月', sk: 'Абсолютный ноль', d: 'удар по площади и оглушение 1,5 с', fx: 'stun', m: 3.5, r: 3.2, cd: 20 },
    f_storm: { n: 'Ткач Бури', el: 'volt', c: '#ffe24a', g: '织', sk: 'Цепь небес', d: 'молния по 5 целям', fx: 'chain', m: 4, k: 5, cd: 18 },
    f_stone: { n: 'Стальной Будда', el: 'steel', c: '#d9dcef', g: '佛', sk: 'Ладонь горы', d: 'удар по площади и щит хозяину 15% ОЗ на 6 с', fx: 'shield', m: 3, r: 2.5, cd: 22 },
    f_jade: { n: 'Нефритовая Тень', el: 'ki', c: '#7dffb0', g: '影', sk: 'Тысяча порезов', d: '6 ударов в одну цель', fx: 'multi', m: 1.1, k: 6, cd: 16 },
    f_null: { n: 'Тэнгу-Нуль', el: 'ki', c: '#ff3ea5', g: '零', sk: 'Разлом времени', d: 'удар в цель и −2 с к перезарядке умений героя', fx: 'cdr', m: 5.5, cd: 24 },
  };
  const FO = () => P.fans || (P.fans = {});
  const ON = () => { if (!Array.isArray(P.fanOn)) P.fanOn = [null, null]; return P.fanOn; };
  const fanOpen = () => P.admin || P.lvl >= FAN_LV;
  const fanAt = k => { const f = ON()[k]; return f && FANS[f] && FO()[f] && P.botSlots[k] && fanOpen() ? f : null; };
  const fanOfBot = id => { const k = P.botSlots.indexOf(id); return k >= 0 ? fanAt(k) : null; };
  const fst = f => (FO()[f] && FO()[f].st) || 1;
  function giveFan(id) { const o = FO()[id]; if (!o) { FO()[id] = { st: 1, dup: 0 }; return 'new'; } o.dup++; return 'dup'; }
  function clearOld() { for (const id in (P.bots || {})) if (P.bots[id] && P.bots[id].ph) delete P.bots[id].ph; ON(); }

  // ---- статы: усиление робота в слоте + крит
  const _bs = botShare; botShare = function (id) { const s = _bs(id), f = fanOfBot(id); if (!f) return s; const k = 1 + ST_K[fst(f)]; return Object.assign({}, s, { atk: s.atk * k, hp: s.hp * k, def: s.def * k }); };
  const _rc = recalc; recalc = function () { if (P.bots) clearOld(); _rc.apply(this, arguments); if (!P.botSlots) return; let c = 0; for (let k = 0; k < 2; k++) { const f = fanAt(k); if (f) c += ST_CRIT[fst(f)]; } if (c) P.crit += c; };

  // ---- облик: цвет фантома и знак на иконке; в мире — глитч-кольцо и знак над роботом
  const _svg = botSvg; botSvg = function (id, size, locked) { let h = _svg(id, size, locked); const f = !locked && P.bots && P.bots[id] && fanOfBot(id); if (!f) return h;
    const ec = ELEM[BOTS[id].el] && ELEM[BOTS[id].el].c; if (ec) h = h.split(ec).join(FANS[f].c);
    return h.replace('</svg>', `<text x="50" y="22" text-anchor="middle" font-size="18" fill="${FANS[f].c}" stroke="#05030c" stroke-width="3" paint-order="stroke">${FANS[f].g}</text></svg>`); };
  const _db = drawBot; drawBot = function (id, bp) { _db.apply(this, arguments); const f = fanOfBot(id); if (!f) return;
    try { const F = FANS[f], p0 = proj(bp.x, bp.y, 0), p1 = proj(bp.x, bp.y, 1.25), j = Math.random() < 0.12 ? (Math.random() - 0.5) * 5 : 0;
      ctx.save(); ctx.globalAlpha = 0.55 + 0.25 * Math.sin(S.time * 4); ctx.strokeStyle = F.c; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p0[0], p0[1], 16, 6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
      if (j) { ctx.fillStyle = '#ff3ea5'; ctx.fillText(F.g, p1[0] - 2 + j, p1[1]); ctx.fillStyle = '#2de2e6'; ctx.fillText(F.g, p1[0] + 2 - j, p1[1]); }
      ctx.fillStyle = F.c; ctx.fillText(F.g, p1[0], p1[1]); ctx.restore(); } catch (e) {} };

  // ---- умение фантома: само раз в cd секунд, по цели героя
  const CD = [0, 0];
  const _up = update; update = function (dt) { _up.apply(this, arguments);
    try { if (!S.started || P.dead || !P.siki) return;
      for (let k = 0; k < 2; k++) { const f = fanAt(k); if (!f) continue; CD[k] -= dt; if (CD[k] > 0) continue;
        const m = (P.target && !P.target.dead && dist(P.target.x, P.target.y, P.x, P.y) < 8) ? P.target : nearestMob(8); if (!m) { CD[k] = 0.5; continue; }
        const F = FANS[f], mult = F.m * ST_DMG[fst(f)], col = F.c; CD[k] = F.cd;
        if (F.fx === 'aoe' || F.fx === 'stun' || F.fx === 'shield') { for (const o of S.mobs) if (!o.dead && dist(o.x, o.y, m.x, m.y) < F.r) { dealDamage(o, mult, { col }); if (F.fx === 'stun' && !o.d.boss) o.stunT = Math.max(o.stunT || 0, 1.5); }
          if (F.fx === 'shield') { P.shield = Math.max(P.shield || 0, Math.round(P.maxHp * 0.15)); P.shieldT = 6; } }
        else if (F.fx === 'chain') { const L = S.mobs.filter(o => !o.dead && dist(o.x, o.y, m.x, m.y) < 6).sort((a, b) => dist(a.x, a.y, m.x, m.y) - dist(b.x, b.y, m.x, m.y)).slice(0, F.k); for (const o of L) dealDamage(o, mult, { col }); }
        else if (F.fx === 'multi') { for (let i = 0; i < F.k; i++) setTimeout(() => { if (!m.dead) dealDamage(m, mult, { col }); }, i * 90); }
        else { dealDamage(m, mult, { col }); for (let i = 0; i < P.sk.length; i++) P.sk[i] = Math.max(0, P.sk[i] - 2); }
        S.fx.push({ type: 'skill', x: m.x, y: m.y, col, life: 0.5, t: 0, big: true }); floatText(m.x, m.y - 0.4, F.sk, col, true); } } catch (e) {} };

  // ---- окно «Отряд»: 2 карточки основных со слотом Фантома, подмога в строку, список всех роботов
  const css = document.createElement('style');
  css.textContent = `
.sq2-main{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.sq2-card{display:flex;flex-direction:column;align-items:stretch;gap:4px}
.sq2-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 4px;border:1px solid rgba(138,92,255,.55);background:rgba(18,15,42,.85);color:#e9e6ff;font-size:11px;min-height:150px}
.sq2-c.on{border:2px solid #2de2e6;box-shadow:0 0 8px rgba(45,226,230,.35)}.sq2-c.em{border-style:dashed;justify-content:center;color:#9aa0b8}
.sq2-c b{font-size:12.5px}.sq2-c small{color:#9aa0b8;font-size:10px}.sq2-c .skn{color:#c9c4ff;font-size:10px;text-align:center;line-height:1.2;border:0;background:none;padding:0;width:auto}
.sq2-f{display:flex;align-items:center;justify-content:center;gap:4px;height:30px;border:1px solid rgba(255,62,165,.55);background:linear-gradient(90deg,rgba(255,62,165,.14),rgba(45,226,230,.1));color:#ffb3d8;font-size:11px}
.sq2-f.lk{border-color:#3a3f5c;background:rgba(18,15,42,.6);color:#6b708c}.sq2-f.on{color:#fff;text-shadow:-1px 0 #ff3ea5,1px 0 #2de2e6}
.sq2-sup{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.sq2-sup .sq-c.sm{grid-column:auto;height:66px}
.sq2-ros{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
.sq2-ros button{position:relative;padding:2px;border:1px solid rgba(138,92,255,.45);background:rgba(18,15,42,.8);color:#e9e6ff;font-size:9px;text-align:center}
.sq2-ros button div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sq2-ros em{position:absolute;top:1px;left:2px;font-style:normal;font-size:8px;color:#2de2e6}
.sq2 .sq-l{font-size:10.5px;color:#9aa0b8;margin:8px 0 3px}.sq2 .sq-d{margin-top:6px;display:flex;flex-direction:row;flex-wrap:wrap;gap:4px;align-items:center;padding:6px 8px}.sq2 .sq-d>b,.sq2 .sq-d>span,.sq2 .sq-d>.sq-bar{flex:1 1 100%}.sq2 .sq-d .r{flex:1 1 30%;display:flex;gap:4px;font-size:11px}.sq2 .sq-d .btnN{flex:1 1 22%;height:30px;min-width:0;font-size:11px;padding:0 4px}
.fan-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.fan-g button{padding:6px 2px;border:1px solid #3a3f5c;background:rgba(10,8,26,.9);color:#e9e6ff;font-size:10.5px;text-align:center}
.fan-g button.on{border:2px solid #2de2e6}.fan-g button.no{opacity:.45}.fan-g .gl{font-size:22px;line-height:1.2}
.fan-d{margin-top:8px;font-size:11.5px;line-height:1.45;color:#c9c4ff}.fan-d b{color:#fff}`;
  document.head.appendChild(css);

  function mainCard(i) {
    const c = 'm' + i, id = P.botSlots[i], on = sqSel === c ? 'on' : '';
    let h = '';
    if (!id) h = `<button class="sq2-c em ${on}" data-sq="${c}"><span style="font-size:22px">＋</span>Основной ${i + 1}<small>выбери робота ниже</small></button>`;
    else { const b = P.bots[id], d = BOTS[id], f = fanAt(i);
      h = `<button class="sq2-c ${on}" data-sq="${c}" style="border-color:${RAR_COL[d.rar]}">${botSvg(id, 58)}<b>${d.name}</b><small><span style="color:${RAR_COL[d.rar]}">${d.rar}</span> · ур. ${b.lvl}/${botCap(b)}</small><span>${starsH(b.stars)}</span>
        <span class="skn">${f ? `<span style="color:${FANS[f].c}">${FANS[f].g} ${FANS[f].sk}</span>` : (d.sk && d.sk[0] ? d.sk[0].split(' — ')[0] : '')}</span></button>`; }
    const f = fanAt(i), own = Object.keys(FO()).length;
    const fb = !fanOpen() ? `<button class="sq2-f lk" data-fan="${i}">🔒 Фантом · с ${FAN_LV} ур.</button>`
      : f ? `<button class="sq2-f on" data-fan="${i}" style="border-color:${FANS[f].c}">${FANS[f].g} ${FANS[f].n} · ${ROM[fst(f)]}</button>`
      : `<button class="sq2-f" data-fan="${i}">${own ? '＋ Надеть Фантома' : '幻 Фантом · пусто'}</button>`;
    return `<div class="sq2-card">${h}${fb}</div>`;
  }
  sqHtml = function () {
    if (!Object.keys(P.bots).length) return `<div class="ycard lk"><div class="yi">?</div><div><b>Пока нет ни одного робота</b><br><span style="color:#9aa0b8">Первого Духа ты починишь на свалке Ю-7 (квест 8). Новых даёт Призыв.</span></div></div>`;
    let a = 0, hp = 0, df = 0;
    P.botSlots.forEach(id => { if (id) { const s = botShare(id); a += s.atk; hp += s.hp; df += s.def; } });
    SUP().forEach(id => { if (id && !P.botSlots.includes(id)) { const s = botShare(id); a += s.atk * SUP_K; hp += s.hp * SUP_K; df += s.def * SUP_K; } });
    const ids = Object.keys(P.bots).sort((x, y) => botScore(y) - botScore(x));
    const tag = id => { const w = sqWhere(id); return w ? `<em>${w[0] === 'm' ? 'бой' : 'подм.'}</em>` : ''; };
    return `<div class="sq2"><div class="sq-l" style="margin-top:2px">Основные · сражаются рядом, отдают статы целиком</div><div class="sq2-main">${mainCard(0)}${mainCard(1)}</div>
      <div class="sq-l">Подмога · 25% статов</div><div class="sq2-sup">${[0, 1, 2, 3, 4, 5].map(i => sqCell('s' + i)).join('')}</div>
      <div class="sq-tot"><span>ОЗ <b>+${Math.round(hp)}</b></span><span>Атака <b>+${Math.round(a)}</b></span><span>Защита <b>+${Math.round(df)}</b></span></div>
      ${sqId(sqSel) ? sqSide() : ''}
      <div class="sq-l">Все роботы · тап — поставить в выбранный слот (${sqSel[0] === 'm' ? 'основной ' + (+sqSel[1] + 1) : 'подмога ' + (+sqSel[1] + 1)})</div>
      <div class="sq2-ros">${ids.map(id => `<button data-ros="${id}" style="border-color:${RAR_COL[BOTS[id].rar]}">${tag(id)}${botSvg(id, 34)}<div>${BOTS[id].name}</div><div style="color:${RAR_COL[BOTS[id].rar]}">${BOTS[id].rar} · ${P.bots[id].lvl}</div></button>`).join('')}</div></div>`;
  };
  const _bind = sqBind; sqBind = function (B) { _bind(B);
    B.querySelectorAll('[data-sq]').forEach(x => x.onclick = () => { const c = x.dataset.sq; if (c[0] === 's' && !supOpen(+c[1])) return toast('Слот подмоги откроется: ' + supWhy(+c[1]), 2);
      sqSel = c; sqMode = ''; if (sqId(c)) sikiSel = sqId(c); renderSiki(); });
    B.querySelectorAll('[data-ros]').forEach(x => x.onclick = () => { const id = x.dataset.ros; if (sqSel[0] === 's' && !supOpen(+sqSel[1])) return toast('Слот закрыт', 2);
      if (sqId(sqSel) === id) return; sqPut(sqSel, id); sikiSel = id; renderSiki(); });
    B.querySelectorAll('[data-fan]').forEach(x => x.onclick = () => fanPick(+x.dataset.fan)); };

  // ---- выбор Фантома для основного слота
  let fanSel = null;
  function fanPick(k) {
    if (!fanOpen()) return toast(`Фантомы открываются с ${FAN_LV} ур. Добываются в донат-ивентах`, 3);
    if (!P.botSlots[k]) return toast('Сначала поставь робота в основной слот ' + (k + 1), 2.5);
    fanSel = ON()[k] || Object.keys(FANS).find(f => FO()[f]) || 'f_ash';
    const draw = o => {
      const f = fanSel, F = FANS[f], own = FO()[f], st = fst(f), cur = ON()[k], other = ON()[1 - k] === f;
      const g = Object.keys(FANS).map(id => { const O = FO()[id]; return `<button data-fs="${id}" class="${id === f ? 'on' : ''} ${O ? '' : 'no'}" style="${O ? 'border-color:' + FANS[id].c : ''}"><div class="gl" style="color:${FANS[id].c}">${FANS[id].g}</div>${FANS[id].n}<div style="color:${ON().includes(id) ? '#3ddc84' : '#9aa0b8'}">${!O ? 'не получен' : ON().includes(id) ? 'надет' : 'ст. ' + ROM[O.st]}</div></button>`; }).join('');
      let d = `<div class="fan-d"><b style="color:${F.c}">${F.g} ${F.n}</b> · ${ELEM[F.el] ? ELEM[F.el].n : ''}<br>Умение: <b>${F.sk}</b> — ${F.d}, ${Math.round(F.m * ST_DMG[st] * 100)}%${F.fx === 'multi' ? ' за удар' : ''} · раз в ${F.cd} с<br>Статы робота <b>+${Math.round(ST_K[st] * 100)}%</b> · крит героя <b>+${ST_CRIT[st]}%</b> · ступень <b>${ROM[st]}</b>`;
      if (own && st < 3) d += `<br>Ступень ${ROM[st + 1]}: статы +${Math.round(ST_K[st + 1] * 100)}%, умение ×${ST_DMG[st + 1]} · копий ${own.dup}/${ST_NEED[st + 1]}`;
      if (!own) d += `<br><span style="color:#ff7ac0">Получают только в донат-ивенте (гача Фантомов — скоро).</span>`;
      d += `</div><div style="display:flex;gap:6px;margin-top:8px">`;
      if (own) d += cur === f ? `<button class="btnN" id="fanOff" style="flex:1">Снять</button>` : `<button class="btnN gold" id="fanOn" style="flex:1">${other ? 'Перенести сюда' : 'Надеть'}</button>`;
      if (own && st < 3) d += `<button class="btnN" id="fanUp" style="flex:1" ${own.dup >= ST_NEED[st + 1] ? '' : 'disabled'}>Ступень ${ROM[st + 1]}</button>`;
      d += `</div>`;
      o.querySelector('.bx').innerHTML = `<div class="hd"><span>幻 Фантом · основной ${k + 1} (${BOTS[P.botSlots[k]].name})</span><button class="btnN" id="sqX" style="height:28px;min-width:28px">✕</button></div><div class="fan-g">${g}</div>${d}`;
      o.querySelector('#sqX').onclick = () => o.remove();
      o.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { fanSel = b.dataset.fs; draw(o); });
      const on = (id, fn) => { const e = o.querySelector('#' + id); if (e) e.onclick = fn; };
      on('fanOn', () => { const L = ON(); if (L[1 - k] === f) L[1 - k] = null; L[k] = f; CD[k] = 3; recalc(); toast(`Фантом «${F.n}» надет на ${BOTS[P.botSlots[k]].name}`, 2.5); o.remove(); renderSiki(); });
      on('fanOff', () => { ON()[k] = null; recalc(); o.remove(); renderSiki(); });
      on('fanUp', () => { const O = FO()[f]; if (O.dup < ST_NEED[O.st + 1]) return; O.dup -= ST_NEED[O.st + 1]; O.st++; recalc(); toast(`${F.n}: ступень ${ROM[O.st]}!`, 3); if (typeof rareCast === 'function' && O.st === 3) rareCast(`Фантом ${F.n} · ступень III`, 'Фантомы'); draw(o); renderSiki(); });
    };
    const o = sqPopup('幻 Фантом', '', null); draw(o);
  }

  // ---- вкладка «Фантом» убрана: всё на «Отряде»
  { const i = SK_TABS.findIndex(t => t[0] === 'ph'); if (i >= 0) SK_TABS.splice(i, 1); }
  { const _rs = renderSiki; renderSiki = function () { if (sikiTab === 'ph') sikiTab = 'team'; return _rs.apply(this, arguments); }; }

  // ---- старые сохранения и админка
  const _lg = loadGame; loadGame = function () { const r = _lg.apply(this, arguments); clearOld(); return r; };
  const _ab = adminBoost; adminBoost = function () { _ab.apply(this, arguments); for (const f in FANS) if (!FO()[f]) FO()[f] = { st: 1, dup: 2 }; };
  window.FAN = { FANS, give: giveFan, fanAt };
})();

/* ===== «Прокачка» (15.12.2026): «Звёзды» и «Калибровка» в одной вкладке — уровень, звёзды, калибровка, модули.
   Каждый блок: что есть → что даст → цена → кнопка. Старая вкладка «Калибровка» убрана. ===== */
(function () {
  { const i = SK_TABS.findIndex(t => t[0] === 'cal'); if (i >= 0) SK_TABS.splice(i, 1); const u = SK_TABS.find(t => t[0] === 'up'); if (u) u[1] = 'Прокачка'; SK_G.up = '升'; }
  const css = document.createElement('style');
  css.textContent = `
.pu-h{display:flex;gap:10px;align-items:center;padding:6px 8px;border:1px solid #3a3f5c;background:rgba(18,15,42,.85)}
.pu-h b{font-size:15px}.pu-h small{display:block;color:#9aa0b8;font-size:11px}
.pu-s{margin-top:8px;padding:8px;border:1px solid rgba(138,92,255,.4);background:rgba(10,8,26,.8)}
.pu-t{display:flex;justify-content:space-between;align-items:baseline;font-size:12.5px;color:#fff;margin-bottom:5px}.pu-t span{font-size:10.5px;color:#9aa0b8}
.pu-bar{height:7px;border:1px solid #3a3f5c;background:#0b0d1c}.pu-bar i{display:block;height:100%}
.pu-g{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}.pu-g span{padding:2px 6px;border:1px solid #3a3f5c;font-size:10.5px;color:#c9c4ff}.pu-g b{color:#3ddc84}
.pu-c{display:flex;justify-content:space-between;font-size:11px;color:#9aa0b8;margin:3px 0}.pu-c .ok{color:#3ddc84}.pu-c .no{color:#ff7ac0}
.pu-b{display:flex;gap:6px;margin-top:6px}.pu-b .btnN{flex:1;height:32px}
.pu-st{letter-spacing:-1px;font-size:14px}
.pu-cl{display:grid;grid-template-columns:58px 1fr 52px;gap:6px;align-items:center;margin:4px 0;font-size:11px}
.pu-cl .btnN{height:28px;min-width:0;padding:0;font-size:11px}.pu-cl small{color:#9aa0b8;font-size:10px}
.pu-n{font-size:10.5px;color:#9aa0b8;margin-top:4px;line-height:1.35}`;
  document.head.appendChild(css);
  const pct = (a, b) => Math.max(0, Math.min(100, Math.round(a / Math.max(1, b) * 100)));
  const stars15 = s => [1, 2, 3].map(t => [1, 2, 3, 4, 5].map(i => { const k = (t - 1) * 5 + i; return `<span style="color:${k <= s ? TIERC[t] : '#2a2e48'}">★</span>`; }).join('')).join('<span style="color:#3a3f5c"> │ </span>');
  sikiUp = function (id) {
    const b = P.bots[id], d = BOTS[id], s = b.stars, cap = botCap(b), e = ELEM[d.el], hi = typeof hiRar !== 'function' || hiRar(id);
    let h = `<div class="pu-h" style="border-color:${e.c}">${botSvg(id, 50)}<div style="flex:1"><b style="color:${e.c}">${d.name}</b><small><span style="color:${RAR_COL[d.rar]}">${d.rar}</span> · ${e.g} ${e.n} · форма ${FORM[tierOf(s)]} · оценка <span style="color:#ffb547">${botScore(id)}</span></small></div></div>`;
    // уровень
    h += `<div class="pu-s"><div class="pu-t">Уровень ${b.lvl} / ${cap}<span>⚡ энергоячейки: ${P.cells}</span></div><div class="pu-bar"><i style="width:${b.lvl >= cap ? 100 : pct(b.exp, botNeed(b))}%;background:#ffcc33"></i></div>`;
    h += b.lvl >= cap ? `<div class="pu-n" style="color:#ffb547">Потолок уровня. Следующая звезда поднимет его до ${cap + 10}.</div>`
      : `<div class="pu-n">Уровень растёт от энергоячеек: 1 ⚡ = 25 опыта. Выше уровень — больше статов робота.</div><div class="pu-b"><button class="btnN" id="puF1">Зарядить ⚡1</button><button class="btnN gold" id="puFA">Зарядить всё</button></div>`;
    h += `</div>`;
    // звёзды
    h += `<div class="pu-s"><div class="pu-t">Звёзды<span>${starsText(s)}</span></div><div class="pu-st">${stars15(s)}</div>`;
    if (s >= MAXST) h += `<div class="pu-n">Максимум: 5 золотых звёзд, форма Mk-III.</div>`;
    else if (!hi && s >= 5) h += `<div class="pu-n" style="color:#ff7ac0">${d.rar} выше 5 фиолетовых звёзд не растёт. Лишние копии этого робота — корм для SSR и UR той же стихии.</div>`;
    else { const q = fusePlan(id), hv = Math.min(DUP()[id] || 0, q.cp), nt = tierOf(s + 1) > tierOf(s);
      h += `<div class="pu-g"><span>статы <b>×${STM[s]} → ×${STM[s + 1]}</b></span><span>потолок уровня <b>${cap} → ${cap + 10}</b></span><span>калибровка <b>${calMax(b)} → ${calMax(b) + 6}</b></span>${nt ? `<span style="border-color:${TIERC[tierOf(s + 1)]}">новая форма <b style="color:${TIERC[tierOf(s + 1)]}">${FORM[tierOf(s + 1)]}</b></span>` : ''}</div>`;
      h += `<div class="pu-c"><span>Копии «${d.name}»</span><span class="${hv >= q.cp ? 'ok' : 'no'}">${hv} / ${q.cp}</span></div><div class="pu-bar"><i style="width:${pct(hv, q.cp)}%;background:#b56cff"></i></div>`;
      h += `<div class="pu-c"><span>Корм: роботы стихии ${e.g} ${e.n}</span><span class="${q.have >= q.need ? 'ok' : 'no'}">${q.have} / ${q.need} очк.</span></div><div class="pu-bar"><i style="width:${pct(q.have, q.need)}%;background:${e.c}"></i></div>`;
      h += `<div class="pu-n">Корм: R = 1 очко, SR = 2, SSR = 3. Если копий не хватает, каждую недостающую заменят 2 очка корма.</div>`;
      h += `<div class="pu-b"><button class="btnN gold" id="ptFuse" ${q.ok ? '' : 'disabled'}>Слияние +1★</button><button class="btnN" id="ptFuseAll" ${q.ok ? '' : 'disabled'}>Слить сколько можно</button></div>`; }
    h += `</div>`;
    // калибровка
    const c = b.cal || (b.cal = { hp: 0, atk: 0, def: 0, crit: 0 }), mx = calMax(b), inB = P.botSlots.includes(id);
    h += `<div class="pu-s"><div class="pu-t">Калибровка<span>потолок ${mx} · растёт со звёздами</span></div><div class="pu-n" style="margin:0 0 4px">Даёт бонус самому герою, пока робот стоит в основном слоте${inB ? '' : ' — <b style="color:#ff7ac0">сейчас не в бою, бонус не действует</b>'}. Каждый шаг +0,05%.</div>`;
    h += CAL_P.map(([k, n, col]) => { const l = c[k] || 0, cost = calCost(l), full = l >= mx;
      return `<div class="pu-cl"><span style="color:${col}">${n}</span><div><div class="pu-bar"><i style="width:${pct(l, mx)}%;background:${col}"></i></div><small>${l}/${mx} · +${(l * 0.05).toFixed(2)}%${k === 'crit' ? ' п.п.' : ''}</small></div><button class="btnN" data-cl="${k}" ${full || P.cells < cost ? 'disabled' : ''}>${full ? 'макс' : '⚡' + cost}</button></div>`; }).join('');
    h += `</div>`;
    // модули
    const full = Object.keys(MODS).every(k => b.mods[k]);
    h += `<div class="pu-s"><div class="pu-t">Модули<span>${Object.keys(b.mods).length}/4 · все 4 — +5% урона</span></div><div class="pu-g">${Object.entries(MODS).map(([k, m]) => `<span style="${b.mods[k] ? 'border-color:#3ddc84' : ''}">${m.n}: ${b.mods[k] ? '<b>Mk-I</b>' : 'пусто'}</span>`).join('')}</div>`;
    h += P.modBag.length ? P.modBag.map((m, i) => `<div class="pu-c"><span>${MODS[m.slot].n} Mk-I · ${Object.entries(MODS[m.slot].st).map(([k, v]) => '+' + v + (k === 'atk' ? ' атк' : k === 'hp' ? ' ОЗ' : ' защ')).join(', ')}</span><button class="btnN" data-mod="${i}" style="height:26px">Поставить</button></div>`).join('')
      : `<div class="pu-n">${full ? 'Комплект собран.' : 'Модулей нет — их дают Разлом, Вылазки и Принтер.'}</div>`;
    h += `</div>`;
    return h;
  };
  const _rs = renderSiki; renderSiki = function () {
    if (sikiTab === 'cal') sikiTab = 'up';
    _rs.apply(this, arguments);
    if (sikiTab !== 'up') return; const B = $('panelBody'); if (!B) return; const id = P.bots[sikiSel] ? sikiSel : Object.keys(P.bots)[0]; if (!id) return;
    const on = (k, f) => { const x = B.querySelector('#' + k); if (x) x.onclick = f; };
    on('puF1', () => { feedBot(id, false); renderSiki(); }); on('puFA', () => { feedBot(id, true); renderSiki(); });
    B.querySelectorAll('[data-cl]').forEach(x => x.onclick = () => { const bot = P.bots[id], c = bot.cal || (bot.cal = {}), k = x.dataset.cl, l = c[k] || 0, cost = calCost(l);
      if (l >= calMax(bot) || P.cells < cost) return; P.cells -= cost; c[k] = l + 1; recalc(); renderSiki(); });
  };
})();
