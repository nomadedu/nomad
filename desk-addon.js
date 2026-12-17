// 노마드 데스크 · 공부 인증 추가 기능 (타임랩스 · 과제 인증 · 이행도 · 월말 리포트)
// 데스크 화면(Apps Script)이 이 파일을 불러와요. 노마드 앱 저장소(GitHub)에 두면 돼요.
(function () {
  'use strict';
  var N = window.ND;
  if (!N || !N.Stu || !N.Tch) return;
  var Stu = N.Stu, Tch = N.Tch, esc = N.esc, px = N.px, toast = N.toast;
  var WRAP = 'https://nomadedu.github.io', APP = WRAP + '/nomad/';
  var LABEL = { photo: '풀이 사진', timelapse: '타임랩스', both: '사진+타임랩스' };
  var STC = { '완료': 'g', '확인 대기': 'lv', '다시 제출': 'y', '미이행': 'r', '미제출': 'off' };
  var WD = ['일', '월', '화', '수', '목', '금', '토'];

  var css = document.createElement('style');
  css.textContent = [
    '.pill.lv{background:var(--lavbg)}',
    '.pnote{display:block;font-size:11.5px;color:#b0602a;margin-top:3px}',
    '.chk.cam{background:var(--lavbg);color:var(--ink);font-size:10px}',
    '.pf-row{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:2px dashed var(--line)}',
    '.pf-row:last-child{border-bottom:0}',
    '.pf-th{width:64px;height:48px;object-fit:cover;border:2px solid var(--ink);background:var(--paper);flex:none}',
    '.pf-th.none{display:flex;align-items:center;justify-content:center;font-size:10px;color:var(--muted)}',
    '.pf-t{flex:1;font-size:13px;line-height:1.5}',
    '.pf-t small{display:block;color:var(--muted);font-size:11.5px}',
    '.pf-go{font-size:12px;color:var(--navy);white-space:nowrap}',
    '.rate{display:flex;gap:8px;margin-bottom:10px}',
    '.rate .tile{flex:1}',
    '.sbtns+.camnote{margin-top:6px}',
    '.camnote{font-size:11.5px;color:var(--muted);margin:6px 0 0;line-height:1.5}',
    '.qcard{border:3px solid var(--ink);background:#fff;padding:12px;margin-bottom:12px}',
    '.qcard .top{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}',
    '.qcard .top small{margin-left:auto;color:var(--muted);font-size:12px}',
    '.qphotos{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}',
    '.qphotos a img{width:110px;height:110px;object-fit:cover;border:2px solid var(--ink);display:block;background:var(--paper)}',
    '.qact{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center}',
    '.qact .in{flex:1 1 200px;min-height:40px}',
    '.mx td,.mx th{text-align:center;padding:6px 5px}',
    '.mx td:first-child,.mx th:first-child{text-align:left;position:sticky;left:0;background:#fff;z-index:1}',
    '.mx th{font-size:11.5px;line-height:1.35;min-width:64px;white-space:normal}',
    '.rep{background:#fff;border:3px solid var(--ink);padding:18px}',
    '.rep h3{font-size:14px;margin:18px 0 8px;color:var(--navy)}',
    '.rep .rf{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px}',
    '.rep .rf div{background:var(--paper);border:2px solid var(--ink);padding:8px}',
    '.rep .rf b{display:block;font-weight:normal;font-size:17px}',
    '.rep .rf small{font-size:11.5px;color:var(--muted)}',
    '.days{display:flex;align-items:flex-end;gap:2px;height:80px;border-bottom:2px solid var(--ink)}',
    '.days div{flex:1;display:flex;flex-direction:column-reverse;height:100%}',
    '.days i{display:block}',
    '.daysx{display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-top:3px}',
    '.shots{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}',
    '.shots a{font-size:11.5px;color:var(--ink);text-decoration:none}',
    '.shots img{width:100%;aspect-ratio:4/3;object-fit:cover;border:2px solid var(--ink);display:block;background:var(--paper)}',
    '.sms{white-space:pre-wrap;font-size:13.5px;line-height:1.7;background:var(--paper);border:2px dashed var(--ink);padding:12px}',
    '@media (max-width:700px){.rep .rf{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '@media print{.tabs,.hero,footer,.noprint{display:none!important}.card{border:0;box-shadow:none}.rep{border:0}}'
  ].join('\n');
  document.head.appendChild(css);

  function pill(s) { return '<span class="pill ' + (STC[s] || '') + '">' + esc(s) + '</span>'; }
  function thumb(id, w) { return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + (w || 400); }
  function view(id) { return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view'; }
  function hm(m) { m = Math.round(m || 0); var h = Math.floor(m / 60), r = m % 60; return h ? h + '시간' + (r ? ' ' + r + '분' : '') : r + '분'; }
  function mdS(s) { var p = String(s || '').slice(5, 10).split('-'); return p.length < 2 ? '' : Number(p[0]) + '/' + Number(p[1]); }
  function tm(s) { return String(s || '').slice(11, 16); }
  function go(hash) {
    var to = 'study.html' + (hash ? '#' + hash : '');
    if (N.inWrapper()) { try { window.top.postMessage({ nd: 'go', to: to }, WRAP); return; } catch (e) {} }
    window.open(APP + to, '_blank');
  }
  function proofRow(p, who) {
    var th = p.thumbId ? '<img class="pf-th" src="' + thumb(p.thumbId, 200) + '" alt="">' : '<span class="pf-th none">영상 없음</span>';
    return '<div class="pf-row">' + th + '<div class="pf-t">' + (who ? esc(p.name) + ' · ' : '') + esc(p.subj) + ' ' + hm(p.min) +
      '<small>' + mdS(p.date) + ' ' + tm(p.start) + '–' + tm(p.end) + (p.away ? ' · 앱 나감 ' + p.away + '번' : '') + '</small></div>' +
      (p.videoId ? '<a class="pf-go" href="' + view(p.videoId) + '" target="_blank" rel="noopener">영상 보기 ▶</a>' : '') + '</div>';
  }

  // =================== 학생 화면 ===================
  var sRender = Stu.render, sSync = Stu.syncTimer;
  Stu.syncTimer = function () {
    sSync.apply(this, arguments);
    if (this.getTimer()) return;
    var ctl = document.getElementById('tctl'); if (!ctl) return;
    ctl.querySelectorAll('[data-sj]').forEach(function (b) {
      var sj = b.getAttribute('data-sj'), nb = b.cloneNode(true);
      nb.textContent = '▶ ' + sj + ' 공부 시작';
      nb.onclick = function () { go('rec-' + (sj === '국어' ? 'ko' : 'en')); };
      b.parentNode.replaceChild(nb, b);
    });
    var sb = ctl.querySelector('.sbtns');
    if (sb && !ctl.querySelector('.camnote')) sb.insertAdjacentHTML('afterend', '<p class="camnote">공부 시작을 누르면 타임랩스 화면으로 넘어가요. 폰을 세워 두고 손과 책상만 나오게 찍어 주세요.</p>');
  };
  Stu.render = function () {
    sRender.apply(this, arguments);
    try { stuAfter(this); } catch (e) { if (window.console) console.error(e); }
  };
  function stuAfter(self) {
    var d = self.d; if (!d) return;
    document.querySelectorAll('[data-task]').forEach(function (b) {
      var t = d.tasks.filter(function (x) { return x.id === b.getAttribute('data-task'); })[0];
      if (!t || !t.proof) return;
      var nb = b.cloneNode(true), ok = t.state === '완료';
      nb.classList.toggle('done', ok);
      var chk = nb.querySelector('.chk');
      chk.innerHTML = ok ? px('check', 12) : '';
      if (!ok) chk.classList.add('cam');
      nb.querySelector('.t').insertAdjacentHTML('beforeend', ' ' + pill(t.state) + (t.note ? '<small class="pnote">쌤: ' + esc(t.note) + '</small>' : ''));
      nb.onclick = function () {
        if (t.state === '완료') { toast('선생님 확인까지 끝난 과제예요 💖'); return; }
        if (t.state === '확인 대기') { toast('선생님이 확인하고 있어요 : )'); return; }
        go('task-' + t.id);
      };
      b.parentNode.replaceChild(nb, b);
    });
    var cards = document.querySelectorAll('#app .wrap > .card');
    if (!cards.length || document.getElementById('pfcard')) return;
    var r = d.proofRate || {}, w = r.week || {}, m = r.month || {}, list = d.proofs || [];
    var html = '<div class="card" id="pfcard"><div class="card-h"><h2>공부 인증</h2><small>타임랩스 ' + list.length + '개</small></div>' +
      '<div class="rate"><div class="tile y"><em>이번 주</em><span>과제 이행</span><b>' + (w.pct == null ? '-' : w.pct + '%') + '</b></div>' +
      '<div class="tile"><em>이번 달</em><span>과제 이행</span><b>' + (m.pct == null ? '-' : m.pct + '%') + '</b></div></div>' +
      (list.length ? list.map(function (p) { return proofRow(p); }).join('') : '<div class="empty">공부 시작을 누르면 타임랩스가 여기 쌓여요.</div>') +
      '<div class="btns" style="margin-top:10px"><button class="btn lav" id="pflog">내 공부 기록 보기</button><button class="btn light" id="pftask">과제 인증하기</button></div></div>';
    cards[0].insertAdjacentHTML('afterend', html);
    document.getElementById('pflog').onclick = function () { go('log'); };
    document.getElementById('pftask').onclick = function () { go('tasks'); };
  }

  // =================== 선생님 화면 ===================
  var tRender = Tch.render, tTasks = Tch.tab_tasks;
  Tch.pv = 'queue';
  Tch.render = function () {
    tRender.apply(this, arguments);
    var self = this, tabs = document.querySelector('.tabs'); if (!tabs || !self.d) return;
    var q = (self.d.subs || []).filter(function (s) { return s.status === '대기'; }).length;
    var b = document.createElement('button');
    b.setAttribute('role', 'tab'); b.className = self.tab === 'proof' ? 'on' : '';
    b.innerHTML = '공부 인증' + (q ? '<b class="nbadge">' + q + '</b>' : '');
    b.onclick = function () { self.tab = 'proof'; self.render(); };
    tabs.insertBefore(b, tabs.children[1] || null);
  };
  Tch.tab_tasks = function (pane) {
    tTasks.apply(this, arguments);
    var self = this, f = pane.querySelector('#tf'); if (!f) return;
    var du = f.querySelector('#g4'), fld = du && du.closest('.field');
    if (fld) fld.insertAdjacentHTML('afterend', '<div class="field"><label for="g5">인증 방식</label><select class="in" id="g5" name="pf">' +
      '<option value="photo" selected>풀이 사진</option><option value="both">풀이 사진 + 타임랩스</option><option value="timelapse">타임랩스</option><option value="">체크만 (기존 방식)</option></select></div>');
    var E = f.elements;
    f.onsubmit = function (e) {
      e.preventDefault();
      self.call('saveTask', { task: { target: E.tg.value, subj: E.sj.value, title: E.tt.value, due: E.du.value, proof: E.pf ? E.pf.value : '' } }, f.querySelector('button'), '과제를 냈어요');
    };
    var hint = pane.querySelector('.panel .sub');
    if (hint) hint.textContent = '인증 과제는 학생이 사진·타임랩스를 올리고, 선생님이 [공부 인증] 탭에서 확인하면 완료돼요.';
    pane.querySelectorAll('[data-del]').forEach(function (x) {
      var t = self.d.tasks.filter(function (k) { return k.id === x.getAttribute('data-del'); })[0];
      var meta = x.closest('.tcard') && x.closest('.tcard').querySelector('.meta');
      if (t && t.proof && meta) meta.insertAdjacentHTML('beforeend', '<span class="pill lv">' + LABEL[t.proof] + ' 인증</span>');
    });
  };

  function subMap(d) { var m = {}; (d.subs || []).forEach(function (s) { var k = s.taskId + '|' + s.sid; if (!m[k] || s.at > m[k].at) m[k] = s; }); return m; }
  function stateOf(t, sid, sm, today) {
    var late = t.due && t.due < today;
    if (!t.proof) return t.doneSids.indexOf(sid) >= 0 ? '완료' : late ? '미이행' : '미제출';
    var s = sm[t.id + '|' + sid];
    if (!s) return late ? '미이행' : '미제출';
    return s.status === '확인' ? '완료' : s.status === '반려' ? '다시 제출' : '확인 대기';
  }

  Tch.tab_proof = function (pane) {
    var self = this, views = [['queue', '확인 대기'], ['matrix', '과제 이행도'], ['recent', '최근 타임랩스'], ['report', '월말 리포트']];
    pane.innerHTML = '<div class="chips">' + views.map(function (v) { return '<button class="chip' + (self.pv === v[0] ? ' on' : '') + '" data-pv="' + v[0] + '">' + v[1] + '</button>'; }).join('') + '</div><div id="pvbody"></div>';
    pane.querySelectorAll('[data-pv]').forEach(function (b) { b.onclick = function () { self.pv = b.getAttribute('data-pv'); self.render(); }; });
    var body = pane.querySelector('#pvbody');
    ({ queue: pvQueue, matrix: pvMatrix, recent: pvRecent, report: pvReport })[self.pv].call(self, body);
  };

  function pvQueue(body) {
    var self = this, d = this.d, q = (d.subs || []).filter(function (s) { return s.status === '대기'; }).sort(function (a, b) { return a.at < b.at ? -1 : 1; });
    var tById = {}; d.tasks.forEach(function (t) { tById[t.id] = t; });
    var pById = {}; (d.proofs || []).forEach(function (p) { pById[p.id] = p; });
    body.innerHTML = q.length ? '<p class="sub" style="margin:0 0 10px">사진과 타임랩스를 보고 확인해 주세요. 반려할 때 남긴 말은 학생 화면에 떠요.</p>' + q.map(function (s) {
      var t = tById[s.taskId] || { title: '(삭제된 과제)', subj: '', due: '' }, p = s.proofId && pById[s.proofId];
      return '<div class="qcard" data-q="' + esc(s.id) + '"><div class="top"><b>' + esc(s.name) + '</b>' + (t.subj ? '<span class="pill ' + (t.subj === '국어' ? 'ko' : 'en') + '">' + esc(t.subj) + '</span>' : '') +
        '<span>' + esc(t.title) + '</span><small>' + mdS(s.at) + ' ' + tm(s.at) + ' 제출' + (t.due && String(s.at).slice(0, 10) > t.due ? ' · 마감 지나서' : '') + '</small></div>' +
        (s.photos.length ? '<div class="qphotos">' + s.photos.map(function (id) { return '<a href="' + view(id) + '" target="_blank" rel="noopener"><img src="' + thumb(id, 400) + '" alt="풀이 사진"></a>'; }).join('') + '</div>' : '') +
        (p ? proofRow(p) : '') +
        '<div class="qact"><input class="in" data-note placeholder="반려할 때 남길 말 (예: 채점까지 해서 다시 올려 주세요)"><button class="btn light" data-rv="반려">반려</button><button class="btn" data-rv="확인">확인</button></div></div>';
    }).join('') : '<div class="empty">확인할 과제가 없어요 : )</div>';
    body.querySelectorAll('[data-rv]').forEach(function (b) {
      b.onclick = function () {
        var card = b.closest('[data-q]'), note = card.querySelector('[data-note]').value.trim();
        if (b.getAttribute('data-rv') === '반려' && !note) { card.querySelector('[data-note]').focus(); toast('반려할 이유를 한 줄 남겨 주세요'); return; }
        self.call('reviewSub', { id: card.getAttribute('data-q'), status: b.getAttribute('data-rv'), note: note, reviewer: '선생님' }, b, b.getAttribute('data-rv') === '확인' ? '확인했어요' : '반려했어요');
      };
    });
  }

  function pvMatrix(body) {
    var self = this, d = this.d, courses = (d.courses || []).length ? d.courses : d.classes;
    if (!self.mcls || courses.indexOf(self.mcls) < 0) self.mcls = courses[0] || '';
    var c = self.mcls, sm = subMap(d);
    var st = d.students.filter(function (s) { return s.active && (s.cls === c || s.classes.indexOf(c) >= 0); }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    var ts = d.tasks.filter(function (t) { return t.due && st.some(function (s) { return t.assigned.indexOf(s.id) >= 0; }); })
      .sort(function (a, b) { return a.due < b.due ? -1 : 1; }).slice(-12);
    var sym = { '완료': '✓', '확인 대기': '대기', '다시 제출': '반려', '미이행': '✕', '미제출': '·' };
    var rows = st.map(function (s) {
      var done = 0, total = 0, miss = 0;
      var cells = ts.map(function (t) {
        if (t.assigned.indexOf(s.id) < 0) return '<td class="muted">-</td>';
        var x = stateOf(t, s.id, sm, d.today);
        if (x === '완료') { done++; total++; } else if (t.due < d.today) { total++; if (x === '미이행') miss++; }
        return '<td><span class="pill ' + STC[x] + '" title="' + esc(x) + '">' + sym[x] + '</span></td>';
      }).join('');
      return '<tr><td style="white-space:nowrap">' + esc(s.name) + '</td>' + cells + '<td><b>' + (total ? Math.round(done / total * 100) + '%' : '-') + '</b></td><td>' + (miss ? '<span class="pill r">' + miss + '</span>' : '0') + '</td></tr>';
    }).join('');
    body.innerHTML = '<div class="chips">' + courses.map(function (x) { return '<button class="chip' + (x === c ? ' on' : '') + '" data-mc="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>' +
      '<p class="sub" style="margin:0 0 10px">최근 과제 12개 · ✓ 완료 · 대기 확인 전 · 반려 다시 제출 · ✕ 마감 지남 · · 마감 전</p>' +
      (ts.length && st.length ? '<div class="tbl-wrap"><table class="tbl mx"><thead><tr><th>이름</th>' + ts.map(function (t) { return '<th title="' + esc(t.title) + '">' + mdS(t.due) + '<br>' + esc(t.title.length > 8 ? t.title.slice(0, 8) + '…' : t.title) + '</th>'; }).join('') + '<th>이행률</th><th>미이행</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
        : '<div class="empty">이 반에는 아직 마감일이 있는 과제가 없어요.</div>');
    body.querySelectorAll('[data-mc]').forEach(function (b) { b.onclick = function () { self.mcls = b.getAttribute('data-mc'); self.render(); }; });
  }

  function pvRecent(body) {
    var list = this.d.proofs || [], by = {};
    list.forEach(function (p) { (by[p.date] = by[p.date] || []).push(p); });
    var days = Object.keys(by).sort().reverse();
    body.innerHTML = days.length ? days.map(function (k) {
      return '<h3 style="font-size:13px;margin:14px 0 4px">▶ ' + mdS(k) + ' (' + WD[new Date(k + 'T00:00:00Z').getUTCDay()] + ') · ' + by[k].length + '개</h3>' + by[k].map(function (p) { return proofRow(p, true); }).join('');
    }).join('') : '<div class="empty">최근 2주 동안 올라온 타임랩스가 없어요.</div>';
  }

  function pvReport(body) {
    var self = this, d = this.d;
    var st = d.students.filter(function (s) { return s.active; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    if (!self.rsid || !st.some(function (s) { return s.id === self.rsid; })) self.rsid = st[0] ? st[0].id : '';
    if (!self.rmon) self.rmon = d.today.slice(0, 7);
    body.innerHTML = '<div class="noprint"><div class="row2"><div class="field"><label for="rs">학생</label><select class="in" id="rs">' + st.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === self.rsid ? ' selected' : '') + '>' + esc(s.name) + (s.cls ? ' (' + esc(s.cls) + ')' : '') + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="rm">월</label><input class="in" id="rm" type="month" value="' + esc(self.rmon) + '"></div></div>' +
      '<div class="field"><label for="rc">선생님 한마디 (리포트와 문자에 들어가요)</label><textarea class="in" id="rc" maxlength="300" placeholder="예) 이번 달은 영어 어법 오답을 꾸준히 정리했습니다. 다음 달에는 국어 비문학 요약을 조금 더 챙겨보겠습니다.">' + esc(self.rcmt || '') + '</textarea></div></div>' +
      '<div id="rbody"><div class="empty">리포트를 불러오는 중이에요…</div></div>';
    var load = function () {
      N.api('monthReport', { pw: self.pw, sid: self.rsid, month: self.rmon }).then(function (r) { drawReport(self, body.querySelector('#rbody'), r); })
        .catch(function (e) { body.querySelector('#rbody').innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; });
    };
    body.querySelector('#rs').onchange = function (e) { self.rsid = e.target.value; load(); };
    body.querySelector('#rm').onchange = function (e) { if (e.target.value) { self.rmon = e.target.value; load(); } };
    body.querySelector('#rc').oninput = function (e) { self.rcmt = e.target.value; if (self.lastRep) drawReport(self, body.querySelector('#rbody'), self.lastRep); };
    if (st.length) load(); else body.querySelector('#rbody').innerHTML = '<div class="empty">재원생이 없어요.</div>';
  }

  function drawReport(self, el, r) {
    self.lastRep = r;
    var y = Number(r.month.slice(0, 4)), m = Number(r.month.slice(5, 7)), last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    var tot = { ko: 0, en: 0 }, studied = 0, mx = 120, days = [];
    for (var i = 1; i <= last; i++) {
      var k = r.month + '-' + ('0' + i).slice(-2), x = r.days[k] || { ko: 0, en: 0 };
      tot.ko += x.ko; tot.en += x.en; if (x.ko + x.en) studied++; mx = Math.max(mx, x.ko + x.en); days.push(x);
    }
    var all = tot.ko + tot.en, nm = r.student.name.length >= 3 ? r.student.name.slice(1) : r.student.name;
    var rate = r.rate || {}, shots = r.proofs.filter(function (p) { return p.thumbId || p.videoId; }).slice().sort(function (a, b) { return b.min - a.min; }).slice(0, 6)
      .sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    var cmt = String(self.rcmt || '').trim();
    var sms = '안녕하세요 : ) ' + nm + ' 어머님, 노마드입니다.\n' + m + '월 ' + nm + '의 공부 기록 공유드립니다.\n\n' +
      '· 총 공부 시간: ' + hm(all) + ' (국어 ' + hm(tot.ko) + ', 영어 ' + hm(tot.en) + ')\n' +
      '· 공부한 날: ' + studied + '일' + (studied ? ' (하루 평균 ' + hm(all / studied) + ')' : '') + '\n' +
      '· 과제 이행률: ' + (rate.pct == null ? '마감된 과제 없음' : rate.pct + '% (완료 ' + rate.done + ' / ' + rate.total + '개)') + '\n' +
      (cmt ? '\n' + cmt + '\n' : '') +
      (shots.some(function (p) { return p.videoId; }) ? '\n공부하는 모습은 타임랩스로 남겨 두었습니다.\n' + shots.filter(function (p) { return p.videoId; }).slice(0, 3).map(function (p) { return mdS(p.date) + ' ' + p.subj + ' ' + hm(p.min) + ': ' + view(p.videoId); }).join('\n') + '\n' : '') +
      '\n궁금하신 점은 언제든 편하게 말씀 주세요^^';
    el.innerHTML = '<div class="btns noprint" style="margin-bottom:12px"><button class="btn" id="rcopy">학부모 문자 복사</button><button class="btn light" id="rprint">인쇄 · PDF 저장</button></div>' +
      '<div class="rep"><div class="muted" style="font-size:12px">노마드국어영어학원 · ' + y + '년 ' + m + '월 학습 기록</div><h2 style="margin:4px 0 0;font-size:20px">' + esc(r.student.name) + '</h2>' +
      '<div class="muted" style="font-size:12px">' + esc([r.student.cls].concat(r.student.classes || []).filter(String).join(' · ')) + '</div>' +
      '<div class="rf"><div><small>총 공부 시간</small><b>' + hm(all) + '</b></div><div><small>공부한 날</small><b>' + studied + '일</b></div><div><small>하루 평균(공부한 날)</small><b>' + (studied ? hm(all / studied) : '-') + '</b></div><div><small>과제 이행률</small><b>' + (rate.pct == null ? '-' : rate.pct + '%') + '</b><small>완료 ' + (rate.done || 0) + ' / ' + (rate.total || 0) + '개</small></div></div>' +
      '<h3>▶ 과목별</h3><div class="track" style="height:16px"><i class="ko" style="width:' + (all ? tot.ko / all * 100 : 0) + '%"></i><i class="en" style="width:' + (all ? tot.en / all * 100 : 0) + '%"></i></div><p class="sub">국어 ' + hm(tot.ko) + ' · 영어 ' + hm(tot.en) + '</p>' +
      '<h3>▶ 날짜별 공부 시간</h3><div class="days">' + days.map(function (x, i) { return '<div title="' + (i + 1) + '일 ' + hm(x.ko + x.en) + '"><i style="height:' + (x.ko / mx * 100) + '%;background:var(--ko)"></i><i style="height:' + (x.en / mx * 100) + '%;background:var(--en)"></i></div>'; }).join('') + '</div>' +
      '<div class="daysx"><span>1일</span><span>10일</span><span>20일</span><span>' + last + '일</span></div>' +
      '<h3>▶ 과제</h3>' + (r.tasks.length ? '<table class="tbl"><tbody>' + r.tasks.map(function (t) { return '<tr><td class="muted" style="width:4.5em;white-space:nowrap">' + mdS(t.due) + '</td><td>' + (t.subj ? esc(t.subj) + ' · ' : '') + esc(t.title) + '</td><td class="num">' + pill(t.state) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="empty">이번 달 마감 과제가 없어요.</div>') +
      '<h3>▶ 공부 장면 (타임랩스)</h3>' + (shots.length ? '<div class="shots">' + shots.map(function (p) { return '<a href="' + (p.videoId ? view(p.videoId) : '#') + '" target="_blank" rel="noopener">' + (p.thumbId ? '<img src="' + thumb(p.thumbId, 400) + '" alt="">' : '') + mdS(p.date) + ' ' + esc(p.subj) + ' ' + hm(p.min) + '</a>'; }).join('') + '</div>' : '<div class="empty">이번 달 타임랩스가 없어요.</div>') +
      (cmt ? '<h3>▶ 선생님 한마디</h3><div class="sms" style="border-style:solid">' + esc(cmt) + '</div>' : '') + '</div>' +
      '<h3 class="noprint" style="font-size:13px;margin:18px 0 6px">▶ 학부모 문자 미리보기</h3><div class="sms noprint">' + esc(sms) + '</div>';
    el.querySelector('#rcopy').onclick = function () {
      var done = function () { toast('문자 내용을 복사했어요'); };
      try { navigator.clipboard.writeText(sms).then(done, function () { toast('복사가 막혀 있어요. 미리보기를 길게 눌러 복사해 주세요'); }); } catch (e) { toast('복사가 막혀 있어요. 미리보기를 길게 눌러 복사해 주세요'); }
    };
    el.querySelector('#rprint').onclick = function () { try { window.print(); } catch (e) { toast('이 화면에서는 인쇄를 쓸 수 없어요'); } };
  }

  // 이 파일이 늦게 불러와졌으면 지금 화면에 한 번 더 그려요
  if (Stu.d && Stu.sess) Stu.render();
  else if (Tch.d && Tch.pw) Tch.render();
})();

// 영상·사진 링크는 앱 안 창에서 바로 열어요 (홈 화면 앱·앱 안 창에서는 새 탭이 막힐 때가 있어요)
(function () {
  var N = window.ND;
  if (!N || !N.modal || window.__ndDriveView) return;
  window.__ndDriveView = true;
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="drive.google.com/file/d/"]') : null;
    if (!a || a.hasAttribute('data-nd-raw')) return;
    var m = String(a.getAttribute('href')).match(/\/file\/d\/([\w-]+)/);
    if (!m) return;
    e.preventDefault(); e.stopPropagation();
    var id = m[1], isVid = a.classList.contains('pf-go') || /영상|타임랩스/.test(a.textContent || '') || !!a.closest('.pv-tl, .tl');
    N.modal(isVid ? '타임랩스 영상 ▶' : '인증 자료',
      '<div style="height:min(68vh,560px);background:#111;border:3px solid #1f1d2b"><iframe src="https://drive.google.com/file/d/' + id + '/preview" style="width:100%;height:100%;border:0;display:block" allow="autoplay; fullscreen" allowfullscreen></iframe></div>' +
      '<p style="font-size:12.5px;margin:8px 0 0;line-height:1.55;color:#5e586c">방금 올린 영상은 구글 드라이브에서 정리하는 데 몇 분 걸릴 수 있어요. 안 나오면 잠시 뒤 다시 열어 주세요. <a href="https://drive.google.com/file/d/' + id + '/view" target="_blank" rel="noopener" data-nd-raw="1">새 창에서 열기</a></p>',
      function (mb) {
        var raw = mb.querySelector('[data-nd-raw]');
        if (raw) raw.addEventListener('click', function (ev) { ev.stopPropagation(); }, true);
      });
  }, true);
})();
