/* এক কাপ ইতিহাস — history quiz widget
   Loads the question bank from jsDelivr. Static only:
   no leaderboard, no login, no user data, no backend.
   Usage (in a post/page, not in the theme):
     <div id="ekkap-quiz" data-count="10"></div>
     <script src="https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/quiz.js" defer></script>
*/
(function () {
  'use strict';
  var BANK_URL = 'https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/questions.json';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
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
      '.ekkap-quiz{font-family:inherit;max-width:640px;margin:1em auto;padding:20px;border:1px solid #d8cfc0;border-radius:12px;background:#fffaf0;color:#2b2118}' +
      '.ekkap-quiz h3{margin:0 0 4px;font-size:1.25em;color:#2b2118}' +
      '.ekkap-quiz .ek-meta{opacity:.75;font-size:.9em;margin-bottom:14px}' +
      '.ekkap-quiz .ek-q{font-size:1.1em;font-weight:600;margin:10px 0 14px}' +
      '.ekkap-quiz button{display:block;width:100%;text-align:left;margin:8px 0;padding:11px 14px;border:1px solid #c9b896;border-radius:9px;background:#fff;color:#2b2118!important;cursor:pointer;font:inherit}' +
      '.ekkap-quiz button:hover:not(:disabled){background:#f3e8d2}' +
      '.ekkap-quiz button:disabled{cursor:default;opacity:1;color:#2b2118!important;-webkit-text-fill-color:#2b2118}' +
      '.ekkap-quiz .ek-right{background:#dff2d8!important;border-color:#5a9e4b}' +
      '.ekkap-quiz .ek-wrong{background:#f9dcdc!important;border-color:#c0504d}' +
      '.ekkap-quiz .ek-next{width:auto;background:#6b4a2b;color:#fff!important;-webkit-text-fill-color:#fff;border-color:#6b4a2b;text-align:center}' +
      '.ekkap-quiz .ek-note{margin:12px 0;line-height:1.6}';
    document.head.appendChild(st);
  }

  function start(root, bank) {
    var count = parseInt(root.getAttribute('data-count'), 10) || 10;
    var category = root.getAttribute('data-category');
    var pool = bank.questions.filter(function (q) {
      return !category || q.category === category;
    });
    var questions = shuffle(pool).slice(0, Math.min(count, pool.length));
    var index = 0, score = 0;

    function renderQuestion() {
      if (index >= questions.length) return renderResult();
      var q = questions[index];
      root.innerHTML =
        '<h3>☕ এক কাপ ইতিহাস কুইজ</h3>' +
        '<div class="ek-meta">প্রশ্ন ' + (index + 1) + ' / ' + questions.length +
        ' · ' + esc(q.category) + ' · স্কোর: ' + score + '</div>' +
        '<div class="ek-q">' + esc(q.question) + '</div>' +
        q.options.map(function (opt, i) {
          return '<button type="button" data-i="' + i + '">' + esc(opt) + '</button>';
        }).join('') +
        '<div class="ek-note" aria-live="polite"></div>';
      var buttons = root.querySelectorAll('button[data-i]');
      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () { answer(q, btn, buttons); });
      });
    }
    function answer(q, chosen, buttons) {
      var picked = parseInt(chosen.getAttribute('data-i'), 10);
      var correct = picked === q.answerIndex;
      if (correct) score++;
      buttons.forEach(function (btn, i) {
        btn.disabled = true;
        if (i === q.answerIndex) btn.className = 'ek-right';
        else if (btn === chosen) btn.className = 'ek-wrong';
      });
      var note = root.querySelector('.ek-note');
      note.innerHTML = (correct ? '✅ সঠিক উত্তর! ' : '❌ সঠিক উত্তর: <b>' +
        esc(q.options[q.answerIndex]) + '</b>। ') + esc(q.explanation || '');
      var next = document.createElement('button');
      next.type = 'button';
      next.className = 'ek-next';
      next.textContent = index + 1 < questions.length ? 'পরের প্রশ্ন →' : 'ফলাফল দেখুন';
      next.addEventListener('click', function () { index++; renderQuestion(); });
      root.appendChild(next);
    }
    function renderResult() {
      root.innerHTML =
        '<h3>☕ এক কাপ ইতিহাস কুইজ</h3>' +
        '<div class="ek-q">আপনার স্কোর: ' + score + ' / ' + questions.length + '</div>' +
        '<div class="ek-note">' +
        (score === questions.length ? 'অসাধারণ! সব উত্তর সঠিক। 🎉'
          : score >= questions.length / 2 ? 'ভালো করেছেন! আরও পড়তে থাকুন। 📚'
          : 'চেষ্টা চালিয়ে যান — ইতিহাসের আরও এক কাপ হোক! ☕') +
        '</div>';
      var again = document.createElement('button');
      again.type = 'button';
      again.className = 'ek-next';
      again.textContent = 'আবার খেলুন';
      again.addEventListener('click', function () { start(root, bank); });
      root.appendChild(again);
    }
    renderQuestion();
  }

  function init() {
    var root = document.getElementById('ekkap-quiz') ||
      document.querySelector('[data-ekkap-quiz]');
    if (!root) return;
    injectStyles();
    root.classList.add('ekkap-quiz');
    root.textContent = 'কুইজ লোড হচ্ছে…';
    fetch(root.getAttribute('data-bank-url') || BANK_URL)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (bank) { start(root, bank); })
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
