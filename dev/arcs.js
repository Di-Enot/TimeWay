/* ============ СЮЖЕТНЫЕ АРКИ ПОСЛЕ 100 УР. (план — TimeWay-арки.md, решение Димы 11.12.2026) ============
   Арка открывается по уровню: перед ней стоит «замок» (type 'gate') — он не подтягивает героя и не даёт опыта,
   уровень до начала арки набирается событиями, ежедневками и режимами. Первое задание арки (arcStart) платит один уровень.
   Новые типы заданий: 'gate' (ждёт уровень; soon — глава ещё не вышла) и 'task' (условие ok() + кнопка go()).
   Задания только дописываются в конец Q — номера старых заданий и сохранения не сдвигаются.
   Арка 1 «Сигнал Хроносети» (110–120): ведёт в Импланты, Часовую башню, Обсерваторию и Зодиак. */
(function () {
  if (typeof Q === 'undefined' || !Array.isArray(Q)) return;
  const qByT = t => Q.find(q => q.t === t);
  const miraPos = (qByT('Новое начало') || {}).pos || POS.respawn;
  const archPos = (qByT('Правда о портале') || {}).pos || miraPos;
  const ARC = () => P.arc || (P.arc = { obs: 0 });
  const elderPos = () => { const e = window.CHRONO && CHRONO.twElderPos; return e ? [e[0], e[1] + 1.2] : miraPos; };
  const card = () => { try { return CHRONO.twCard && CHRONO.twCard(); } catch (e) { return null; } };
  const floor = () => { const c = card(); return c ? c.floor || 0 : 0; };
  const toCore = () => { if (districtOf(P.y) !== 'core') { if (P.stations && P.stations.core && typeof stationTravel === 'function') { stationTravel('core'); return true; } toast('Доберись до Хроно-ядра (карта мира → метро)', 3); return false; } return true; };
  const goElder = () => { closePanel(); if (!toCore()) return; const p = elderPos(); if (dist(P.x, P.y, p[0], p[1]) < 2.5) { try { CHRONO.twElder(); } catch (e) {} } else moveTo(p[0], p[1]); };
  const zdLit = () => { try { const st = ZDS().st; let n = 0; for (const k in st) n += st[k].n || 0; return n; } catch (e) { return 0; } };
  const chipsIn = () => { try { return ofEquipped().length; } catch (e) { return 0; } };
  const openCal = () => { try { CAL.open(); } catch (e) { renderModes(); } };
  const gateD = (lv, next) => () => P.lvl >= lv && next ? `Глава «${next}» выходит в следующей версии` : `Следующая глава — с ${lv} ур. (сейчас ${P.lvl}). Опыт: Поручения Миры, цепочки районов, Хронопетля, события по расписанию`;

  // финальный враг арки: эхо Авроры в Сердце портала
  MOBS.echoAur = Object.assign({}, MOBS.aurora, { name: 'Эхо Утренней Звезды', hp: 13000, dmg: 45, boss: true, col: '#b07cff' });
  TITLES.arc1 = { n: 'Слушающий сигнал', st: { atk: 20, hp: 300 }, src: 'арка «Сигнал Хроносети»' };

  const A1 = [
    { t: 'Тишина в эфире', type: 'gate', minLvl: 110, lvl: 110, noExp: true, d: gateD(110), go: openCal,
      hint: 'Новая глава начнётся со 110 уровня. Опыт сейчас дают задания Миры, цепочки районов, Хронопетля и события — смотри календарь.' },
    { t: 'Сигнал из ниоткуда', type: 'goto', pos: miraPos, lvl: 110, arcStart: true, d: () => 'Мира ждёт у станции «Ядро»',
      start: [['Мира', 'Охотник, ты слышишь? Хроносеть снова поёт. Портала нет, а сигнал — есть.']],
      end: [['Мира', 'Сигнал идёт не из будущего. Он идёт из Часовой башни — из того, что в ней застряло.'], ['Мира', 'Старец Шидай стережёт Башню дольше, чем стоит этот город. Иди к нему.']],
      reward: () => { addCoins(5000); } },
    { t: 'Старец Шидай', type: 'goto', pos: elderPos(), lvl: 111, d: () => 'Поговори со Старцем Шидаем у врат Часовой башни',
      end: [['Старец Шидай', 'Сигнал? Башня шепчет его каждую ночь. Но слышит лишь тот, в ком есть чужое время.']],
      reward: () => { try { CHRONO.twElder(); } catch (e) {} } },
    { t: 'Чипы под кожу', type: 'task', lvl: 112, ok: () => chipsIn() >= 2, go: () => { closePanel(); renderOfuda(); },
      d: () => `Вживи 2 импланта (${Math.min(2, chipsIn())}/2): Снаряжение → Импланты`, hint: 'Импланты ставятся в зоны тела. Вес чипов ограничен Синхронизацией.',
      end: [['Старец Шидай', 'Теперь Башня тебя услышит. И ты — её.']], reward: () => { P.ess = (P.ess || 0) + 150; } },
    { t: 'Карта силы', type: 'task', lvl: 113, ok: () => !!card(), go: goElder, d: () => 'Возьми у Старца карту силы этой недели',
      end: [['Старец Шидай', 'Очки карты живут только внутри Башни. Выйдешь — вернутся. Не жалей их.']], reward: () => { addCoins(6000); } },
    { t: 'Первые этажи', type: 'task', lvl: 114, ok: () => floor() >= 3, go: goElder, d: () => `Пройди 3 этажа Часовой башни (${Math.min(3, floor())}/3)`,
      end: [['Мира', 'На третьем этаже сигнал громче. Он не зовёт — он отвечает. Будто кто-то ведёт счёт.']], reward: () => { P.gems += 30; } },
    { t: 'Звёздная обсерватория', type: 'task', lvl: 115, ok: () => !!ARC().obs, go: () => { closePanel(); renderObs(); }, d: () => 'Войди в Звёздную обсерваторию (Режимы)',
      start: [['Нин', 'Я сверила частоты. Сигнал повторяет звёздный цикл — двенадцать зверей, по два часа на каждого. Проверь Обсерваторию.']],
      end: [['Нин', 'Так и есть. Каждый «Час» сигнал меняет голос. Кто-то сшил его со звёздами.']], reward: () => { addCoins(7000); } },
    { t: 'Первая звезда', type: 'task', lvl: 116, ok: () => zdLit() >= 1, go: () => { closePanel(); renderZodiac(); }, d: () => 'Зажги первую звезду Зодиака (Звёздная пыль — из Обсерватории)',
      end: [['Нин', 'Звезда ответила на сигнал. Значит, источник — здесь, в городе. И я знаю, где искать: Архив времени.']], reward: () => { P.gems += 30; } },
    { t: 'Эхо в Архиве', type: 'interact', pos: archPos, lvl: 117, label: 'Сверяю сигнал…', d: () => 'Сверь сигнал с записями Архива времени',
      end: [['', 'Запись Архива оживает: схема портала, а поверх неё — новая, свежая отметка.'], ['Нин', 'Это не память. Портал разрушен, но его Сердце оставило эхо. И эхо учится.'], ['Нин', 'Стражи Архива проснулись. Кто-то включил их изнутри.']],
      reward: () => { addCoins(8000); } },
    { t: 'Стражи проснулись', type: 'kill', mob: 'cwatch', n: 12, lvl: 118, zone: 'carchive', d: q => `Отключи проснувшихся стражей Архива ${q.c}/12`,
      hint: 'Стражи стреляют издалека и оставляют лужи. Двигайся.', end: [['Мира', 'Стражи шли к Сердцу портала. Эхо собирает себе армию.']], reward: () => { P.ess = (P.ess || 0) + 150; } },
    { t: 'Эхо Утренней Звезды', type: 'kill', mob: 'echoAur', n: 1, lvl: 119, zone: 'cheart', d: q => `Развей Эхо Утренней Звезды у Сердца портала ${q.c}/1`,
      start: [['Эхо Утренней Звезды', 'Вы сломали дверь. Но голос двери остался. Я — то, что она успела сказать.']],
      hint: 'Эхо зовёт подмогу и в ярости делает рывок. После рывка оно выдыхается — бей.',
      end: [['', 'Эхо рассыпается на тысячу искр. Половина гаснет. Другая уходит в Часовую башню.'], ['Мира', 'Оно не исчезло. Оно ушло наверх — к Часам.']], reward: () => { P.gems += 50; addCoins(10000); } },
    { t: 'Час Первый', type: 'task', lvl: 120, ok: () => floor() >= 9, go: goElder, d: () => `Пройди 9 этажей Башни и победи босса первого Часа (${Math.min(9, floor())}/9)`,
      hint: 'Каждый 9-й этаж — босс «Часа». Распредели очки карты перед входом.',
      end: [['Старец Шидай', 'Первый Час пал. Сигнал стих — на время. В Башне сто восемь этажей, охотник. И двенадцать Часов.']], reward: () => { P.ess = (P.ess || 0) + 200; } },
    { t: 'Слушающий сигнал', type: 'goto', pos: miraPos, lvl: 120, d: () => 'Вернись к Мире у станции «Ядро»',
      end: [['Мира', 'Эфир тихий. Но знаешь, что я поняла? Это эхо — не последнее.'], ['Мира', 'Когда рвётся дверь между временами, из щелей сочится всё подряд. Старые духи, забытые клятвы… магия.'], ['Мира', 'Отдохни. Набирайся сил. Скоро позову.']],
      reward: () => { grantTitle('arc1'); P.gems += 150; addCoins(20000); } },
    { t: 'Протекающая магия', type: 'gate', minLvl: 135, soon: true, lvl: 135, noExp: true, d: gateD(135, 'Протекающая магия'), go: openCal },
  ];
  const from = Q.length; Q.push(...A1); for (let i = from; i < Q.length; i++) qs.push({ c: 0, stage: 0, started: false });
  window.ARCS = { from, A1 };

  // Обсерватория: отметка входа для задания
  if (typeof obEnter === 'function') { const _ob = obEnter; obEnter = function () { const r = _ob.apply(this, arguments); try { if (P.lvl >= OB_LV || P.admin) ARC().obs = 1; } catch (e) {} return r; }; }
  // стражи и Эхо: только пока идёт нужное задание
  { const _ss = setupSpawners; setupSpawners = function () { _ss.apply(this, arguments);
    const b = dY0('core'), A = (x0, y0, x1, y1) => [x0, y0 + b, x1, y1 + b], iW = from + 9, iE = from + 10;
    addSpawner({ type: 'cwatch', lvl: 116, max: 6, area: A(96, 88, 122, 104), re: 5, on: () => qi === iW });
    addSpawner({ type: 'echoAur', lvl: 118, max: 1, pts: [snapStand(POS.aurora)], re: 3, on: () => qi === iE && qs[iE].c < 1 }); }; }
  // задания-условия и замки: проверка раз в 0,7 с
  setInterval(() => { try { if (!S.started) return; const q = Q[qi]; if (!q || qs[qi].done) return;
    if (q.type !== 'task' && q.type !== 'gate') return;
    if (S.autoQuest) { S.autoQuest = false; renderQuest(); }
    if (!qs[qi].started) startQuest();
    if ((q.type === 'task' && q.ok()) || (q.type === 'gate' && !q.soon && P.lvl >= q.minLvl)) completeQuest(); } catch (e) { console.error(e); } }, 700);
  // кнопка задания: для 'task' и 'gate' — своё действие вместо автоквеста
  { const _rq = renderQuest; renderQuest = function () { _rq.apply(this, arguments); try { const q = Q[qi], b = $('qMain'); if (!q || !b || (q.type !== 'task' && q.type !== 'gate')) return;
      if (q.type === 'gate') { const t = b.querySelector('.t'); if (t) { t.textContent = `[Новая глава] ${q.t}`; t.style.color = '#ffd36a'; } }
      b.onclick = () => { S.autoQuest = false; if (q.go) q.go(); }; } catch (e) {} }; }
})();
