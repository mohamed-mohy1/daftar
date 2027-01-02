(function () {
  'use strict';

  var BUILD = '1.5';
  var KEY = 'daftar.v1';
  var $ = function (id) { return document.getElementById(id); };
  function fld(f, n) { return f.querySelector('[name="' + n + '"]'); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v) {
    if (v === '' || v === null || v === undefined) return 0;
    var n = Number(String(v).replace(/[^\d.\-]/g, ''));
    return isNaN(n) ? 0 : n;
  }
  function money(n) { return Math.round(num(n)).toLocaleString('en-US'); }
  function curOf(x) { return (x && x.cur) === 'USD' ? 'USD' : 'EGP'; }
  function curSym(c) { return c === 'USD' ? '$' : 'ج.م'; }
  function moneyCur(n, c) { return money(n) + ' ' + curSym(c); }
  function hrs(mins) {
    var h = num(mins) / 60;
    if (!h) return '0 ساعة';
    return (Math.round(h * 10) / 10) + (h > 2 ? ' ساعات' : ' ساعة');
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var DAYS = ['الأحد', 'الاتنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function dkey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function todayAr() {
    var d = new Date();
    return DAYS[d.getDay()] + '، ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' · نسخة ' + BUILD;
  }

  var EMPTY = { students: [], lessons: [], appointments: [], series: [], worship: { days: {} }, tasks: [], ideas: [], money: [], apps: [], projects: [] };
  var S = load();
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    var o = raw ? JSON.parse(raw) : {};
    var out = {};
    for (var k in EMPTY) out[k] = o[k] === undefined ? JSON.parse(JSON.stringify(EMPTY[k])) : o[k];
    if (!out.worship.days) out.worship.days = {};
    if (!out.appointments) out.appointments = [];
    if (!out.series) out.series = [];
    out.lessons.forEach(function (l) {
      if (l.topic === undefined) l.topic = '';
      l.price = num(l.price); l.paid = num(l.paid);
      l.cur = l.cur === 'USD' ? 'USD' : 'EGP';
      if (l.min === undefined) l.min = 60;
    });
    out.students.forEach(function (s) { s.price = num(s.price); s.cur = s.cur === 'USD' ? 'USD' : 'EGP'; });
    return out;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  function nowMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function monthOf(k) { return String(k || '').slice(0, 7); }
  function durLabel(m) {
    m = num(m);
    if (m === 30) return 'نص ساعة';
    if (m === 45) return '٤٥ دقيقة';
    if (m === 60) return 'ساعة';
    if (m === 90) return 'ساعة ونص';
    return m + ' دقيقة';
  }
  function fmtDate(k) {
    var p = String(k || '').split('-');
    if (p.length !== 3) return String(k || '');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return DAYS[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
  }
  function fmtTime(m) {
    if (m === null || m === undefined || m === '') return '';
    var h = Math.floor(num(m) / 60), mm = num(m) % 60;
    return ('0' + h).slice(-2) + ':' + ('0' + mm).slice(-2);
  }
  function countUnit(n, one, two, few) {
    n = num(n);
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return few;
    return one;
  }
  function hoursUnit(mins) {
    var h = num(mins) / 60;
    if (Math.abs(h - Math.round(h)) > 0.001) return 'ساعة';
    return countUnit(h, 'ساعة', 'ساعتين', 'ساعات');
  }
  function monthTotals() {
    var mk = monthOf(dkey()), n = 0, mins = 0;
    S.lessons.forEach(function (l) {
      if (monthOf(l.date) === mk) { n++; mins += num(l.min); }
    });
    return { n: n, mins: mins, hours: Math.round(mins / 6) / 10 };
  }

  var tt = null;
  function toast(msg) {
    var t = $('toast');
    t.firstChild.textContent = msg;
    t.hidden = false;
    clearTimeout(tt);
    tt = setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* ===== بيانات البداية ===== */
  var SEED = 'alim-4';
  function seed() {
    if (S.seed === SEED) return;
    var sid = null, i;
    for (i = 0; i < S.students.length; i++) { if (S.students[i].name === 'آليم') sid = S.students[i].id; }
    if (!sid) { sid = 'st-alim'; S.students.push({ id: sid, name: 'آليم', academy: '', price: 0 }); }
    var past = [
      ['2026-12-20', 11 * 60],
      ['2026-12-23', 16 * 60 + 15],
      ['2026-12-26', 11 * 60],
      ['2026-12-30', 16 * 60 + 15],
      ['2027-01-02', 11 * 60]
    ];
    past.forEach(function (p) {
      var dup = null;
      S.lessons.forEach(function (l) { if (l.student === sid && l.date === p[0]) dup = l; });
      if (!dup) S.lessons.push({ id: 'ls-' + p[0], student: sid, academy: '', date: p[0], min: 60, at: p[1], topic: '', price: 0, paid: 0 });
    });
    var appts = [['2027-01-06', 16 * 60 + 15], ['2027-01-09', 11 * 60]];
    appts.forEach(function (p) {
      var dup = null;
      S.appointments.forEach(function (a) { if (a.student === sid && a.date === p[0]) dup = a; });
      if (!dup) S.appointments.push({ id: 'ap-' + p[0], student: sid, date: p[0], at: p[1], done: false });
    });
    /* سعر حصة آليم: ٤ دولار (قاله على تليجرام ٢/١) */
    var alim = stuById(sid);
    if (alim) {
      if (!num(alim.price)) { alim.price = 4; alim.cur = 'USD'; }
      if (!alim.cur) alim.cur = 'USD';
    }
    S.lessons.forEach(function (l) {
      if (l.student !== sid) return;
      if (!num(l.price)) { l.price = 4; l.cur = 'USD'; }
      if (!l.cur) l.cur = 'USD';
    });
    /* سلسلتين أسبوعيتين لآليم على نفس مواعيده (سبت ١١:٠٠ و أربع ١٦:١٥) */
    if (!S.series.length) {
      S.series.push({ id: 'sr-sat', student: sid, at: 11 * 60, min: 60, every: 1, days: [6], start: '2027-01-09', until: null, active: true, skipped: [], topic: '', price: 4, cur: 'USD' });
      S.series.push({ id: 'sr-wed', student: sid, at: 16 * 60 + 15, min: 60, every: 1, days: [3], start: '2027-01-06', until: null, active: true, skipped: [], topic: '', price: 4, cur: 'USD' });
    }
    S.appointments.forEach(function (a) {
      if (a.student !== sid || a.seriesId) return;
      S.series.forEach(function (sr) {
        if (a.date === sr.start) a.seriesId = sr.id;
      });
    });
    S.seed = SEED;
    save();
  }

  /* ===== السلاسل المتكررة ===== */
  function hasApptFor(studentId, date) {
    var hit = false;
    S.appointments.forEach(function (a) { if (a.student === studentId && a.date === date) hit = true; });
    if (hit) return true;
    S.lessons.forEach(function (l) { if (l.student === studentId && l.date === date) hit = true; });
    return hit;
  }
  function syncSeries() {
    var horizon = addDays(dkey(), 56), changed = false;
    S.series.forEach(function (sr) {
      if (!sr.active) return;
      var from = sr.start && sr.start > dkey() ? sr.start : dkey();
      var to = sr.until && sr.until < horizon ? sr.until : horizon;
      var k = from;
      while (k <= to) {
        var dow = parseKey(k).getDay();
        var ok = (sr.days || []).indexOf(dow) >= 0;
        if (ok && num(sr.every) === 2) {
          var w0 = parseKey(startOfWeek(sr.start || k)), w1 = parseKey(startOfWeek(k));
          ok = Math.round((w1 - w0) / 604800000) % 2 === 0;
        }
        if (ok && (sr.skipped || []).indexOf(k) < 0 && !hasApptFor(sr.student, k)) {
          S.appointments.push({ id: uid(), student: sr.student, date: k, at: num(sr.at), done: false, seriesId: sr.id });
          changed = true;
        }
        k = addDays(k, 1);
      }
    });
    if (changed) save();
  }
  function seriesLabel(sr) {
    var names = (sr.days || []).map(function (d) { return DAYS[d]; }).join(' و ');
    return (num(sr.every) === 2 ? 'كل أسبوعين' : 'كل أسبوع') + ' · ' + names + ' · ' + fmtTime(sr.at) + ' · ' + durLabel(sr.min);
  }
  function renderSeries() {
    var box = $('ser-list'); if (!box) return;
    var list = S.series || [], meta = $('ser-meta');
    if (meta) meta.textContent = list.length ? list.length + ' سلسلة' : '';
    if (!list.length) {
      box.innerHTML = emptyState('🔁', 'مفيش حصص متكررة', 'من فورم الحصة أو الموعد اختار «كل أسبوع» والسلسلة هتظهر لوحدها في التقويم.');
      return;
    }
    box.innerHTML = '<div class="list">' + list.map(function (sr) {
      var n = 0;
      S.appointments.forEach(function (a) { if (a.seriesId === sr.id && !a.done && a.date >= dkey()) n++; });
      return '<div class="item" style="display:block"><div class="row">' +
        '<div class="grow"><div class="t">' + esc(stuName(sr.student)) + (sr.active ? '' : ' · موقوفة') + '</div>' +
        '<div class="s">' + seriesLabel(sr) + ' · ' + n + ' موعد جاي</div></div>' +
        '<div class="btns">' +
          '<button class="btn sm ghost" data-sertoggle="' + sr.id + '">' + (sr.active ? 'وقّف' : 'شغّل') + '</button>' +
          '<button class="mini" data-delser="' + sr.id + '">×</button>' +
        '</div></div></div>';
    }).join('') + '</div>';
  }
  function toggleSeries(id) {
    S.series.forEach(function (sr) {
      if (sr.id !== id) return;
      sr.active = !sr.active;
      if (!sr.active) {
        S.appointments = S.appointments.filter(function (a) {
          return !(a.seriesId === id && !a.done && a.date >= dkey());
        });
      }
    });
    save(); syncSeries(); renderAll();
    toast('اتظبط التكرار');
  }
  function deleteSeries(id) {
    S.series = S.series.filter(function (sr) { return sr.id !== id; });
    S.appointments = S.appointments.filter(function (a) { return a.seriesId !== id; });
    save(); renderAll();
    toast('اتحذفت السلسلة');
  }

  /* أيام التكرار */
  function renderDayChips() {
    ['appt-days', 'lesson-days'].forEach(function (id) {
      var box = $(id); if (!box) return;
      var order = [6, 0, 1, 2, 3, 4, 5];
      box.innerHTML = order.map(function (i) {
        return '<button type="button" class="chip" data-wd="' + i + '">' + DAYS[i] + '</button>';
      }).join('');
    });
  }
  function pickedDays(wrapId, fallbackDow) {
    var box = $(wrapId), out = [];
    if (box) Array.prototype.forEach.call(box.querySelectorAll('[data-wd]'), function (b) {
      if (b.classList.contains('on')) out.push(Number(b.getAttribute('data-wd')));
    });
    if (!out.length) out.push(fallbackDow);
    return out;
  }
  function setDays(wrapId, days) {
    var box = $(wrapId); if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('[data-wd]'), function (b) {
      b.classList.toggle('on', days.indexOf(Number(b.getAttribute('data-wd'))) >= 0);
    });
  }

  /* ===== العبادة ===== */
  var PRAYERS = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
  function day(k) {
    k = k || dkey();
    if (!S.worship.days[k]) S.worship.days[k] = { quran: 0 };
    return S.worship.days[k];
  }
  function prayersDone(d) {
    var n = 0;
    PRAYERS.forEach(function (p) { if (d[p[0]]) n++; });
    return n;
  }
  function adhkarDone(d) { return (d.morning ? 1 : 0) + (d.evening ? 1 : 0); }

  function renderWorship() {
    var d = day();
    $('wor-meta').textContent = prayersDone(d) + '/5 صلاة · ' + num(d.quran) + ' صفحة';
    $('wor-prayers').innerHTML = PRAYERS.map(function (p) {
      return '<button class="tog' + (d[p[0]] ? ' on' : '') + '" data-prayer="' + p[0] + '">' + p[1] + '</button>';
    }).join('');
    $('wor-adhkar').innerHTML =
      '<button class="tog' + (d.morning ? ' on' : '') + '" data-adhkar="morning">أذكار الصباح</button>' +
      '<button class="tog' + (d.evening ? ' on' : '') + '" data-adhkar="evening">أذكار المساء</button>';
    $('wor-quran').textContent = num(d.quran);

    var cells = [], i, dt, kk, dd, pc, q, filled = 0;
    for (i = 6; i >= 0; i--) {
      dt = new Date(); dt.setDate(dt.getDate() - i);
      kk = dkey(dt); dd = S.worship.days[kk] || {};
      pc = prayersDone(dd); q = num(dd.quran);
      if (pc || q) filled++;
      cells.push('<div class="day' + (kk === dkey() ? ' today' : '') + (pc || q ? ' has' : '') + '">' +
        '<div class="d">' + dt.getDate() + '/' + (dt.getMonth() + 1) + '</div>' +
        '<div class="p">' + pc + '/5</div>' +
        '<div class="q">' + (q ? q + ' ص' : '—') + '</div></div>');
    }
    $('wor-week').innerHTML = cells.join('');
    $('wor-week-meta').textContent = filled ? filled + ' من 7 أيام فيها شيء' : 'لسه فاضي';
  }

  /* ===== الطلاب ===== */
  function academyOfLesson(l) {
    if (l.academy) return l.academy;
    var st = null;
    S.students.forEach(function (s) { if (s.id === l.student) st = s; });
    return (st && st.academy) || 'بدون أكاديمية';
  }
  function renderStudents() {
    fillStudentSelects(); renderTable(); renderAppts(); renderCalendar();
    var perStudent = {}, perAcademy = {}, minsStudent = {}, minsAcademy = {}, totalMins = 0;
    var mk = monthOf(dkey()), monthStudent = {};
    S.students.forEach(function (s) { perStudent[s.id] = 0; minsStudent[s.id] = 0; monthStudent[s.id] = 0; });
    S.lessons.forEach(function (l) {
      if (perStudent[l.student] === undefined) { perStudent[l.student] = 0; minsStudent[l.student] = 0; monthStudent[l.student] = 0; }
      perStudent[l.student]++;
      minsStudent[l.student] += num(l.min);
      totalMins += num(l.min);
      if (monthOf(l.date) === mk) monthStudent[l.student] = (monthStudent[l.student] || 0) + 1;
      var a = academyOfLesson(l);
      perAcademy[a] = (perAcademy[a] || 0) + 1;
      minsAcademy[a] = (minsAcademy[a] || 0) + num(l.min);
    });
    $('stu-meta').textContent = S.students.length
      ? S.students.length + ' طالب · ' + S.lessons.length + ' ' + countUnit(S.lessons.length, 'حصة', 'حصتين', 'حصص') + ' · ' + hrs(totalMins)
      : '';

    /* ملخص الشهر */
    var mt = monthTotals(), mo = $('stu-month');
    if (mo) {
      var allMins = 0;
      S.lessons.forEach(function (l) { allMins += num(l.min); });
      mo.innerHTML =
        '<div class="k">حصص ' + MONTHS[new Date().getMonth()] + ' — الشهر ده</div>' +
        '<div class="row" style="margin-top:4px">' +
          '<div class="big">' + mt.n + '<small>' + countUnit(mt.n, 'حصة', 'حصتين', 'حصص') + '</small></div>' +
          '<div class="big" style="font-size:24px">' + mt.hours + '<small>' + hoursUnit(mt.mins) + '</small></div>' +
        '</div>' +
        '<div class="divider"></div>' +
        '<div class="row"><span class="k">الإجمالي كله</span>' +
        '<span class="k">' + S.lessons.length + ' ' + countUnit(S.lessons.length, 'حصة', 'حصتين', 'حصص') + ' · ' + hrs(allMins) + '</span></div>';
    }

    var acads = Object.keys(perAcademy);
    $('academies').innerHTML = acads.length ? acads.map(function (a) {
      return '<span class="chip">' + esc(a) + ' · <b>' + perAcademy[a] + '</b> حصة · ' + hrs(minsAcademy[a]) + '</span>';
    }).join('') : '';

    if (!S.students.length) {
      $('stu-list').innerHTML = emptyState('🎓', 'لسه مفيش طلاب', 'اكتب اسم أول طالب وأكاديميته فوق، وبعدها سجّل كل حصة بضغطة.');
      return;
    }
    $('stu-list').innerHTML = '<div class="list">' + S.students.map(function (s) {
      var n = perStudent[s.id] || 0, m = minsStudent[s.id] || 0, mn = monthStudent[s.id] || 0;
      return '<div class="item" style="display:block">' +
        '<div class="row"><div class="grow"><div class="t">' + esc(s.name) + '</div>' +
        '<div class="s">' + esc(s.academy || 'بدون أكاديمية') + ' · ' + n + ' ' + countUnit(n, 'حصة', 'حصتين', 'حصص') + ' · ' + hrs(m) +
        (num(s.price) ? ' · الحصة ' + moneyCur(num(s.price), curOf(s)) : '') +
        (mn ? ' · الشهر ده ' + mn : '') + '</div></div>' +
        '<div class="n">' + n + '<small>حصة</small></div></div>' +
        '<div class="row" style="justify-content:flex-start;gap:8px;margin-top:10px;flex-wrap:wrap">' +
          '<button class="btn sm" data-lesson="' + s.id + '" data-min="60">سجّل حصة (ساعة)</button>' +
          '<button class="btn sm ghost" data-lesson="' + s.id + '" data-min="30">+ نص ساعة</button>' +
          (n ? '<button class="btn sm ghost" data-unlesson="' + s.id + '">تراجع</button>' : '') +
          '<button class="btn sm ghost" data-delstudent="' + s.id + '">حذف</button>' +
        '</div>' +
      '</div>';
    }).join('') + '</div>';
  }

  /* ===== جدول الحصص والمواعيد ===== */
  function stuById(id) { var r = null; S.students.forEach(function (s) { if (s.id === id) r = s; }); return r; }
  function lessonKey(l) { return String(l.date || '') + '-' + ('000' + num(l.at)).slice(-3) + '-' + String(l.id || ''); }
  function sortedLessons() { return S.lessons.slice().sort(function (a, b) { return lessonKey(a) < lessonKey(b) ? 1 : -1; }); }
  function remainOf(l) { return Math.max(0, num(l.price) - num(l.paid)); }
  function apptKey(a) { return String(a.date || '') + '-' + ('000' + num(a.at)).slice(-3); }
  function nowKey() { return dkey() + '-' + ('000' + nowMin()).slice(-3); }
  var EDIT_LESSON = null;

  function renderTable() {
    var rows = sortedLessons(), wrap = $('tbl-wrap'), tot = $('tbl-totals');
    if (!wrap) return;
    if (!rows.length) {
      wrap.innerHTML = '<div class="tbl-empty">' + emptyState('📋', 'لسه مفيش حصص في الجدول', 'أضف حصة من الفورم اللي فوق، أو دوس «حصلت» على موعد.') + '</div>';
    } else {
      wrap.innerHTML = '<table class="tbl"><thead><tr>' +
        '<th>التاريخ</th><th>الطالب</th><th>الموضوع</th><th>المدة</th><th>السعر</th><th>المدفوع</th><th>المتبقي</th><th></th>' +
        '</tr></thead><tbody>' + rows.map(function (l) {
          var st = stuById(l.student), rem = remainOf(l), price = num(l.price), paid = num(l.paid), cur = curOf(l);
          return '<tr>' +
            '<td><div class="d1">' + fmtDate(l.date) + '</div>' +
              '<div class="d2">' + (l.at === undefined || l.at === null ? '' : fmtTime(l.at)) + '</div></td>' +
            '<td>' + esc(st ? st.name : 'طالب') + '</td>' +
            '<td class="topic">' + (l.topic ? esc(l.topic) : '<span class="mut">—</span>') + '</td>' +
            '<td>' + durLabel(l.min) + '</td>' +
            '<td>' + (price ? moneyCur(price, cur) : '<span class="mut">—</span>') + '</td>' +
            '<td class="' + (paid ? 'pos' : '') + '">' + (paid ? moneyCur(paid, cur) : '<span class="mut">—</span>') + '</td>' +
            '<td class="' + (price ? (rem ? 'neg' : 'pos') : '') + '">' + (price ? (rem ? moneyCur(rem, cur) : 'خلص') : '<span class="mut">—</span>') + '</td>' +
            '<td><div class="btns">' +
              '<button class="mini" data-editlesson="' + l.id + '">✎</button>' +
              '<button class="mini" data-dellesson="' + l.id + '">×</button>' +
            '</div></td>' +
          '</tr>';
        }).join('') + '</tbody></table>';
    }
    var n = rows.length, mins = 0, byCur = {};
    rows.forEach(function (l) {
      mins += num(l.min);
      var c = curOf(l);
      if (!byCur[c]) byCur[c] = { price: 0, paid: 0 };
      byCur[c].price += num(l.price);
      byCur[c].paid += num(l.paid);
    });
    var cards = '<div class="t"><b>' + n + '</b><span>' + countUnit(n, 'حصة', 'حصتين', 'حصص') + '</span></div>' +
      '<div class="t"><b>' + (Math.round(mins / 6) / 10) + '</b><span>' + hoursUnit(mins) + '</span></div>';
    var paidTxt = [];
    ['USD', 'EGP'].forEach(function (c) {
      var b = byCur[c];
      if (!b || (!b.price && !b.paid)) return;
      var rem2 = Math.max(0, b.price - b.paid);
      cards += '<div class="t' + (rem2 ? ' warn' : '') + '"><b>' + money(rem2) + ' ' + curSym(c) + '</b><span>متبقي</span></div>';
      if (b.paid) paidTxt.push(moneyCur(b.paid, c));
    });
    tot.innerHTML = cards;
    var tm = $('tbl-meta'); if (tm) tm.textContent = n ? (paidTxt.length ? 'المدفوع ' + paidTxt.join(' · ') : '') : '';
  }

  function renderAppts() {
    var up = [], past = [];
    S.appointments.forEach(function (a) {
      if (a.done) return;
      if (apptKey(a) >= nowKey()) up.push(a); else past.push(a);
    });
    up.sort(function (a, b) { return apptKey(a) < apptKey(b) ? -1 : 1; });
    past.sort(function (a, b) { return apptKey(a) < apptKey(b) ? 1 : -1; });
    var upBox = $('appt-up'), pastBox = $('appt-past');
    if (!upBox || !pastBox) return;
    upBox.innerHTML = up.length ? '<div class="list">' + up.slice(0, 8).map(function (a) {
      var st = stuById(a.student);
      return '<div class="item appt"><div class="grow"><div class="when">' + fmtDate(a.date) + ' · ' + fmtTime(a.at) +
        (a.changed ? '<span class="tag">معدّل</span>' : '') + '</div>' +
        '<div class="who">' + esc(st ? st.name : 'طالب') + '</div></div>' +
        '<button class="btn sm" data-apptdone="' + a.id + '">حصلت ✓</button>' +
        '<button class="mini" data-editappt="' + a.id + '">✎</button>' +
        '<button class="mini" data-delappt="' + a.id + '">×</button></div>';
    }).join('') + '</div>' : emptyState('🗓️', 'مفيش مواعيد جاية', 'ضيف موعد من الفورم فوق، وهتلاقيه هنا.');
    pastBox.innerHTML = past.length ? '<div class="list">' + past.map(function (a) {
      var st = stuById(a.student);
      return '<div class="item appt"><div class="grow"><div class="when late">' + fmtDate(a.date) + ' · ' + fmtTime(a.at) + '</div>' +
        '<div class="who">' + esc(st ? st.name : 'طالب') + ' · فاتت</div></div>' +
        '<button class="btn sm ghost" data-apptdone="' + a.id + '">سجّلها</button>' +
        '<button class="mini" data-delappt="' + a.id + '">×</button></div>';
    }).join('') + '</div>' : emptyState('✓', 'مفيش مواعيد فاتت', 'أي موعد يعدّي من غير ما تسجّله هتلاقيه هنا.');
    var um = $('appt-up-meta'); if (um) um.textContent = up.length ? up.length + ' موعد' : '';
    var pm = $('appt-past-meta'); if (pm) pm.textContent = past.length ? past.length + ' موعد' : '';
  }

  /* ===== التقويم ===== */
  var CAL = { view: 'month', anchor: dkey() };
  var DOW = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];
  function parseKey(k) { var p = String(k || '').split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
  function addDays(k, n) { var d = parseKey(k); d.setDate(d.getDate() + n); return dkey(d); }
  function startOfWeek(k) { var d = parseKey(k); d.setDate(d.getDate() - ((d.getDay() + 1) % 7)); return dkey(d); }
  function stuName(id) { var s = stuById(id); return s ? s.name : 'طالب'; }
  function calItems(k) {
    var out = [];
    S.lessons.forEach(function (l) { if (l.date === k) out.push({ kind: 'lesson', at: num(l.at), l: l }); });
    S.appointments.forEach(function (a) { if (!a.done && a.date === k) out.push({ kind: 'appt', at: num(a.at), a: a }); });
    out.sort(function (x, y) { return num(x.at) - num(y.at); });
    return out;
  }
  function calCounts(k) {
    var it = calItems(k), n = 0, ap = 0, mins = 0;
    it.forEach(function (x) { if (x.kind === 'lesson') { n++; mins += num(x.l.min); } else ap++; });
    return { n: n, appt: ap, mins: mins };
  }
  function calPeriod() {
    var out = [], i, k;
    if (CAL.view === 'day') return [CAL.anchor];
    if (CAL.view === 'week') { var s0 = startOfWeek(CAL.anchor); for (i = 0; i < 7; i++) out.push(addDays(s0, i)); return out; }
    var a = parseKey(CAL.anchor);
    var first = dkey(new Date(a.getFullYear(), a.getMonth(), 1));
    var lastD = new Date(a.getFullYear(), a.getMonth() + 1, 0);
    var e1 = addDays(startOfWeek(dkey(lastD)), 6);
    k = startOfWeek(first);
    while (k <= e1) { out.push(k); k = addDays(k, 1); }
    return out;
  }
  function syncCalSeg() {
    var box = $('cal-views'); if (!box) return;
    Array.prototype.forEach.call(box.children, function (b) { b.classList.toggle('on', b.getAttribute('data-calview') === CAL.view); });
  }
  function renderCalendar() {
    var body = $('cal-body'), title = $('cal-title'), meta = $('cal-meta');
    if (!body) return;
    var a = parseKey(CAL.anchor);
    if (CAL.view === 'month') title.textContent = MONTHS[a.getMonth()] + ' ' + a.getFullYear();
    else if (CAL.view === 'week') title.textContent = fmtDate(startOfWeek(CAL.anchor)) + ' – ' + fmtDate(addDays(startOfWeek(CAL.anchor), 6));
    else title.textContent = DAYS[a.getDay()] + ' ' + a.getDate() + '/' + (a.getMonth() + 1) + '/' + a.getFullYear();

    var html = '';
    if (CAL.view === 'month') {
      html = '<div class="cal-grid">' + DOW.map(function (d) { return '<div class="cal-dow">' + d + '</div>'; }).join('');
      calPeriod().forEach(function (k) {
        var c = calCounts(k), dots = '', i;
        for (i = 0; i < Math.min(3, c.n); i++) dots += '<i class="dot lesson"></i>';
        if (c.appt) dots += '<i class="dot appt"></i>';
        html += '<button class="cal-cell' + (monthOf(k) !== monthOf(CAL.anchor) ? ' out' : '') + (k === dkey() ? ' today' : '') + (k === CAL.anchor ? ' sel' : '') + '" data-calday="' + k + '">' +
          '<span class="dnum">' + Number(k.slice(8)) + '</span><span class="dots">' + dots + '</span></button>';
      });
      html += '</div>';
    } else if (CAL.view === 'week') {
      html = '<div class="cal-week">' + calPeriod().map(function (k) {
        var it = calItems(k);
        var pills = it.map(function (x) {
          var sid2 = x.kind === 'appt' ? x.a.student : x.l.student;
          return '<span class="pill' + (x.kind === 'appt' ? ' appt' : '') + '">' + fmtTime(x.at) + ' ' + esc(stuName(sid2)) + '</span>';
        }).join('');
        return '<button class="cal-row' + (k === dkey() ? ' today' : '') + '" data-calday="' + k + '">' +
          '<span class="dname">' + DAYS[parseKey(k).getDay()] + '<small>' + Number(k.slice(8)) + '/' + Number(k.slice(5, 7)) + '</small></span>' +
          '<span class="pills">' + (pills || '<span class="mut" style="font-size:11px;color:#5f6c7d">—</span>') + '</span></button>';
      }).join('') + '</div>';
    } else {
      var it2 = calItems(CAL.anchor);
      html = it2.length ? '<div class="list">' + it2.map(function (x) {
        if (x.kind === 'appt') {
          return '<div class="item appt"><div class="grow"><div class="when">' + fmtTime(x.at) + ' · موعد' +
            (x.a.changed ? '<span class="tag">معدّل</span>' : '') + '</div>' +
            '<div class="who">' + esc(stuName(x.a.student)) + '</div></div>' +
            '<button class="btn sm" data-apptdone="' + x.a.id + '">حصلت ✓</button>' +
            '<button class="mini" data-editappt="' + x.a.id + '">✎</button>' +
            '<button class="mini" data-delappt="' + x.a.id + '">×</button></div>';
        }
        var l = x.l, cur = curOf(l), rem = remainOf(l);
        return '<div class="item"><div class="grow"><div class="t">' + esc(stuName(l.student)) + ' · ' + durLabel(l.min) + '</div>' +
          '<div class="s">' + fmtTime(l.at) + (l.topic ? ' · ' + esc(l.topic) : '') +
          (num(l.price) ? ' · ' + moneyCur(num(l.price), cur) + (rem ? ' · متبقي ' + moneyCur(rem, cur) : ' · خلص') : '') + '</div></div>' +
          '<button class="mini" data-editlesson="' + l.id + '">✎</button>' +
          '<button class="mini" data-dellesson="' + l.id + '">×</button></div>';
      }).join('') + '</div>' : emptyState('🗓️', 'مفيش حاجة في اليوم ده', 'مفيش حصص مسجلة ولا مواعيد على اليوم ده.');
    }
    body.innerHTML = html;

    var days = calPeriod();
    if (CAL.view === 'month') days = days.filter(function (k) { return monthOf(k) === monthOf(CAL.anchor); });
    var n = 0, ap = 0, mins = 0;
    days.forEach(function (k) { var c = calCounts(k); n += c.n; ap += c.appt; mins += c.mins; });
    renderSeries();
    if (meta) {
      var label = CAL.view === 'day' ? 'اليوم' : CAL.view === 'week' ? 'الأسبوع' : 'الشهر';
      meta.textContent = label + ': ' + n + ' ' + countUnit(n, 'حصة', 'حصتين', 'حصص') +
        (mins ? ' · ' + (Math.round(mins / 6) / 10) + ' ' + hoursUnit(mins) : '') +
        (ap ? ' · ' + ap + ' موعد' : '');
    }
  }

  function fillStudentSelects() {
    ['lesson-student', 'appt-student'].forEach(function (id) {
      var sel = $(id); if (!sel) return;
      var keep = sel.value;
      sel.innerHTML = S.students.length
        ? S.students.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + '</option>'; }).join('')
        : '<option value="">أضف طالب الأول</option>';
      if (keep && S.students.some(function (s) { return s.id === keep; })) sel.value = keep;
      if (!sel.value && S.students.length) sel.value = S.students[0].id;
    });
  }

  function addLesson(o) {
    var st = stuById(o.student);
    var price = num(o.price) || (st ? num(st.price) : 0);
    var cur = o.cur || (st ? curOf(st) : 'EGP');
    if (st && !num(st.price) && price) { st.price = price; st.cur = cur; }
    var l = { id: uid(), student: o.student, academy: (st && st.academy) || '', date: o.date, at: num(o.at), min: num(o.min) || 60, topic: o.topic || '', price: price, paid: num(o.paid), cur: cur };
    S.lessons.push(l);
    save();
    return l;
  }

  function apptToLesson(a) {
    var dup = null;
    S.lessons.forEach(function (l) { if (l.student === a.student && l.date === a.date && num(l.at) === num(a.at)) dup = l; });
    if (!dup) {
      var st = stuById(a.student);
      addLesson({ student: a.student, date: a.date, at: num(a.at), min: 60, topic: '', price: st ? num(st.price) : 0, paid: 0, cur: st ? curOf(st) : 'EGP' });
    }
    a.done = true;
    save();
    renderAll();
    var st2 = stuById(a.student);
    toast('اتسجلت حصة' + (st2 ? ' لـ ' + st2.name : '') + ' · ' + fmtDate(a.date));
  }

  function startEdit(id) {
    var l = null;
    S.lessons.forEach(function (x) { if (x.id === id) l = x; });
    if (!l) return;
    EDIT_LESSON = id;
    var f = $('lesson-form');
    fld(f,'lid').value = id;
    fld(f,'date').value = l.date || dkey();
    fld(f,'time').value = (l.at === undefined || l.at === null) ? '' : fmtTime(l.at);
    fillStudentSelects();
    fld(f,'student').value = l.student;
    var mm = String(num(l.min) || 60);
    fld(f,'min').value = mm;
    if (fld(f,'min').value !== mm) fld(f,'min').value = '60';
    fld(f,'topic').value = l.topic || '';
    fld(f,'price').value = num(l.price) || '';
    fld(f,'cur').value = curOf(l);
    fld(f,'paid').value = num(l.paid) || '';
    $('lesson-submit').textContent = 'احفظ التعديل';
    $('lesson-cancel').hidden = false;
    if (f.scrollIntoView) f.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function stopEdit() {
    EDIT_LESSON = null;
    var f = $('lesson-form');
    f.reset();
    fld(f,'lid').value = '';
    fld(f,'date').value = dkey();
    fld(f,'time').value = fmtTime(nowMin());
    fld(f,'repeat').value = '0';
    $('lesson-days-wrap').hidden = true;
    setDays('lesson-days', []);
    fillStudentSelects();
    $('lesson-submit').textContent = 'أضف الحصة';
    $('lesson-cancel').hidden = true;
  }

  function emptyState(ic, title, text) {
    return '<div class="empty"><div class="ic">' + ic + '</div><b>' + title + '</b><span>' + text + '</span></div>';
  }

  /* ===== الشغل ===== */
  function moneyTotals() {
    var bal = 0, thisIn = 0, thisOut = 0, m = dkey().slice(0, 7);
    S.money.forEach(function (r) {
      var a = num(r.amount);
      if (r.type === 'in') { bal += a; if (String(r.date).slice(0, 7) === m) thisIn += a; }
      else { bal -= a; if (String(r.date).slice(0, 7) === m) thisOut += a; }
    });
    return { bal: bal, in: thisIn, out: thisOut };
  }
  function renderWork() {
    var t = moneyTotals();
    $('money-meta').textContent = S.money.length ? S.money.length + ' حركة' : '';
    $('money-card').innerHTML =
      '<div class="k">الرصيد دلوقتي</div>' +
      '<div class="big" style="margin-top:2px">' + money(t.bal) + '<small>ج.م</small></div>' +
      '<div class="divider"></div>' +
      '<div class="grid2">' +
        '<div><div class="k">دخل الشهر</div><div style="font-size:19px;font-weight:800;color:var(--ok)">' + money(t.in) + '</div></div>' +
        '<div><div class="k">مصروف الشهر</div><div style="font-size:19px;font-weight:800;color:var(--danger)">' + money(t.out) + '</div></div>' +
      '</div>';

    if (!S.projects.length) {
      $('projects').innerHTML = emptyState('📚', 'مفيش مشاريع بعد', 'سلسلة الحروف، سلسلة الأنبياء، أي شغل بتعمله — سجّله وحدّد هدفه.');
    } else {
      $('projects').innerHTML = '<div class="list">' + S.projects.map(function (p) {
        var goal = num(p.goal), done = num(p.done);
        var pct = goal ? Math.min(100, Math.round(done / goal * 100)) : 0;
        return '<div class="item" style="display:block">' +
          '<div class="row"><div class="grow"><div class="t">' + esc(p.name) + '</div>' +
          '<div class="s">' + (goal ? done + ' من ' + goal : done + ' منشور') + '</div></div>' +
          '<div class="row" style="gap:6px">' +
            '<button class="btn icon" data-proj="' + p.id + '" data-step="-1">−</button>' +
            '<button class="btn icon" data-proj="' + p.id + '" data-step="1">+</button>' +
          '</div></div>' +
          (goal ? '<div class="bar"><i style="width:' + pct + '%"></i></div>' : '') +
        '</div>';
      }).join('') + '</div>';
    }

    $('apps-meta').textContent = S.apps.length ? S.apps.length + ' تقديم' : '';
    if (!S.apps.length) {
      $('apps-list').innerHTML = emptyState('📨', 'مفيش تقديمات مسجّلة', 'كل أكاديمية أو شركة قدّمت فيها، سجّلها هنا عشان تعرف وصلت لفين.');
    } else {
      $('apps-list').innerHTML = '<div class="list">' + S.apps.map(function (a) {
        var color = a.status === 'مقبول' ? 'var(--ok)' : a.status === 'مرفوض' ? 'var(--danger)' : a.status === 'مقابلة' ? 'var(--warn)' : 'var(--muted)';
        return '<div class="item">' +
          '<div class="grow"><div class="t">' + esc(a.org) + '</div>' +
          '<div class="s">' + esc(a.role || '—') + ' · ' + esc(a.date || '') + '</div></div>' +
          '<button class="chip" style="color:' + color + '" data-appstatus="' + a.id + '">' + esc(a.status) + '</button>' +
          '<button class="btn icon" data-delapp="' + a.id + '">×</button>' +
        '</div>';
      }).join('') + '</div>';
    }
  }

  /* ===== المهام ===== */
  function renderTasks() {
    var open = S.tasks.filter(function (t) { return !t.done; });
    $('tasks-meta').textContent = open.length ? open.length + ' مفتوحة من ' + S.tasks.length : (S.tasks.length ? 'خلصت كلها' : '');
    if (!S.tasks.length) {
      $('tasks-list').innerHTML = emptyState('✓', 'مفيش مهام', 'أي حاجة وراك، اكتبها هنا بدل ما تفضل في دماغك.');
    } else {
      var sorted = S.tasks.slice().sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0); });
      $('tasks-list').innerHTML = '<div class="list">' + sorted.map(function (t) {
        return '<div class="item">' +
          '<button class="btn icon" data-task="' + t.id + '">' + (t.done ? '✓' : '') + '</button>' +
          '<div class="grow"><div class="t" style="' + (t.done ? 'text-decoration:line-through;color:var(--muted)' : '') + '">' + esc(t.text) + '</div>' +
          '<div class="s">' + esc(t.date || '') + '</div></div>' +
          '<button class="btn icon" data-deltask="' + t.id + '">×</button>' +
        '</div>';
      }).join('') + '</div>';
    }

    $('ideas-meta').textContent = S.ideas.length ? S.ideas.length + ' فكرة' : '';
    if (!S.ideas.length) {
      $('ideas-list').innerHTML = emptyState('💡', 'مفيش أفكار محفوظة', 'الفكرة اللي بتعدّي عليك دلوقتي، اكتبها هنا قبل ما تضيع.');
    } else {
      $('ideas-list').innerHTML = '<div class="list">' + S.ideas.map(function (i) {
        return '<div class="item"><div class="grow"><div class="t">' + esc(i.text) + '</div>' +
          '<div class="s">' + esc(i.date || '') + '</div></div>' +
          '<button class="btn icon" data-delidea="' + i.id + '">×</button></div>';
      }).join('') + '</div>';
    }
  }

  /* ===== الرئيسية ===== */
  function renderHome() {
    var d = day();
    $('home-prayers').innerHTML = prayersDone(d) + '<small>/5 صلوات</small>';
    $('home-quran').innerHTML = num(d.quran) + '<small>صفحة</small>';
    $('home-adhkar').textContent = 'الأذكار ' + adhkarDone(d) + '/2';

    var todayList = S.lessons.filter(function (l) { return l.date === dkey(); });
    var todayMins = 0;
    todayList.forEach(function (l) { todayMins += num(l.min); });
    $('home-lessons').innerHTML = todayList.length + (todayList.length ? '<small>' + hrs(todayMins) + '</small>' : '');
    var mt2 = monthTotals(), hm = $('home-month');
    if (hm) hm.textContent = 'الشهر ده: ' + mt2.n + ' ' + countUnit(mt2.n, 'حصة', 'حصتين', 'حصص') + ' · ' + mt2.hours + ' ' + hoursUnit(mt2.mins);
    var nxt = null;
    S.appointments.forEach(function (a) {
      if (a.done || apptKey(a) < nowKey()) return;
      if (!nxt || apptKey(a) < apptKey(nxt)) nxt = a;
    });
    var hn = $('home-next');
    if (hn) {
      var nst = nxt ? stuById(nxt.student) : null;
      hn.textContent = nxt ? 'الجاي: ' + fmtDate(nxt.date) + ' · ' + fmtTime(nxt.at) + (nst ? ' · ' + nst.name : '') : '';
    }
    $('home-tasks').textContent = S.tasks.filter(function (t) { return !t.done; }).length;

    var t = moneyTotals();
    $('home-money-meta').textContent = S.money.length ? 'منفصلة عن فلوس حراء' : '';
    $('home-money').innerHTML =
      '<div class="row"><div><div class="k">الرصيد</div>' +
      '<div class="big" style="font-size:26px">' + money(t.bal) + '<small>ج.م</small></div></div>' +
      '<div style="text-align:end"><div class="k">دخل الشهر</div>' +
      '<div style="font-size:19px;font-weight:800;color:var(--ok)">' + money(t.in) + '</div></div></div>';

    var open = S.tasks.filter(function (x) { return !x.done; }).slice(0, 3);
    $('home-toplists').innerHTML = open.length
      ? '<div class="list">' + open.map(function (x) {
          return '<div class="item"><div class="grow"><div class="t">' + esc(x.text) + '</div></div>' +
            '<button class="btn icon" data-task="' + x.id + '">✓</button></div>';
        }).join('') + '</div>'
      : emptyState('✓', 'مفيش مهام مفتوحة', 'ابدأ بإضافة مهمة من تاب المهام.');
  }

  /* ===== التنقل ===== */
  var VIEWS = ['home', 'students', 'calendar', 'worship', 'work', 'tasks'];
  var CURRENT = 'home';
  function show(v) {
    if (VIEWS.indexOf(v) < 0) v = 'home';
    CURRENT = v;
    VIEWS.forEach(function (x) { $('view-' + x).hidden = x !== v; });
    Array.prototype.forEach.call($('tabs').children, function (b) {
      b.classList.toggle('on', b.getAttribute('data-view') === v);
    });
    window.scrollTo(0, 0);
  }
  function renderAll() {
    renderHome(); renderStudents(); renderWorship(); renderWork(); renderTasks();
  }

  /* ===== أحداث ===== */
  $('tabs').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-view]');
    if (b) show(b.getAttribute('data-view'));
  });

  document.addEventListener('click', function (e) {
    var go = e.target.closest && e.target.closest('[data-go]');
    if (go) { show(go.getAttribute('data-go')); return; }

    var pr = e.target.closest && e.target.closest('[data-prayer]');
    if (pr) {
      var d = day(), f = pr.getAttribute('data-prayer');
      d[f] = !d[f]; save(); renderWorship(); renderHome(); return;
    }
    var ad = e.target.closest && e.target.closest('[data-adhkar]');
    if (ad) {
      var d2 = day(), f2 = ad.getAttribute('data-adhkar');
      d2[f2] = !d2[f2]; save(); renderWorship(); renderHome(); return;
    }
    var q = e.target.closest && e.target.closest('[data-quran]');
    if (q) {
      var d3 = day();
      d3.quran = Math.max(0, num(d3.quran) + Number(q.getAttribute('data-quran')));
      save(); renderWorship(); renderHome(); return;
    }
    var les = e.target.closest && e.target.closest('[data-lesson]');
    if (les) {
      var sid = les.getAttribute('data-lesson'), mins = num(les.getAttribute('data-min')) || 60;
      addLesson({ student: sid, date: dkey(), at: nowMin(), min: mins, topic: '', price: 0, paid: 0 });
      renderAll();
      var qs = stuById(sid);
      toast('اتسجلت حصة ' + durLabel(mins) + (qs ? ' لـ ' + qs.name : ''));
      return;
    }
    var el = e.target.closest && e.target.closest('[data-editlesson]');
    if (el) { show('students'); startEdit(el.getAttribute('data-editlesson')); return; }
    var adn = e.target.closest && e.target.closest('[data-apptdone]');
    if (adn) {
      var apid = adn.getAttribute('data-apptdone'), ap = null;
      S.appointments.forEach(function (a) { if (a.id === apid) ap = a; });
      if (ap) apptToLesson(ap);
      return;
    }
    var cv = e.target.closest && e.target.closest('[data-calview]');
    if (cv) { CAL.view = cv.getAttribute('data-calview'); syncCalSeg(); renderCalendar(); return; }
    var cnav = e.target.closest && e.target.closest('[data-calnav]');
    if (cnav) {
      var step = Number(cnav.getAttribute('data-calnav'));
      if (CAL.view === 'day') CAL.anchor = addDays(CAL.anchor, step);
      else if (CAL.view === 'week') CAL.anchor = addDays(CAL.anchor, 7 * step);
      else { var ca = parseKey(CAL.anchor); CAL.anchor = dkey(new Date(ca.getFullYear(), ca.getMonth() + step, 1)); }
      renderCalendar(); return;
    }
    var ct = e.target.closest && e.target.closest('[data-caltoday]');
    if (ct) { CAL.anchor = dkey(); renderCalendar(); return; }
    var cday = e.target.closest && e.target.closest('[data-calday]');
    if (cday) { CAL.anchor = cday.getAttribute('data-calday'); CAL.view = 'day'; syncCalSeg(); renderCalendar(); return; }
    var dap = e.target.closest && e.target.closest('[data-delappt]');
    if (dap) {
      var dpid = dap.getAttribute('data-delappt'), dapRef = null;
      S.appointments.forEach(function (a) { if (a.id === dpid) dapRef = a; });
      if (dapRef && dapRef.seriesId) {
        S.series.forEach(function (sr) {
          if (sr.id !== dapRef.seriesId) return;
          sr.skipped = sr.skipped || [];
          if (sr.skipped.indexOf(dapRef.date) < 0) sr.skipped.push(dapRef.date);
        });
      }
      S.appointments = S.appointments.filter(function (a) { return a.id !== dpid; });
      save(); renderAll(); toast('اتشال الموعد');
      return;
    }
    var eap = e.target.closest && e.target.closest('[data-editappt]');
    if (eap) { startEditAppt(eap.getAttribute('data-editappt')); return; }
    var wd = e.target.closest && e.target.closest('[data-wd]');
    if (wd) { wd.classList.toggle('on'); return; }
    var sert = e.target.closest && e.target.closest('[data-sertoggle]');
    if (sert) { toggleSeries(sert.getAttribute('data-sertoggle')); return; }
    var delser = e.target.closest && e.target.closest('[data-delser]');
    if (delser) { deleteSeries(delser.getAttribute('data-delser')); return; }
    var un = e.target.closest && e.target.closest('[data-unlesson]');
    if (un) {
      var sid2 = un.getAttribute('data-unlesson'), last = -1, i;
      for (i = S.lessons.length - 1; i >= 0; i--) { if (S.lessons[i].student === sid2) { last = i; break; } }
      if (last >= 0) { S.lessons.splice(last, 1); save(); renderStudents(); renderHome(); toast('اتشالت آخر حصة'); }
      return;
    }
    var dls = e.target.closest && e.target.closest('[data-dellesson]');
    if (dls) {
      var lid = dls.getAttribute('data-dellesson');
      S.lessons = S.lessons.filter(function (l) { return l.id !== lid; });
      save(); renderStudents(); renderHome(); toast('اتشالت الحصة');
      return;
    }
    var ds = e.target.closest && e.target.closest('[data-delstudent]');
    if (ds) {
      var did = ds.getAttribute('data-delstudent'), dst = null;
      S.students.forEach(function (s) { if (s.id === did) dst = s; });
      if (dst && window.confirm('أحذف ' + dst.name + ' وكل حصصه؟')) {
        S.students = S.students.filter(function (x) { return x.id !== did; });
        S.lessons = S.lessons.filter(function (l) { return l.student !== did; });
        S.appointments = S.appointments.filter(function (a) { return a.student !== did; });
        save(); renderStudents(); renderHome(); toast('اتحذف');
      }
      return;
    }
    var pj = e.target.closest && e.target.closest('[data-proj]');
    if (pj) {
      var pid = pj.getAttribute('data-proj'), step = Number(pj.getAttribute('data-step'));
      S.projects.forEach(function (p) { if (p.id === pid) p.done = Math.max(0, num(p.done) + step); });
      save(); renderWork(); return;
    }
    var ap = e.target.closest && e.target.closest('[data-appstatus]');
    if (ap) {
      var aid = ap.getAttribute('data-appstatus'), order = ['مقدّم', 'مقابلة', 'مقبول', 'مرفوض'];
      S.apps.forEach(function (a) {
        if (a.id === aid) a.status = order[(order.indexOf(a.status) + 1) % order.length];
      });
      save(); renderWork(); return;
    }
    var da = e.target.closest && e.target.closest('[data-delapp]');
    if (da) {
      var daid = da.getAttribute('data-delapp');
      S.apps = S.apps.filter(function (a) { return a.id !== daid; });
      save(); renderWork(); return;
    }
    var tk = e.target.closest && e.target.closest('[data-task]');
    if (tk) {
      var tid = tk.getAttribute('data-task');
      S.tasks.forEach(function (t) { if (t.id === tid) t.done = !t.done; });
      save(); renderTasks(); renderHome(); return;
    }
    var dt = e.target.closest && e.target.closest('[data-deltask]');
    if (dt) {
      var dtid = dt.getAttribute('data-deltask');
      S.tasks = S.tasks.filter(function (t) { return t.id !== dtid; });
      save(); renderTasks(); renderHome(); return;
    }
    var di = e.target.closest && e.target.closest('[data-delidea]');
    if (di) {
      var diid = di.getAttribute('data-delidea');
      S.ideas = S.ideas.filter(function (x) { return x.id !== diid; });
      save(); renderTasks(); return;
    }
  });

  $('stu-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, name = fld(f,'name').value.trim(), ac = fld(f,'academy').value.trim(), pr = num(fld(f,'price').value);
    if (!name) return;
    S.students.push({ id: uid(), name: name, academy: ac, price: pr, cur: fld(f,'cur').value || 'EGP' });
    save(); renderStudents(); renderHome();
    f.reset(); fld(f,'name').focus();
    toast('اتضاف ' + name);
  });

  $('money-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    S.money.unshift({ id: uid(), type: fld(f,'type').value, amount: num(fld(f,'amount').value), note: fld(f,'note').value.trim(), date: dkey() });
    save(); renderWork(); renderHome();
    f.reset();
    toast('اتسجلت');
  });

  $('proj-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    S.projects.push({ id: uid(), name: fld(f,'name').value.trim(), goal: num(fld(f,'goal').value), done: 0 });
    save(); renderWork(); f.reset(); toast('اتضاف المشروع');
  });

  $('app-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    S.apps.unshift({ id: uid(), org: fld(f,'org').value.trim(), role: fld(f,'role').value.trim(), status: fld(f,'status').value, date: dkey() });
    save(); renderWork(); f.reset(); toast('اتسجل التقديم');
  });

  $('task-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, v = fld(f,'text').value.trim();
    if (!v) return;
    S.tasks.unshift({ id: uid(), text: v, done: false, date: dkey() });
    save(); renderTasks(); renderHome(); f.reset(); toast('اتضافت');
  });

  $('idea-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, v = fld(f,'text').value.trim();
    if (!v) return;
    S.ideas.unshift({ id: uid(), text: v, date: dkey() });
    save(); renderTasks(); f.reset(); toast('اتحفظت الفكرة');
  });

  $('lesson-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    if (!S.students.length) { toast('أضف طالب الأول'); return; }
    var date = fld(f,'date').value || dkey();
    var tv = fld(f,'time').value;
    var at = tv ? (Number(tv.slice(0, 2)) * 60 + Number(tv.slice(3, 5))) : nowMin();
    var mins = num(fld(f,'min').value) || 60;
    if (EDIT_LESSON) {
      S.lessons.forEach(function (l) {
        if (l.id !== EDIT_LESSON) return;
        var st = stuById(fld(f,'student').value);
        l.student = fld(f,'student').value; l.date = date; l.at = at; l.min = mins;
        l.topic = fld(f,'topic').value.trim(); l.price = num(fld(f,'price').value); l.paid = num(fld(f,'paid').value);
        l.cur = fld(f,'cur').value || 'EGP';
        l.academy = (st && st.academy) || '';
      });
      save(); stopEdit(); renderAll();
      toast('اتحفظ التعديل');
    } else {
      var lfSid = fld(f,'student').value, everyL = Number(fld(f,'repeat').value) || 0;
      addLesson({ student: lfSid, date: date, at: at, min: mins, topic: fld(f,'topic').value.trim(), price: num(fld(f,'price').value), paid: num(fld(f,'paid').value), cur: fld(f,'cur').value || 'EGP' });
      if (everyL) {
        S.series.push({ id: uid(), student: lfSid, at: at, min: mins, every: everyL, days: pickedDays('lesson-days', parseKey(date).getDay()),
          start: date, until: null, active: true, skipped: [], topic: fld(f,'topic').value.trim(), price: num(fld(f,'price').value), cur: fld(f,'cur').value || 'EGP' });
        save(); syncSeries();
      }
      renderAll();
      fld(f,'topic').value = ''; fld(f,'paid').value = '';
      toast('اتسجلت حصة ' + durLabel(mins));
    }
  });
  $('lesson-cancel').addEventListener('click', function () { stopEdit(); });
  $('lesson-student').addEventListener('change', function () {
    var st = stuById(this.value);
    if (st) fld($('lesson-form'),'cur').value = curOf(st);
  });

  function stopEditAppt() {
    var f = $('appt-form');
    fld(f,'aid').value = '';
    fld(f,'repeat').value = '0';
    $('appt-days-wrap').hidden = true;
    $('appt-submit').textContent = 'أضف موعد';
    $('appt-cancel').hidden = true;
    setDays('appt-days', []);
  }
  function startEditAppt(id) {
    var a = null;
    S.appointments.forEach(function (x) { if (x.id === id) a = x; });
    if (!a) return;
    var f = $('appt-form');
    fld(f,'aid').value = id;
    fld(f,'date').value = a.date;
    fld(f,'time').value = fmtTime(a.at);
    fillStudentSelects();
    fld(f,'student').value = a.student;
    fld(f,'repeat').value = '0';
    $('appt-days-wrap').hidden = true;
    $('appt-submit').textContent = 'احفظ التعديل';
    $('appt-cancel').hidden = false;
    show('calendar');
    if (f.scrollIntoView) f.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  $('appt-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    if (!S.students.length) { toast('أضف طالب الأول'); return; }
    var tv = fld(f,'time').value, date = fld(f,'date').value || dkey();
    var at = tv ? (Number(tv.slice(0, 2)) * 60 + Number(tv.slice(3, 5))) : 12 * 60;
    var sid = fld(f,'student').value, aid = fld(f,'aid').value;
    if (aid) {
      var ap = null;
      S.appointments.forEach(function (x) { if (x.id === aid) ap = x; });
      if (ap) {
        var oldDate = ap.date;
        ap.student = sid; ap.date = date; ap.at = at;
        if (ap.seriesId) {
          var sr = null;
          S.series.forEach(function (y) { if (y.id === ap.seriesId) sr = y; });
          if (sr) {
            if (oldDate !== date) { sr.skipped = sr.skipped || []; if (sr.skipped.indexOf(oldDate) < 0) sr.skipped.push(oldDate); }
            ap.changed = !((sr.days || []).indexOf(parseKey(date).getDay()) >= 0 && num(sr.at) === at && sr.student === sid);
          }
        }
        save(); stopEditAppt(); syncSeries(); renderAll();
        toast('اتحفظ الموعد');
      }
      return;
    }
    var every = Number(fld(f,'repeat').value) || 0, srId = null, st0 = stuById(sid);
    if (every) {
      srId = uid();
      S.series.push({ id: srId, student: sid, at: at, min: 60, every: every, days: pickedDays('appt-days', parseKey(date).getDay()),
        start: date, until: null, active: true, skipped: [], topic: '', price: st0 ? num(st0.price) : 0, cur: st0 ? curOf(st0) : 'EGP' });
    }
    S.appointments.push({ id: uid(), student: sid, date: date, at: at, done: false, seriesId: srId });
    save(); stopEditAppt(); syncSeries(); renderAll();
    toast(every ? 'اتضاف الموعد والسلسلة' : 'اتضاف الموعد');
  });
  $('appt-cancel').addEventListener('click', function () { stopEditAppt(); });
  ['appt', 'lesson'].forEach(function (pre) {
    $(pre + '-repeat').addEventListener('change', function () {
      var on = Number(this.value) > 0;
      $(pre + '-days-wrap').hidden = !on;
      if (on) {
        var dv = fld($(pre + '-form'), 'date').value || dkey();
        setDays(pre + '-days', [parseKey(dv).getDay()]);
      }
    });
  });

  /* ===== تشغيل ===== */
  $('today').textContent = todayAr();
  seed();
  renderDayChips();
  syncSeries();
  renderAll();
  show('home');
  fld($('lesson-form'),'date').value = dkey();
  fld($('appt-form'),'date').value = dkey();
  fld($('lesson-form'),'cur').value = curOf(stuById(fld($('lesson-form'),'student').value));
  fld($('lesson-form'),'time').value = fmtTime(nowMin());

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
