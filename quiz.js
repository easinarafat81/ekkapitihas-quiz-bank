/* এক কাপ ইতিহাস — history quiz widget v2.0.0 (advanced)
   Category / count / mode (practice|exam) / per-question timer /
   downloadable result report. Static only: no leaderboard, no login,
   no user data leaves the browser, no backend.

   Usage (in a post/page, not in the theme):
     <div id="ekkap-quiz" data-count="10" data-mode="practice" data-timer="30"></div>
     <script src="https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/quiz.js" defer></script>
   Optional attributes: data-category="মুক্তিযুদ্ধ", data-autostart="true"
   (skip the setup screen), data-bank-url="..." (another question bank).

   Design tokens: override the CSS variables on the container, e.g.
     #ekkap-quiz{--ek-accent:#14532d;--ek-bg:#f0fdf4;--ek-radius:16px}
   Tokens: --ek-bg --ek-surface --ek-ink --ek-muted --ek-accent
   --ek-accent-ink --ek-border --ek-option-border --ek-hover
   --ek-right-bg --ek-right-border --ek-wrong-bg --ek-wrong-border
   --ek-timer-bg --ek-timer-ink --ek-radius --ek-option-radius
   --ek-font --ek-max-width --ek-pad --ek-shadow
*/
(function () {
  'use strict';
  var BANK_URL = 'https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/questions.json';
  var VERSION = '2.0.0';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function bn(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; });
  }
  function fmtTime(totalSeconds) {
    var s = Math.max(0, Math.round(totalSeconds));
    return bn(Math.floor(s / 60)) + ':' + bn(('0' + (s % 60)).slice(-2));
  }
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function injectStyles() {
    if (document.getElementById('ekkap-quiz-style')) return;
    var st = document.createElement('style');
    st.id = 'ekkap-quiz-style';
    st.textContent =
      '.ekkap-quiz{--ek-bg:#fffaf0;--ek-surface:#ffffff;--ek-ink:#2b2118;--ek-muted:#7a6a58;--ek-accent:#6b4a2b;--ek-accent-ink:#ffffff;--ek-border:#d8cfc0;--ek-option-border:#c9b896;--ek-hover:#f3e8d2;--ek-right-bg:#dff2d8;--ek-right-border:#5a9e4b;--ek-wrong-bg:#f9dcdc;--ek-wrong-border:#c0504d;--ek-timer-bg:#f3e8d2;--ek-timer-ink:#6b4a2b;--ek-radius:12px;--ek-option-radius:9px;--ek-font:inherit;--ek-max-width:640px;--ek-pad:20px;--ek-shadow:none;' +
      'font-family:var(--ek-font);max-width:var(--ek-max-width);margin:1em auto;padding:var(--ek-pad);border:1px solid var(--ek-border);border-radius:var(--ek-radius);background:var(--ek-bg);color:var(--ek-ink);box-shadow:var(--ek-shadow)}' +
      '.ekkap-quiz h3{margin:0 0 4px;font-size:1.25em;color:var(--ek-ink)}' +
      '.ekkap-quiz .ek-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;color:var(--ek-muted);font-size:.9em;margin-bottom:12px}' +
      '.ekkap-quiz .ek-timer{background:var(--ek-timer-bg);color:var(--ek-timer-ink);border-radius:999px;padding:2px 12px;font-weight:700}' +
      '.ekkap-quiz .ek-timer-low{background:var(--ek-wrong-bg);color:var(--ek-wrong-border)}' +
      '.ekkap-quiz .ek-progress{height:8px;border-radius:999px;background:var(--ek-hover);overflow:hidden;margin:0 0 14px}' +
      '.ekkap-quiz .ek-progress i{display:block;height:100%;background:var(--ek-accent);border-radius:999px;transition:width .3s}' +
      '.ekkap-quiz .ek-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}' +
      '@media(max-width:520px){.ekkap-quiz .ek-grid{grid-template-columns:1fr}}' +
      '.ekkap-quiz label{display:block;font-weight:600;font-size:.95em}' +
      '.ekkap-quiz select{display:block;width:100%;margin-top:6px;padding:10px;border:1px solid var(--ek-option-border);border-radius:var(--ek-option-radius);background:var(--ek-surface);color:var(--ek-ink)!important;font:inherit}' +
      '.ekkap-quiz .ek-q{font-size:1.1em;font-weight:600;margin:10px 0 14px}' +
      '.ekkap-quiz button{display:block;width:100%;text-align:left;margin:8px 0;padding:11px 14px;border:1px solid var(--ek-option-border);border-radius:var(--ek-option-radius);background:var(--ek-surface);color:var(--ek-ink)!important;cursor:pointer;font:inherit}' +
      '.ekkap-quiz button:hover:not(:disabled){background:var(--ek-hover)}' +
      '.ekkap-quiz button:disabled{cursor:default;opacity:1;color:var(--ek-ink)!important;-webkit-text-fill-color:var(--ek-ink)}' +
      '.ekkap-quiz .ek-right{background:var(--ek-right-bg)!important;border-color:var(--ek-right-border)}' +
      '.ekkap-quiz .ek-wrong{background:var(--ek-wrong-bg)!important;border-color:var(--ek-wrong-border)}' +
      '.ekkap-quiz .ek-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}' +
      '.ekkap-quiz .ek-btn{width:auto;background:var(--ek-accent)!important;color:var(--ek-accent-ink)!important;-webkit-text-fill-color:var(--ek-accent-ink);border-color:var(--ek-accent);text-align:center;font-weight:700}' +
      '.ekkap-quiz .ek-btn-ghost{width:auto;background:transparent;text-align:center}' +
      '.ekkap-quiz .ek-note{margin:12px 0;line-height:1.6}' +
      '.ekkap-quiz .ek-stats{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}' +
      '.ekkap-quiz .ek-stat{background:var(--ek-surface);border:1px solid var(--ek-border);border-radius:var(--ek-option-radius);padding:8px 12px;font-size:.92em}' +
      '.ekkap-quiz .ek-review{margin:10px 0;padding:12px 14px;background:var(--ek-surface);border:1px solid var(--ek-border);border-left:5px solid var(--ek-option-border);border-radius:var(--ek-option-radius);line-height:1.6}' +
      '.ekkap-quiz .ek-review-right{border-left-color:var(--ek-right-border)}' +
      '.ekkap-quiz .ek-review-wrong{border-left-color:var(--ek-wrong-border)}';
    document.head.appendChild(st);
  }

  function categoriesOf(bank) {
    var seen = {}, list = [];
    bank.questions.forEach(function (q) {
      if (!seen[q.category]) { seen[q.category] = 0; list.push(q.category); }
      seen[q.category]++;
    });
    return list.map(function (name) { return { name: name, count: seen[name] }; });
  }
  function poolOf(bank, category) {
    return bank.questions.filter(function (q) {
      return !category || category === 'all' || q.category === category;
    });
  }

  function showSetup(root, bank, preset) {
    var cats = categoriesOf(bank);
    root.innerHTML =
      '<h3>☕ এক কাপ ইতিহাস কুইজ</h3>' +
      '<div class="ek-meta"><span>প্রশ্ন ব্যাংকে মোট ' + bn(bank.questions.length) +
      'টি প্রশ্ন · নিজের মতো করে কুইজ সাজিয়ে নিন</span></div>' +
      '<div class="ek-grid">' +
      '<label>বিভাগ<select class="ek-category">' +
      '<option value="all">সব বিভাগ (' + bn(bank.questions.length) + 'টি)</option>' +
      cats.map(function (c) {
        return '<option value="' + esc(c.name) + '">' + esc(c.name) +
          ' (' + bn(c.count) + 'টি)</option>';
      }).join('') + '</select></label>' +
      '<label>প্রশ্নের সংখ্যা<select class="ek-count"></select></label>' +
      '<label>মোড<select class="ek-mode">' +
      '<option value="practice">অনুশীলন — সাথে সাথে উত্তর ও ব্যাখ্যা</option>' +
      '<option value="exam">পরীক্ষা — শেষে ফলাফল ও পর্যালোচনা</option>' +
      '</select></label>' +
      '<label>টাইমার<select class="ek-timer-sel">' +
      '<option value="0">বন্ধ</option>' +
      '<option value="30">প্রতি প্রশ্নে ৩০ সেকেন্ড</option>' +
      '<option value="60">প্রতি প্রশ্নে ৬০ সেকেন্ড</option>' +
      '<option value="120">প্রতি প্রশ্নে ২ মিনিট</option>' +
      '</select></label></div>' +
      '<div class="ek-note">প্রশ্ন এলোমেলোভাবে আসবে। শেষে স্কোর, পর্যালোচনা ও ডাউনলোডযোগ্য রিপোর্ট পাবেন। কোনো লিডারবোর্ড নেই — ফলাফল শুধু আপনার ব্রাউজারেই থাকে।</div>' +
      '<div class="ek-actions"><button type="button" class="ek-btn ek-start">কুইজ শুরু করুন ▶</button></div>';

    var catSel = root.querySelector('.ek-category');
    var countSel = root.querySelector('.ek-count');
    var modeSel = root.querySelector('.ek-mode');
    var timerSel = root.querySelector('.ek-timer-sel');
    if (preset.category && poolOf(bank, preset.category).length) catSel.value = preset.category;
    if (preset.mode === 'exam' || preset.mode === 'practice') modeSel.value = preset.mode;
    timerSel.value = String(preset.timer == null ? 30 : preset.timer);
    if (timerSel.value === '') timerSel.value = '30';

    function rebuildCounts() {
      var pool = poolOf(bank, catSel.value).length;
      var wanted = preset.count || 10;
      var options = [5, 10, 15, 20].filter(function (n) { return n < pool; });
      countSel.innerHTML = options.map(function (n) {
        return '<option value="' + n + '">' + bn(n) + 'টি প্রশ্ন</option>';
      }).join('') + '<option value="all">সবগুলো (' + bn(pool) + 'টি)</option>';
      countSel.value = options.indexOf(wanted) >= 0 ? String(wanted) : 'all';
    }
    rebuildCounts();
    catSel.addEventListener('change', rebuildCounts);
    root.querySelector('.ek-start').addEventListener('click', function () {
      startQuiz(root, bank, {
        category: catSel.value,
        count: countSel.value === 'all' ? 'all' : parseInt(countSel.value, 10),
        mode: modeSel.value,
        timer: parseInt(timerSel.value, 10) || 0
      });
    });
  }

  function startQuiz(root, bank, settings) {
    var pool = poolOf(bank, settings.category);
    if (!pool.length) pool = bank.questions;
    var total = settings.count === 'all' ? pool.length
      : Math.min(settings.count || 10, pool.length);
    var questions = shuffle(pool).slice(0, total);
    var state = {
      index: 0, score: 0, records: [], answered: false,
      startedAt: Date.now(), questionStartedAt: Date.now(),
      timerId: null, deadline: 0
    };

    function stopTimer() {
      if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    }
    function renderQuestion() {
      stopTimer();
      if (state.index >= questions.length) return finish();
      state.answered = false;
      state.questionStartedAt = Date.now();
      var q = questions[state.index];
      var pct = Math.round((state.index / questions.length) * 100);
      root.innerHTML =
        '<h3>☕ এক কাপ ইতিহাস কুইজ</h3>' +
        '<div class="ek-meta"><span>প্রশ্ন ' + bn(state.index + 1) + ' / ' +
        bn(questions.length) + ' · ' + esc(q.category) +
        (settings.mode === 'practice' ? ' · স্কোর: ' + bn(state.score) : ' · পরীক্ষা মোড') +
        '</span>' +
        (settings.timer ? '<span class="ek-timer" aria-live="off">⏱ ' +
          fmtTime(settings.timer) + '</span>' : '') + '</div>' +
        '<div class="ek-progress"><i style="width:' + pct + '%"></i></div>' +
        '<div class="ek-q">' + esc(q.question) + '</div>' +
        q.options.map(function (opt, i) {
          return '<button type="button" data-i="' + i + '">' + esc(opt) + '</button>';
        }).join('') +
        '<div class="ek-note" aria-live="polite"></div>' +
        '<div class="ek-actions"><button type="button" class="ek-btn-ghost ek-quit">কুইজ বন্ধ করুন</button></div>';
      root.querySelectorAll('button[data-i]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          answer(parseInt(btn.getAttribute('data-i'), 10), false);
        });
      });
      root.querySelector('.ek-quit').addEventListener('click', function () {
        stopTimer();
        showSetup(root, bank, settings);
      });
      if (settings.timer) startTimer(q);
    }
    function startTimer(q) {
      state.deadline = Date.now() + settings.timer * 1000;
      var pill = root.querySelector('.ek-timer');
      state.timerId = setInterval(function () {
        var left = Math.ceil((state.deadline - Date.now()) / 1000);
        if (pill) {
          pill.textContent = '⏱ ' + fmtTime(left);
          pill.className = 'ek-timer' + (left <= 10 ? ' ek-timer-low' : '');
        }
        if (left <= 0) answer(-1, true);
      }, 250);
    }
    function answer(picked, timedOut) {
      if (state.answered) return;
      state.answered = true;
      stopTimer();
      var q = questions[state.index];
      var correct = picked === q.answerIndex;
      if (correct) state.score++;
      state.records.push({
        question: q, picked: picked, correct: correct, timedOut: !!timedOut,
        seconds: Math.round((Date.now() - state.questionStartedAt) / 1000)
      });
      if (settings.mode === 'exam') {
        state.index++;
        renderQuestion();
        return;
      }
      var buttons = root.querySelectorAll('button[data-i]');
      buttons.forEach(function (btn, i) {
        btn.disabled = true;
        if (i === q.answerIndex) btn.className = 'ek-right';
        else if (i === picked) btn.className = 'ek-wrong';
      });
      root.querySelector('.ek-note').innerHTML =
        (timedOut ? '⏰ সময় শেষ! সঠিক উত্তর: <b>' + esc(q.options[q.answerIndex]) + '</b>। '
          : correct ? '✅ সঠিক উত্তর! '
          : '❌ সঠিক উত্তর: <b>' + esc(q.options[q.answerIndex]) + '</b>। ') +
        esc(q.explanation || '');
      var quit = root.querySelector('.ek-quit');
      if (quit) quit.remove();
      var next = document.createElement('button');
      next.type = 'button';
      next.className = 'ek-btn';
      next.textContent = state.index + 1 < questions.length ? 'পরের প্রশ্ন →' : 'ফলাফল দেখুন';
      next.addEventListener('click', function () { state.index++; renderQuestion(); });
      root.querySelector('.ek-actions').appendChild(next);
    }
    function finish() {
      stopTimer();
      var elapsed = Math.round((Date.now() - state.startedAt) / 1000);
      var wrong = state.records.filter(function (r) { return !r.correct && !r.timedOut; }).length;
      var skipped = state.records.filter(function (r) { return r.timedOut; }).length;
      var pct = questions.length ? Math.round((state.score / questions.length) * 100) : 0;
      var catLabel = settings.category === 'all' ? 'সব বিভাগ' : settings.category;
      root.innerHTML =
        '<h3>☕ এক কাপ ইতিহাস কুইজ</h3>' +
        '<div class="ek-q">আপনার স্কোর: ' + bn(state.score) + ' / ' +
        bn(questions.length) + ' (' + bn(pct) + '%)</div>' +
        '<div class="ek-note">' +
        (pct === 100 ? 'অসাধারণ! সব উত্তর সঠিক। 🎉'
          : pct >= 50 ? 'ভালো করেছেন! আরও পড়তে থাকুন। 📚'
          : 'চেষ্টা চালিয়ে যান — ইতিহাসের আরও এক কাপ হোক! ☕') + '</div>' +
        '<div class="ek-stats">' +
        '<span class="ek-stat">বিভাগ: ' + esc(catLabel) + '</span>' +
        '<span class="ek-stat">মোড: ' + (settings.mode === 'exam' ? 'পরীক্ষা' : 'অনুশীলন') + '</span>' +
        '<span class="ek-stat">✅ সঠিক: ' + bn(state.score) + '</span>' +
        '<span class="ek-stat">❌ ভুল: ' + bn(wrong) + '</span>' +
        (skipped ? '<span class="ek-stat">⏰ সময় শেষ: ' + bn(skipped) + '</span>' : '') +
        '<span class="ek-stat">⏱ মোট সময়: ' + fmtTime(elapsed) + '</span></div>' +
        '<div class="ek-actions">' +
        '<button type="button" class="ek-btn ek-report">📄 রিপোর্ট ডাউনলোড করুন</button>' +
        '<button type="button" class="ek-btn-ghost ek-again">আবার খেলুন</button>' +
        '<button type="button" class="ek-btn-ghost ek-new">নতুন কুইজ সাজান</button></div>' +
        '<h3 style="margin-top:20px">পর্যালোচনা</h3>' +
        state.records.map(function (r, i) {
          return '<div class="ek-review ' + (r.correct ? 'ek-review-right' : 'ek-review-wrong') + '">' +
            '<b>' + bn(i + 1) + '. ' + esc(r.question.question) + '</b><br>' +
            (r.correct ? '✅ আপনার উত্তর: ' + esc(r.question.options[r.picked])
              : r.timedOut ? '⏰ সময় শেষ — উত্তর দেওয়া হয়নি'
              : '❌ আপনার উত্তর: ' + esc(r.question.options[r.picked])) +
            (r.correct ? '' : '<br>সঠিক উত্তর: <b>' +
              esc(r.question.options[r.question.answerIndex]) + '</b>') +
            '<br>' + esc(r.question.explanation || '') +
            '<br><small>' + esc(r.question.category) + ' · সময়: ' +
            bn(r.seconds) + ' সেকেন্ড</small></div>';
        }).join('');
      root.querySelector('.ek-report').addEventListener('click', function () {
        downloadReport(settings, state, elapsed, pct);
      });
      root.querySelector('.ek-again').addEventListener('click', function () {
        startQuiz(root, bank, settings);
      });
      root.querySelector('.ek-new').addEventListener('click', function () {
        showSetup(root, bank, settings);
      });
    }
    renderQuestion();
  }

  function downloadReport(settings, state, elapsed, pct) {
    var now = new Date();
    var catLabel = settings.category === 'all' ? 'সব বিভাগ' : settings.category;
    var rows = state.records.map(function (r, i) {
      return '<div class="q ' + (r.correct ? 'right' : 'wrong') + '">' +
        '<p><b>' + bn(i + 1) + '. ' + esc(r.question.question) + '</b></p>' +
        '<p>' + (r.correct ? '✅ আপনার উত্তর: ' + esc(r.question.options[r.picked])
          : r.timedOut ? '⏰ সময় শেষ — উত্তর দেওয়া হয়নি'
          : '❌ আপনার উত্তর: ' + esc(r.question.options[r.picked])) + '</p>' +
        (r.correct ? '' : '<p>সঠিক উত্তর: <b>' +
          esc(r.question.options[r.question.answerIndex]) + '</b></p>') +
        '<p>' + esc(r.question.explanation || '') + '</p>' +
        '<p class="meta">' + esc(r.question.category) + ' · ' +
        esc(r.question.difficulty || '') + ' · সময়: ' + bn(r.seconds) + ' সেকেন্ড</p></div>';
    }).join('');
    var html = '<!doctype html>\n<html lang="bn"><head><meta charset="utf-8">' +
      '<title>এক কাপ ইতিহাস কুইজ — রিপোর্ট</title><style>' +
      'body{font-family:system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#2b2118;background:#fffaf0;line-height:1.6}' +
      'h1{font-size:1.5em}.meta{color:#7a6a58;font-size:.9em}' +
      '.q{background:#fff;border:1px solid #d8cfc0;border-left:5px solid #c9b896;border-radius:9px;padding:12px 16px;margin:12px 0}' +
      '.right{border-left-color:#5a9e4b}.wrong{border-left-color:#c0504d}' +
      '@media print{body{background:#fff}}</style></head><body>' +
      '<h1>☕ এক কাপ ইতিহাস কুইজ — রিপোর্ট</h1>' +
      '<p class="meta">তারিখ: ' + esc(now.toLocaleString('bn-BD')) + '<br>' +
      'বিভাগ: ' + esc(catLabel) + ' · মোড: ' +
      (settings.mode === 'exam' ? 'পরীক্ষা' : 'অনুশীলন') +
      ' · টাইমার: ' + (settings.timer ? 'প্রতি প্রশ্নে ' + bn(settings.timer) + ' সেকেন্ড' : 'বন্ধ') +
      '<br>স্কোর: <b>' + bn(state.score) + ' / ' + bn(state.records.length) +
      ' (' + bn(pct) + '%)</b> · মোট সময়: ' + fmtTime(elapsed) + '</p>' +
      rows +
      '<p class="meta">উৎস: <a href="https://ekkapitihas.blogspot.com/p/blog-page_16.html">এক কাপ ইতিহাস — কুইজ</a>' +
      ' · প্রশ্ন ব্যাংক: github.com/easinarafat81/ekkapitihas-quiz-bank · widget v' + VERSION + '</p>' +
      '</body></html>';
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var stamp = now.getFullYear() +
      ('0' + (now.getMonth() + 1)).slice(-2) + ('0' + now.getDate()).slice(-2) +
      '-' + ('0' + now.getHours()).slice(-2) + ('0' + now.getMinutes()).slice(-2);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'ekkap-quiz-report-' + stamp + '.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  function init() {
    var root = document.getElementById('ekkap-quiz') ||
      document.querySelector('[data-ekkap-quiz]');
    if (!root) return;
    injectStyles();
    root.classList.add('ekkap-quiz');
    root.textContent = 'কুইজ লোড হচ্ছে…';
    var preset = {
      category: root.getAttribute('data-category') || 'all',
      count: parseInt(root.getAttribute('data-count'), 10) || 10,
      mode: root.getAttribute('data-mode') || 'practice',
      timer: root.hasAttribute('data-timer')
        ? parseInt(root.getAttribute('data-timer'), 10) || 0 : 30
    };
    fetch(root.getAttribute('data-bank-url') || BANK_URL)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (bank) {
        if (root.getAttribute('data-autostart') === 'true') {
          startQuiz(root, bank, preset);
        } else {
          showSetup(root, bank, preset);
        }
      })
      .catch(function () {
        root.textContent = 'দুঃখিত, প্রশ্ন ব্যাংক লোড করা যায়নি। পরে আবার চেষ্টা করুন।';
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
