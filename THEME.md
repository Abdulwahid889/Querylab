# THEME.md: give QueryLab its own identity + a familiar SQL-tool feel

Same safety rules as REDESIGN.md: commit before and after, don't touch lesson text, exercises,
answers, datasets or checking logic. Keep every feature and the current layout.

## 0. Leftovers from the landing page (skip any already done)
- Make the practice list on the landing page collapsible, like the course list.
- Change P7 (relational algebra set) difficulty to medium.
- Confirm `markVisited(id)` still runs when a lesson opens (it was removed from App.jsx).
  The sidebar progress dots must still fill in.

## 1. Why: it looks too much like my other project
My other portfolio project, NetRange, is dark with a cyan/blue accent and a similar layout.
Both will sit on my resume. QueryLab must look like a different product.
NetRange = dark, techy, terminal. QueryLab = the opposite.

## 2. New theme: "Ledger" (a database / spreadsheet look)
The idea: the whole site should feel like a well-designed database workbook. Paper, grid lines,
ink, and SQL syntax colors. Use these exact values as the starting point (tune if contrast fails):

Light (default):
- Background: warm paper `#FAF8F3`. Cards/panels: `#FFFFFF` with 1px border `#E6E1D6`.
- Faint grid texture (like graph paper / a spreadsheet) behind the hero and the landing demo only:
  1px lines `#EFEBE2` every 24px.
- Text: ink `#1C2230`. Secondary: `#5F6672`. Lines/dividers: `#E6E1D6`.
- **Primary accent: "ledger green" `#1F7A4D`** (Run button, links, active states, progress).
  Hover `#18653F`. Light wash for selected rows/active pills: `#E7F3EC`.
- **Secondary accent: amber `#B45309`**, used sparingly: highlights, "key" badges, warnings.
- SQL syntax colors in the editor and in code samples (same everywhere, so the brand IS the
  syntax): keywords green `#1F7A4D` bold, strings amber `#B45309`, numbers `#7C3AED`,
  table/column names ink, comments gray italic `#8A8F98`.
- PK badge: amber key icon + "PK". FK badge: green link icon + "FK".

Dark (toggle, warm, NOT blue-black):
- Background `#171614`, panels `#201E1B`, border `#2F2C27`, text `#ECE8E1`, secondary `#A39E94`.
- Green `#4CC38A`, amber `#F0A24B`, grid lines `#24221F`.

Type:
- Headings: a sturdy sans (keep Geist or use Inter Tight), tight tracking, big sizes on landing.
- Body: same sans, 16-17px, line height 1.6.
- Mono (JetBrains Mono) for ALL data: SQL, table cells, column names, schema panel, row counts.

Shape:
- Radius 8px (tables/cards feel crisp, not bubbly). Borders over shadows.
- Tables everywhere look like the result grid: header row tinted `#F3F0E8`, row numbers gutter,
  zebra rows, 1px grid lines.

Also:
- Recolor favicon/logo to ledger green.
- Apply to the landing page AND the app. Remove all leftover cobalt/blue.

## 3. Feel like a familiar SQL tool (but not a basic one)
Students should instantly recognize the patterns from SQLBolt, W3Schools, DB Fiddle.
- **Editor on top, result below**, in every SQL block.
- **Spreadsheet-style result grid**: column headers, row numbers in a gutter, striped rows,
  thin grid lines, NULL as a soft pill, and a footer like "5 rows · 3 ms".
- **Schema panel** beside (or collapsible above) SQL blocks: tables of the block's database,
  their columns and types, PK/FK badges with a key icon. Click a column name to insert it.
  On mobile it collapses into a "Schema" button.
- **Green Run button** (clear, obvious) with a "Ctrl+Enter" hint next to it. Reset stays secondary.
- **Table-grid motifs** in the design: thin rules, subtle grid texture in hero/demo areas,
  mono font for data. The site should look like it's made of tables.

## 3b. Fix the ER diagrams (currently broken)
After labels were made 20% bigger, shapes now get cut off at the edges of the diagram box
(e.g. `member_id` and `phone` on the left of the library diagram are clipped).
- In `ERDiagram.jsx`, compute the SVG viewBox from the real bounding box of every shape and label
  (after sizing ellipses to their text) plus ~24px padding, instead of a fixed width.
- Nothing may touch or cross the box edge, on any ER diagram in lessons or practice pages.
- Lines should meet shape edges cleanly (end at the ellipse/rectangle/diamond border, not inside it).
- Re-color for the new theme: entities = white boxes with ink border, relationships = amber-tinted
  diamonds, attributes = ellipses with gray border, keys underlined. Readable at normal zoom.
- Check every ER diagram with a screenshot in light and dark before moving on.

## 4. What keeps it from looking basic
Warm theme + good spacing + the live landing demo + the visual tools (query pipeline, ER diagrams,
RA lab, FD lab). Don't copy any specific site's look, only the familiar patterns above.

## Done means
- `npm run build` passes, no console errors, all exercise checks still work.
- Screenshots: landing light, landing dark, a lesson page with a SQL block + schema panel, mobile.
- Commit "new theme + sql tool feel".
