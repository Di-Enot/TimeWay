/* БЕТА: своё хранилище, чтобы тест не трогал сохранения основной игры.
   На первом запуске копирует всё из основной игры (персонажей, настройки) под префикс «beta:». */
(function () {
  var PFX = 'beta:', SP = Storage.prototype, g = SP.getItem, s = SP.setItem, r = SP.removeItem;
  try {
    var ls = window.localStorage;
    if (!g.call(ls, PFX + '__init')) {
      var keys = []; for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k && k.indexOf(PFX) !== 0) keys.push(k); }
      for (var j = 0; j < keys.length; j++) { try { s.call(ls, PFX + keys[j], g.call(ls, keys[j])); } catch (e) {} }
      s.call(ls, PFX + '__init', String(Date.now()));
    }
    SP.getItem = function (k) { return this === ls ? g.call(this, PFX + k) : g.call(this, k); };
    SP.setItem = function (k, v) { return this === ls ? s.call(this, PFX + k, v) : s.call(this, k, v); };
    SP.removeItem = function (k) { return this === ls ? r.call(this, PFX + k) : r.call(this, k); };
  } catch (e) {}
  document.addEventListener('DOMContentLoaded', function () { var b = document.createElement('div'); b.textContent = 'БЕТА';
    b.style.cssText = 'position:fixed;left:50%;top:2px;transform:translateX(-50%);z-index:99999;font:800 10px sans-serif;color:#020207;background:#ffd54a;padding:1px 8px;pointer-events:none;letter-spacing:2px';
    document.body.appendChild(b); });
})();
