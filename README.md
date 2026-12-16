# ☕ এক কাপ ইতিহাস — Quiz Bank

Static history quiz system for **এক কাপ ইতিহাস**. The question bank lives in this GitHub repository as JSON and is served to readers through the **jsDelivr CDN**.

Live quiz page: https://ekkapitihas.blogspot.com/p/blog-page_16.html

- ✅ Question bank: [`questions.json`](questions.json)
- ✅ Advanced embeddable widget: [`quiz.js`](quiz.js) (v2.0.0)
- 🚫 No leaderboard
- 🚫 No login, no user data leaves the browser, no backend, no tracking
- 🚫 The site theme is not touched — the quiz is embedded in a post/page only

## Advanced features (widget v2)

Readers first see a setup screen and choose:

- **Category (বিভাগ)** — all categories, or one category (with its question count). Categories come from the question bank, so new categories appear automatically.
- **Count (প্রশ্নের সংখ্যা)** — 5 / 10 / 15 / 20 / all questions in the chosen category.
- **Mode (মোড)** — অনুশীলন (practice: correct answer + explanation after each question) or পরীক্ষা (exam: no feedback until the end, then score + full review).
- **Timer (টাইমার)** — off, or 30 seconds / 60 seconds / 2 minutes per question. The countdown pill turns red in the last 10 seconds; on timeout the question counts as unanswered.
- **Progress bar**, live score (practice mode), quit / replay / reconfigure buttons.
- **Result + review** — score, percentage, correct/wrong/timeout counts, total time, and a per-question review with explanations and time spent.
- **Report download (রিপোর্ট ডাউনলোড)** — downloads a standalone HTML report (`ekkap-quiz-report-YYYYMMDD-HHmm.html`) with date, category, mode, timer, score and every question with the reader's answer, the correct answer and the explanation. It can be opened in any browser or printed to PDF.

## CDN URLs (jsDelivr)

| File | URL |
| --- | --- |
| Question bank | `https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/questions.json` |
| Quiz widget | `https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/quiz.js` |

> Note: jsDelivr caches branch (`@main`) files, so a change can take a while to appear on the CDN. To refresh immediately, open `https://purge.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/questions.json` (or `.../quiz.js`) once after committing. To force readers' browsers past a cached widget, bump a version query in the embed, e.g. `quiz.js?v=3`.

## Use it in a post or page (theme untouched)

Paste this where the quiz should appear — for example in a Blogger post/page in HTML view. Nothing in the theme needs to change:

```html
<div id="ekkap-quiz" data-count="10" data-mode="practice" data-timer="30"></div>
<script src="https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/quiz.js?v=3" defer></script>
```

Optional attributes (they pre-select the setup screen; readers can still change them):

- `data-category="মুক্তিযুদ্ধ"` — start with one category selected.
- `data-count="10"` — default number of questions.
- `data-mode="practice"` or `data-mode="exam"` — default mode.
- `data-timer="30"` — default seconds per question (`0` = off; default `30`).
- `data-autostart="true"` — skip the setup screen and start immediately with the attributes above.
- `data-bank-url="..."` — load a different question bank JSON.

## Design tokens

All widget styling uses CSS custom properties (design tokens) scoped to `.ekkap-quiz`, so the look can be changed without editing `quiz.js` and without touching the site theme. Override tokens on the container, in the page or in a `<style>` block next to the embed:

```html
<style>
#ekkap-quiz{
  --ek-accent:#14532d;      /* buttons, progress bar */
  --ek-bg:#f0fdf4;          /* quiz card background */
  --ek-surface:#ffffff;     /* options, selects, review cards */
  --ek-ink:#1c2a1e;         /* main text */
  --ek-radius:16px;         /* card corner radius */
}
</style>
```

| Token | Default | Used for |
| --- | --- | --- |
| `--ek-bg` | `#fffaf0` | Card background |
| `--ek-surface` | `#ffffff` | Options, selects, stats, review |
| `--ek-ink` | `#2b2118` | Main text |
| `--ek-muted` | `#7a6a58` | Meta text |
| `--ek-accent` | `#6b4a2b` | Primary buttons, progress bar |
| `--ek-accent-ink` | `#ffffff` | Text on accent |
| `--ek-border` | `#d8cfc0` | Card and review borders |
| `--ek-option-border` | `#c9b896` | Option/select borders |
| `--ek-hover` | `#f3e8d2` | Option hover, progress track |
| `--ek-right-bg` / `--ek-right-border` | `#dff2d8` / `#5a9e4b` | Correct answer |
| `--ek-wrong-bg` / `--ek-wrong-border` | `#f9dcdc` / `#c0504d` | Wrong answer, low timer |
| `--ek-timer-bg` / `--ek-timer-ink` | `#f3e8d2` / `#6b4a2b` | Timer pill |
| `--ek-radius` / `--ek-option-radius` | `12px` / `9px` | Corner radii |
| `--ek-font` | `inherit` | Font family |
| `--ek-max-width` / `--ek-pad` | `640px` / `20px` | Card width and padding |
| `--ek-shadow` | `none` | Card shadow |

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

- `id` — unique, keep the `bn-###` sequence.
- `difficulty` — `easy`, `medium` or `hard`.
- `options` — exactly 4 options.
- `answerIndex` — position of the correct option, counting from `0`.

## Adding questions

1. Edit `questions.json` in this repository (GitHub web editor is fine).
2. Add the new question object to the `questions` array — mind the commas and quotes.
3. Update `meta.totalQuestions`, `meta.version` and `meta.updated`.
4. Commit to `main`, then purge the jsDelivr cache (URL above) if the new question must appear at once.

Starter bank: 12 questions (version 1.0.0, 2026-12-16) across বাংলাদেশের ইতিহাস, মুক্তিযুদ্ধ, ব্রিটিশ ভারত, মুঘল আমল and প্রাচীন বাংলা.
