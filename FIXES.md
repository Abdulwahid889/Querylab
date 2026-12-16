# FIXES.md: round of fixes after the Ledger theme

Same safety rules as before: commit before and after, don't change lesson text, exercises,
answers, datasets or checking logic. Screenshot every fix in light AND dark before saying done.

## 1. Schema panel
- On exercise pages the panel truncates column names ("tea...", "ins...", "les...", "stu...").
  Always show full column names. Make PK/FK badges small icons only (key icon = PK, link icon = FK),
  with the full word in a tooltip.
- Don't repeat the schema under every question. Show ONE schema panel per page, sticky on the
  right side of the content, for the page's database. If a page uses more than one database,
  switch the panel to the database of the block nearest the top of the screen.
- On narrow screens it stays a collapsible "Schema" button.

## 2. Width: use the empty space, on EVERY page
Right now every box is squeezed into a ~650px column while half the screen is empty.
- ALL interactive boxes, in every section and tool, break out wider than the text column
  (up to about 1100px, never wider than the screen): SQL blocks, exercises, result tables,
  quizzes, ER diagrams and mapping steppers, RA lab, FD lab, visualizer, playground, mock quizzes.
- Inside exercises, put the question on top, then editor + buttons on the left and the schema
  on the right, side by side, with the editor taking most of the width.
- Only plain paragraphs, headings and callouts keep the narrow reading width (long text lines
  are hard to read), but they stay left-aligned with the wide boxes so the page looks like
  one column, not two.
- Results should never need sideways scrolling at 1280px+ screens.

## 3. Editor and buttons
- SQL editors start at about 5 lines tall (they grow as you type). The placeholder must not wrap.
- Keep all exercise buttons on one row: Check answer, Ctrl+Enter hint, Show solution, Reset DB,
  db chip. On mobile they may wrap, but neatly.

## 4. Top bar
- Make sure the light/dark theme toggle is in the app's top bar (it seems missing).

## 5. Landing demo: show rows at each stage
- The result box under the pipeline sits empty for most of the loop. Replace it with a small table
  of the ACTUAL rows at each stage as it lights up (first 4-5 rows plus "+N more"):
  FROM 18 rows, WHERE 15, GROUP BY 5 groups, HAVING 4, SELECT picks the columns,
  ORDER BY sorts them. Animate rows leaving/arriving briefly. Reduced motion = final state only.

## Then
Commit "fixes round 1". After that, continue REDESIGN.md from phase 2. Skip the welcome hero
(the landing page covers it) and use the Ledger theme, not cobalt.
