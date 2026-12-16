// ER models used by the lessons. Coordinates are hand placed.

export const LIBRARY = {
  entities: [
    { id: 'MEMBER', name: 'MEMBER', x: 150, y: 250 },
    { id: 'COPY', name: 'COPY', x: 480, y: 250, weak: true },
    { id: 'BOOK', name: 'BOOK', x: 820, y: 250 },
    { id: 'BRANCH', name: 'BRANCH', x: 480, y: 450 },
    { id: 'LIBRARIAN', name: 'LIBRARIAN', x: 150, y: 450 },
    { id: 'AUTHOR', name: 'AUTHOR', x: 820, y: 450 },
  ],
  attributes: [
    { id: 'm_id', name: 'member_id', x: 50, y: 175, of: 'MEMBER', key: true },
    { id: 'm_name', name: 'name', x: 170, y: 160, of: 'MEMBER' },
    { id: 'm_first', name: 'first_name', x: 110, y: 95, of: 'm_name' },
    { id: 'm_last', name: 'last_name', x: 235, y: 95, of: 'm_name' },
    { id: 'm_phone', name: 'phone', x: 45, y: 320, of: 'MEMBER', multi: true },
    { id: 'm_bdate', name: 'birth_date', x: 150, y: 345, of: 'MEMBER' },
    { id: 'm_age', name: 'age', x: 255, y: 330, of: 'MEMBER', derived: true },
    { id: 'c_no', name: 'copy_no', x: 445, y: 170, of: 'COPY', partial: true },
    { id: 'c_cond', name: 'condition', x: 560, y: 175, of: 'COPY' },
    { id: 'bk_isbn', name: 'isbn', x: 770, y: 170, of: 'BOOK', key: true },
    { id: 'bk_title', name: 'title', x: 880, y: 170, of: 'BOOK' },
    { id: 'bk_year', name: 'year', x: 915, y: 320, of: 'BOOK' },
    { id: 'br_id', name: 'branch_id', x: 410, y: 525, of: 'BRANCH', key: true },
    { id: 'br_name', name: 'b_name', x: 555, y: 525, of: 'BRANCH' },
    { id: 'l_id', name: 'staff_id', x: 80, y: 525, of: 'LIBRARIAN', key: true },
    { id: 'l_name', name: 's_name', x: 220, y: 525, of: 'LIBRARIAN' },
    { id: 'a_id', name: 'author_id', x: 760, y: 525, of: 'AUTHOR', key: true },
    { id: 'a_name', name: 'a_name', x: 890, y: 525, of: 'AUTHOR' },
    { id: 'bo_date', name: 'borrow_date', x: 315, y: 175, of: 'BORROWS' },
  ],
  relationships: [
    { id: 'BORROWS', name: 'BORROWS', x: 315, y: 250, links: [{ to: 'MEMBER', card: 'M' }, { to: 'COPY', card: 'N' }] },
    { id: 'HAS_COPY', name: 'HAS_COPY', x: 650, y: 250, identifying: true, links: [{ to: 'COPY', card: 'N', total: true }, { to: 'BOOK', card: '1' }] },
    { id: 'LOCATED_AT', name: 'LOCATED', x: 480, y: 350, links: [{ to: 'COPY', card: 'N', total: true }, { to: 'BRANCH', card: '1' }] },
    { id: 'MANAGES', name: 'MANAGES', x: 315, y: 450, links: [{ to: 'LIBRARIAN', card: '1' }, { to: 'BRANCH', card: '1', total: true }] },
    { id: 'WROTE', name: 'WROTE', x: 820, y: 350, links: [{ to: 'AUTHOR', card: 'M' }, { to: 'BOOK', card: 'N', total: true }] },
  ],
};

const T = (name, cols, note) => ({
  name,
  note,
  cols: cols.map((c) => {
    if (typeof c === 'string') return { n: c };
    return c;
  }),
});

export const MAPPING_STEPS = [
  {
    title: 'Step 1 · Strong entities',
    highlight: ['MEMBER', 'BOOK', 'BRANCH', 'LIBRARIAN', 'AUTHOR', 'm_id', 'm_name', 'm_first', 'm_last', 'm_bdate', 'bk_isbn', 'bk_title', 'bk_year', 'br_id', 'br_name', 'l_id', 'l_name', 'a_id', 'a_name'],
    text: 'Every regular (strong) entity becomes a table. Simple attributes become columns, the key becomes the PRIMARY KEY. A composite attribute like name is flattened into its parts (first_name, last_name). The derived attribute age is NOT stored, you compute it from birth_date when you need it. The multivalued phone waits for step 6.',
    tables: [
      T('MEMBER', [{ n: 'member_id', pk: true }, 'first_name', 'last_name', 'birth_date']),
      T('BOOK', [{ n: 'isbn', pk: true }, 'title', 'year']),
      T('BRANCH', [{ n: 'branch_id', pk: true }, 'b_name']),
      T('LIBRARIAN', [{ n: 'staff_id', pk: true }, 's_name']),
      T('AUTHOR', [{ n: 'author_id', pk: true }, 'a_name']),
    ],
    fresh: ['MEMBER', 'BOOK', 'BRANCH', 'LIBRARIAN', 'AUTHOR'],
  },
  {
    title: 'Step 2 · Weak entities',
    highlight: ['COPY', 'HAS_COPY', 'c_no', 'c_cond', 'BOOK'],
    text: 'A weak entity cannot be identified on its own: "copy #2" means nothing until you say which book. So COPY gets the owner\'s key (isbn) as a foreign key, and its primary key is owner key + partial key: (isbn, copy_no). The identifying relationship HAS_COPY does not get its own table, it is absorbed.',
    add: [T('COPY', [{ n: 'isbn', pk: true, fk: 'BOOK', isNew: true }, { n: 'copy_no', pk: true }, 'condition'], 'ON DELETE CASCADE makes sense here: no book, no copies.')],
    fresh: ['COPY'],
  },
  {
    title: 'Step 3 · 1:1 relationships',
    highlight: ['MANAGES', 'LIBRARIAN', 'BRANCH'],
    text: 'For 1:1, put a foreign key on ONE side. Pick the side with total participation (every branch must have a manager), so the FK is never NULL. Add UNIQUE so one librarian cannot manage two branches, otherwise it silently becomes 1:N.',
    patch: { BRANCH: [{ n: 'manager_id', fk: 'LIBRARIAN', isNew: true }] },
    notes: { BRANCH: 'manager_id is NOT NULL + UNIQUE' },
    fresh: ['BRANCH'],
  },
  {
    title: 'Step 4 · 1:N relationships',
    highlight: ['LOCATED_AT', 'COPY', 'BRANCH'],
    text: 'For 1:N, the foreign key always goes on the N side (the "many" side). Each copy sits in one branch, so COPY gets branch_id. Putting it on BRANCH would need a list of copies in one cell, which breaks 1NF. Relationship attributes on a 1:N also go to the N side.',
    patch: { COPY: [{ n: 'branch_id', fk: 'BRANCH', isNew: true }] },
    fresh: ['COPY'],
  },
  {
    title: 'Step 5 · M:N relationships',
    highlight: ['BORROWS', 'WROTE', 'bo_date', 'MEMBER', 'COPY', 'AUTHOR', 'BOOK'],
    text: 'M:N always gets its own table (a "bridge" or associative table). It holds the keys of both sides as foreign keys, and together they form the primary key. Relationship attributes (borrow_date) live here too. Watch out: if the same member can borrow the same copy twice, borrow_date must join the key.',
    add: [
      T('BORROWS', [{ n: 'member_id', pk: true, fk: 'MEMBER', isNew: true }, { n: 'isbn', pk: true, fk: 'COPY', isNew: true }, { n: 'copy_no', pk: true, fk: 'COPY', isNew: true }, { n: 'borrow_date', pk: true }]),
      T('WROTE', [{ n: 'author_id', pk: true, fk: 'AUTHOR', isNew: true }, { n: 'isbn', pk: true, fk: 'BOOK', isNew: true }]),
    ],
    fresh: ['BORROWS', 'WROTE'],
  },
  {
    title: 'Step 6 · Multivalued attributes',
    highlight: ['m_phone', 'MEMBER'],
    text: 'A cell holds ONE value (1NF), so a multivalued attribute becomes its own table: the owner\'s key plus the value, and both together are the primary key.',
    add: [T('MEMBER_PHONE', [{ n: 'member_id', pk: true, fk: 'MEMBER', isNew: true }, { n: 'phone', pk: true }])],
    fresh: ['MEMBER_PHONE'],
  },
  {
    title: 'Step 7 · N-ary relationships',
    highlight: [],
    text: 'This diagram has none, but the rule is the same as M:N: a ternary relationship like SUPPLIES(supplier, part, project) becomes a table with the keys of all three participants. Done! 6 entities and 5 relationships turned into 8 tables.',
    fresh: [],
  },
];

// Build the cumulative table list for a step index.
export function tablesAt(step) {
  let tables = [];
  for (let i = 0; i <= step; i++) {
    const s = MAPPING_STEPS[i];
    tables = tables.map((t) => ({ ...t, cols: t.cols.map((c) => ({ ...c, isNew: false })) }));
    if (s.tables) tables = [...s.tables];
    if (s.add) tables = [...tables, ...s.add];
    if (s.patch) {
      tables = tables.map((t) => (s.patch[t.name] ? { ...t, cols: [...t.cols, ...s.patch[t.name]], note: s.notes?.[t.name] || t.note } : t));
    }
  }
  // Keep the "new" markers only for the current step.
  return tables;
}

export const SMALL = {
  cardinality: {
    entities: [
      { id: 'E', name: 'EMPLOYEE', x: 90, y: 60 },
      { id: 'D', name: 'DEPARTMENT', x: 430, y: 60 },
      { id: 'E2', name: 'EMPLOYEE', x: 90, y: 170 },
      { id: 'P', name: 'PROJECT', x: 430, y: 170 },
      { id: 'E3', name: 'EMPLOYEE', x: 90, y: 280 },
      { id: 'D3', name: 'DEPARTMENT', x: 430, y: 280 },
    ],
    relationships: [
      { id: 'WF', name: 'WORKS_FOR', x: 260, y: 60, links: [{ to: 'E', card: 'N', total: true }, { to: 'D', card: '1' }] },
      { id: 'WO', name: 'WORKS_ON', x: 260, y: 170, links: [{ to: 'E2', card: 'M' }, { to: 'P', card: 'N', total: true }] },
      { id: 'MG', name: 'MANAGES', x: 260, y: 280, links: [{ to: 'E3', card: '1' }, { to: 'D3', card: '1', total: true }] },
    ],
  },
  recursive: {
    entities: [{ id: 'E', name: 'EMPLOYEE', x: 110, y: 110 }],
    attributes: [
      { id: 'k', name: 'emp_id', x: 60, y: 30, of: 'E', key: true },
      { id: 'n', name: 'name', x: 170, y: 30, of: 'E' },
    ],
    relationships: [
      {
        id: 'S',
        name: 'SUPERVISES',
        x: 360,
        y: 110,
        links: [
          { to: 'E', card: '1', via: [300, 45], role: 'supervisor' },
          { to: 'E', card: 'N', via: [300, 175], role: 'supervisee' },
        ],
      },
    ],
  },
  weak: {
    entities: [
      { id: 'E', name: 'EMPLOYEE', x: 90, y: 90 },
      { id: 'D', name: 'DEPENDENT', x: 450, y: 90, weak: true },
    ],
    attributes: [
      { id: 'k', name: 'emp_id', x: 90, y: 20, of: 'E', key: true },
      { id: 'pk', name: 'dep_name', x: 400, y: 20, of: 'D', partial: true },
      { id: 'r', name: 'relationship', x: 520, y: 165, of: 'D' },
      { id: 'b', name: 'birth_date', x: 380, y: 165, of: 'D' },
    ],
    relationships: [{ id: 'H', name: 'HAS_DEP', x: 270, y: 90, identifying: true, links: [{ to: 'E', card: '1' }, { to: 'D', card: 'N', total: true }] }],
  },
  attributes: {
    entities: [{ id: 'S', name: 'STUDENT', x: 300, y: 140 }],
    attributes: [
      { id: 'id', name: 'student_id', x: 120, y: 80, of: 'S', key: true },
      { id: 'nm', name: 'name', x: 300, y: 62, of: 'S' },
      { id: 'f', name: 'first', x: 225, y: 20, of: 'nm' },
      { id: 'l', name: 'last', x: 375, y: 20, of: 'nm' },
      { id: 'em', name: 'email', x: 480, y: 80, of: 'S', multi: true },
      { id: 'dob', name: 'dob', x: 150, y: 205, of: 'S' },
      { id: 'age', name: 'age', x: 450, y: 205, of: 'S', derived: true },
      { id: 'maj', name: 'major', x: 300, y: 225, of: 'S' },
    ],
    relationships: [],
  },
};
