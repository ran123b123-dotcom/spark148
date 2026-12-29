/* 148 · היעדים שלי + גשר לווידג'ט (טיוטת 1.1)
   - יעדים אישיים, עד 5. הסימונים מתאפסים כל יום, היעדים נשארים.
   - הכל נשמר בטלפון בלבד (E.store). שום דבר לא נשלח לשרת.
   - בכל שינוי נשלח לווידג'ט: הציטוט של היום, המקור, היעדים והסימונים. */
(function () {
  var E = window.__E;
  if (!E || !document.getElementById('cApp')) return;
  var LANG = window.__LANG || 'he';
  var T = {
    he: { btn: 'היעדים שלי', title: 'היעדים שלי', sub0: 'כתבו יעד אחד קטן להיום', of: ' מתוך ', today: ' היום',
      empty: 'עוד אין יעדים. אפשר להתחיל ביעד אחד קטן.', label: 'יעד חדש', ph: 'למשל: פרק תהילים בערב', add: 'הוספת יעד',
      full: 'אפשר עד 5 יעדים.', w: 'להציג יעדים בווידג\'ט', wsub: 'כפתור בווידג\'ט מחליף בין המשפט ליעדים',
      won: 'פועל. היעדים מופיעים בווידג\'ט.', woff: 'כבוי. הווידג\'ט מציג רק את הניצוץ של היום.',
      note: 'היעדים נשמרים רק בטלפון. הסימונים מתאפסים כל בוקר, והיעדים נשארים.', close: 'סגירה',
      mark: 'לסמן כבוצע: ', unmark: 'לבטל סימון: ', del: 'למחוק: ', x: 'סגור חלון', done: 'כל היעדים של היום הושלמו' },
    en: { btn: 'My goals', title: 'My goals', sub0: 'Write one small goal for today', of: ' of ', today: ' today',
      empty: 'No goals yet. Start with one small one.', label: 'New goal', ph: 'e.g. one psalm in the evening', add: 'Add goal',
      full: 'Up to 5 goals.', w: 'Show goals in the widget', wsub: 'A button in the widget switches between the spark and your goals',
      won: 'On. Your goals appear in the widget.', woff: 'Off. The widget shows only today\'s spark.',
      note: 'Goals stay on this phone only. Check marks reset every morning; the goals stay.', close: 'Close',
      mark: 'Mark as done: ', unmark: 'Unmark: ', del: 'Delete: ', x: 'Close', done: 'All of today\'s goals are done' },
    fr: { btn: 'Mes objectifs', title: 'Mes objectifs', sub0: 'Écris un petit objectif pour aujourd\'hui', of: ' sur ', today: ' aujourd\'hui',
      empty: 'Pas encore d\'objectifs. Commence par un petit.', label: 'Nouvel objectif', ph: 'ex. un psaume le soir', add: 'Ajouter',
      full: '5 objectifs au maximum.', w: 'Afficher les objectifs dans le widget', wsub: 'Un bouton du widget passe de l\'étincelle aux objectifs',
      won: 'Activé. Tes objectifs apparaissent dans le widget.', woff: 'Désactivé. Le widget affiche seulement l\'étincelle du jour.',
      note: 'Les objectifs restent sur ce téléphone. Les coches se remettent à zéro chaque matin.', close: 'Fermer',
      mark: 'Marquer comme fait : ', unmark: 'Décocher : ', del: 'Supprimer : ', x: 'Fermer', done: 'Tous les objectifs du jour sont faits' }
  }[LANG === 'en' || LANG === 'fr' ? LANG : 'he'];
  var MAX = 5;
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function load() {
    var g = E.store.get('goals', { list: [], done: {}, day: '', widget: true });
    if (!g.list) g.list = [];
    if (g.day !== today()) { g.done = {}; g.day = today(); E.store.set('goals', g); }
    if (g.widget === undefined) g.widget = true;
    return g;
  }
  function save(g) { E.store.set('goals', g); render(); pushWidget(); }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ── הגשר לווידג'ט: פלאגין מקומי בשם Spark148Widget (iOS + Android) ── */
  function pushWidget() {
    try {
      var P = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Spark148Widget;
      if (!P || !P.update) return;
      var g = load();
      var q = (document.getElementById('qtext') || {}).textContent || '';
      var a = (document.getElementById('qauthor') || {}).textContent || '';
      P.update({
        day: g.day, quote: q, source: a.replace(/^—\s*רבי נחמן מברסלב\s*·\s*/, ''),
        goals: g.list.slice(0, MAX), done: g.list.map(function (_, i) { return !!g.done[i]; }),
        showGoals: !!g.widget, lang: LANG
      });
    } catch (e) {}
  }
  /* הווידג'ט יכול לסמן יעד בעצמו. כשחוזרים לאפליקציה קוראים ממנו את הסימונים. */
  function pullWidget() {
    try {
      var P = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Spark148Widget;
      if (!P || !P.read) return Promise.resolve();
      return P.read().then(function (r) {
        if (!r || r.day !== today() || !r.done) return;
        var g = load(), ch = false;
        r.done.forEach(function (v, i) { if (i < g.list.length && !!g.done[i] !== !!v) { if (v) g.done[i] = true; else delete g.done[i]; ch = true; } });
        if (ch) { E.store.set('goals', g); render(); }
      }).catch(function () {});
    } catch (e) { return Promise.resolve(); }
  }

  /* ── כפתור בבית, ליד "השמורים" ── */
  var fav = document.getElementById('cFavOpen');
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'streak gchip'; btn.id = 'cGoalsOpen';
  btn.style.cssText = 'margin-top:8px;border:0;cursor:pointer;font-family:inherit;min-height:32px';
  if (fav && fav.parentNode) fav.parentNode.insertBefore(btn, fav);

  /* ── החלון ── */
  var ov = document.createElement('div');
  ov.className = 'overlay'; ov.id = 'goalsSheet'; ov.hidden = true;
  ov.innerHTML =
    '<button class="bg" data-gclose aria-label="' + esc(T.x) + '"></button>' +
    '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="gTitle">' +
      '<div class="grab"></div>' +
      '<div class="head"><div><h2 id="gTitle">' + esc(T.title) + ' ✦</h2><p class="sub" id="gSub"></p></div>' +
      '<button class="x" data-gclose aria-label="' + esc(T.x) + '"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div id="gList" class="glist"></div>' +
      '<form id="gForm" class="gform"><label for="gIn">' + esc(T.label) + '</label><div class="grow">' +
        '<input id="gIn" maxlength="40" autocomplete="off" placeholder="' + esc(T.ph) + '">' +
        '<button type="submit" class="gadd">' + esc(T.add) + '</button></div><p class="gmsg" id="gMsg" role="status"></p></form>' +
      '<div class="gw"><div><b>' + esc(T.w) + '</b><span>' + esc(T.wsub) + '</span></div>' +
        '<button type="button" role="switch" id="gSw" class="gsw" aria-label="' + esc(T.w) + '"><i></i></button></div>' +
      '<p class="gnote" id="gWtxt"></p><p class="gnote">' + esc(T.note) + '</p>' +
      '<button class="close" data-gclose>' + esc(T.close) + '</button>' +
    '</div>';
  document.body.appendChild(ov);

  var css = document.createElement('style');
  css.textContent =
    '#goalsSheet .glist{margin-top:12px;background:#1a1a1a;border-radius:18px;padding:4px 12px}' +
    '#goalsSheet .gi{display:flex;align-items:center;gap:6px;min-height:54px;border-bottom:1px solid #27272a}' +
    '#goalsSheet .gi:last-child{border-bottom:0}' +
    '#goalsSheet .gc,#goalsSheet .gd{width:44px;height:44px;flex:none;display:grid;place-items:center;color:#a1a1aa}' +
    '#goalsSheet .gc span{width:24px;height:24px;border-radius:50%;border:2px solid #a1a1aa;box-sizing:border-box;display:grid;place-items:center;font:900 14px/1 var(--sans,inherit);color:#000}' +
    '#goalsSheet .gi.on .gc span{background:#e8d5b7;border-color:#e8d5b7}' +
    '#goalsSheet .gt{flex:1;font-size:16px;font-weight:700;color:#fff;overflow-wrap:anywhere}' +
    '#goalsSheet .gi.on .gt{color:#a1a1aa;text-decoration:line-through}' +
    '#goalsSheet .gempty{margin:0;padding:16px 4px;color:#a1a1aa;font-size:15px}' +
    '#goalsSheet .gform{margin-top:14px}#goalsSheet .gform label{display:block;font-size:13px;font-weight:700;color:#a1a1aa;margin-bottom:6px}' +
    '#goalsSheet .grow{display:flex;gap:8px}#goalsSheet .grow input{flex:1;min-width:0;height:48px;border:0;border-radius:10px;background:#2a2a2a;color:#fff;padding:0 14px;font-size:16px}' +
    '#goalsSheet .gadd{height:48px;padding:0 18px;border-radius:999px;background:#e8d5b7;color:#000;font-weight:900;font-size:15px;flex:none}' +
    '#goalsSheet .gmsg{min-height:18px;margin:6px 0 0;font-size:13px;color:#a1a1aa}' +
    '#goalsSheet .gw{margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:12px;background:#1a1a1a;border-radius:18px;padding:14px}' +
    '#goalsSheet .gw b{display:block;font-size:15px}#goalsSheet .gw span{display:block;font-size:13px;color:#a1a1aa}' +
    '#goalsSheet .gsw{width:52px;height:32px;flex:none;border-radius:999px;background:#2f2f2f;padding:3px;display:flex;justify-content:flex-end}' +
    '#goalsSheet .gsw i{width:26px;height:26px;border-radius:50%;background:#a1a1aa;display:block}' +
    '#goalsSheet .gsw[aria-checked=true]{background:#e8d5b7;justify-content:flex-start}#goalsSheet .gsw[aria-checked=true] i{background:#000}' +
    '#goalsSheet .gnote{margin:10px 2px 0;font-size:13px;color:#a1a1aa;line-height:1.5}' +
    '#goalsSheet :focus-visible{outline:2px solid #e8d5b7;outline-offset:2px}';
  document.head.appendChild(css);

  function render() {
    var g = load(), n = g.list.length, d = 0, i;
    for (i = 0; i < n; i++) if (g.done[i]) d++;
    btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg><span>' + esc(n ? T.btn + ' · ' + d + '/' + n : T.btn) + '</span>';
    document.getElementById('gSub').textContent = n ? (d === n ? T.done : d + T.of + n + T.today) : T.sub0;
    var box = document.getElementById('gList');
    if (!n) { box.innerHTML = '<p class="gempty">' + esc(T.empty) + '</p>'; }
    else box.innerHTML = g.list.map(function (t, i) {
      var on = !!g.done[i];
      return '<div class="gi' + (on ? ' on' : '') + '"><button type="button" class="gc" data-i="' + i + '" aria-pressed="' + on + '" aria-label="' + esc((on ? T.unmark : T.mark) + t) + '"><span aria-hidden="true">' + (on ? '✓' : '') + '</span></button>' +
        '<span class="gt">' + esc(t) + '</span>' +
        '<button type="button" class="gd" data-d="' + i + '" aria-label="' + esc(T.del + t) + '"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></div>';
    }).join('');
    var sw = document.getElementById('gSw');
    sw.setAttribute('aria-checked', g.widget ? 'true' : 'false');
    document.getElementById('gWtxt').textContent = g.widget ? T.won : T.woff;
  }

  document.getElementById('gList').addEventListener('click', function (e) {
    var c = e.target.closest('[data-i]'), x = e.target.closest('[data-d]'), g = load();
    if (c) { var i = +c.dataset.i; if (g.done[i]) delete g.done[i]; else { g.done[i] = true; try { E.track('goal_done'); } catch (er) {} } save(g); }
    if (x) {
      var k = +x.dataset.d, nd = {};
      g.list.splice(k, 1);
      Object.keys(g.done).forEach(function (j) { j = +j; if (j < k) nd[j] = true; else if (j > k) nd[j - 1] = true; });
      g.done = nd; save(g);
    }
  });
  document.getElementById('gForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = document.getElementById('gIn'), t = (inp.value || '').trim(), g = load(), m = document.getElementById('gMsg');
    m.textContent = '';
    if (!t) return;
    if (g.list.length >= MAX) { m.textContent = T.full; return; }
    g.list.push(t.slice(0, 40)); inp.value = ''; save(g);
    try { E.track('goal_add', { n: g.list.length }); } catch (er) {}
  });
  document.getElementById('gSw').addEventListener('click', function () { var g = load(); g.widget = !g.widget; save(g); });
  function open() { render(); ov.hidden = false; var c = ov.querySelector('.close'); c && c.focus(); try { E.track('goals_open'); } catch (er) {} }
  function close() { ov.hidden = true; btn.focus(); }
  btn.addEventListener('click', open);
  ov.querySelectorAll('[data-gclose]').forEach(function (el) { el.addEventListener('click', close); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ov.hidden) close(); });

  /* עדכון הווידג'ט: בפתיחה, כשהציטוט משתנה, וכשחוזרים לאפליקציה */
  render();
  /* קודם קוראים מה סומן בווידג'ט, ורק אחר כך שולחים אליו, כדי לא למחוק סימון */
  setTimeout(function () { (pullWidget() || Promise.resolve()).then(pushWidget); }, 1500);
  try { var qt = document.getElementById('qtext'); if (qt && window.MutationObserver) new MutationObserver(function () { pushWidget(); }).observe(qt, { childList: true, characterData: true, subtree: true }); } catch (e) {}
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { (pullWidget() || Promise.resolve()).then(function () { render(); pushWidget(); }); } });
  window.__goals148 = { open: open, push: pushWidget };
})();
