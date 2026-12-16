# ☕ এক কাপ ইতিহাস — Quiz Bank

Static history quiz system for **এক কাপ ইতিহাস**. The question bank lives in this GitHub repository as JSON and is served to readers through the **jsDelivr CDN**.

Live quiz page: https://ekkapitihas.blogspot.com/p/blog-page_16.html

- ✅ Question bank: [`questions.json`](questions.json)
- ✅ Premium archive widget: [`quiz.js`](quiz.js) (v3.0.0)
- 🚫 No leaderboard
- 🚫 No login, no backend, no tracking; personal stats and progress stay in the reader's browser
- 🚫 The site theme is not touched — the quiz is embedded in a post/page only

## Premium archive design

The widget looks like a page from an archive manuscript: aged-paper gradient with ruled lines and foxing stains, double gold inner border, corner flourishes (❦), a rotated red archive seal (এক কাপ ইতিহাস আর্কাইভ), catalogue line, serif display type, wax-seal option letters (ক খ গ ঘ), a stamped “✓ সঠিক” mark on correct answers, and a certificate-style result with an animated score ring. A 🌙 রাত toggle switches to a dark “night archive” palette; অ+ enlarges text; 🔊 toggles soft sound effects. All of it is driven by design tokens (below), and `prefers-reduced-motion` is respected.

## Features (widget v3)

Setup screen — readers choose:

- **Category (বিভাগ)** — all, or one category with its question count (from the bank, so new categories appear automatically).
- **Count (প্রশ্নের সংখ্যা)** — 5 / 10 / 15 / 20 / all in the chosen category.
- **Difficulty (কঠিনতা)** — all / easy / medium / hard.
- **Mode (মোড)** — অনুশীলন (practice: answer + explanation after each question) or পরীক্ষা (exam: result + review only at the end).
- **Timer (টাইমার)** — off / 30s / 60s / 2 min per question; countdown pill turns red in the last 10 seconds, timeout counts as unanswered.
- **Daily challenge (আজকের চ্যালেঞ্জ)** — 5 questions seeded by the date, so everyone gets the same set that day; finishing builds a daily streak.

During the quiz:

- **Points + streaks** — 100 points per correct answer, up to +50 time bonus, up to +50 streak bonus; 🔥 streak flame and progress bar.
- **Lifelines** — ৫০:৫০ (removes two wrong options) and +১৫ সেকেন্ড, each once per quiz.
- **Shuffled options** with Bengali letter seals; **keyboard play** (1–4 / A–D, Enter for next).
- **Resume after reload (light browser cache)** — the in-progress quiz (questions, option order, index, score, points, streak, lifelines, answers) and the last setup choices are kept in `localStorage` for 24 hours. After a reload the setup screen offers “যেখান থেকে ছেড়েছিলেন সেখান থেকে শুরু” or discard. Finishing or quitting clears the cache. The timer restarts for the current question on resume.

At the end:

- Certificate result with score ring, points, stats and per-question review; confetti at 80%+.
- **Achievements** — 📜 first quiz, 👑 perfect, 🔥 5-streak, ⚡ speedster, 🏺 25 total correct, ☕ daily challenge; plus personal stats (played, best %, best points, total correct, daily streak) on the setup screen — all local only.
- **Report download** — standalone archive-styled HTML report (`ekkap-quiz-report-YYYYMMDD-HHmm.html`), printable to PDF.
- **Share card download** — 1200×630 PNG result card in the same manuscript style.
- **Copy result** text for sharing, **retry-wrong** round, replay, reconfigure.

## CDN URLs (jsDelivr)

| File | URL |
| --- | --- |
| Question bank | `https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/questions.json` |
| Quiz widget | `https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/quiz.js` |

> Note: jsDelivr caches branch (`@main`) files and can briefly serve a stale widget after a commit. The live page therefore pins the widget to a commit (e.g. `@c8a77be/quiz.js`), which is immutable; the question bank still loads from `@main`, so new questions flow in without editing the page. Purge with `https://purge.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/questions.json` if a new question must appear at once.

## Use it in a post or page (theme untouched)

```html
<div id="ekkap-quiz" data-count="10" data-mode="practice" data-timer="30"></div>
<script src="https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@c8a77be/quiz.js" defer></script>
```

Optional attributes (pre-select the setup screen; readers can change them; last choices are remembered):

- `data-category="মুক্তিযুদ্ধ"`, `data-difficulty="easy|medium|hard"`
- `data-count="10"`, `data-mode="practice|exam"`, `data-timer="30"` (`0` = off)
- `data-autostart="true"` — skip the setup screen
- `data-bank-url="..."` — another question bank JSON

## Design tokens

All styling uses CSS custom properties scoped to `.ekkap-quiz`. Override on the container, in the page or in a `<style>` block next to the embed — no theme edit needed:

```html
<style>
#ekkap-quiz{
  --ek-accent:#14532d;   /* primary buttons, progress */
  --ek-gold:#b8860b;     /* borders, ornaments, ring */
  --ek-seal:#9b2c2c;     /* archive seal, option letters */
  --ek-paper:#fbf3dd;    /* aged paper, light end */
  --ek-paper-2:#ecd9ae;  /* aged paper, deep end */
  --ek-radius:16px;
}
</style>
```

| Token | Default | Used for |
| --- | --- | --- |
| `--ek-paper` / `--ek-paper-2` | `#fbf3dd` / `#ecd9ae` | Aged-paper gradient |
| `--ek-surface` | `rgba(255,252,244,.88)` | Options, selects, review, certificate |
| `--ek-ink` / `--ek-muted` | `#2b2118` / `#7a6248` | Text / meta text |
| `--ek-accent` / `--ek-accent-ink` | `#5d3a1a` / `#fff7e6` | Primary buttons |
| `--ek-gold` | `#b08d57` | Borders, ornaments, score ring |
| `--ek-seal` | `#9b2c2c` | Archive seal, wax-seal letters |
| `--ek-border` / `--ek-option-border` | `#b08d57` / `#c9b896` | Card / option borders |
| `--ek-hover` | `#f3e5c3` | Option hover, progress track |
| `--ek-right-bg` / `--ek-right-border` | `#e2efd2` / `#5a7d3c` | Correct answer |
| `--ek-wrong-bg` / `--ek-wrong-border` | `#f6d9d2` / `#9b2c2c` | Wrong answer, low timer |
| `--ek-timer-bg` / `--ek-timer-ink` | `#f3e5c3` / `#5d3a1a` | Timer pill |
| `--ek-radius` / `--ek-option-radius` | `8px 20px 8px 20px` / `6px 14px 6px 14px` | Manuscript-leaf corners |
| `--ek-font` / `--ek-display-font` | `inherit` / Georgia, “Noto Serif Bengali”, serif | Body / headings |
| `--ek-max-width` / `--ek-pad` / `--ek-shadow` | `680px` / `24px` / layered archive shadow | Card size and depth |

## Question bank format

`questions.json` holds a `meta` block and a `questions` array. Each question:

```json
{
  "id": "bn-013",
  "category": "মুক্তিযুদ্ধ",
  "difficulty": "easy",
  "question": "প্রশ্নটি এখানে লিখুন?",
  "options": ["বিকল্প ১", "বিকল্প ২", "বিকল্প ৩", "বিকল্প ৪"],
  "answerIndex": 0,
  "explanation": "সঠিক উত্তরের সংক্ষিপ্ত ব্যাখ্যা।"
}
```

- `id` — unique, keep the `bn-###` sequence (resume cache refers to questions by `id`).
- `difficulty` — `easy`, `medium` or `hard`.
- `options` — exactly 4 options (their order is shuffled for readers).
- `answerIndex` — position of the correct option, counting from `0`.

## Adding questions

1. Edit `questions.json` in this repository (GitHub web editor is fine).
2. Add the new question object to the `questions` array — mind the commas and quotes.
3. Update `meta.totalQuestions`, `meta.version` and `meta.updated`.
4. Commit to `main`, then purge the jsDelivr cache (above) if the new question must appear at once.

Starter bank: 12 questions (version 1.0.0, 2026-12-16) across বাংলাদেশের ইতিহাস, মুক্তিযুদ্ধ, ব্রিটিশ ভারত, মুঘল আমল and প্রাচীন বাংলা.
