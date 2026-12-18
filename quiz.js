/* এক কাপ ইতিহাস — history quiz widget v3.1.0 (premium archive edition)
   Archive / manuscript / old-paper design. Features: category, count,
   difficulty, mode (practice|exam), per-question timer, points + time
   bonus, streaks, lifelines (50:50, +15s), daily challenge (seeded),
   personal stats + achievements, resume-after-reload (light browser
   cache of the in-progress quiz + last settings, 24h), keyboard play,
   sound toggle, dark archive mode, font-size toggle, confetti, review,
   retry-wrong, HTML report download, PNG share-card download,
   copy-result. Static only: no leaderboard, no login, no backend;
   personal stats and progress never leave the reader's browser.

   Usage (in a post/page, not in the theme):
     <div id="ekkap-quiz" data-count="10" data-mode="practice" data-timer="30"></div>
     <script src="https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/quiz.js" defer></script>
   Optional: data-category, data-difficulty (easy|medium|hard),
   data-autostart="true", data-bank-url="...".

   Design tokens: override CSS variables on the container, e.g.
     #ekkap-quiz{--ek-accent:#14532d;--ek-gold:#b8860b;--ek-radius:16px}
   Tokens: --ek-paper --ek-paper-2 --ek-surface --ek-ink --ek-muted
   --ek-accent --ek-accent-ink --ek-gold --ek-seal --ek-border
   --ek-option-border --ek-hover --ek-right-bg --ek-right-border
   --ek-wrong-bg --ek-wrong-border --ek-timer-bg --ek-timer-ink
   --ek-radius --ek-option-radius --ek-font --ek-display-font
   --ek-max-width --ek-pad --ek-shadow
*/
(function () {
  'use strict';
  var BANK_URL = 'https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/questions.json';
  var VERSION = '3.1.0';
  var LETTERS = ['ক', 'খ', 'গ', 'ঘ'];
  var ACHIEVEMENTS = {
    first: { icon: '📜', label: 'প্রথম নথি — প্রথম কুইজ শেষ' },
    perfect: { icon: '👑', label: 'নিখুঁত পাণ্ডুলিপি — সব উত্তর সঠিক' },
    streak5: { icon: '🔥', label: 'ধারাবাহিক আগুন — টানা ৫টি সঠিক' },
    speedster: { icon: '⚡', label: 'দ্রুত লেখক — দ্রুত ও নির্ভুল' },
    scholar: { icon: '🏺', label: 'আর্কাইভ পণ্ডিত — মোট ২৫টি সঠিক উত্তর' },
    daily: { icon: '☕', label: 'দৈনিক আড্ডা — আজকের চ্যালেঞ্জ শেষ' }
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function sourceHTML(q) {     if (!q || !q.sourceUrl) return '';     var label = q.sourceTitle ? '📖 মূল লেখা: ' + esc(q.sourceTitle) : '📖 মূল লেখাটি পড়ুন';     return '<p class="ekkap-quiz-source"><a href="' + esc(q.sourceUrl) + '" target="_blank" rel="noopener">' + label + ' ↗</a></p>';   }   f
    function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; });
  }
  function fmtTime(totalSeconds) {
    var s = Math.max(0, Math.round(totalSeconds));
    return bn(Math.floor(s / 60)) + ':' + bn(('0' + (s % 60)).slice(-2));
  }
  function shuffle(list, rng) {
    var a = list.slice(), rand = rng || Math.random;
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function seededRng(seedText) {
    var h = 2166136261;
    for (var i = 0; i < seedText.length; i++) {
      h ^= seedText.charCodeAt(i); h = Math.imul(h, 16777619);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 15), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return ((h ^= h >>> 16) >>> 0) / 4294967296;
    };
  }
  function dateKey(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) +
      '-' + ('0' + d.getDate()).slice(-2);
  }
  function loadJSON(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key));
      return v && typeof v === 'object' ? v : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function removeKey(key) {
    try { localStorage.removeItem(key); } catch (e) {}
  }
  var prefs = loadJSON('ekkapQuizPrefs', { sound: false, dark: false, fontLg: false });
  var stats = loadJSON('ekkapQuizStats', {
    played: 0, totalCorrect: 0, totalQuestions: 0, bestPct: 0,
    bestPoints: 0, achievements: [], lastDaily: '', dailyStreak: 0
  });
  function savedProgress() {
    var p = loadJSON('ekkapQuizProgress', null);
    if (!p || !p.questionIds || !p.questionIds.length) return null;
    if (Date.now() - (p.savedAt || 0) > 24 * 60 * 60 * 1000) {
      removeKey('ekkapQuizProgress');
      return null;
    }
    return p;
  }

  var audioCtx = null;
  function tone(freq, delay, dur) {
    if (!prefs.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, audioCtx.currentTime + delay);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(audioCtx.currentTime + delay);
      o.stop(audioCtx.currentTime + delay + dur);
    } catch (e) {}
  }
  function sound(kind) {
    if (kind === 'right') { tone(660, 0, 0.15); tone(880, 0.12, 0.2); }
    else if (kind === 'wrong') { tone(220, 0, 0.25); }
    else if (kind === 'finish') { tone(523, 0, 0.18); tone(659, 0.15, 0.18); tone(784, 0.3, 0.3); }
    else if (kind === 'tick') { tone(990, 0, 0.06); }
  }

  function injectStyles() {
    if (document.getElementById('ekkap-quiz-style')) return;
    var st = document.createElement('style');
    st.id = 'ekkap-quiz-style';
    st.textContent =
      '.ekkap-quiz{--ek-paper:#fbf3dd;--ek-paper-2:#ecd9ae;--ek-surface:rgba(255,252,244,.88);--ek-ink:#2b2118;--ek-muted:#7a6248;--ek-accent:#5d3a1a;--ek-accent-ink:#fff7e6;--ek-gold:#b08d57;--ek-seal:#9b2c2c;--ek-border:#b08d57;--ek-option-border:#c9b896;--ek-hover:#f3e5c3;--ek-right-bg:#e2efd2;--ek-right-border:#5a7d3c;--ek-wrong-bg:#f6d9d2;--ek-wrong-border:#9b2c2c;--ek-timer-bg:#f3e5c3;--ek-timer-ink:#5d3a1a;--ek-radius:8px 20px 8px 20px;--ek-option-radius:6px 14px 6px 14px;--ek-font:inherit;--ek-display-font:Georgia,"Noto Serif Bengali","Hind Siliguri",serif;--ek-max-width:680px;--ek-pad:24px;--ek-shadow:0 18px 42px rgba(59,42,20,.20),inset 0 0 0 4px rgba(176,141,87,.16),inset 0 0 60px rgba(146,104,47,.14);' +
      'position:relative;overflow:hidden;font-family:var(--ek-font);max-width:var(--ek-max-width);margin:1em auto;padding:var(--ek-pad);border:1px solid var(--ek-border);border-radius:var(--ek-radius);color:var(--ek-ink);box-shadow:var(--ek-shadow);' +
      'background:radial-gradient(ellipse at 18% 8%,rgba(146,104,47,.20),transparent 55%),radial-gradient(ellipse at 88% 92%,rgba(101,67,33,.18),transparent 52%),repeating-linear-gradient(0deg,rgba(120,85,40,.045) 0 1px,transparent 1px 28px),linear-gradient(160deg,var(--ek-paper),var(--ek-paper-2))}' +
      '.ekkap-quiz.ek-dark{--ek-paper:#241a12;--ek-paper-2:#17100b;--ek-surface:rgba(43,32,22,.92);--ek-ink:#f0e2c4;--ek-muted:#c4a97e;--ek-accent:#c9a227;--ek-accent-ink:#241a12;--ek-gold:#c9a227;--ek-seal:#e08a7a;--ek-border:#8a6d3b;--ek-option-border:#6e5732;--ek-hover:#38291a;--ek-right-bg:#2e4023;--ek-right-border:#8fbf6a;--ek-wrong-bg:#4a2620;--ek-wrong-border:#e08a7a;--ek-timer-bg:#38291a;--ek-timer-ink:#f0e2c4;--ek-shadow:0 18px 42px rgba(0,0,0,.45),inset 0 0 0 4px rgba(201,162,39,.14),inset 0 0 60px rgba(0,0,0,.35)}' +
      '.ekkap-quiz.ek-font-lg{font-size:1.13em}' +
      '.ekkap-quiz:before,.ekkap-quiz:after{content:"❦";position:absolute;color:var(--ek-gold);opacity:.55;font-size:20px;pointer-events:none}' +
      '.ekkap-quiz:before{top:8px;left:12px}.ekkap-quiz:after{bottom:8px;right:12px;transform:rotate(180deg)}' +
      '.ekkap-quiz .ek-seal{position:absolute;top:16px;right:18px;width:74px;height:74px;border:2px double var(--ek-seal);border-radius:50%;color:var(--ek-seal);opacity:.62;transform:rotate(-12deg);display:flex;align-items:center;justify-content:center;text-align:center;font-size:10px;line-height:1.35;font-weight:700;letter-spacing:.04em;pointer-events:none;mix-blend-mode:multiply}' +
      '.ekkap-quiz.ek-dark .ek-seal{mix-blend-mode:normal}' +
      '.ekkap-quiz .ek-head{text-align:center;margin:2px 70px 6px}' +
      '.ekkap-quiz h3{margin:0;font-family:var(--ek-display-font);font-size:1.45em;color:var(--ek-ink);letter-spacing:.01em}' +
      '.ekkap-quiz .ek-orn{color:var(--ek-gold);letter-spacing:.35em;margin:4px 0 2px;font-size:.85em}' +
      '.ekkap-quiz .ek-catalog{font-family:ui-monospace,Menlo,monospace;font-size:.72em;color:var(--ek-muted);letter-spacing:.08em;text-transform:uppercase}' +
      '.ekkap-quiz .ek-tools{display:flex;gap:6px;justify-content:center;margin:10px 0 2px}' +
      '.ekkap-quiz .ek-tool{width:auto;margin:0;padding:4px 11px;font-size:.85em;background:transparent;border:1px solid var(--ek-option-border);border-radius:999px}' +
      '.ekkap-quiz .ek-resume{border:2px dashed var(--ek-gold);border-radius:var(--ek-option-radius);background:var(--ek-surface);padding:14px 16px;margin:14px 0;line-height:1.6}' +
      '.ekkap-quiz .ek-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;color:var(--ek-muted);font-size:.9em;margin:12px 0}' +
      '.ekkap-quiz .ek-pill{background:var(--ek-timer-bg);color:var(--ek-timer-ink);border:1px solid var(--ek-option-border);border-radius:999px;padding:2px 12px;font-weight:700}' +
      '.ekkap-quiz .ek-timer-low{background:var(--ek-wrong-bg);color:var(--ek-wrong-border)}' +
      '.ekkap-quiz .ek-progress{height:9px;border-radius:999px;background:var(--ek-hover);border:1px solid var(--ek-option-border);overflow:hidden;margin:0 0 14px}' +
      '.ekkap-quiz .ek-progress i{display:block;height:100%;background:linear-gradient(90deg,var(--ek-gold),var(--ek-accent));border-radius:999px;transition:width .35s}' +
      '.ekkap-quiz .ek-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}' +
      '@media(max-width:560px){.ekkap-quiz .ek-grid{grid-template-columns:1fr}.ekkap-quiz .ek-head{margin-right:56px}.ekkap-quiz .ek-seal{width:58px;height:58px;font-size:8px}}' +
      '.ekkap-quiz label{display:block;font-weight:600;font-size:.95em}' +
      '.ekkap-quiz select{display:block;width:100%;margin-top:6px;padding:10px;border:1px solid var(--ek-option-border);border-radius:var(--ek-option-radius);background:var(--ek-surface);color:var(--ek-ink)!important;font:inherit}' +
      '.ekkap-quiz .ek-q{font-family:var(--ek-display-font);font-size:1.22em;font-weight:700;line-height:1.55;margin:12px 0 16px}' +
      '.ekkap-quiz button{display:block;width:100%;text-align:left;margin:9px 0;padding:12px 14px;border:1px dashed var(--ek-option-border);border-radius:var(--ek-option-radius);background:var(--ek-surface);color:var(--ek-ink)!important;cursor:pointer;font:inherit;transition:transform .15s,box-shadow .15s,background .15s}' +
      '.ekkap-quiz button:hover:not(:disabled){background:var(--ek-hover);transform:translateY(-1px);box-shadow:0 6px 16px rgba(59,42,20,.16)}' +
      '.ekkap-quiz button:disabled{cursor:default;opacity:1;color:var(--ek-ink)!important;-webkit-text-fill-color:var(--ek-ink)}' +
      '.ekkap-quiz .ek-letter{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;margin-right:10px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#c05a4d,var(--ek-seal));color:#fff7e6;font-weight:700;font-size:.9em;box-shadow:inset 0 0 0 2px rgba(255,247,230,.35)}' +
      '.ekkap-quiz .ek-right{background:var(--ek-right-bg)!important;border:1px solid var(--ek-right-border)}' +
      '.ekkap-quiz .ek-wrong{background:var(--ek-wrong-bg)!important;border:1px solid var(--ek-wrong-border)}' +
      '.ekkap-quiz .ek-eliminated{opacity:.32!important;text-decoration:line-through}' +
      '.ekkap-quiz .ek-stamp{display:inline-block;margin-left:10px;padding:1px 10px;border:2px solid var(--ek-right-border);border-radius:4px;color:var(--ek-right-border);font-weight:800;transform:rotate(-4deg);font-size:.85em}' +
      '.ekkap-quiz .ek-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}' +
      '.ekkap-quiz .ek-btn{width:auto;background:linear-gradient(160deg,var(--ek-accent),var(--ek-accent))!important;color:var(--ek-accent-ink)!important;-webkit-text-fill-color:var(--ek-accent-ink);border:1px solid var(--ek-gold);text-align:center;font-weight:700;letter-spacing:.02em}' +
      '.ekkap-quiz .ek-btn-ghost{width:auto;background:transparent;text-align:center}' +
      '.ekkap-quiz .ek-life{width:auto;padding:7px 13px;font-size:.9em;border-style:solid}' +
      '.ekkap-quiz .ek-note{margin:12px 0;line-height:1.65}' +
      '.ekkap-quiz .ek-stats{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}' +
      '.ekkap-quiz .ek-stat{background:var(--ek-surface);border:1px solid var(--ek-option-border);border-radius:var(--ek-option-radius);padding:8px 12px;font-size:.92em}' +
      '.ekkap-quiz .ek-badges{font-size:1.25em;letter-spacing:.18em}' +
      '.ekkap-quiz .ek-cert{border:3px double var(--ek-gold);border-radius:var(--ek-radius);padding:18px;text-align:center;margin:14px 0;background:var(--ek-surface)}' +
      '.ekkap-quiz .ek-ring{width:132px;height:132px;margin:6px auto}' +
      '.ekkap-quiz .ek-ring circle{fill:none;stroke-width:10}' +
      '.ekkap-quiz .ek-ring .ek-ring-bg{stroke:var(--ek-hover)}' +
      '.ekkap-quiz .ek-ring .ek-ring-fg{stroke:var(--ek-gold);stroke-linecap:round;transform:rotate(-90deg);transform-origin:center;transition:stroke-dashoffset 1s ease}' +
      '.ekkap-quiz .ek-ring text{fill:var(--ek-ink);font-family:var(--ek-display-font);font-weight:700}' +
      '.ekkap-quiz .ek-review{margin:10px 0;padding:12px 14px;background:var(--ek-surface);border:1px solid var(--ek-option-border);border-left:5px solid var(--ek-gold);border-radius:var(--ek-option-radius);line-height:1.65}' +
      '.ekkap-quiz .ek-review-right{border-left-color:var(--ek-right-border)}' +
      '.ekkap-quiz .ek-review-wrong{border-left-color:var(--ek-wrong-border)}' +
      '.ekkap-quiz .ek-confetti{position:absolute;inset:0;pointer-events:none;overflow:hidden}' +
      '.ekkap-quiz .ek-confetti i{position:absolute;top:-12px;width:8px;height:13px;opacity:.9;animation:ek-fall 2.8s ease-in forwards}' +
      '@keyframes ek-fall{to{transform:translateY(560px) rotate(640deg);opacity:0}}' +
      '@media(prefers-reduced-motion:reduce){.ekkap-quiz *{animation:none!important;transition:none!important}}';
    document.head.appendChild(st);
  }

  function applyPrefs(root) {
    root.classList.toggle('ek-dark', !!prefs.dark);
    root.classList.toggle('ek-font-lg', !!prefs.fontLg);
  }
  function headerHTML() {
    return '<div class="ek-seal">এক কাপ<br>ইতিহাস<br>আর্কাইভ</div>' +
      '<div class="ek-head"><h3>☕ এক কাপ ইতিহাস কুইজ</h3>' +
      '<div class="ek-orn">❦ ─── ❦</div>' +
      '<div class="ek-catalog">Archive · Manuscript Quiz · Est. ২০২৬</div></div>' +
      '<div class="ek-tools">' +
      '<button type="button" class="ek-tool" data-tool="sound" title="শব্দ চালু/বন্ধ">' +
      (prefs.sound ? '🔊 শব্দ' : '🔇 শব্দ') + '</button>' +
      '<button type="button" class="ek-tool" data-tool="dark" title="রাতের আর্কাইভ">' +
      (prefs.dark ? '☀️ দিন' : '🌙 রাত') + '</button>' +
      '<button type="button" class="ek-tool" data-tool="font" title="লেখার আকার">' +
      (prefs.fontLg ? 'অ− ছোট' : 'অ+ বড়') + '</button></div>';
  }
  function bindTools(root) {
    applyPrefs(root);
    root.querySelectorAll('[data-tool]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tool = btn.getAttribute('data-tool');
        if (tool === 'sound') prefs.sound = !prefs.sound;
        if (tool === 'dark') prefs.dark = !prefs.dark;
        if (tool === 'font') prefs.fontLg = !prefs.fontLg;
        saveJSON('ekkapQuizPrefs', prefs);
        applyPrefs(root);
        btn.textContent = tool === 'sound' ? (prefs.sound ? '🔊 শব্দ' : '🔇 শব্দ')
          : tool === 'dark' ? (prefs.dark ? '☀️ দিন' : '🌙 রাত')
          : (prefs.fontLg ? 'অ− ছোট' : 'অ+ বড়');
        if (tool === 'sound' && prefs.sound) sound('right');
      });
    });
  }

  function categoriesOf(bank) {
    var seen = {}, list = [];
    bank.questions.forEach(function (q) {
      if (!seen[q.category]) { seen[q.category] = 0; list.push(q.category); }
      seen[q.category]++;
    });
    return list.map(function (name) { return { name: name, count: seen[name] }; });
  }
  function poolOf(bank, category, difficulty) {
    return bank.questions.filter(function (q) {
      return (!category || category === 'all' || q.category === category) &&
        (!difficulty || difficulty === 'all' || q.difficulty === difficulty);
    });
  }
  function statsHTML() {
    if (!stats.played) return '';
    var badges = stats.achievements.map(function (id) {
      return ACHIEVEMENTS[id] ? '<span title="' + esc(ACHIEVEMENTS[id].label) + '">' +
        ACHIEVEMENTS[id].icon + '</span>' : '';
    }).join('');
    return '<div class="ek-stats">' +
      '<span class="ek-stat">📚 খেলেছেন: ' + bn(stats.played) + 'টি কুইজ</span>' +
      '<span class="ek-stat">🏆 সেরা: ' + bn(stats.bestPct) + '% · ' + bn(stats.bestPoints) + ' পয়েন্ট</span>' +
      '<span class="ek-stat">🎯 মোট সঠিক: ' + bn(stats.totalCorrect) + '/' + bn(stats.totalQuestions) + '</span>' +
      (stats.dailyStreak ? '<span class="ek-stat">🔥 দৈনিক ধারাবাহিকতা: ' + bn(stats.dailyStreak) + ' দিন</span>' : '') +
      (badges ? '<span class="ek-stat ek-badges">' + badges + '</span>' : '') + '</div>';
  }

  function showSetup(root, bank, preset) {
    if (preset.isInit) {
      var last = loadJSON('ekkapQuizLastSettings', null);
      if (last) {
        preset = {
          category: last.category || preset.category,
          difficulty: last.difficulty || preset.difficulty,
          count: last.count || preset.count,
          mode: last.mode || preset.mode,
          timer: last.timer == null ? preset.timer : last.timer
        };
      }
    }
    var cats = categoriesOf(bank);
    var today = dateKey(new Date());
    var dailyDone = stats.lastDaily === today;
    var saved = savedProgress();
    var resumeHTML = '';
    if (saved) {
      resumeHTML = '<div class="ek-resume">📌 <b>অসমাপ্ত কুইজ আছে!</b> প্রশ্ন ' +
        bn(Math.min(saved.index + 1, saved.questionIds.length)) + ' / ' +
        bn(saved.questionIds.length) + ' · ⭐ ' + bn(saved.points || 0) + ' পয়েন্ট · স্কোর ' +
        bn(saved.score || 0) + '<br>রিলোড হলেও যেখানে ছিলেন সেখান থেকেই আবার শুরু করতে পারবেন।' +
        '<div class="ek-actions">' +
        '<button type="button" class="ek-btn ek-resume-btn">▶ যেখান থেকে ছেড়েছিলেন সেখান থেকে শুরু</button>' +
        '<button type="button" class="ek-btn-ghost ek-discard-btn">মুছে ফেলুন</button></div></div>';
    }
    root.innerHTML = headerHTML() +
      '<div class="ek-meta"><span>প্রশ্ন ব্যাংকে মোট ' + bn(bank.questions.length) +
      'টি প্রশ্ন · পাণ্ডুলিপির পাতা উল্টে নিজের মতো কুইজ সাজান</span></div>' +
      resumeHTML + statsHTML() +
      '<div class="ek-grid">' +
      '<label>বিভাগ<select class="ek-category">' +
      '<option value="all">সব বিভাগ (' + bn(bank.questions.length) + 'টি)</option>' +
      cats.map(function (c) {
        return '<option value="' + esc(c.name) + '">' + esc(c.name) +
          ' (' + bn(c.count) + 'টি)</option>';
      }).join('') + '</select></label>' +
      '<label>প্রশ্নের সংখ্যা<select class="ek-count"></select></label>' +
      '<label>কঠিনতা<select class="ek-difficulty">' +
      '<option value="all">সব স্তর</option><option value="easy">সহজ</option>' +
      '<option value="medium">মাঝারি</option><option value="hard">কঠিন</option></select></label>' +
      '<label>মোড<select class="ek-mode">' +
      '<option value="practice">অনুশীলন — সাথে সাথে উত্তর ও ব্যাখ্যা</option>' +
      '<option value="exam">পরীক্ষা — শেষে ফলাফল ও পর্যালোচনা</option></select></label>' +
      '<label>টাইমার<select class="ek-timer-sel">' +
      '<option value="0">বন্ধ</option><option value="30">প্রতি প্রশ্নে ৩০ সেকেন্ড</option>' +
      '<option value="60">প্রতি প্রশ্নে ৬০ সেকেন্ড</option>' +
      '<option value="120">প্রতি প্রশ্নে ২ মিনিট</option></select></label></div>' +
      '<div class="ek-note">সঠিক উত্তরে ১০০ পয়েন্ট, দ্রুত উত্তর ও টানা সঠিক উত্তরে বোনাস। লাইফলাইন: ৫০:৫০ ও +১৫ সেকেন্ড (প্রতিটি একবার)। কীবোর্ডে ১–৪ চাপলেও উত্তর দেওয়া যাবে। মাঝপথে রিলোড হলেও অগ্রগতি এই ব্রাউজারে হালকা ক্যাশে থেকে যাবে। কোনো লিডারবোর্ড নেই।</div>' +
      '<div class="ek-actions">' +
      '<button type="button" class="ek-btn ek-start">কুইজ শুরু করুন ▶</button>' +
      '<button type="button" class="ek-btn-ghost ek-daily">☕ আজকের চ্যালেঞ্জ (৫টি প্রশ্ন)' +
      (dailyDone ? ' ✓ আজ শেষ' : '') + '</button></div>';
    bindTools(root);
    if (saved) {
      root.querySelector('.ek-resume-btn').addEventListener('click', function () {
        var s = saved.settings || {};
        s.resume = saved;
        startQuiz(root, bank, s);
      });
      root.querySelector('.ek-discard-btn').addEventListener('click', function () {
        removeKey('ekkapQuizProgress');
        showSetup(root, bank, preset);
      });
    }
    var catSel = root.querySelector('.ek-category');
    var countSel = root.querySelector('.ek-count');
    var diffSel = root.querySelector('.ek-difficulty');
    var modeSel = root.querySelector('.ek-mode');
    var timerSel = root.querySelector('.ek-timer-sel');
    if (preset.category && poolOf(bank, preset.category, 'all').length) catSel.value = preset.category;
    if (preset.difficulty) diffSel.value = preset.difficulty;
    if (preset.mode === 'exam' || preset.mode === 'practice') modeSel.value = preset.mode;
    timerSel.value = String(preset.timer == null ? 30 : preset.timer);
    if (timerSel.value === '') timerSel.value = '30';
    function rebuildCounts() {
      var pool = poolOf(bank, catSel.value, diffSel.value).length;
      var wanted = preset.count || 10;
      if (!pool) {
        countSel.innerHTML = '<option value="all">এই বাছাইয়ে প্রশ্ন নেই</option>';
        return;
      }
      var options = [5, 10, 15, 20].filter(function (n) { return n < pool; });
      countSel.innerHTML = options.map(function (n) {
        return '<option value="' + n + '">' + bn(n) + 'টি প্রশ্ন</option>';
      }).join('') + '<option value="all">সবগুলো (' + bn(pool) + 'টি)</option>';
      countSel.value = options.indexOf(wanted) >= 0 ? String(wanted) : 'all';
    }
    rebuildCounts();
    catSel.addEventListener('change', rebuildCounts);
    diffSel.addEventListener('change', rebuildCounts);
    root.querySelector('.ek-start').addEventListener('click', function () {
      if (!poolOf(bank, catSel.value, diffSel.value).length) return;
      startQuiz(root, bank, {
        category: catSel.value, difficulty: diffSel.value,
        count: countSel.value === 'all' ? 'all' : parseInt(countSel.value, 10),
        mode: modeSel.value, timer: parseInt(timerSel.value, 10) || 0
      });
    });
    root.querySelector('.ek-daily').addEventListener('click', function () {
      startQuiz(root, bank, {
        category: 'all', difficulty: 'all', count: 5, mode: 'practice',
        timer: 30, daily: true, seed: 'ekkap-daily-' + today
      });
    });
  }

  function startQuiz(root, bank, settings) {
    var resume = settings.resume || null;
    var rng = settings.seed ? seededRng(settings.seed) : null;
    var questions;
    if (resume) {
      var byId = {};
      bank.questions.forEach(function (q) { byId[q.id] = q; });
      questions = resume.questionIds.map(function (id, qi) {
        var q = byId[id];
        if (!q) return null;
        var copy = {};
        for (var k in q) copy[k] = q[k];
        var order = (resume.optOrders && resume.optOrders[qi]) ||
          q.options.map(function (_, i) { return i; });
        copy._opts = order.map(function (i) { return { t: q.options[i], i: i }; });
        return copy;
      }).filter(Boolean);
      if (!questions.length) { removeKey('ekkapQuizProgress'); resume = null; }
    }
    if (!resume) {
      var pool = settings.custom ? settings.custom.slice()
        : poolOf(bank, settings.category, settings.difficulty);
      if (!pool.length) pool = bank.questions;
      var total = settings.count === 'all' ? pool.length
        : Math.min(settings.count || 10, pool.length);
      questions = shuffle(pool, rng).slice(0, total).map(function (q) {
        var copy = {};
        for (var k in q) copy[k] = q[k];
        copy._opts = shuffle(q.options.map(function (t, i) { return { t: t, i: i }; }), rng);
        return copy;
      });
      if (!settings.custom && !settings.daily) {
        saveJSON('ekkapQuizLastSettings', {
          category: settings.category, difficulty: settings.difficulty,
          count: settings.count, mode: settings.mode, timer: settings.timer
        });
      }
    }
    var state = {
      index: resume ? Math.min(resume.index || 0, questions.length - 1) : 0,
      score: resume ? resume.score || 0 : 0,
      points: resume ? resume.points || 0 : 0,
      streak: resume ? resume.streak || 0 : 0,
      bestStreak: resume ? resume.bestStreak || 0 : 0,
      records: [], answered: false,
      startedAt: resume && resume.startedAt ? resume.startedAt : Date.now(),
      questionStartedAt: Date.now(), timerId: null, deadline: 0,
      fiftyUsed: resume ? !!resume.fiftyUsed : false,
      timeUsed: resume ? !!resume.timeUsed : false,
      keyHandler: null, finished: false,
      resumeFeedback: resume && resume.phase === 'feedback'
    };
    if (resume && resume.records) {
      var qById = {};
      questions.forEach(function (q) { qById[q.id] = q; });
      state.records = resume.records.map(function (r) {
        return {
          question: qById[r.id], picked: r.picked, correct: r.correct,
          timedOut: r.timedOut, seconds: r.seconds, points: r.points
        };
      }).filter(function (r) { return r.question; });
    }
    function saveProgress(phase) {
      if (state.finished) return;
      saveJSON('ekkapQuizProgress', {
        savedAt: Date.now(), phase: phase || 'question',
        settings: {
          category: settings.category, difficulty: settings.difficulty,
          count: settings.count, mode: settings.mode, timer: settings.timer,
          daily: !!settings.daily, seed: settings.seed || null,
          custom: settings.custom ? true : false
        },
        questionIds: questions.map(function (q) { return q.id; }),
        optOrders: questions.map(function (q) {
          return q._opts.map(function (o) { return o.i; });
        }),
        index: state.index, score: state.score, points: state.points,
        streak: state.streak, bestStreak: state.bestStreak,
        fiftyUsed: state.fiftyUsed, timeUsed: state.timeUsed,
        startedAt: state.startedAt,
        records: state.records.map(function (r) {
          return {
            id: r.question.id, picked: r.picked, correct: r.correct,
            timedOut: r.timedOut, seconds: r.seconds, points: r.points
          };
        })
      });
    }
    function cleanup() {
      if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
      if (state.keyHandler) {
        document.removeEventListener('keydown', state.keyHandler);
        state.keyHandler = null;
      }
    }
    function renderQuestion() {
      if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
      if (state.index >= questions.length) return finish();
      state.answered = false;
      state.questionStartedAt = Date.now();
      var q = questions[state.index];
      var pct = Math.round((state.index / questions.length) * 100);
      root.innerHTML = headerHTML() +
        '<div class="ek-meta"><span>প্রশ্ন ' + bn(state.index + 1) + ' / ' +
        bn(questions.length) + ' · ' + esc(q.category) +
        (settings.daily ? ' · ☕ আজকের চ্যালেঞ্জ' : '') +
        (settings.mode === 'practice'
          ? ' · ⭐ ' + bn(state.points) + ' পয়েন্ট' +
            (state.streak > 1 ? ' · 🔥 টানা ' + bn(state.streak) : '')
          : ' · পরীক্ষা মোড') + '</span>' +
        (settings.timer ? '<span class="ek-pill ek-timer">⏱ ' +
          fmtTime(settings.timer) + '</span>' : '') + '</div>' +
        '<div class="ek-progress" role="progressbar" aria-valuenow="' + pct +
        '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%"></i></div>' +
        '<div class="ek-q">' + esc(q.question) + '</div>' +
        q._opts.map(function (opt, pos) {
          return '<button type="button" data-i="' + opt.i + '">' +
            '<span class="ek-letter">' + LETTERS[pos] + '</span>' + esc(opt.t) + '</button>';
        }).join('') +
        '<div class="ek-note" aria-live="polite"></div>' +
        '<div class="ek-actions">' +
        '<button type="button" class="ek-life ek-fifty"' +
        (state.fiftyUsed ? ' disabled' : '') + '>🌓 ৫০:৫০</button>' +
        (settings.timer ? '<button type="button" class="ek-life ek-more-time"' +
          (state.timeUsed ? ' disabled' : '') + '>⏳ +১৫ সেকেন্ড</button>' : '') +
        '<button type="button" class="ek-btn-ghost ek-quit">কুইজ বন্ধ করুন</button></div>';
      bindTools(root);
      root.querySelectorAll('button[data-i]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          answer(parseInt(btn.getAttribute('data-i'), 10), false);
        });
      });
      root.querySelector('.ek-fifty').addEventListener('click', useFifty);
      var moreTime = root.querySelector('.ek-more-time');
      if (moreTime) moreTime.addEventListener('click', useMoreTime);
      root.querySelector('.ek-quit').addEventListener('click', function () {
        cleanup(); removeKey('ekkapQuizProgress');
        showSetup(root, bank, settings);
      });
      if (state.resumeFeedback && state.records.length > state.index) {
        state.resumeFeedback = false;
        state.answered = true;
        showFeedback(q, state.records[state.index]);
        saveProgress('feedback');
        return;
      }
      saveProgress('question');
      if (settings.timer) startTimer();
    }
    function useFifty() {
      if (state.answered || state.fiftyUsed) return;
      state.fiftyUsed = true;
      var q = questions[state.index];
      var wrong = shuffle(q._opts.filter(function (o) { return o.i !== q.answerIndex; }));
      var remove = wrong.slice(0, 2).map(function (o) { return o.i; });
      root.querySelectorAll('button[data-i]').forEach(function (btn) {
        if (remove.indexOf(parseInt(btn.getAttribute('data-i'), 10)) >= 0) {
          btn.disabled = true; btn.classList.add('ek-eliminated');
        }
      });
      var b = root.querySelector('.ek-fifty'); if (b) b.disabled = true;
      saveProgress('question');
    }
    function useMoreTime() {
      if (state.answered || state.timeUsed || !settings.timer) return;
      state.timeUsed = true;
      state.deadline += 15000;
      var b = root.querySelector('.ek-more-time'); if (b) b.disabled = true;
      saveProgress('question');
    }
    function startTimer() {
      state.deadline = Date.now() + settings.timer * 1000;
      var pill = root.querySelector('.ek-timer');
      var lastTick = settings.timer;
      state.timerId = setInterval(function () {
        var left = Math.ceil((state.deadline - Date.now()) / 1000);
        if (pill) {
          pill.textContent = '⏱ ' + fmtTime(left);
          pill.className = 'ek-pill ek-timer' + (left <= 10 ? ' ek-timer-low' : '');
        }
        if (left <= 5 && left > 0 && left !== lastTick) sound('tick');
        lastTick = left;
        if (left <= 0) answer(-1, true);
      }, 250);
    }
    function showFeedback(q, record) {
      root.querySelectorAll('button[data-i]').forEach(function (btn) {
        var i = parseInt(btn.getAttribute('data-i'), 10);
        btn.disabled = true;
        if (i === q.answerIndex) {
          btn.className = 'ek-right';
          btn.insertAdjacentHTML('beforeend', '<span class="ek-stamp">✓ সঠিক</span>');
        } else if (i === record.picked) btn.className = 'ek-wrong';
      });
      root.querySelector('.ek-note').innerHTML =
        (record.timedOut ? '⏰ সময় শেষ! সঠিক উত্তর: <b>' + esc(q.options[q.answerIndex]) + '</b>। '
          : record.correct ? '✅ সঠিক উত্তর! +' + bn(record.points) + ' পয়েন্ট। '
          : '❌ সঠিক উত্তর: <b>' + esc(q.options[q.answerIndex]) + '</b>। ') +
        esc(q.explanation || '') + sourceHTML(q);
      var actions = root.querySelector('.ek-actions');
      actions.innerHTML = '';
      var next = document.createElement('button');
      next.type = 'button'; next.className = 'ek-btn ek-next';
      next.textContent = state.index + 1 < questions.length ? 'পরের প্রশ্ন →' : 'ফলাফল দেখুন';
      next.addEventListener('click', function () { state.index++; renderQuestion(); });
      actions.appendChild(next);
    }
    function answer(picked, timedOut) {
      if (state.answered) return;
      state.answered = true;
      if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
      var q = questions[state.index];
      var correct = picked === q.answerIndex;
      var seconds = Math.round((Date.now() - state.questionStartedAt) / 1000);
      var gained = 0;
      if (correct) {
        gained = 100 + Math.min(state.streak * 10, 50);
        if (settings.timer) {
          var left = Math.max(0, (state.deadline - Date.now()) / 1000);
          gained += Math.round(50 * Math.min(left, settings.timer) / settings.timer);
        }
        state.score++; state.points += gained;
        state.streak++; state.bestStreak = Math.max(state.bestStreak, state.streak);
      } else {
        state.streak = 0;
      }
      sound(correct ? 'right' : 'wrong');
      var record = {
        question: q, picked: picked, correct: correct,
        timedOut: !!timedOut, seconds: seconds, points: gained
      };
      state.records[state.index] = record;
      if (settings.mode === 'exam') {
        state.index++;
        saveProgress('question');
        renderQuestion();
        return;
      }
      showFeedback(q, record);
      saveProgress('feedback');
      var next = root.querySelector('.ek-next');
      if (next) next.focus();
    }
    state.keyHandler = function (e) {
      if (!document.body.contains(root)) { cleanup(); return; }
      var next = root.querySelector('.ek-next');
      if (next && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next.click(); return; }
      if (state.answered || state.finished) return;
      var map = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
      var pos = map[String(e.key).toLowerCase()];
      if (pos == null) return;
      var all = root.querySelectorAll('button[data-i]');
      if (all[pos] && !all[pos].disabled) all[pos].click();
    };
    document.addEventListener('keydown', state.keyHandler);

    function finish() {
      cleanup();
      state.finished = true;
      removeKey('ekkapQuizProgress');
      var elapsed = Math.round((Date.now() - state.startedAt) / 1000);
      var wrong = state.records.filter(function (r) { return !r.correct && !r.timedOut; }).length;
      var skipped = state.records.filter(function (r) { return r.timedOut; }).length;
      var pct = questions.length ? Math.round((state.score / questions.length) * 100) : 0;
      var catLabel = settings.custom ? 'ভুলগুলো আবার'
        : settings.category === 'all' ? 'সব বিভাগ' : settings.category;
      var avg = questions.length ? elapsed / questions.length : 0;
      var unlocked = [];
      function unlock(id, cond) {
        if (cond && stats.achievements.indexOf(id) < 0) {
          stats.achievements.push(id); unlocked.push(id);
        }
      }
      stats.played++;
      stats.totalCorrect += state.score;
      stats.totalQuestions += questions.length;
      stats.bestPct = Math.max(stats.bestPct, pct);
      stats.bestPoints = Math.max(stats.bestPoints, state.points);
      unlock('first', stats.played >= 1);
      unlock('perfect', pct === 100 && questions.length >= 3);
      unlock('streak5', state.bestStreak >= 5);
      unlock('speedster', pct >= 80 && avg <= 8 && questions.length >= 5);
      unlock('scholar', stats.totalCorrect >= 25);
      if (settings.daily) {
        var today = dateKey(new Date());
        var yesterday = dateKey(new Date(Date.now() - 86400000));
        if (stats.lastDaily !== today) {
          stats.dailyStreak = stats.lastDaily === yesterday ? stats.dailyStreak + 1 : 1;
          stats.lastDaily = today;
        }
        unlock('daily', true);
      }
      saveJSON('ekkapQuizStats', stats);
      sound('finish');
      var circumference = 2 * Math.PI * 56;
      var offset = circumference * (1 - pct / 100);
      root.innerHTML = headerHTML() +
        '<div class="ek-cert"><div class="ek-catalog">Certificate of the Archive · সনদপত্র</div>' +
        '<svg class="ek-ring" viewBox="0 0 132 132" aria-label="স্কোর ' + bn(pct) + '%">' +
        '<circle class="ek-ring-bg" cx="66" cy="66" r="56"></circle>' +
        '<circle class="ek-ring-fg" cx="66" cy="66" r="56" stroke-dasharray="' +
        circumference.toFixed(1) + '" stroke-dashoffset="' + circumference.toFixed(1) + '"></circle>' +
        '<text x="66" y="64" text-anchor="middle" font-size="30">' + bn(pct) + '%</text>' +
        '<text x="66" y="88" text-anchor="middle" font-size="14">' +
        bn(state.score) + ' / ' + bn(questions.length) + '</text></svg>' +
        '<div class="ek-q" style="margin:4px 0">⭐ ' + bn(state.points) + ' পয়েন্ট</div>' +
        '<div class="ek-note">' +
        (pct === 100 ? 'অসাধারণ! পাণ্ডুলিপির প্রতিটি পাতা নির্ভুল। 👑'
          : pct >= 50 ? 'ভালো করেছেন! আর্কাইভের আরও পাতা উল্টে দেখুন। 📚'
          : 'চেষ্টা চালিয়ে যান — ইতিহাসের আরও এক কাপ হোক! ☕') + '</div>' +
        (unlocked.length ? '<div class="ek-note">🎖️ নতুন অর্জন: ' + unlocked.map(function (id) {
          return ACHIEVEMENTS[id].icon + ' ' + esc(ACHIEVEMENTS[id].label);
        }).join(' · ') + '</div>' : '') +
        '<div class="ek-catalog">— এক কাপ ইতিহাস আর্কাইভ</div></div>' +
        '<div class="ek-stats">' +
        '<span class="ek-stat">বিভাগ: ' + esc(catLabel) + '</span>' +
        '<span class="ek-stat">মোড: ' + (settings.mode === 'exam' ? 'পরীক্ষা' : 'অনুশীলন') + '</span>' +
        '<span class="ek-stat">✅ সঠিক: ' + bn(state.score) + '</span>' +
        '<span class="ek-stat">❌ ভুল: ' + bn(wrong) + '</span>' +
        (skipped ? '<span class="ek-stat">⏰ সময় শেষ: ' + bn(skipped) + '</span>' : '') +
        '<span class="ek-stat">🔥 সেরা ধারা: ' + bn(state.bestStreak) + '</span>' +
        '<span class="ek-stat">⏱ মোট সময়: ' + fmtTime(elapsed) + '</span></div>' +
        '<div class="ek-actions">' +
        '<button type="button" class="ek-btn ek-report">📄 রিপোর্ট ডাউনলোড</button>' +
        '<button type="button" class="ek-btn-ghost ek-card">🖼️ শেয়ার কার্ড (PNG)</button>' +
        '<button type="button" class="ek-btn-ghost ek-copy">📋 ফলাফল কপি করুন</button>' +
        (wrong + skipped ? '<button type="button" class="ek-btn-ghost ek-retry">↩️ ভুলগুলো আবার</button>' : '') +
        '<button type="button" class="ek-btn-ghost ek-again">আবার খেলুন</button>' +
        '<button type="button" class="ek-btn-ghost ek-new">নতুন কুইজ সাজান</button></div>' +
        '<div class="ek-note ek-copy-note" aria-live="polite"></div>' +
        '<h3 style="margin-top:20px;text-align:left">পর্যালোচনা</h3>' +
        state.records.map(function (r, i) {
          return '<div class="ek-review ' + (r.correct ? 'ek-review-right' : 'ek-review-wrong') + '">' +
            '<b>' + bn(i + 1) + '. ' + esc(r.question.question) + '</b><br>' +
            (r.correct ? '✅ আপনার উত্তর: ' + esc(r.question.options[r.picked]) +
              ' (+' + bn(r.points) + ' পয়েন্ট)'
              : r.timedOut ? '⏰ সময় শেষ — উত্তর দেওয়া হয়নি'
              : '❌ আপনার উত্তর: ' + esc(r.question.options[r.picked])) +
            (r.correct ? '' : '<br>সঠিক উত্তর: <b>' +
              esc(r.question.options[r.question.answerIndex]) + '</b>') +
            '<br>' + esc(r.question.explanation || '') + sourceHTML(r.question) +
            '<br><small>' + esc(r.question.category) + ' · সময়: ' +
            bn(r.seconds) + ' সেকেন্ড</small></div>';
        }).join('');
      bindTools(root);
      requestAnimationFrame(function () {
        var ring = root.querySelector('.ek-ring-fg');
        if (ring) ring.style.strokeDashoffset = offset.toFixed(1);
      });
      if (pct >= 80) confetti(root);
      root.querySelector('.ek-report').addEventListener('click', function () {
        downloadReport(settings, state, elapsed, pct, catLabel);
      });
      root.querySelector('.ek-card').addEventListener('click', function () {
        downloadCard(settings, state, pct, catLabel);
      });
      root.querySelector('.ek-copy').addEventListener('click', function () {
        copyResult(root, settings, state, pct, catLabel);
      });
      var retry = root.querySelector('.ek-retry');
      if (retry) retry.addEventListener('click', function () {
        var wrongQs = state.records.filter(function (r) { return !r.correct; })
          .map(function (r) { return r.question; });
        startQuiz(root, bank, {
          category: 'all', difficulty: 'all', count: 'all',
          mode: 'practice', timer: settings.timer, custom: wrongQs
        });
      });
      root.querySelector('.ek-again').addEventListener('click', function () {
        var again = {};
        for (var k in settings) again[k] = settings[k];
        delete again.seed; delete again.resume;
        startQuiz(root, bank, again);
      });
      root.querySelector('.ek-new').addEventListener('click', function () {
        showSetup(root, bank, settings);
      });
    }
    renderQuestion();
  }

  function confetti(root) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var wrap = document.createElement('div');
    wrap.className = 'ek-confetti';
    var colors = ['#b08d57', '#9b2c2c', '#5a7d3c', '#c9a227', '#5d3a1a'];
    for (var i = 0; i < 42; i++) {
      var piece = document.createElement('i');
      piece.style.left = Math.random() * 100 + '%';
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = (Math.random() * 0.7) + 's';
      piece.style.transform = 'rotate(' + Math.random() * 360 + 'deg)';
      wrap.appendChild(piece);
    }
    root.appendChild(wrap);
    setTimeout(function () { wrap.remove(); }, 3800);
  }

  function resultText(settings, state, pct, catLabel) {
    return '☕ এক কাপ ইতিহাস কুইজ\nস্কোর: ' + bn(state.score) + '/' +
      bn(state.records.length) + ' (' + bn(pct) + '%) · ⭐ ' + bn(state.points) +
      ' পয়েন্ট\nবিভাগ: ' + catLabel + ' · মোড: ' +
      (settings.mode === 'exam' ? 'পরীক্ষা' : 'অনুশীলন') +
      '\nখেলুন: https://pratnalap.blogspot.com/p/quiz.html';
  }
  function copyResult(root, settings, state, pct, catLabel) {
    var text = resultText(settings, state, pct, catLabel);
    var note = root.querySelector('.ek-copy-note');
    function done() { if (note) note.textContent = '✅ ফলাফল কপি হয়েছে — যেখানে খুশি পেস্ট করে শেয়ার করুন।'; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {
        if (note) note.textContent = text;
      }
      ta.remove();
    }
  }

  function downloadBlob(blob, filename) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function stamp() {
    var now = new Date();
    return now.getFullYear() + ('0' + (now.getMonth() + 1)).slice(-2) +
      ('0' + now.getDate()).slice(-2) + '-' +
      ('0' + now.getHours()).slice(-2) + ('0' + now.getMinutes()).slice(-2);
  }

  function downloadCard(settings, state, pct, catLabel) {
    var canvas = document.createElement('canvas');
    canvas.width = 1200; canvas.height = 630;
    var ctx = canvas.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 1200, 630);
    grad.addColorStop(0, '#fbf3dd'); grad.addColorStop(1, '#ecd9ae');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 1200, 630);
    ctx.strokeStyle = '#b08d57'; ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, 1128, 558);
    ctx.lineWidth = 2; ctx.strokeRect(56, 56, 1088, 518);
    ctx.strokeStyle = 'rgba(120,85,40,.16)'; ctx.lineWidth = 1;
    for (var y = 120; y < 560; y += 42) {
      ctx.beginPath(); ctx.moveTo(70, y); ctx.lineTo(1130, y); ctx.stroke();
    }
    ctx.strokeStyle = '#9b2c2c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(1020, 150, 72, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(1020, 150, 60, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#9b2c2c'; ctx.textAlign = 'center';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('এক কাপ', 1020, 140);
    ctx.fillText('ইতিহাস', 1020, 172);
    ctx.fillStyle = '#2b2118';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText('☕ এক কাপ ইতিহাস কুইজ', 560, 150);
    ctx.fillStyle = '#b08d57'; ctx.font = '34px Georgia, serif';
    ctx.fillText('❦ ─── ❦', 560, 205);
    ctx.fillStyle = '#2b2118'; ctx.font = 'bold 120px Georgia, serif';
    ctx.fillText(bn(pct) + '%', 560, 355);
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('স্কোর ' + bn(state.score) + '/' + bn(state.records.length) +
      ' · ⭐ ' + bn(state.points) + ' পয়েন্ট', 560, 435);
    ctx.fillStyle = '#7a6248'; ctx.font = '32px Georgia, serif';
    ctx.fillText('বিভাগ: ' + catLabel + ' · ' +
      (settings.mode === 'exam' ? 'পরীক্ষা' : 'অনুশীলন') + ' মোড', 560, 495);
    ctx.font = '26px Georgia, serif';
    ctx.fillText('pratnalap.blogspot.com/p/quiz.html', 560, 548);
    canvas.toBlob(function (blob) {
      if (blob) downloadBlob(blob, 'ekkap-quiz-card-' + stamp() + '.png');
    }, 'image/png');
  }

  function downloadReport(settings, state, elapsed, pct, catLabel) {
    var now = new Date();
    var rows = state.records.map(function (r, i) {
      return '<div class="q ' + (r.correct ? 'right' : 'wrong') + '">' +
        '<p><b>' + bn(i + 1) + '. ' + esc(r.question.question) + '</b></p>' +
        '<p>' + (r.correct ? '✅ আপনার উত্তর: ' + esc(r.question.options[r.picked]) +
          ' (+' + bn(r.points) + ' পয়েন্ট)'
          : r.timedOut ? '⏰ সময় শেষ — উত্তর দেওয়া হয়নি'
          : '❌ আপনার উত্তর: ' + esc(r.question.options[r.picked])) + '</p>' +
        (r.correct ? '' : '<p>সঠিক উত্তর: <b>' +
          esc(r.question.options[r.question.answerIndex]) + '</b></p>') +
        '<p>' + esc(r.question.explanation || '') + '</p>' + sourceHTML(r.question) +
        '<p class="meta">' + esc(r.question.category) + ' · ' +
        esc(r.question.difficulty || '') + ' · সময়: ' + bn(r.seconds) + ' সেকেন্ড</p></div>';
    }).join('');
    var html = '<!doctype html>\n<html lang="bn"><head><meta charset="utf-8">' +
      '<title>এক কাপ ইতিহাস কুইজ — রিপোর্ট</title><style>' +
      'body{font-family:Georgia,serif;max-width:760px;margin:24px auto;padding:28px;color:#2b2118;line-height:1.65;border:3px double #b08d57;border-radius:8px 20px 8px 20px;' +
      'background:radial-gradient(ellipse at 18% 8%,rgba(146,104,47,.18),transparent 55%),repeating-linear-gradient(0deg,rgba(120,85,40,.05) 0 1px,transparent 1px 28px),linear-gradient(160deg,#fbf3dd,#ecd9ae)}' +
      'h1{font-size:1.5em;text-align:center}.meta{color:#7a6248;font-size:.9em}' +
      '.q{background:rgba(255,252,244,.88);border:1px solid #c9b896;border-left:5px solid #b08d57;border-radius:6px 14px 6px 14px;padding:12px 16px;margin:12px 0}' +
      '.right{border-left-color:#5a7d3c}.wrong{border-left-color:#9b2c2c}' +
      '@media print{body{background:#fff}}</style></head><body>' +
      '<h1>☕ এক কাপ ইতিহাস কুইজ — রিপোর্ট</h1>' +
      '<p class="meta">তারিখ: ' + esc(now.toLocaleString('bn-BD')) + '<br>' +
      'বিভাগ: ' + esc(catLabel) + ' · মোড: ' +
      (settings.mode === 'exam' ? 'পরীক্ষা' : 'অনুশীলন') +
      ' · টাইমার: ' + (settings.timer ? 'প্রতি প্রশ্নে ' + bn(settings.timer) + ' সেকেন্ড' : 'বন্ধ') +
      '<br>স্কোর: <b>' + bn(state.score) + ' / ' + bn(state.records.length) +
      ' (' + bn(pct) + '%)</b> · ⭐ ' + bn(state.points) + ' পয়েন্ট · 🔥 সেরা ধারা: ' +
      bn(state.bestStreak) + ' · মোট সময়: ' + fmtTime(elapsed) + '</p>' +
      rows +
      '<p class="meta">উৎস: <a href="https://pratnalap.blogspot.com/p/quiz.html">এক কাপ ইতিহাস — কুইজ</a>' +
      ' · প্রশ্ন ব্যাংক: github.com/easinarafat81/ekkapitihas-quiz-bank · widget v' + VERSION + '</p>' +
      '</body></html>';
    downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }),
      'ekkap-quiz-report-' + stamp() + '.html');
  }

  function init() {
    var root = document.getElementById('ekkap-quiz') ||
      document.querySelector('[data-ekkap-quiz]');
    if (!root) return;
    injectStyles();
    root.classList.add('ekkap-quiz');
    applyPrefs(root);
    root.textContent = 'কুইজ লোড হচ্ছে…';
    var preset = {
      isInit: true,
      category: root.getAttribute('data-category') || 'all',
      difficulty: root.getAttribute('data-difficulty') || 'all',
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
