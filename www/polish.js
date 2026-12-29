/* 148 · polish.js — התנהגות לגרסה 1.1. נטען אחרון.
   1. תיקון באג: "הקדש ניצוץ" פתח את מסך התרומה במקום מסך ההקדשה.
   2. רשימות מקובצות עם אייקונים (תזכורת, עוד, סידור).
   3. בורר שעה אמיתי בלחיצה על השעה הגדולה.
   4. "בלי התראות בשבת" מואפר כשהתזכורת כבויה.
   5. כרטיס "היום" בסידור במקום איור הספר.
   לא נוגע במנוע, בנתונים או בהתראות. כל חלק עטוף ב-try כך שתקלה בחלק אחד לא שוברת את האפליקציה. */
(function () {
  'use strict';
  var A = document.getElementById('cApp');
  if (!A) return;

  var L = window.__LANG || 'he';
  function T(he, en, fr) { return L === 'en' ? en : L === 'fr' ? (fr || en) : he; }
  function $(s, r) { return (r || document).querySelector(s); }
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn('[148 polish]', e); } }

  var P = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var I = {
    bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    candle: '<path d="M12 2c-1.5 2-2 3-2 4a2 2 0 0 0 4 0c0-1-.5-2-2-4z"/><path d="M12 8v3"/><rect x="9" y="11" width="6" height="10" rx="1"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
    wall: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10M15 10v10"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
    link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    tf: '<rect x="7" y="7" width="10" height="10" rx="1.8"/><path d="M17 12h4M7 12H3M12 7V4"/>',
    gift: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8S10 3 7.5 4.5 9 8 12 8zM12 8s2-5 4.5-3.5S15 8 12 8z"/>'
  };
  function ic(name) {
    var s = document.createElement('span');
    s.className = 'ic'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = P + I[name] + '</svg>';
    return s;
  }
  /* עוטף צמתים קיימים בקבוצה, במקום של הצומת הראשון. מזהים ומאזינים נשמרים. */
  function group(nodes, header) {
    nodes = nodes.filter(Boolean);
    if (!nodes.length) return null;
    var first = nodes[0], g = document.createElement('div');
    g.className = 'grp';
    first.parentNode.insertBefore(g, first);
    if (header) {
      var h = document.createElement('p');
      h.className = 'grp-h'; h.textContent = header;
      g.parentNode.insertBefore(h, g);
    }
    nodes.forEach(function (n) { g.appendChild(n); });
    return g;
  }

  /* ── 1. "הקדש ניצוץ" פותח הקדשה ──
     באג: שני מאזינים ב-capture על document. של מסך התרומה (#pv) נרשם ראשון ועצר את השני,
     ולכן הכפתור פתח "להאיר יחד" במקום את חלון ההקדשה. מאזין על window רץ לפני שניהם. */
  window.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#cSupp,#cDedic,#cWall');
    if (!t || typeof window.__dedOpen !== 'function') return;
    e.stopImmediatePropagation(); e.preventDefault();
    window.__dedOpen(t.id === 'cWall' ? 'wall' : 'kind');
  }, true);

  safe(function () {
    var s = $('#cSupp svg');
    if (s) s.outerHTML = P + I.candle + '</svg>';
  });

  /* ── 2. תזכורת ── */
  safe(function () {
    var rem = $('#p-rem'), big = $('#cBig'), inp = document.getElementById('time');
    if (!rem || !big) return;

    /* שעה: לחיצה פותחת בורר שעה של המערכת (גלגל ב-iPhone) */
    var wrap = document.createElement('div');
    wrap.className = 'twrap';
    big.parentNode.insertBefore(wrap, big);
    wrap.appendChild(big);
    if (inp) {
      var pick = document.createElement('input');
      pick.type = 'time'; pick.className = 'tpick'; pick.step = 60;
      pick.setAttribute('aria-label', T('בחירת שעת התזכורת', 'Choose reminder time', 'Choisir l’heure du rappel'));
      function syncPick() { pick.value = inp.value || '08:00'; }
      pick.addEventListener('focus', syncPick);
      pick.addEventListener('pointerdown', syncPick);
      pick.addEventListener('change', function () {
        if (!pick.value) return;
        inp.value = pick.value;
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      });
      syncPick();
      wrap.appendChild(pick);
      var hint = document.createElement('span');
      hint.className = 'thint';
      hint.textContent = T('לחץ לבחירת שעה', 'Tap to pick a time', 'Touchez pour choisir l’heure');
      wrap.parentNode.insertBefore(hint, wrap.nextSibling);
    }

    var remSw = $('#cRemSw'), shSw = $('#cShSw'), cdSw = $('#cCdSw'), halSw = $('#cHalSw');
    var remRow = remSw && remSw.closest('.crow'), shRow = shSw && shSw.closest('.crow');
    var cdRow = cdSw && cdSw.closest('.crow'), halRow = halSw && halSw.closest('.crow');
    var tfSw = $('#cTfSw'), tfRow = tfSw && tfSw.closest('.crow');

    /* שורת השבת: מקבלת שורת מצב כמו שאר השורות */
    var shNote = null;
    if (shRow && shRow.firstElementChild && shRow.firstElementChild.tagName === 'B') {
      var box = document.createElement('div'), b = shRow.firstElementChild;
      shRow.insertBefore(box, b); box.appendChild(b);
      shNote = document.createElement('div');
      shNote.className = 'note'; shNote.id = 'cShSt';
      box.appendChild(shNote);
    }

    [[remRow, 'bell'], [shRow, 'moon'], [cdRow, 'candle'], [halRow, 'book'], [tfRow, 'tf']].forEach(function (x) {
      if (x[0]) x[0].insertBefore(ic(x[1]), x[0].firstChild);
    });

    /* "ההלכה של היום" הופכת לשורה בקבוצה */
    var halOpen = $('#cHalOpen');
    if (halOpen) {
      halOpen.classList.remove('dtoggle');
      halOpen.classList.add('gbtn');
      var lbl = document.createElement('span'); lbl.className = 'lbl';
      while (halOpen.firstChild) lbl.appendChild(halOpen.firstChild);
      halOpen.appendChild(ic('doc'));
      halOpen.appendChild(lbl);
      var ch = document.createElement('span'); ch.className = 'chev'; ch.setAttribute('aria-hidden', 'true');
      ch.textContent = L === 'he' ? '‹' : '›';
      halOpen.appendChild(ch);
    }

    var g1 = group([remRow, shRow], T('תזכורת בוקר', 'Morning reminder', 'Rappel du matin'));
    var g2 = group([tfRow, $('#cTfOpts'), cdRow, $('#cCdOpts'), halRow, $('#cHalOpts'), halOpen], T('התראות נוספות', 'More notifications', 'Autres notifications'));
    /* סדר: הקבוצות, הודעת חסימה, ואז "שלח לי התראה לדוגמה" */
    var denied = $('#cDenied'), test = $('#cTest');
    if (g2 && g1 && g2.previousElementSibling && g1.nextSibling) {
      var h2 = g2.previousElementSibling;
      g1.parentNode.insertBefore(h2, g1.nextSibling);
      h2.parentNode.insertBefore(g2, h2.nextSibling);
      if (denied) g2.parentNode.insertBefore(denied, g2.nextSibling);
      if (test) (denied || g2).parentNode.insertBefore(test, (denied || g2).nextSibling);
    }

    /* תלות: "בלי התראות בשבת" רלוונטי רק כשהתזכורת פעילה */
    function on(el) { return !!el && el.getAttribute('aria-checked') === 'true'; }
    function sync() {
      var m = on(remSw);
      if (shRow) shRow.classList.toggle('dis', !m);
      if (shSw) shSw.setAttribute('aria-disabled', String(!m));
      if (shNote) shNote.textContent = !m
        ? T('יפעל אחרי שתפעיל את התזכורת', 'Works once the reminder is on', 'Actif une fois le rappel activé')
        : on(shSw) ? T('פעיל', 'On', 'Activé') : T('כבוי', 'Off', 'Désactivé');
      big.classList.toggle('off', !m);
    }
    if (window.MutationObserver) {
      var mo = new MutationObserver(sync);
      if (remSw) mo.observe(remSw, { attributes: true, attributeFilter: ['aria-checked'] });
      if (shSw) mo.observe(shSw, { attributes: true, attributeFilter: ['aria-checked'] });
    }
    window.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('#cShSw') && !on(remSw)) { e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);
    sync();
  });

  /* ── 3. עוד: רשימות מקובצות, תמיכה בסוף ── */
  safe(function () {
    var more = $('#p-more');
    if (!more) return;
    var map = { cLang: 'globe', cFavRow: 'heart', cDedic: 'candle', cWall: 'wall', cShop: 'bag', cSite: 'link', cDon: 'gift', cMail: 'mail' };
    Object.keys(map).forEach(function (id) {
      var r = document.getElementById(id);
      if (r) r.insertBefore(ic(map[id]), r.firstChild);
    });
    var g = function (id) { return document.getElementById(id); };
    group([g('cLang'), g('cFavRow')]);
    group([g('cDedic'), g('cWall')]);
    var last = group([g('cShop'), g('cSite'), g('cDon'), g('cMail')]);
    var card = g('pvCard');
    if (card && last) last.parentNode.insertBefore(card, last.nextSibling);
  });

  /* ── 4. סידור: כרטיס "היום" ורשימה מקובצת ── */
  safe(function () {
    var pb = $('#cPrayBody'), E = window.__E;
    if (!pb) return;
    var today = document.createElement('div');
    today.className = 'today';
    pb.parentNode.insertBefore(today, pb);

    var WEEK = [[1, 29], [30, 50], [51, 72], [73, 89], [90, 106], [107, 119], [120, 150]];
    var TIKP = [16, 32, 41, 42, 59, 77, 90, 105, 137, 150];
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function ring(done, tot) {
      var c = 2 * Math.PI * 26, p = tot ? Math.min(1, done / tot) : 0;
      var arc = p > 0
        ? '<circle cx="30" cy="30" r="26" fill="none" stroke="#e0c27d" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + (c * p).toFixed(1) + ' ' + c.toFixed(1) + '"/>'
        : '<circle cx="56" cy="30" r="2" fill="#e0c27d"/>';
      return '<span class="ring"><svg width="60" height="60" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26" fill="none" stroke="rgba(232,213,183,.10)" stroke-width="4"/>' + arc + '</svg><em>' + done + '/' + tot + '</em></span>';
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function drawToday() {
      if (!E || !E.store) { today.hidden = true; return; }
      var d = new Date(), t = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      var r = E.store.get('tfRead', {}) || {}, rg = WEEK[d.getDay()], tot = rg[1] - rg[0] + 1, dn = 0, tk = 0, i;
      for (i = rg[0]; i <= rg[1]; i++) if (r[i] === t) dn++;
      TIKP.forEach(function (n) { if (r['t' + n] === t) tk++; });
      var HN = (L === 'he' && E.heNum) ? E.heNum : function (n) { return String(n); };
      var dt = $('#cDate'), date = dt ? dt.textContent.replace(/\s+/g, ' ').trim() : '';
      var db = dt && dt.querySelector('b');
      if (db) date = db.textContent.trim() + ' · ' + date.replace(db.textContent.trim(), '').trim();
      var teh = T('תהילים', 'Psalms', 'Psaumes'), tik = T('התיקון הכללי', 'Tikkun HaKlali', 'Tikkoun HaKlali');
      today.innerHTML =
        '<div class="th"><b>' + T('היום', 'Today', 'Aujourd’hui') + '</b><span>' + esc(date) + '</span></div>' +
        '<div class="rings">' +
          '<button type="button" data-go="teh" aria-label="' + esc(teh + ' ' + dn + '/' + tot) + '">' + ring(dn, tot) +
            '<span class="rl"><b>' + teh + '</b><small>' + T('פרקים ', 'Chapters ', 'Chapitres ') + HN(rg[0]) + '–' + HN(rg[1]) + '</small></span></button>' +
          '<i aria-hidden="true"></i>' +
          '<button type="button" data-go="tik" aria-label="' + esc(tik + ' ' + tk + '/10') + '">' + ring(tk, 10) +
            '<span class="rl"><b>' + tik + '</b><small>' + T('עשרה מזמורים', 'Ten Psalms', 'Dix psaumes') + '</small></span></button>' +
        '</div>';
    }
    today.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-go]');
      if (!b) return;
      var row = pb.querySelector('.lrow[data-go="' + b.getAttribute('data-go') + '"]');
      if (row) row.click();
    });

    function wrapRows() {
      if (pb.querySelector(':scope > .grp')) return;
      var rows = [].filter.call(pb.children, function (n) { return n.classList.contains('lrow') && !n.classList.contains('cont'); });
      if (!rows.length) return;
      var g = document.createElement('div');
      g.className = 'grp';
      pb.insertBefore(g, rows[0]);
      rows.forEach(function (n) { g.appendChild(n); });
      drawToday();
    }
    if (window.MutationObserver) new MutationObserver(wrapRows).observe(pb, { childList: true });
    wrapRows(); drawToday();
  });
})();
