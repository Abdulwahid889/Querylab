<div align="center">

# QueryLab

### Learn databases by running them.

An interactive database course where every SQL query, relational algebra expression and normalization step runs **live in your browser**. No sign-up, no installs, no backend.

[![Live demo](https://img.shields.io/badge/Live_demo-querylab--red.vercel.app-1F7A4D?style=for-the-badge)](https://querylab-red.vercel.app)

![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite_(WebAssembly)-003B57?logo=sqlite&logoColor=white)
![CodeMirror](https://img.shields.io/badge/CodeMirror_6-D30707)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel)

![QueryLab landing page](docs/landing.png)

</div>

---

## Why I built it

Most database courses teach SQL from slides, and students only touch a real database in a lab. Relational algebra and normalization are worse: you solve them on paper and never find out if you got them right.

QueryLab makes all three hands-on. **Write it, run it, and get checked instantly.**

## At a glance

| | |
|---|---|
| **16** lessons in 5 modules | ER design → SQL → relational algebra → normalization |
| **66+** auto-graded exercises | across lessons, 11 practice sets and 2 mock quizzes |
| **4** sample databases | company, music school, pet shelter, supplier |
| **4** interactive labs | query visualizer, RA lab, normalization lab, SQL playground |
| **96–100** Lighthouse | desktop performance, 98–100 accessibility |

## Features

### Learn
- **Live SQL everywhere.** Every example runs on real SQLite. Edit it, run it, break it, reset it.
- **Beginner-first paths.** Choose "new to databases", "know some SQL" or "exam soon", then follow a guided tour and short step-by-step lessons.
- **ER diagrams.** Chen-notation diagrams with a 7-step ER-to-relational mapping walkthrough.

### Practice
- **Auto-graded exercises.** Your result is compared with a hidden reference query. Hints and solutions are there when you're stuck.
- **Schema panel.** Tables, columns, types and PK/FK badges sit next to every editor. Click a column to insert it.
- **Practice sets and mock quizzes** with difficulty levels, plus progress tracking.

### Explore
- **Query execution visualizer.** Replays a SELECT in logical order (FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY) with the row count at every stage.
- **Relational algebra lab.** Type σ, π, ρ, ⋈, ∪, ∩, −, ÷ or γ expressions and see the query tree, the rows at each node, and the SQL it becomes.
- **Normalization lab.** Enter functional dependencies and get closures, candidate keys, the minimal cover, the highest normal form, and a 3NF or BCNF decomposition.
- **Bring your own database.** Load a course `.sql` script in the playground. Common MySQL syntax is converted to SQLite automatically.

Plus a Ctrl+K command palette, light and dark themes, and full keyboard and screen-reader support.

## Screenshots

| Inside the app | The labs |
|---|---|
| ![Inside the app](docs/lesson.png) | ![The labs](docs/fd-lab.png) |

## How it works

```
Browser
 ├─ React UI (lessons, labs, landing page)
 ├─ CodeMirror editor ──► SQL text
 ├─ sql.js (SQLite → WebAssembly) ──► one isolated in-memory DB per block
 ├─ RA parser ──► expression tree ──► SQL ──► sql.js
 ├─ FD engine (closures, keys, normal forms) in plain JavaScript
 └─ localStorage ──► progress and preferences
```

- **Grading.** The learner's query and the hidden solution run on fresh copies of the same database. The results are compared as multisets, or as ordered lists only when the solution uses ORDER BY, so any correct query passes. Exercises that change data (INSERT, UPDATE, DDL) are checked with a probe query afterwards.
- **Relational algebra → SQL.** A hand-written tokenizer and recursive-descent parser build an expression tree, and each node compiles to a SQL subquery. Division (÷) is compiled with the double `NOT EXISTS` pattern.
- **Normalization.** Attribute closure, candidate key search, minimal cover, 2NF/3NF/BCNF checks, 3NF synthesis and BCNF decomposition, written from scratch.
- **MySQL import.** Course scripts are rewritten before loading: `AUTO_INCREMENT`, `ENGINE=...`, `INT(n)` and `DELIMITER` lines are translated or stripped.
- **No backend.** The whole app is a static site. The code editor is lazy-loaded to keep the first load fast.

## Project structure

```
src/
├─ db/          sample datasets + SQL engine wrapper (run, compare, MySQL translation)
├─ components/  SQL blocks, exercises, quizzes, result grid, schema panel, ER diagrams
├─ tools/       query visualizer, relational algebra lab, normalization lab, playground
├─ lessons/     course content and practice sets
├─ landing/     landing page and live demo
└─ App.jsx      routing, sidebar, top bar, progress
```

## Run locally

```bash
git clone https://github.com/Abdulwahid889/Querylab.git
cd Querylab
npm install
npm run dev
```

Then open the local URL Vite prints (usually http://localhost:5173).

## Deploy

It's a static Vite site. On Vercel, import the repo, keep the **Vite** preset, use the build command `npm run build` and the output directory `dist`. Every push to `main` redeploys automatically.

## Roadmap

- [ ] Automated test suite that runs every exercise solution against its database
- [ ] Deeper ER modeling content (specialization, aggregation)
- [ ] Faster first load on mobile (start the SQLite engine in the background)

## Note

All lessons, scenarios and sample data are original and made up for this project.

---

<div align="center">

Built by **[Abdul Khan](https://github.com/Abdulwahid889)** · [Live demo](https://querylab-red.vercel.app)

</div>
