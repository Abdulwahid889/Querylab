import { WhatIsDbms, ErBasics, ErMapping, Constraints } from './part1';
import { SqlDdl, SqlSelect, SqlJoins, SqlGroup } from './part2';
import { SqlSubqueries, SqlViews } from './part3';
import { RaBasic, RaAdvanced, Anomalies, FunctionalDeps } from './part4';
import {
  PracticeER, PracticeMapping, PracticeConstraints, PracticeSqlA, PracticeSqlB, PracticeSqlC,
  PracticeRA, PracticeNormalize, PracticeBuild, MockQuiz1, MockQuiz2,
} from './practice';
import { StartHere, BasicsTables, BasicsFirstQuery, Glossary } from './basics';
import Playground from '../tools/Playground';
import Visualizer from '../tools/Visualizer';
import RALab from '../tools/RALab';
import FDLab from '../tools/FDLab';

export const MODULES = [
  {
    title: 'Start here',
    items: [
      { id: 'welcome', title: 'Welcome & how it works', C: StartHere, plain: true },
      { id: 'basics-tables', title: 'Tables, rows and keys', C: BasicsTables, beginner: true },
      { id: 'basics-query', title: 'Your first queries', C: BasicsFirstQuery, beginner: true },
      { id: 'dbms', title: 'Why databases? Key terms', C: WhatIsDbms },
    ],
  },
  {
    title: '1 · Design',
    items: [
      { id: 'er-basics', title: 'ER diagrams', C: ErBasics },
      { id: 'er-mapping', title: 'ER → relational schema', C: ErMapping },
      { id: 'constraints', title: 'Keys & integrity constraints', C: Constraints },
    ],
  },
  {
    title: '2 · SQL',
    items: [
      { id: 'sql-ddl', title: 'CREATE, INSERT, UPDATE, DELETE', C: SqlDdl },
      { id: 'sql-select', title: 'SELECT basics', C: SqlSelect },
      { id: 'sql-joins', title: 'Joins', C: SqlJoins },
      { id: 'sql-group', title: 'Aggregates, GROUP BY, HAVING', C: SqlGroup },
      { id: 'sql-sub', title: 'Subqueries, EXISTS, NULL', C: SqlSubqueries },
      { id: 'sql-views', title: 'Views, CTEs, triggers, procedures', C: SqlViews },
    ],
  },
  {
    title: '3 · Relational algebra',
    items: [
      { id: 'ra-basic', title: 'σ π ρ × ⋈', C: RaBasic },
      { id: 'ra-adv', title: 'Set ops, ÷, γ, outer joins', C: RaAdvanced },
    ],
  },
  {
    title: '4 · Normalization',
    items: [
      { id: 'anomalies', title: 'Redundancy & anomalies', C: Anomalies },
      { id: 'fd', title: 'FDs, keys, 1NF → BCNF', C: FunctionalDeps },
    ],
  },
  {
    // level on practice sets: 1 easy, 2 medium, 3 hard. Shown on the landing page.
    title: 'Practice activities',
    items: [
      { id: 'p-er', title: 'P1 · ER design: car-share', C: PracticeER, level: 2 },
      { id: 'p-map', title: 'P2 · ER → schema', C: PracticeMapping, level: 2 },
      { id: 'p-con', title: 'P3 · Constraint drill: gym', C: PracticeConstraints, level: 1 },
      { id: 'p-sqla', title: 'P4 · SQL set A: basics', C: PracticeSqlA, level: 1 },
      { id: 'p-sqlb', title: 'P5 · SQL set B: joins & groups', C: PracticeSqlB, level: 2 },
      { id: 'p-sqlc', title: 'P6 · SQL set C: nested queries', C: PracticeSqlC, level: 3 },
      { id: 'p-ra', title: 'P7 · Relational algebra set', C: PracticeRA, level: 2 },
      { id: 'p-nf', title: 'P8 · Normalize: bike rentals', C: PracticeNormalize, level: 3 },
      { id: 'p-build', title: 'P9 · Build the 3NF design in SQL', C: PracticeBuild, level: 3 },
      { id: 'p-q1', title: 'Mock quiz 1 · design', C: MockQuiz1, level: 2 },
      { id: 'p-q2', title: 'Mock quiz 2 · SQL', C: MockQuiz2, level: 2 },
    ],
  },
  {
    title: 'Tools',
    items: [
      { id: 'playground', title: 'SQL playground', C: Playground, wide: true, plain: true },
      { id: 'visualizer', title: 'Query execution visualizer', C: Visualizer, wide: true, plain: true },
      { id: 'ra-lab', title: 'Relational algebra lab', C: RALab, wide: true, plain: true },
      { id: 'fd-lab', title: 'Normalization lab', C: FDLab, wide: true, plain: true },
      { id: 'glossary', title: 'Glossary', C: Glossary, plain: true },
    ],
  },
];

export const ALL = MODULES.flatMap((m) => m.items.map((it) => ({ ...it, module: m.title })));
