# ☕ এক কাপ ইতিহাস — Quiz Bank

Static history quiz system for **এক কাপ ইতিহাস**. The question bank lives in this GitHub repository as JSON and is served to readers through the **jsDelivr CDN**.

- ✅ Question bank: [`questions.json`](questions.json)
- ✅ Embeddable widget: [`quiz.js`](quiz.js)
- 🚫 No leaderboard
- 🚫 No login, no user data, no backend, no tracking
- 🚫 The site theme is not touched — the quiz is embedded in a post/page only

## CDN URLs (jsDelivr)

| File | URL |
| --- | --- |
| Question bank | `https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/questions.json` |
| Quiz widget | `https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/quiz.js` |

> Note: jsDelivr caches branch (`@main`) files, so a newly added question can take a while to appear on the CDN. To refresh immediately, open `https://purge.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/questions.json` once after committing.

## Use it in a post or page (theme untouched)

Paste this where the quiz should appear — for example in a Blogger post/page in HTML view. Nothing in the theme needs to change:

```html
<div id="ekkap-quiz" data-count="10"></div>
<script src="https://cdn.jsdelivr.net/gh/easinarafat81/ekkapitihas-quiz-bank@main/quiz.js" defer></script>
```

Options:

- `data-count="10"` — how many questions to ask (default `10`; questions are shuffled).
- `data-category="মুক্তিযুদ্ধ"` — optional; only ask questions from one category.

The reader answers one question at a time, sees the correct answer with a short explanation, and gets a final score. The score stays in the reader's browser — it is never sent anywhere, and there is no leaderboard.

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
