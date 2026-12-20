# Excel for Decisions

An interactive practice page for the GenAI-Augmented Analytics course (IIM Kozhikode EPGP). Students work through five business problems. For each task they first ask an AI (by completing a fill-in-the-blank prompt), then check the AI's answer with an Excel formula, and finally make a business decision from the verified numbers.

Everything runs in the student's browser. No AI is called, no server is needed, and nothing is sent anywhere. The "AI" answers are built from the prompt choices the student makes, so a careless prompt gives a wrong answer, which the Excel check exposes.

## The five worksheets

| # | Worksheet | Business question | Functions practised |
|---|---|---|---|
| 1 | Returns audit | Which city should get the returns audit? | SUMIF, SUMIFS, COUNTIF, COUNTIFS, IFERROR |
| 2 | Incentive payouts | Does the bonus payout fit the budget? | IF, IFS, SWITCH, IFERROR, ROUND, SUM |
| 3 | Complaint escalation | Whom do you call first? | FILTER, SORT, SORTBY, TEXTJOIN, XLOOKUP, VLOOKUP, INDEX/MATCH |
| 4 | Product master clean-up | Which category to migrate first? | TEXTSPLIT, TEXTBEFORE, TEXTAFTER, LEFT, MID, VALUE, UNIQUE, COUNTIF |
| 5 | Board pack | Expand, fix or exit, and where? | Pivot tables, LET, LAMBDA, ROUND |

Each worksheet and each worksheet's "Walk me through it" guide is locked with a code the instructor gives out in class. The codes are kept in a separate private file and are not stored in the page; only scrambled versions are.

## Features

- Step 1, ask the AI: fill-in-the-blank prompt; the answer lands in the orange column.
- Step 2, check with Excel: pick a function, then pick the correct formula from a list; the result lands in the blue column.
- Automatic checking against the correct answer, including exact text, number types and spill size.
- Decision question at the end of each worksheet, with a result card (score out of 100) that students can copy as an image.
- Instructions box, a guided tour, and a step-by-step "Walk me through it" mode (not scored).
- "Fill in earlier worksheets" button on worksheets 2 to 5: fills every unfinished task in the earlier worksheets with the right AI prompt and Excel formula, and unlocks them, for students whose saved progress was lost. Decision questions are left open, and those result cards are marked not scored.
- Work offline: once a worksheet is unlocked, students can download that worksheet's Excel file (the same tabs, with empty orange and blue answer cells) and an instructions PDF (business problem, steps with target cells, the AI prompts and the decision question). No answers are included.
- Progress is saved in the student's own browser only.

## Files

```
index.html            The complete page, ready to host. Open it in any browser.
build.py              Rebuilds index.html from src/ after you edit anything.
src/shell.html        Page layout and styles.
src/engine.js         Excel formula engine (parser, functions, spilling, fill-down).
src/worksheets.js     Sample data, tasks, prompts, formula options, answers, decisions, lock hashes.
src/functions.js      Function help cards (what it does, syntax, example, watch out, Google Sheets note).
src/ui.js             Interface: tasks, checking, locks, tour, walkthrough, result card, downloads.
src/downloads.js      The Excel files and instruction PDFs, packed for the page. Generated: do not edit.
tools/make_downloads.py   Rebuilds the Excel files and PDFs from src/worksheets.js into src/downloads.js.
tools/dump-worksheets.js  Used by make_downloads.py to read the worksheet content.
tools/hash-code.js    Turns a new unlock code into the scrambled value stored in worksheets.js.
```

## Hosting

The page is one self-contained file. Upload `index.html` to any static host, for example GitHub Pages (Settings, then Pages, then deploy from the main branch). Fonts load from Google Fonts; everything else is inside the file.

Note: GitHub Pages for a private repository requires a paid GitHub plan. If the repository is public, keep the codes file out of it.

## Editing

1. Edit the files in `src/`.
2. If you changed `src/worksheets.js`, run `python3 tools/make_downloads.py` to rebuild the downloads (needs node, openpyxl and playwright). It also writes a `downloads-build/` folder with the plain files for checking; do not upload that folder, as anyone could open the files there without a code.
3. Run `python3 build.py` to regenerate `index.html`.
4. Open `index.html` in a browser to check.

To change an unlock code, run `node tools/hash-code.js NEWCODE`, paste the printed value into `codeHash` (worksheet) or `walkHash` (walkthrough) for that worksheet in `src/worksheets.js`, rebuild, and update your private codes file. Codes are not case-sensitive and surrounding spaces are ignored.

To turn all locks off for review, set `LOCKS_ON = false` at the top of `src/ui.js` and rebuild.

Saved progress uses the browser storage key `gaa-s2-genai-excel-v4`. Changing that key in `src/ui.js` resets everyone's saved progress and unlocks.

## Data

UrbanCart, its staff and all figures are sample data made up for this exercise.

## Contact

Dr. Pramukh N. Vasist, drpnvasist.com, drpnvasist@gmail.com
