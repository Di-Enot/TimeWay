/* ============ ВАЛЮТЫ (14.12.2026) ============
   Ŧ Таймюань — донат-валюта (TimeWay + юань; знак — «T» с двумя чертами, как у ¥). Поле P.gems.
   ⏣ Тик — основная игровая валюта: рынок, Лавка тиков, Сборка, лавки районов, награды режимов. Поле P.frag.
   Курс: 1 Ŧ = 10 ⏣ (обмен на рынке, обратно нельзя). Старые сохранения: осколки ×10, Чёрные юани / 100.
   Иконки — SVG с глитчем; в тексте страницы глифы Ŧ и ⏣ сами заменяются на иконки. */
(function () {
  // ---- иконки
  const svg = b => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' + b + '</svg>') + '")';
  const TY_MARK = 'M9 8.5h14v3h-5.5v3h4.5v2.6h-4.5v2.4h4.5v2.6h-4.5v4.4h-3v-4.4h-4.5v-2.6h4.5v-2.4h-4.5v-2.6h4.5v-3H9z';
  const tyTicks = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, r1 = 13.2, r2 = i % 3 ? 12.2 : 11.4; return `<line x1="${(16 + r1 * Math.sin(a)).toFixed(2)}" y1="${(16 - r1 * Math.cos(a)).toFixed(2)}" x2="${(16 + r2 * Math.sin(a)).toFixed(2)}" y2="${(16 - r2 * Math.cos(a)).toFixed(2)}" stroke="#ffe7a8" stroke-width="1.1"/>`; }).join('');
  const TY = svg(`<circle cx="16" cy="16" r="14.5" fill="#3a2203" stroke="#ffb547" stroke-width="2"/><circle cx="16" cy="16" r="10.4" fill="#5a3606" stroke="#c98a2a" stroke-width=".8"/>${tyTicks}<path d="${TY_MARK}" fill="#ffe7a8"/><path d="M9 8.5h14v1.2H9z" fill="#fff"/>`);
  const TY_G = c => svg(`<circle cx="16" cy="16" r="14.5" fill="none" stroke="${c}" stroke-width="2"/><path d="${TY_MARK}" fill="${c}"/>`);
  const HEX = '16,2 28.5,9 28.5,23 16,30 3.5,23 3.5,9';
  const TK = svg(`<polygon points="${HEX}" fill="#05302c" stroke="#5dcaa5" stroke-width="2"/><polygon points="16,6 25,11 25,21 16,26 7,21 7,11" fill="#0a4a42" stroke="#2de2e6" stroke-width=".7"/><path d="M16 16V9.5M16 16l5 3" stroke="#e1fff6" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="16" r="1.9" fill="#fff"/><path d="M7 11l9-5 9 5" fill="none" stroke="#bff8ea" stroke-width=".8" opacity=".8"/>`);
  const TK_G = c => svg(`<polygon points="${HEX}" fill="none" stroke="${c}" stroke-width="2"/><path d="M16 16V9.5M16 16l5 3" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`);
  const css = document.createElement('style');
  css.textContent = `
.cur{display:inline-block;width:1.15em;height:1.15em;vertical-align:-.22em;position:relative;background:center/contain no-repeat;margin:0 .06em;font-style:normal}
.cur.ty{background-image:${TY}}.cur.tk{background-image:${TK}}
.cur::before,.cur::after{content:'';position:absolute;inset:0;background:center/contain no-repeat;opacity:0;pointer-events:none}
.cur.ty::before{background-image:${TY_G('#ff3ea5')}}.cur.ty::after{background-image:${TY_G('#2de2e6')}}
.cur.tk::before{background-image:${TK_G('#ff3ea5')}}.cur.tk::after{background-image:${TK_G('#ffe24a')}}
.cur::before{animation:curG1 3.4s steps(1) infinite}.cur::after{animation:curG2 3.4s steps(1) infinite}
.cur.tk::before,.cur.tk::after{animation-delay:1.1s}
@keyframes curG1{0%,88%,100%{opacity:0;transform:none;clip-path:none}89%{opacity:.85;transform:translate(-2px,0);clip-path:inset(10% 0 55% 0)}92%{opacity:.85;transform:translate(2px,0);clip-path:inset(60% 0 8% 0)}95%{opacity:.6;transform:translate(-1px,1px);clip-path:inset(30% 0 40% 0)}}
@keyframes curG2{0%,88%,100%{opacity:0;transform:none;clip-path:none}90%{opacity:.85;transform:translate(2px,0);clip-path:inset(45% 0 25% 0)}93%{opacity:.85;transform:translate(-2px,-1px);clip-path:inset(5% 0 70% 0)}96%{opacity:.5;transform:translate(1px,0);clip-path:inset(70% 0 5% 0)}}
.cur.big{width:30px;height:30px;vertical-align:middle}
.cur.huge{width:46px;height:46px}
@media (prefers-reduced-motion:reduce){.cur::before,.cur::after{animation:none}}
.tu-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}
.tu-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:12px 4px 8px;border:1px solid rgba(255,181,71,.45);background:linear-gradient(180deg,rgba(255,181,71,.12),rgba(14,10,4,.6));border-radius:6px;color:#ffe2b0}
.tu-c b{font-size:15px;color:#ffe7a8}.tu-c small{font-size:10.5px;color:#9aa0b8}
.tu-c .tu-p{margin-top:4px;padding:3px 10px;border-radius:4px;background:#ffb547;color:#2a1600;font-weight:700;font-size:12px}
.tu-c .tu-b{position:absolute;top:-1px;right:-1px;padding:1px 5px;font-size:10px;background:#ff3ea5;color:#fff;border-radius:0 6px 0 6px}
.tu-c .tu-x2{position:absolute;top:-1px;left:-1px;padding:1px 5px;font-size:10px;background:#2de2e6;color:#05302c;border-radius:6px 0 6px 0;font-weight:700}
.tu-c.best{border-color:#ff3ea5;box-shadow:0 0 10px rgba(255,62,165,.35)}
.tu-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.tu-top span{display:flex;align-items:center;gap:6px;color:#ffe7a8}
#app.landscape .tu-grid{grid-template-columns:repeat(6,1fr)}`;
  document.head.appendChild(css);

  // ---- глифы в тексте → иконки (тосты, панели, HUD; холст рисует глифы сам)
  const RX = /[Ŧ⏣]/, SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, OPTION: 1, INPUT: 1, CANVAS: 1, TITLE: 1 };
  function fixText(n) {
    const t = n.nodeValue; if (!RX.test(t) || !n.parentNode || SKIP[n.parentNode.nodeName]) return;
    const f = document.createDocumentFragment(); let buf = '';
    for (const ch of t) { if (ch === 'Ŧ' || ch === '⏣') { if (buf) f.appendChild(document.createTextNode(buf)); buf = ''; const i = document.createElement('i'); i.className = 'cur ' + (ch === 'Ŧ' ? 'ty' : 'tk'); i.setAttribute('aria-label', ch === 'Ŧ' ? 'Таймюани' : 'Тики'); f.appendChild(i); } else buf += ch; }
    if (buf) f.appendChild(document.createTextNode(buf));
    n.parentNode.replaceChild(f, n);
  }
  function walk(root) {
    if (root.nodeType === 3) return fixText(root);
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    if (!RX.test(root.textContent)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), L = []; let n;
    while ((n = w.nextNode())) if (RX.test(n.nodeValue)) L.push(n);
    L.forEach(fixText);
  }
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') fixText(m.target); else m.addedNodes.forEach(walk); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
  walk(document.body);

  // ---- старые сохранения: Хроноосколки ×10, Чёрные юани / 100 → Тики
  const _sg = startGame; startGame = function () { const r = _sg.apply(this, arguments); P.tickV = 1; return r; };
  const _lg = loadGame; loadGame = function (d) { const old = !(d && d.P && d.P.tickV); const r = _lg.apply(this, arguments);
    if (old) { const fr = (P.frag || 0) * 10 + Math.floor((P.yen || 0) / 100); P.frag = fr; P.yen = 0;
      if (P.mkt) for (const l of [].concat(P.mkt.lots || [], P.mkt.mine || [])) l.price = Math.max(1, Math.round((l.price || 0) / 100));
      P.tickV = 1; setTimeout(() => toast('Новая основная валюта — Тики ⏣. Осколки ×10 и Чёрные юани перешли в Тики: ' + fr.toLocaleString('ru-RU'), 6), 1500); }
    P.tickV = 1; return r; };

  // ---- пополнение Ŧ (в прототипе оплата не подключена: зачисляется бесплатно для тестов)
  const PACKS = [{ id: 't100', n: 100, rub: 99, b: 0 }, { id: 't250', n: 250, rub: 249, b: 0 }, { id: 't500', n: 500, rub: 499, b: 5 },
    { id: 't1000', n: 1000, rub: 990, b: 10 }, { id: 't5000', n: 5000, rub: 4900, b: 15 }, { id: 't10000', n: 10000, rub: 9700, b: 20, best: 1 }];
  const TU = () => P.topup || (P.topup = {});
  function topupHtml() {
    return `<div class="tu-top"><span><i class="cur ty big"></i><b>${P.gems.toLocaleString('ru-RU')}</b><small style="color:#9aa0b8">Таймюани</small></span><span><i class="cur tk big"></i><b>${(P.frag || 0).toLocaleString('ru-RU')}</b><small style="color:#9aa0b8">Тики</small></span></div>
    <p class="hk-note">Таймюани (Ŧ) — донат-валюта: Магазин, Кибердека, ускорения. Первое пополнение каждой карточки — ×2. На рынке 1 Ŧ меняется на 10 ⏣.</p>
    <div class="tu-grid">${PACKS.map(p => { const bonus = Math.round(p.n * p.b / 100), first = !TU()[p.id];
      return `<button class="tu-c ${p.best ? 'best' : ''}" data-tu="${p.id}">${first ? '<span class="tu-x2">×2</span>' : ''}${p.b ? `<span class="tu-b">+${p.b}%</span>` : ''}<i class="cur ty huge"></i><b>${p.n.toLocaleString('ru-RU')}</b><small>${first ? '+' + p.n.toLocaleString('ru-RU') + ' за первое' : bonus ? '+' + bonus.toLocaleString('ru-RU') + ' бонус' : '&nbsp;'}</small><span class="tu-p">${p.rub.toLocaleString('ru-RU')} ₽</span></button>`; }).join('')}</div>
    <p class="hk-note" style="color:#ff7ac0">Тест-версия: оплата не подключена, Таймюани зачисляются бесплатно. Правило проекта: уровни, ранги и пробуждения не продаются.</p>`;
  }
  function renderTopup() {
    $('takaraMenu').classList.add('hidden'); openPanel('宝 Сокровища · Пополнение', topupHtml());
    $('panelBody').querySelectorAll('[data-tu]').forEach(b => b.onclick = () => { const p = PACKS.find(x => x.id === b.dataset.tu), first = !TU()[p.id];
      const got = p.n + Math.round(p.n * p.b / 100) + (first ? p.n : 0); P.gems += got; TU()[p.id] = (TU()[p.id] || 0) + 1; P.topSum = (P.topSum || 0) + p.n;
      toast(`+${got.toLocaleString('ru-RU')} Ŧ Таймюаней${first ? ' (первое пополнение ×2)' : ''}`, 3); saveGame && saveGame(true); renderTopup(); });
  }
  window.renderTopup = renderTopup;
  { const m = $('takaraMenu'), b = document.createElement('button'); b.textContent = 'Пополнение Ŧ'; b.style.color = '#ffe7a8'; b.onclick = renderTopup; m.insertBefore(b, m.firstChild);
    m.querySelectorAll('[data-shop]').forEach(x => { if (x.textContent.trim() === 'Первое пополнение') x.onclick = renderTopup; }); }
  const _rs = renderShop; renderShop = function (tab) { const r = _rs.apply(this, arguments);
    try { if (shopTab === 'gems') { const top = $('panelBody').querySelector('.sh-top'); if (top && !top.querySelector('#shTopup')) { const b = document.createElement('button'); b.className = 'btnN gold'; b.id = 'shTopup'; b.textContent = '+ Пополнить'; b.onclick = renderTopup; top.appendChild(b); } } } catch (e) {}
    return r; };

  // ---- награды режимов в Тиках: Башня (первое прохождение этажа за карту недели), Война Эпох (взятая локация)
  if (window.SKUP) { const _tw = SKUP.tower; SKUP.tower = function (f) { const out = _tw.apply(this, arguments) || []; const t = f % 9 ? 30 + f : 200 + f * 10;
    P.frag = (P.frag || 0) + t; out.push('⏣ Тики ×' + t); if (f % 9) toast('Башня: этаж ' + f + ' · Тики +' + t, 2); return out; }; }
  { const _er = epResolve; epResolve = function (id) { const s = EW.L[id], was = s && s.res; const r = _er.apply(this, arguments);
    try { const l = EP_LOC.find(x => x.id === id); if (s && !was && s.res && s.own === 'A' && l) { const t = [150, 300, 600][Math.min(2, l.t || 0)]; P.frag = (P.frag || 0) + t; toast('Война Эпох: Тики +' + t, 2.5); } } catch (e) {}
    return r; }; }
})();
