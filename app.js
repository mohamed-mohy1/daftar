(function () {
  'use strict';

  var BUILD = '1.1';
  var KEY = 'daftar.v1';
  var $ = function (id) { return document.getElementById(id); };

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

  var EMPTY = { students: [], lessons: [], worship: { days: {} }, tasks: [], ideas: [], money: [], apps: [], projects: [] };
  var S = load();
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    var o = raw ? JSON.parse(raw) : {};
    var out = {};
    for (var k in EMPTY) out[k] = o[k] === undefined ? JSON.parse(JSON.stringify(EMPTY[k])) : o[k];
    if (!out.worship.days) out.worship.days = {};
    return out;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  var tt = null;
  function toast(msg) {
    var t = $('toast');
    t.firstChild.textContent = msg;
    t.hidden = false;
    clearTimeout(tt);
    tt = setTimeout(function () { t.hidden = true; }, 2600);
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
    var perStudent = {}, perAcademy = {}, minsStudent = {}, minsAcademy = {}, totalMins = 0;
    S.students.forEach(function (s) { perStudent[s.id] = 0; minsStudent[s.id] = 0; });
    S.lessons.forEach(function (l) {
      if (perStudent[l.student] === undefined) { perStudent[l.student] = 0; minsStudent[l.student] = 0; }
      perStudent[l.student]++;
      minsStudent[l.student] += num(l.min);
      totalMins += num(l.min);
      var a = academyOfLesson(l);
      perAcademy[a] = (perAcademy[a] || 0) + 1;
      minsAcademy[a] = (minsAcademy[a] || 0) + num(l.min);
    });
    $('stu-meta').textContent = S.students.length
      ? S.students.length + ' طالب · ' + S.lessons.length + ' حصة · ' + hrs(totalMins)
      : '';

    var acads = Object.keys(perAcademy);
    $('academies').innerHTML = acads.length ? acads.map(function (a) {
      return '<span class="chip">' + esc(a) + ' · <b>' + perAcademy[a] + '</b> حصة · ' + hrs(minsAcademy[a]) + '</span>';
    }).join('') : '';

    if (!S.students.length) {
      $('stu-list').innerHTML = emptyState('🎓', 'لسه مفيش طلاب', 'اكتب اسم أول طالب وأكاديميته فوق، وبعدها سجّل كل حصة بضغطة.');
      return;
    }
    $('stu-list').innerHTML = '<div class="list">' + S.students.map(function (s) {
      var n = perStudent[s.id] || 0, m = minsStudent[s.id] || 0;
      return '<div class="item">' +
        '<div class="grow"><div class="t">' + esc(s.name) + '</div>' +
        '<div class="s">' + esc(s.academy || 'بدون أكاديمية') + ' · ' + hrs(m) + '</div>' +
        '<div class="row" style="justify-content:flex-start;gap:8px;margin-top:8px;flex-wrap:wrap">' +
          '<button class="btn sm" data-lesson="' + s.id + '" data-min="30">+ ٣٠ دقيقة</button>' +
          '<button class="btn sm" data-lesson="' + s.id + '" data-min="60">+ ساعة</button>' +
          (n ? '<button class="btn sm ghost" data-unlesson="' + s.id + '">تراجع</button>' : '') +
          '<button class="btn sm ghost" data-delstudent="' + s.id + '">حذف</button>' +
        '</div></div>' +
        '<div class="n">' + n + '<small>حصة</small></div>' +
      '</div>';
    }).join('') + '</div>';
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
  var VIEWS = ['home', 'students', 'worship', 'work', 'tasks'];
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
      var sid = les.getAttribute('data-lesson'), st = null, mins = num(les.getAttribute('data-min')) || 60;
      S.students.forEach(function (s) { if (s.id === sid) st = s; });
      S.lessons.push({ id: uid(), student: sid, academy: (st && st.academy) || '', date: dkey(), min: mins });
      save(); renderStudents(); renderHome();
      toast('اتسجلت حصة ' + (mins === 30 ? 'نص ساعة' : 'ساعة') + (st ? ' لـ ' + st.name : ''));
      return;
    }
    var un = e.target.closest && e.target.closest('[data-unlesson]');
    if (un) {
      var sid2 = un.getAttribute('data-unlesson'), last = -1, i;
      for (i = S.lessons.length - 1; i >= 0; i--) { if (S.lessons[i].student === sid2) { last = i; break; } }
      if (last >= 0) { S.lessons.splice(last, 1); save(); renderStudents(); renderHome(); toast('اتشالت آخر حصة'); }
      return;
    }
    var ds = e.target.closest && e.target.closest('[data-delstudent]');
    if (ds) {
      var did = ds.getAttribute('data-delstudent'), dst = null;
      S.students.forEach(function (s) { if (s.id === did) dst = s; });
      if (dst && window.confirm('أحذف ' + dst.name + ' وكل حصصه؟')) {
        S.students = S.students.filter(function (x) { return x.id !== did; });
        S.lessons = S.lessons.filter(function (l) { return l.student !== did; });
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
    var f = e.target, name = f.name.value.trim(), ac = f.academy.value.trim();
    if (!name) return;
    S.students.push({ id: uid(), name: name, academy: ac });
    save(); renderStudents(); renderHome();
    f.reset(); f.name.focus();
    toast('اتضاف ' + name);
  });

  $('money-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    S.money.unshift({ id: uid(), type: f.type.value, amount: num(f.amount.value), note: f.note.value.trim(), date: dkey() });
    save(); renderWork(); renderHome();
    f.reset();
    toast('اتسجلت');
  });

  $('proj-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    S.projects.push({ id: uid(), name: f.name.value.trim(), goal: num(f.goal.value), done: 0 });
    save(); renderWork(); f.reset(); toast('اتضاف المشروع');
  });

  $('app-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    S.apps.unshift({ id: uid(), org: f.org.value.trim(), role: f.role.value.trim(), status: f.status.value, date: dkey() });
    save(); renderWork(); f.reset(); toast('اتسجل التقديم');
  });

  $('task-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, v = f.text.value.trim();
    if (!v) return;
    S.tasks.unshift({ id: uid(), text: v, done: false, date: dkey() });
    save(); renderTasks(); renderHome(); f.reset(); toast('اتضافت');
  });

  $('idea-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, v = f.text.value.trim();
    if (!v) return;
    S.ideas.unshift({ id: uid(), text: v, date: dkey() });
    save(); renderTasks(); f.reset(); toast('اتحفظت الفكرة');
  });

  /* ===== تشغيل ===== */
  $('today').textContent = todayAr();
  renderAll();
  show('home');

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
