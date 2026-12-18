# QueryLab

**Learn databases by running them.** An interactive database course where every SQL query, relational algebra expression and normalization step runs live in your browser. No sign-up, no installs, no backend.

**[Live demo](https://querylab-red.vercel.app)**

![QueryLab landing page](docs/landing.png)

## Why I built it

Most database courses teach SQL from slides, and students only touch a real database in a lab. Relational algebra and normalization are worse: you work them out on paper and never find out whether you got them right. QueryLab makes all three hands-on. You run it, see the result, and get checked right away.

## Features

- **Live SQL everywhere.** Every example runs on real SQLite compiled to WebAssembly. Edit it, run it, break it, reset it.
- **Auto-graded exercises.** 66+ exercises across 16 lessons and 11 practice sets. Your result set is compared with the reference query's, ignoring row order unless the question asks for ORDER BY.
- **Schema panel.** Tables, columns, types and PK/FK badges sit next to every editor. Click a column to insert it.
- **Query execution visualizer.** Replays a SELECT in logical order (FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY) and shows the row count at every stage.
- **Relational algebra lab.** Type σ, π, ρ, ⋈, ∪, ∩, −, ÷ or γ expressions, see the query tree with rows at each node, and see the SQL it becomes.
- **Normalization lab.** Enter attributes and functional dependencies. It finds closures, candidate keys and the minimal cover, shows the highest normal form, and builds a 3NF synthesis or BCNF decomposition.
- **ER diagrams.** Chen-notation diagrams with a step-by-step ER-to-relational mapping walkthrough.
- **Bring your own database.** Load a course `.sql` script in the playground. Common MySQL syntax is converted to SQLite automatically.
- **Beginner paths, a guided tour, progress tracking, a Ctrl+K command palette, and light and dark themes.**

## Screenshots

| Lesson with live SQL | Normalization lab |
|---|---|
| ![Lesson](docs/lesson.png) | ![FD lab](docs/fd-lab.png) |

## How it works

- **SQL engine:** [sql.js](https://github.com/sql-js/sql.js) (SQLite to WebAssembly). Each SQL block gets its own isolated database, so experiments never leak between examples.
- **Grading:** runs the learner's query and the hidden solution on fresh copies of the same database, then compares the results as multisets (or as ordered lists when the solution sorts). Exercises that change data are checked with a probe query afterwards.
- **Relational algebra → SQL:** a hand-written tokenizer and recursive-descent parser build an expression tree. Each node is compiled to a SQL subquery. Division uses the double `NOT EXISTS` pattern.
- **Normalization:** attribute closure, candidate key search, minimal cover, 2NF/3NF/BCNF checks, 3NF synthesis and BCNF decomposition, all in plain JavaScript.
- **No backend:** progress is saved in `localStorage`. The whole app is a static site.

## Tech stack

React 19 · Vite · sql.js (SQLite/WebAssembly) · CodeMirror 6 · lucide-react · deployed on Vercel

## Run locally

```bash
npm install
npm run dev
```

## Deploy

It's a static Vite site. On Vercel, import the repo, keep the "Vite" preset, use the build command `npm run build` and the output directory `dist`.

## Note

All lessons, scenarios and sample data are original and made up for this project.

---

Built by [Your Name](https://github.com/Abdulwahid889)
