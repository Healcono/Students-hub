(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fa = function (n) { return Number(n).toLocaleString('fa-IR', { useGrouping: false }); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  /* splash */
  var splash = $('#splash');
  if (splash) {
    var close = function () { splash.classList.add('off'); setTimeout(function () { splash.remove(); }, 550); };
    splash.addEventListener('click', close);
    setTimeout(close, 2600);
  }

  /* toast */
  var toastTimer;
  function toast(t) {
    var el = $('#toast'); el.textContent = t; el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }

  /* navigation: every page has its own address, so the phone's back button works */
  var first = true;
  function route() {
    var id = location.hash.slice(1) || 'home';
    var view = document.getElementById(id);
    if (!view || !view.classList.contains('view')) { id = 'home'; view = $('#home'); }
    $$('.view').forEach(function (v) { v.hidden = v !== view; });
    $$('.bar a').forEach(function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = id === 'home' ? 'دفاع‌یار | دستیار دفاع از پایان‌نامه' : view.dataset.title + ' | دفاع‌یار';
    window.scrollTo(0, 0);
    if (!first) $('h1', view).focus({ preventScroll: true });
    first = false;
    if (id === 'home' || id === 'calendar') renderDate();
    if (id === 'search') $('#find').focus();
  }
  window.addEventListener('hashchange', route);

  /* Jalali dates; everything is kept at noon UTC so no time zone can move the day */
  var DAY = 864e5;
  var MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  var jf = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' });
  function toJ(d) {
    var o = {};
    jf.formatToParts(d).forEach(function (p) { o[p.type] = parseInt(p.value, 10); });
    return { y: o.year, m: o.month, d: o.day };
  }
  function fromJ(y, m, d) {
    var guess = Date.UTC(y + 621, 2, 21, 12) + ((m - 1) * 31 - Math.max(0, m - 7) + d - 1) * DAY;
    for (var i = -3; i <= 3; i++) {
      var t = new Date(guess + i * DAY), j = toJ(t);
      if (j.y === y && j.m === m && j.d === d) return t;
    }
    return null;
  }
  function monthLen(y, m) { return m < 7 ? 31 : m < 12 ? 30 : fromJ(y, 12, 30) ? 30 : 29; }
  function today() { var n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), 12)); }
  function saved() {
    var s = store.get('defayar_timeline_date');
    if (!/^\d{4}-\d\d-\d\d$/.test(s || '')) return null;
    var d = new Date(s + 'T12:00:00Z');
    return isNaN(d) ? null : d;
  }
  function text(d, year) { var j = toJ(d); return fa(j.d) + ' ' + MONTHS[j.m - 1] + (year ? ' ' + fa(j.y) : ''); }

  var NAMES = { thesis: 'دفاع پایان‌نامه', proposal: 'دفاع پروپوزال', progress: 'گزارش شش‌ماهه', custom: 'رویداد پژوهشی' };
  // Each deadline is defined once, in index.html: data-ms is its saved name, data-days how many days before the defence.
  var STEPS = $$('[data-ms]').map(function (c) { return { id: c.dataset.ms, days: +c.dataset.days, name: c.dataset.name, date: $('.ms-date', c.parentNode) }; });
  var msKey = function (n) { return 'defayar_milestone_check-' + n; };

  function renderDate() {
    var d = saved(), type = store.get('defayar_timeline_type'), now = today();
    if (!NAMES[type]) type = 'thesis';
    $('#ev-type').value = type;
    $('#date-reset').hidden = !d;
    $$('[data-ms]').forEach(function (c) { c.checked = store.get(msKey(c.dataset.ms)) === 'true'; });
    STEPS.forEach(function (s) {
      var el = s.date;
      if (!d) { el.textContent = ''; return; }
      var md = new Date(d - s.days * DAY);
      var late = md < now && store.get(msKey(s.id)) !== 'true';
      el.textContent = '، ' + text(md, true) + (late ? ' (موعد گذشته)' : '');
      el.classList.toggle('late', late);
    });
    if (!d) {
      $('#home-days').innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-calendar-days"/></svg>';
      $('#home-label').textContent = 'روز دفاعتان کی است؟';
      $('#home-next').textContent = 'تاریخ را بگذارید تا روزها و قدم بعدی را ببینید.';
      $('#cal-days').textContent = '--';
      $('#cal-label').textContent = 'تاریخ را مشخص کنید';
      $('#cal-date').textContent = 'فرجه‌ها از روی آن حساب می‌شوند.';
      $('#date-box').open = true;
      fillPicker(toJ(now));
      return;
    }
    var left = Math.round((d - now) / DAY), num, label;
    if (left > 0) { num = fa(left); label = 'روز تا ' + NAMES[type]; }
    else if (left === 0) { num = 'امروز'; label = 'روز درخشش شماست'; }
    else { num = fa(-left); label = 'روز از ' + NAMES[type] + ' گذشته'; }
    $('#home-days').textContent = $('#cal-days').textContent = num;
    $('#home-label').textContent = $('#cal-label').textContent = label;
    $('#cal-date').textContent = text(d, true);
    var next = STEPS.filter(function (s) { return store.get(msKey(s.id)) !== 'true'; })[0];
    $('#home-next').textContent = left < 0 ? 'برای تغییر تاریخ بزنید.'
      : next ? 'قدم بعدی: ' + next.name + '، ' + text(new Date(d - next.days * DAY))
      : 'همهٔ فرجه‌ها انجام شد.';
    fillPicker(toJ(d));
  }
  function options(sel, list, val) {
    sel.innerHTML = list.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('');
    sel.value = val;
  }
  function fillDays(want) {
    var n = monthLen(+$('#jy').value, +$('#jm').value), a = [];
    for (var i = 1; i <= n; i++) a.push([i, fa(i)]);
    options($('#jd'), a, Math.min(want, n));
  }
  function fillPicker(j) {
    var y0 = Math.min(toJ(today()).y, j.y), ys = [];
    for (var y = y0; y <= Math.max(y0 + 5, j.y); y++) ys.push([y, fa(y)]);
    options($('#jy'), ys, j.y);
    options($('#jm'), MONTHS.map(function (m, i) { return [i + 1, m]; }), j.m);
    fillDays(j.d);
  }
  ['#jm', '#jy'].forEach(function (s) { $(s).addEventListener('change', function () { fillDays(+$('#jd').value); }); });
  $('#date-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var d = fromJ(+$('#jy').value, +$('#jm').value, +$('#jd').value);
    if (!d) return;
    store.set('defayar_timeline_date', d.toISOString().slice(0, 10));
    store.set('defayar_timeline_type', $('#ev-type').value);
    renderDate(); $('#date-box').open = false; window.scrollTo(0, 0); toast('تاریخ ثبت شد');
  });
  $('#date-reset').addEventListener('click', function () {
    store.del('defayar_timeline_date'); renderDate(); toast('تاریخ پاک شد');
  });
  $$('[data-ms]').forEach(function (c) {
    c.addEventListener('change', function () { store.set(msKey(c.dataset.ms), c.checked); renderDate(); });
  });

  /* checklists */
  var dayBoxes = $$('#day [data-save-key]');
  function dayDone() {
    var n = dayBoxes.filter(function (c) { return c.checked; }).length;
    $('#day-done').textContent = n === dayBoxes.length ? 'همه چیز آماده است' : fa(n) + ' از ' + fa(dayBoxes.length) + ' کار انجام شده';
    $('#day-bar').value = n;
  }
  $$('[data-save-key]').forEach(function (c) {
    c.checked = store.get(c.dataset.saveKey) === 'true';
    c.addEventListener('change', function () { store.set(c.dataset.saveKey, c.checked); dayDone(); });
  });
  dayDone();
  var prog = $('#prog');
  function showProg() { $('#prog-out').textContent = fa(prog.value) + '٪'; }
  prog.value = parseInt(store.get('progress_val'), 10) || 0;
  showProg();
  prog.addEventListener('input', function () { store.set('progress_val', prog.value); showProg(); });

  /* judge questions, one at a time */
  var qs = $$('[data-q]'), qi = 0;
  function showQ(i) {
    qi = (i + qs.length) % qs.length;
    qs.forEach(function (q, k) {
      q.hidden = k !== qi;
      $('[data-n]', q).textContent = fa(k + 1) + ' از ' + fa(qs.length);
      $('.tip', q).hidden = true; $('[data-tip]', q).hidden = false;
    });
  }
  qs.forEach(function (q) {
    $('[data-tip]', q).addEventListener('click', function () { this.hidden = true; $('.tip', q).hidden = false; });
  });
  $('#q-next').addEventListener('click', function () { showQ(qi + 1); });
  $('#q-prev').addEventListener('click', function () { showQ(qi - 1); });
  showQ(0);

  /* copy */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = document.getElementById(b.dataset.copy).textContent;
      var ok = function () { toast('متن کپی شد'); };
      var old = function () {
        var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select();
        var done = false; try { done = document.execCommand('copy'); } catch (e) {}
        a.remove(); done ? ok() : toast('کپی نشد؛ متن را دستی انتخاب کنید');
      };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, old); else old();
    });
  });

  $('#print-oath').addEventListener('click', function () { window.print(); });

  /* search: ignores Arabic/Persian letter variants, half-spaces and digit forms */
  function norm(s) {
    return s.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[أإآ]/g, 'ا').replace(/[ۀة]/g, 'ه')
      .replace(/[ًٌٍَُِّْٔ]/g, '').replace(/[۰-۹]/g, function (c) { return c.charCodeAt(0) - 1776; })
      .replace(/[\u200c\u200f]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var terms = $$('.gl > div').map(function (el) { return { el: el, n: norm(el.textContent) }; });
  function filterTerms() {
    var q = norm($('#g-find').value), n = 0;
    terms.forEach(function (t) { var on = t.n.replace(/ /g, '').indexOf(q.replace(/ /g, '')) > -1; t.el.hidden = !on; if (on) n++; });
    $('#g-none').hidden = n > 0;
  }
  $('#g-find').addEventListener('input', filterTerms);

  var index = [];
  $$('.view').forEach(function (v) {
    if (['home', 'search'].indexOf(v.id) > -1) return;
    $$('.page > .box, .page > .row, .gl > div, [data-q]', v).forEach(function (el) {
      if (el.id === 'quiz' || el.id === 'date-box' || el.classList.contains('count') || el.classList.contains('done')) return;
      var h = $('dt, h2, summary b, .row > span > b', el) || $('b', el);
      if (el.classList.contains('row')) h = $('b', el);
      index.push({ view: v, el: el, title: h ? h.textContent.trim() : v.dataset.title, n: norm(el.textContent),
        href: el.classList.contains('row') ? el.getAttribute('href') : '#' + v.id });
    });
  });
  $('#find').addEventListener('input', function () {
    var q = norm(this.value), box = $('#found');
    box.textContent = '';
    if (q.length < 2) return;
    var hits = index.filter(function (x) { return x.n.indexOf(q) > -1 || (q.length > 3 && x.n.replace(/ /g, '').indexOf(q.replace(/ /g, '')) > -1); })
      .sort(function (a, b) { return (norm(b.title).indexOf(q) > -1) - (norm(a.title).indexOf(q) > -1); });
    if (!hits.length) { box.innerHTML = '<p class="none">چیزی پیدا نشد. واژهٔ کوتاه‌تری را امتحان کنید.</p>'; return; }
    hits.slice(0, 20).forEach(function (x) {
      var a = document.createElement('a'), s = document.createElement('span'), b = document.createElement('b'), m = document.createElement('small');
      a.className = 'row'; a.href = x.href; b.textContent = x.title; m.textContent = x.view.dataset.title;
      if (x.href.charAt(0) !== '#') { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      s.append(b, m); a.append(s); box.append(a);
      a.addEventListener('click', function () {
        if (x.href !== '#' + x.view.id) return;
        setTimeout(function () {
          if (x.el.matches('[data-q]')) showQ(qs.indexOf(x.el));
          if (x.view.id === 'glossary') { $('#g-find').value = ''; filterTerms(); }
          if (x.el.tagName === 'DETAILS') x.el.open = true;
          x.el.scrollIntoView({ block: 'center' });
        }, 60);
      });
    });
  });

  /* install and offline */
  var prompt;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); prompt = e; $('#install').hidden = false; $('#install-help').hidden = true;
  });
  $('#install').addEventListener('click', function () { if (prompt) { prompt.prompt(); prompt = null; this.hidden = true; } });
  if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) $('#install-box').hidden = true;
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(function () {});

  route();
})();
