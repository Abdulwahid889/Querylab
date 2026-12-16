# QueryLab

An interactive database course that runs entirely in the browser.

- Lessons: ER modeling, ER → relational mapping, integrity constraints, SQL (DDL/DML, SELECT, joins, GROUP BY/HAVING, subqueries, NULL logic, views, CTEs, triggers, procedures), relational algebra, functional dependencies and normalization.
- Every SQL box runs real SQLite (sql.js / WebAssembly). Exercises are auto-checked against a hidden solution.
- Tools: SQL playground (load your own .sql file), query execution visualizer (FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT), relational algebra lab with expression trees, normalization lab (closures, candidate keys, 2NF/3NF/BCNF checks, 3NF synthesis, BCNF decomposition).
- Practice activities with their own scenarios and data, plus two mock quizzes.

All sample data is made up.

## Run locally

```bash
npm install
npm run dev
```

## Deploy

It's a static Vite site. On Vercel: import the repo, framework preset "Vite", build command `npm run build`, output directory `dist`.
