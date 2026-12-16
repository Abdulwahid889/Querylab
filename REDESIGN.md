# QueryLab redesign brief

You are redesigning **QueryLab**, a React + Vite web app that teaches a university database course (ER modeling, relational schema, constraints, SQL, relational algebra, normalization). Real SQLite runs in the browser through sql.js.

**Goal:** a new student lands here, understands it in 5 seconds, and comes back daily because it is the clearest way to learn databases. It should look and feel like a real product (think Brilliant, Duolingo, Linear, Stripe docs), not a student side project. Every visual must teach something. No decoration for its own sake.

---

## 0. Safety rules (read first, never break)

1. Before any change: if there is no git repo, run `git init`. Then `git add -A` and `git commit -m "before redesign"`.
2. Work in **phases** (below). After EACH phase: run `npm run build`, fix every error, click through with `npm run dev`, then `git commit` with a message naming the phase.
3. **Do not change behavior or content:**
   - Lesson text, exercises, quiz answers and datasets in `src/lessons/*` and `src/db/*`.
   - Logic in `src/tools/ra.js`, `src/tools/fd.js`, `src/tools/visualize.js`, `src/db/engine.js`, `src/progress.js`, `src/prefs.js`.
   - Answer checking in `Exercise.jsx`, `RAExercise.jsx`, `Quiz.jsx`.
4. You MAY change: `src/styles.css` (rewrite freely), `src/App.jsx` layout and markup, and the markup and styling of `src/components/*` and `src/tools/*.jsx`. You may also add new presentational components.
5. Keep every existing feature working: the path picker, the guided tour, step-by-step lessons with "Whole page" mode, the Run / Reset / Check answer / Hint / Show solution buttons, the sidebar progress, the help (?) menu, the light/dark toggle, the playground .sql upload, and the visualizer / RA lab / normalization lab.
6. Do NOT replace the app with a static landing page. The app IS the product. A marketing-style section is allowed only inside the Welcome page (phase 2).
7. No heavy new dependencies unless they clearly earn it. Allowed if needed: `framer-motion` (motion) and `lucide-react` (icons). Diagrams and charts can be plain SVG. If a diagram/graph plugin (for example "Anatomy") is available in this session, use it for the phase 4 visuals, as long as the output ships as SVG/React in the bundle.
8. Stay fast (first load under 2 s on normal wifi), accessible (AA contrast, visible keyboard focus, respect `prefers-reduced-motion`), and good on a 375 px phone.

---

## Phase 1: Design system
- Build a real design system in `src/styles.css` with CSS variables.
- **Colour:** one confident brand colour (not generic teal), one for "correct", one for "wrong", plus neutrals. Make proper light and dark palettes, not just inverted ones.
- **Type:** a distinctive but readable UI font (Inter Tight, Geist, Manrope or Plus Jakarta Sans from Google Fonts) plus a great mono font for SQL (JetBrains Mono or Geist Mono). Use a clear scale: display / h1 / h2 / body / small.
- **Tokens** for spacing, radius, shadow and motion (durations and easing).
- Restyle every primitive: buttons (primary / secondary / ghost, with hover, active and focus states), inputs, selects, cards, tags, callouts, tables, the code editor frame, result tables, and success/error banners.
- Result tables should look like a real data tool: sticky header, zebra rows, mono right-aligned numbers, NULL as a soft pill.

## Phase 2: App shell and Welcome
- **Top bar:** logo, current lesson title, a progress ring (% of pages visited), and the "solved" counter with a small pop animation when it goes up. Keep the help and theme buttons.
- **Sidebar:** per-module progress ("3/5" plus a thin bar), current lesson highlighted, collapsible groups. Add a search box that filters lessons, plus a `Ctrl/⌘ + K` command palette to jump to any page.
- **Welcome page as a proper front door:**
  - A hero with one line of value ("Learn databases by running them") and an **animated mini demo**: a SQL query types itself, the result table fills row by row, and it loops.
  - The three path cards (keep their logic), each with an icon.
  - A "What you'll learn" strip: 4 modules, each with a small visual (ER box, SQL table, σ π ⋈ symbols, NF ladder).
  - "How it works" as 3 illustrated steps: Read → Run → Check.
- **Lesson page:** clean reading column (about 720 px max), sticky step bar (keep LessonSteps logic), and a completion state at the end ("Lesson complete ✓", what's next, and a confetti burst only if motion is allowed).

## Phase 3: Interactive blocks feel premium
- **SqlBlock / Exercise:** an editor card with a header (title, db chip, Run as the primary action, Reset as a secondary icon button) and a keyboard hint (⌘/Ctrl + Enter). Give a subtle loading flash on run. Correct answer: green banner with a check animation. Wrong answer: red banner with the reason and a gentle shake.
- **Quiz:** options as big tappable cards. Animate the right/wrong state and slide the explanation in.
- **Callouts:** a distinct icon and colour per type (tip, warning, exam, MySQL note).

## Phase 4: Visuals that teach (the "wow" part)
Upgrade the existing tools visually. Keep their logic and data flow.
1. **Query visualizer** (`src/tools/Visualizer.jsx`): a horizontal pipeline FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT with a moving highlight. Animate between stages: rows removed by WHERE fade to red, groups get colour bands, and the row count shows as a big number with a delta ("65 → 12 rows").
2. **Join explainer** (new presentational component): two small tables side by side. Draw lines between matching rows for INNER JOIN; highlight unmatched left rows (padded with NULL) for LEFT JOIN, with a toggle between the two. Insert it into the Joins lesson in `part2.jsx` WITHOUT changing any existing text or exercise.
3. **Relational algebra lab** (`RALab.jsx`): draw the expression as a real top-down SVG tree (operator nodes with σ π ⋈ symbols, edges as lines), with the selected node highlighted and its row count on each node.
4. **ER diagrams** (`ERDiagram.jsx`): polished styling (soft fills, crisp strokes), hover tooltips explaining each symbol, and a legend toggle.
5. **Normalization lab** (`FDLab.jsx`): the 1NF → 2NF → 3NF → BCNF ladder as a big visual meter, FDs drawn as arrows between attribute chips, and decompositions as table cards linked by FK lines.
6. **Progress page** (new route `#progress`): a personal dashboard with module completion, exercises solved per module, and a "continue where you left off" button. Read from `useProgress()` / `usePrefs()`; do not change how data is stored.

## Phase 5: Polish and proof
- Empty, loading and error states for every interactive block.
- Mobile pass: sidebar becomes a drawer, editors are full width, tap targets at least 44 px.
- Dark mode pass over every component.
- Lighthouse targets: Performance 90+ and Accessibility 95+.
- Final `npm run build` with zero errors, then commit "redesign complete".
- Summarize the changes phase by phase, and list anything skipped and why.

---

## Taste guardrails
- One idea per screen. White space is a feature.
- Motion is short (150 to 300 ms) and purposeful. Never animate text someone is reading.
- No stock photos, no gradients for their own sake, and no emoji as icons in the final design. Use a real icon set.
- Every colour means something: brand, correct, wrong, warning or neutral.
- It's a study tool: readability beats flash, every time.
