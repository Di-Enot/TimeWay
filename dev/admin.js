/* ============ ГИБКАЯ АДМИНКА (11.12.2026, просьба Димы) ============
   Админ-режим: персонаж 500 ур., весь сюжет и системы открыты, всё прокачано — но РАЗДЕТ (снаряжение, Духи в отряде, импланты пустые).
   • Тап по любому слоту снаряжения (Снаряжение), Духа (отряд Духов) или импланта (Импланты) открывает окно выбора из всей базы игры.
     Выбранное сразу на максимуме (заточка +33, закалка, звёзды слота; Дух 60 ур. 5★; имплант — предельный уровень).
   • Кнопки прокачки в админке — одним касанием до предела: заточка, закалка, прошивка имплантов, зарядка Духов, транспорта, звёзды Демона.
   • Кнопка «⚙» рядом с меткой АДМИН — панель: раздеть, одеть всё, всё на максимум, уровень, ресурсы, сюжет, башня.
   Работает только при P.admin. Обычной игры не касается. */
(function () {
  const isA = () => !!(typeof P !== 'undefined' && P.admin);
  const RARS = () => Object.keys(RAR);
  const rarN = r => (RAR[r] ? RAR[r].n : r), rarC = r => (RAR[r] ? RAR[r].c : '#fff');
  const MEM = { rank: 15, rar: null, cls: null, sub: 0, gender: null, ench: 33 };
  const SLOTN = { weapon: 'Оружие', helm: 'Шлем', armor: 'Броня', legs: 'Поножи', boots: 'Ботинки', bracers: 'Наручи', gloves: 'Перчатки', neck: 'Ожерелье', belt: 'Пояс', ring1: 'Кольцо 1', ring2: 'Кольцо 2' };

  /* ---------- максимум ---------- */
  function maxGear(s, g) { if (!g) return; g.ench = 33; try { if (typeof tCap === 'function') P.temper[s] = tCap(s); } catch (e) {} try { SS()[s] = STAR_COST.length; } catch (e) {} }
  function maxBot(id) { if (!P.bots[id]) giveBot(id); const b = P.bots[id]; b.stars = 5; b.lvl = botCap(b); b.exp = 0; b.mods = b.mods || {}; for (const k of ['core', 'hull', 'drive', 'gun']) b.mods[k] = b.mods[k] || { mk: 1 }; }
  function maxChip(c) { if (!c) return; c.lv = OF_TIER[c.t].cap; while ((c.subs || []).length < OF_TIER[c.t].subs) rollSub(c); }
  function maxAll() {
    for (const s of SLOTS) maxGear(s, P.gear[s]);
    for (const id in P.bots) maxBot(id);
    for (const c of P.chips || []) maxChip(c);
    try { P.ride && Object.assign(P.ride, { stars: 10 }) && (P.ride.lvl = rideCap()); } catch (e) {}
    try { for (const id in P.yk) Object.assign(P.yk[id], { lv: 100, st: 5 }); } catch (e) {}
    try { P.aura.echo.lvl = 50; for (const f of P.aura.faces) if (f) f.plus = 15; } catch (e) {}
    recalc(); P.hp = P.maxHp; }
  function strip() {
    P.bag = []; for (const s of SLOTS) delete P.gear[s];
    P.gear.weapon = makeGear('weapon', 1, 'common', P.cls, P.sub || 0); // без оружия бой ломается — простое оружие Р1
    P.botSlots = [null, null]; try { const sp = SUP(); for (let i = 0; i < sp.length; i++) sp[i] = null; } catch (e) {}
    try { for (const pg of P.ofPages) for (const z of OF_ZONES) pg[z.id] = []; } catch (e) {} P.chips = [];
    recalc(); P.hp = P.maxHp; }
  function dressAll() { for (const s of SLOTS) { const g = s === 'weapon' ? makeGear('weapon', 15, topRar(), P.cls, P.sub || 0) : s.startsWith('ring') ? makeGear('ring', 15, topRar()) : makeGear(s, 15, topRar(), P.gender); P.gear[s] = g; maxGear(s, g); }
    const ids = Object.keys(BOTS); P.botSlots = [ids[1] || ids[0], ids[2] || ids[0]]; for (const id of P.botSlots) maxBot(id);
    const pg = ofPage(); let k = 0; for (const z of OF_ZONES) { const sch = Object.keys(OF_SCH).filter(q => !OF_SCH[q].sh || OF_SCH[q].sh === z.sh); pg[z.id] = []; for (let i = 0; i < ofSlots(); i++) { const c = newChip(sch[k++ % sch.length], 2); maxChip(c); pg[z.id].push(c.id); } }
    recalc(); P.hp = P.maxHp; }
  const topRar = () => (RAR.relic ? 'relic' : RARS()[RARS().length - 1]);
  const rerender = () => { try { renderTabs(); renderHud(); } catch (e) {} const t = S.panel || '';
    try { if (/箱|Снаряж/.test(t)) renderHako(); else if (/芯|Имплант/.test(t)) renderOfuda(); else if (/Дух|式/.test(t)) renderSiki(); else if (/鍛|Кузн/.test(t)) renderKadzi(); } catch (e) {} };

  /* ---------- окно выбора ---------- */
  function modal(title, html, bind) { let m = $('admPick'); if (!m) { m = document.createElement('div'); m.id = 'admPick'; document.body.appendChild(m); }
    m.innerHTML = `<div class="adm-box"><div class="adm-h"><b>⚙ ${title}</b><button id="admX">✕</button></div><div class="adm-body">${html}</div></div>`; m.classList.remove('hidden');
    $('admX').onclick = () => m.classList.add('hidden'); m.onclick = e => { if (e.target === m) m.classList.add('hidden'); }; if (bind) bind(m); return m; }
  const close = () => { const m = $('admPick'); if (m) m.classList.add('hidden'); };
  const chips = (arr, cur, key, lab, col) => `<div class="adm-row">${arr.map(v => `<button class="adm-c ${String(v) === String(cur) ? 'on' : ''}" data-${key}="${v}" ${col ? `style="--ac:${col(v)}"` : ''}>${lab ? lab(v) : v}</button>`).join('')}</div>`;

  function pickGear(s) { const slot = s.startsWith('ring') ? 'ring' : s; MEM.rar = MEM.rar || topRar(); MEM.cls = MEM.cls || P.cls; MEM.gender = MEM.gender || P.gender;
    const draw = () => { const cur = P.gear[s];
      let h = `<div class="adm-sub">Сейчас: ${cur ? `<span style="color:${rarC(cur.rar)}">${cur.name}</span> · Р${cur.rank} · +${cur.ench || 0}` : 'пусто'}</div>`;
      h += `<div class="adm-l">Ранг</div>` + chips(Array.from({ length: 15 }, (_, i) => i + 1), MEM.rank, 'rk', v => 'Р' + v);
      h += `<div class="adm-l">Качество</div>` + chips(RARS(), MEM.rar, 'rr', rarN, rarC);
      if (slot === 'weapon') { h += `<div class="adm-l">Класс</div>` + chips(Object.keys(CLS), MEM.cls, 'cl', v => CLS[v].name);
        const subs = WPN[MEM.cls] || []; h += `<div class="adm-l">Оружие</div>` + chips(['base'].concat(subs.map((_, i) => i)), MEM.sub == null ? 'base' : MEM.sub, 'sb', v => (v === 'base' ? WPN_BASE[MEM.cls] : subs[v][0])); }
      if (typeof GENDER_SLOTS === 'object' && GENDER_SLOTS[slot]) h += `<div class="adm-l">Пол</div>` + chips(['m', 'f'], MEM.gender, 'gd', v => (v === 'm' ? 'мужское' : 'женское'));
      h += `<div class="adm-l">Заточка</div>` + chips([0, 10, 20, 30, 33], MEM.ench, 'en', v => '+' + v);
      h += `<div class="adm-btns"><button class="btnN gold" id="admOn">Надеть</button>${cur ? '<button class="btnN" id="admOff">Снять</button>' : ''}<button class="btnN" id="admOrig">Обычное окно слота</button></div>`;
      modal(`${SLOTN[s] || s}: любая вещь`, h, m => {
        m.querySelectorAll('[data-rk]').forEach(b => b.onclick = () => { MEM.rank = +b.dataset.rk; draw(); });
        m.querySelectorAll('[data-rr]').forEach(b => b.onclick = () => { MEM.rar = b.dataset.rr; draw(); });
        m.querySelectorAll('[data-cl]').forEach(b => b.onclick = () => { MEM.cls = b.dataset.cl; MEM.sub = null; draw(); });
        m.querySelectorAll('[data-sb]').forEach(b => b.onclick = () => { MEM.sub = b.dataset.sb === 'base' ? null : +b.dataset.sb; draw(); });
        m.querySelectorAll('[data-gd]').forEach(b => b.onclick = () => { MEM.gender = b.dataset.gd; draw(); });
        m.querySelectorAll('[data-en]').forEach(b => b.onclick = () => { MEM.ench = +b.dataset.en; draw(); });
        $('admOn').onclick = () => { const g = slot === 'weapon' ? makeGear('weapon', MEM.rank, MEM.rar, MEM.cls, MEM.sub) : slot === 'ring' ? makeGear('ring', MEM.rank, MEM.rar) : makeGear(slot, MEM.rank, MEM.rar, MEM.gender);
          P.gear[s] = g; maxGear(s, g); g.ench = MEM.ench; if (MEM.cls !== P.cls && slot === 'weapon') toast('Оружие чужого класса — носить нельзя, но посмотреть можно', 2.5); P.gear[s] = g; recalc(); P.hp = P.maxHp; close(); rerender(); toast(`${g.name} · +${g.ench}`, 2); };
        const off = $('admOff'); if (off) off.onclick = () => { if (s === 'weapon') return toast('Без оружия нельзя — выбери другое', 2); delete P.gear[s]; recalc(); close(); rerender(); };
        $('admOrig').onclick = () => { close(); ADM.skip = true; const el = document.querySelector(`[data-eqs="${s}"]`); if (el) el.click(); else toast('Слот пуст — обычного окна нет', 1.5); ADM.skip = false; }; }); };
    draw(); }

  function pickBot(c) { const ids = Object.keys(BOTS); const cur = sqId(c);
    let h = `<div class="adm-sub">Слот ${c[0] === 'm' ? 'боя' : 'подмоги'} ${+c[1] + 1}. Сейчас: ${cur ? BOTS[cur].name || cur : 'пусто'}</div><div class="adm-grid">`;
    h += ids.map(id => { const b = BOTS[id]; return `<button class="adm-c big ${id === cur ? 'on' : ''}" data-bt="${id}" style="--ac:${b.rar === 'SSR' ? '#ffb547' : b.rar === 'SR' ? '#b07cff' : '#4aa8ff'}">${(typeof botSvg === 'function' ? botSvg(id, 34) : '')}<span>${b.name || id}</span><small>${b.rar || ''}</small></button>`; }).join('') + '</div>';
    h += `<div class="adm-btns">${cur ? '<button class="btnN" id="admOff">Убрать из слота</button>' : ''}<button class="btnN" id="admOrig">Обычное окно слота</button></div>`;
    modal('Дух в отряд: любой из базы', h, m => {
      m.querySelectorAll('[data-bt]').forEach(b => b.onclick = () => { const id = b.dataset.bt; maxBot(id); sqPut(c, id); recalc(); close(); rerender(); toast(`${BOTS[id].name || id}: 60 ур., 5★`, 2); });
      const off = $('admOff'); if (off) off.onclick = () => { sqPut(c, null); recalc(); close(); rerender(); };
      $('admOrig').onclick = () => { close(); ADM.skip = true; const el = document.querySelector(`[data-sq="${c}"]`); if (el) el.click(); ADM.skip = false; }; }); }

  function pickChip(zs) { const [z, i] = zs.split(':'), zone = OF_ZONES.find(x => x.id === z) || {}, sch = Object.keys(OF_SCH).filter(k => !zone.sh || !OF_SCH[k].sh || OF_SCH[k].sh === zone.sh), pg = ofPage(), curId = (pg[z] || [])[+i], cur = curId != null ? chipById(curId) : null; let tier = MEM.tier == null ? 2 : MEM.tier;
    const draw = () => { let h = `<div class="adm-sub">Зона «${(OF_ZONES.find(x => x.id === z) || {}).n || z}», слот ${+i + 1}. Сейчас: ${cur ? `${OF_SCH[cur.s].n} · ${OF_TIER[cur.t].n} · ур. ${cur.lv}` : 'пусто'}</div>`;
      h += `<div class="adm-l">Качество</div>` + chips([0, 1, 2], tier, 'tr', v => OF_TIER[v].n, v => OF_TIER[v].c);
      h += `<div class="adm-l">Школа</div><div class="adm-grid">` + sch.map(k => `<button class="adm-c big" data-sc="${k}" style="--ac:${OF_SCH[k].c || '#8a7bff'}"><span>${OF_SCH[k].n}</span><small>${OF_SCH[k].d || ''}</small></button>`).join('') + '</div>';
      h += `<div class="adm-btns">${cur ? '<button class="btnN" id="admOff">Извлечь</button>' : ''}<button class="btnN" id="admOrig">Обычное окно слота</button></div>`;
      modal('Имплант: любой из базы', h, m => {
        m.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { tier = MEM.tier = +b.dataset.tr; draw(); });
        m.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => { const c = newChip(b.dataset.sc, tier); maxChip(c); pg[z] = pg[z] || []; pg[z][+i] = c.id; recalc(); close(); rerender(); toast(`${OF_SCH[c.s].n} · ${OF_TIER[c.t].n} · ур. ${c.lv}`, 2); });
        const off = $('admOff'); if (off) off.onclick = () => { pg[z].splice(+i, 1); recalc(); close(); rerender(); };
        $('admOrig').onclick = () => { close(); ADM.skip = true; const el = document.querySelector(`[data-zs="${zs}"]`); if (el) el.click(); ADM.skip = false; }; }); };
    draw(); }

  /* ---------- перехват тапов ---------- */
  const ADM = { skip: false };
  const UP = { kzSharpGo: 'kz', kzSharpMax: 'kz', kzT1: 'kz', kzT10: 'kz', kzTAll: 'kz', ofUp1: 'of', ofUp10: 'of', rFeed: 'ride', rFeedAll: 'ride', ykStar: 'yk', sqF1: 'sq', sqFA: 'sq' };
  document.addEventListener('click', e => { if (!isA() || ADM.skip) return; const t = e.target;
    const eq = t.closest && t.closest('[data-slt]'), sq = t.closest && t.closest('[data-sq]'), zs = t.closest && t.closest('[data-zs]'), up = t.closest && t.closest('button[id]');
    if (eq) { e.stopPropagation(); e.preventDefault(); return pickGear(eq.dataset.slt); }
    if (sq) { e.stopPropagation(); e.preventDefault(); return pickBot(sq.dataset.sq); }
    if (zs) { e.stopPropagation(); e.preventDefault(); return pickChip(zs.dataset.zs); }
    if (up && UP[up.id]) { e.stopPropagation(); e.preventDefault(); const k = UP[up.id];
      if (k === 'kz') { try { if (/kzT/.test(up.id)) P.temper[kzSlot] = tCap(kzSlot); else if (kzSel) kzSel.ench = 33; } catch (er) {} try { recalc(); renderKadzi(); } catch (er) {} }
      else if (k === 'of') { for (const c of P.chips) maxChip(c); recalc(); renderOfuda(); }
      else if (k === 'ride') { P.ride.stars = 10; P.ride.lvl = rideCap(); recalc(); try { renderHunter(); } catch (er) {} }
      else if (k === 'yk') { const id = ykSel; if (id && P.yk[id]) Object.assign(P.yk[id], { lv: 100, st: 5 }); recalc(); renderYokai(); }
      else if (k === 'sq') { const id = sqId(sqSel); if (id) maxBot(id); recalc(); renderSiki(); }
      toast('⚙ Админ: до предела', 1.2); } }, true);

  /* ---------- панель админа ---------- */
  function panel() { const lv = P.lvl;
    const h = `<div class="adm-sub">Персонаж ${lv} ур. Тап по любому слоту снаряжения, Духа или импланта — выбор из всей базы. Кнопки прокачки в админке сразу ставят максимум.</div>
      <div class="adm-btns"><button class="btnN" id="aStrip">Раздеть всё</button><button class="btnN gold" id="aDress">Одеть всё Р15 на максимум</button><button class="btnN" id="aMax">Всё надетое — на максимум</button></div>
      <div class="adm-l">Уровень</div><div class="adm-row"><input id="aLv" type="number" min="1" max="500" value="${lv}" class="adm-in"><button class="btnN" id="aLvGo">Поставить</button></div>
      <div class="adm-l">Сюжет: перейти к заданию № (0…${Q.length - 1}, сейчас ${qi})</div><div class="adm-row"><input id="aQ" type="number" min="0" max="${Q.length}" value="${qi}" class="adm-in"><button class="btnN" id="aQGo">Перейти</button></div>
      <div class="adm-btns"><button class="btnN" id="aRes">Ресурсы — бесконечно</button><button class="btnN" id="aHeal">Полное ОЗ</button>${window.CHRONO && CHRONO.twCard ? '<button class="btnN" id="aTw">Башня: новая карта</button>' : ''}</div>`;
    modal('Админ-панель', h, m => {
      $('aStrip').onclick = () => { strip(); close(); rerender(); toast('Раздет', 1.5); };
      $('aDress').onclick = () => { dressAll(); close(); rerender(); toast('Одет: всё Р15 на максимуме', 2); };
      $('aMax').onclick = () => { maxAll(); close(); rerender(); toast('Всё на максимуме', 1.5); };
      $('aLvGo').onclick = () => { const v = Math.max(1, Math.min(500, +$('aLv').value || lv)); P.lvl = v; P.exp = 0; try { checkSkillUnlocks(); } catch (e) {} recalc(); P.hp = P.maxHp; close(); rerender(); toast('Уровень ' + v, 1.5); };
      $('aQGo').onclick = () => { const v = Math.max(0, Math.min(Q.length, +$('aQ').value || 0)); for (let i = 0; i < Q.length; i++) { qs[i].done = i < v; qs[i].started = i <= v; if (i >= v) { qs[i].c = 0; qs[i].stage = 0; } } qi = v; if (v < Q.length) P.storyDone = 0; try { startQuest(); } catch (e) {} close(); renderQuest(); toast('Задание №' + v + (Q[v] ? ': ' + Q[v].t : ''), 2); };
      $('aRes').onclick = () => { Object.assign(P, { coins: 9999999, gems: 999999, scrap: 99999, cells: 9999, batt: 9999, shards: 9999, sparks: 9999, cata: 99, elix: 30, ess: 99999, seal: 999 }); Object.assign(P.steel, { t1: 9999, t2: 9999, t3: 999, t4: 999 }); renderHud(); toast('Ресурсы пополнены', 1.5); };
      $('aHeal').onclick = () => { P.hp = P.maxHp; close(); };
      const tw = $('aTw'); if (tw) tw.onclick = () => { P.tw = null; close(); toast('Карта башни сброшена — возьми новую у Старца', 2); }; }); }
  function ensureBtn() { if (!isA()) return; const tag = $('adminTag'); if (!tag || $('admBtn')) return; const b = document.createElement('button'); b.id = 'admBtn'; b.textContent = '⚙'; b.title = 'Админ-панель'; b.onclick = panel; tag.after(b); }
  setInterval(ensureBtn, 1000);

  /* ---------- вход в админку: всё прокачано, но раздет ---------- */
  { const _ab = adminBoost; adminBoost = function () { const r = _ab.apply(this, arguments); try { strip(); renderTabs(); renderHud(); setTimeout(ensureBtn, 100); } catch (e) {} return r; }; }

  const css = document.createElement('style'); css.textContent = `#admPick{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55)}#admPick.hidden{display:none}
  .adm-box{width:min(94vw,480px);max-height:86vh;display:flex;flex-direction:column;background:#0e1020;border:1px solid #ffb547;border-radius:14px;box-shadow:0 0 28px rgba(255,181,71,.25);color:#e6e8f5;font-family:'Exo 2',sans-serif}
  .adm-h{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-bottom:1px solid #2a2d48}.adm-h b{color:#ffb547;font:800 14px 'Russo One',sans-serif}.adm-h button{background:none;border:0;color:#9aa0b8;font-size:18px}
  .adm-body{overflow:auto;padding:10px 12px}.adm-sub{font-size:12px;color:#9aa0b8;margin-bottom:6px}.adm-l{font-size:11px;color:#ffb547;margin:8px 0 4px;text-transform:uppercase;letter-spacing:.04em}
  .adm-row{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.adm-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
  .adm-c{--ac:#8a90b0;border:1px solid var(--ac);background:#151830;color:#e6e8f5;border-radius:8px;padding:5px 8px;font-size:12px}.adm-c.on{background:var(--ac);color:#0b0c18;font-weight:800}
  .adm-c.big{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px}.adm-c.big small{font-size:10px;color:#9aa0b8}.adm-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
  .adm-in{width:90px;background:#151830;border:1px solid #3a3f66;color:#fff;border-radius:8px;padding:5px}#admBtn{position:absolute;top:0;left:calc(50% + 30px);z-index:4;background:#ffb547;color:#111;border:0;border-radius:8px;font-weight:800;padding:1px 8px;font-size:13px;pointer-events:auto}`;
  document.head.appendChild(css);
  window.ADMIN = { panel, strip, dressAll, maxAll, pickGear, pickBot, pickChip };
})();
