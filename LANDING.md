# LANDING.md: give QueryLab a real front door

Right now the first thing a visitor sees is the app itself: sidebar, lesson, buttons, everything at once.
That reads as a dashboard, not a product. Build a separate landing page that sells and explains the site,
and only drop people into the app when they click in.

## Step 0: fix this bug first
When you scroll, the top bar floats mid-screen and the page title shows ABOVE it. Most likely
`overflow-x: hidden` on html/body in `src/base.css` breaks `position: sticky`. Use `overflow-x: clip`
or move it to the content column. Check it in the browser before going on. Commit.

## Safety rules (same as REDESIGN.md)
- Commit before and after. Do not change lesson text, exercises, answers, datasets or checking logic.
- The app (sidebar + lessons + tools) keeps working exactly as now. The landing page is added, nothing removed.
- No fake numbers. No "10,000 students", no made-up testimonials. Everything claimed must be true.

## Routing
- In `src/App.jsx`, `currentId()` falls back to `'welcome'` when the hash is empty.
  Change it: empty hash (or `#home`) shows the new `Landing` page, full width, NO sidebar and NO app top bar.
- Every existing `#lesson-id` route still opens the app as before.
- The app's QueryLab logo links back to `#home`.
- Returning visitor (has progress in localStorage): the hero's main button becomes
  "Continue: <last lesson title>" instead of "Start learning".

## Page structure (`src/landing/Landing.jsx` + its own CSS file)
Max width about 1120px, centered, lots of vertical space, sections separated by thin rules.

1. **Nav bar**: logo, links (Course, Practice, Labs, Glossary), right side "Open the app" (ghost) and
   "Start learning" (primary). Sticky, slight blur. Collapses to a menu on mobile.

2. **Hero, two columns.**
   - Left: small mono eyebrow "DATABASE COURSE + SQL SIMULATOR". Big headline, two-tone, e.g.
     "A real database in your browser. Learn it by running it." Short paragraph on what QueryLab is:
     ER design to SQL to relational algebra to normalization, all live. Buttons: Start learning,
     I have an exam soon (goes to the exam path), Open playground (text link).
     Small line under: "No sign-up. Runs entirely in your browser."
   - Right: a LIVE demo card. A SQL query types itself out against the music school DB, runs for real
     with sql.js, and the result table fades in row by row. Below it, the query pipeline strip
     (FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY) lights up step by step. Loops every few seconds.
     Pauses when off screen. Respects prefers-reduced-motion (show the finished state, no typing).

3. **"Learn it. Practice it. Prove it."** Two big cards side by side.
   - LEARN: "A real course, from zero." Numbered list of the modules and lessons, generated from
     `MODULES` in `src/lessons/index.js` (do not hardcode, so it stays in sync). Each row: number,
     title, one-line muted description. Link "Start module 1".
   - PRACTICE: "Exam-style practice, auto-checked." List the practice activities and mock quizzes
     with difficulty pills (EASY / MEDIUM / HARD, colored). Link "Pick a practice set".

4. **"The labs"** section. Left: heading + text + numbered list of tools
   (Query visualizer, Relational algebra lab, Normalization / FD lab, SQL playground) with tiny tags.
   Right: a code-style card showing a real example, e.g. an RA expression and the SQL it translates to,
   or an FD set with its computed closure and candidate key. Button "Open the labs".

5. **"What's inside"** grid of 8 to 10 small tiles, mono label on top, one muted line under:
   ER DIAGRAMS, MAPPING, CONSTRAINTS, DDL + DML, JOINS, GROUP BY, SUBQUERIES, VIEWS + TRIGGERS,
   RELATIONAL ALGEBRA, NORMALIZATION. Each tile links to its lesson.

6. **"Every result is real."** Four cards explaining why this is not a slideshow:
   real SQLite compiled to WebAssembly; answers checked by comparing your result to the solution's;
   four sample databases (company, music school, pet shelter, supplier) you can break and reset;
   progress saved in your browser, no account. Optional small ER thumbnail of one sample DB.

7. **Final CTA**, centered: "Stuck on joins two days before the exam?" + Start learning + Open playground.

8. **Footer**: one-line description, links (Learn, Practice, Labs, Playground), "Built by Abdul".

## Look and feel
- Reuse the Phase 1 tokens (Cobalt). One accent color only, used for headline highlight, primary
  buttons and eyebrows. Everything else neutral.
- Headings big and tight (clamp, 44 to 64px for the hero). Body 16 to 17px, muted color for descriptions.
- Cards: 1px border, subtle inner glow on hover, 12 to 16px radius. Mono font for eyebrows, tags, code.
- Faint grid or dot background behind the hero demo only. No stock photos, no emoji icons
  (use lucide-react).
- Scroll-in fade for sections (short, once). Works in light and dark. Fully responsive: hero stacks on
  mobile, demo card goes under the text.

## Done means
- `npm run build` passes, no console errors.
- Visiting the site with no hash shows the landing page; every lesson link still works.
- Screenshots of the landing page in dark, light and mobile. Commit "landing page".
