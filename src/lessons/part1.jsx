import SqlBlock from '../components/SqlBlock';
import Exercise from '../components/Exercise';
import Quiz from '../components/Quiz';
import ERDiagram from '../components/ERDiagram';
import { Callout, Code, KeyIdea, MiniTable } from '../components/Bits';
import MappingStepper from './MappingStepper';
import { SMALL } from './erModels';

export function WhatIsDbms() {
  return (
    <>
      <p className="lead">A database is an organized collection of related data. A DBMS (database management system) is the software that stores it, protects it, and answers questions about it.</p>
      <h3>Why not just use a spreadsheet or files?</h3>
      <ul>
        <li>
          <b>Redundancy and inconsistency.</b> The same customer address typed in 3 files will eventually disagree.
        </li>
        <li>
          <b>Integrity.</b> A DBMS can refuse bad data: negative salaries, an order for a customer that doesn't exist.
        </li>
        <li>
          <b>Concurrency.</b> Two people booking the last seat at the same time must not both get it.
        </li>
        <li>
          <b>Querying.</b> One declarative SQL statement replaces pages of loops.
        </li>
        <li>
          <b>Data independence.</b> You can change how data is stored without rewriting every program that reads it.
        </li>
      </ul>
      <h3>Words you need</h3>
      <MiniTable
        cols={['Formal term', 'Everyday term', 'Meaning']}
        rows={[
          ['Relation', 'Table', 'A set of rows with the same columns'],
          ['Tuple', 'Row / record', 'One fact, e.g. one employee'],
          ['Attribute', 'Column / field', 'A named property, e.g. salary'],
          ['Domain', 'Data type + rules', 'The allowed values of an attribute'],
          ['Schema', 'Table definition', 'Name + attributes (the structure)'],
          ['State / instance', 'The data', 'The rows that exist right now'],
          ['Degree', '# of columns', 'EMPLOYEE(id, name, salary) has degree 3'],
          ['Cardinality', '# of rows', 'Changes every time you insert/delete'],
        ]}
      />
      <h3>How a database gets designed</h3>
      <ol>
        <li>
          <b>Requirements</b>: what data, what questions?
        </li>
        <li>
          <b>Conceptual design</b>: draw an ER diagram (technology free).
        </li>
        <li>
          <b>Logical design</b>: map the ER diagram to relational tables.
        </li>
        <li>
          <b>Normalization</b>: check the tables for redundancy and fix them.
        </li>
        <li>
          <b>Physical design</b>: CREATE TABLE, indexes, the actual DBMS.
        </li>
      </ol>
      <Quiz
        id="q-dbms-1"
        q="The schema of a relation changes every time you insert a new row."
        options={['True', 'False']}
        answer={1}
        explain="The schema is the structure (name + attributes). Inserting rows changes the state (instance), not the schema."
      />
      <Quiz
        id="q-dbms-2"
        q="EMPLOYEE(emp_id, name, salary, dept_id) currently has 13 rows. What is its degree?"
        options={['13', '4', '52', '1']}
        answer={1}
        explain="Degree = number of attributes = 4. The 13 rows is the cardinality."
      />
    </>
  );
}

export function ErBasics() {
  return (
    <>
      <p className="lead">The Entity-Relationship (ER) model is a picture of your data before you think about tables. It uses Chen notation: rectangles, ellipses and diamonds.</p>
      <h3>Entities and attributes</h3>
      <p>
        An <b>entity</b> is a "thing" you store facts about (STUDENT, COURSE). An <b>entity type</b> is the rectangle; each actual student is an entity instance. <b>Attributes</b> are the ellipses.
      </p>
      <ERDiagram model={SMALL.attributes} width={620} height={250} />
      <MiniTable
        cols={['Kind', 'Drawn as', 'Example', 'Becomes in tables']}
        rows={[
          ['Simple', 'ellipse', 'major', 'a column'],
          ['Key', 'underlined', 'student_id', 'PRIMARY KEY'],
          ['Composite', 'ellipse with sub-ellipses', 'name → first, last', 'one column per part'],
          ['Multivalued', 'double ellipse', 'email (many)', 'a separate table'],
          ['Derived', 'dashed ellipse', 'age (from dob)', 'not stored, computed'],
        ]}
      />
      <h3>Relationships and cardinality</h3>
      <p>
        A <b>relationship</b> (diamond) connects entities. Its <b>cardinality ratio</b> says how many on each side, and <b>participation</b> says whether every entity must take part (total, double line) or not (partial, single line).
      </p>
      <ERDiagram model={SMALL.cardinality} width={540} height={330} />
      <ul>
        <li>
          <b>N:1 WORKS_FOR</b>: many employees work for one department. Every employee must (double line).
        </li>
        <li>
          <b>M:N WORKS_ON</b>: an employee works on many projects, a project has many employees.
        </li>
        <li>
          <b>1:1 MANAGES</b>: one manager per department. Every department needs one (total), but most employees manage nothing (partial).
        </li>
      </ul>
      <Callout type="tip" title="How to read cardinality without getting confused">
        Read it as a sentence and put the number on the <i>far</i> side: "One EMPLOYEE works for <b>1</b> DEPARTMENT" (the 1 sits next to DEPARTMENT). "One DEPARTMENT has <b>N</b> employees" (the N sits next to EMPLOYEE).
      </Callout>
      <h3>Recursive relationships</h3>
      <p>An entity can relate to itself. Role names tell the two ends apart.</p>
      <ERDiagram model={SMALL.recursive} width={460} height={220} />
      <h3>Weak entities</h3>
      <p>
        A <b>weak entity</b> has no key of its own. It's identified by its owner + a <b>partial key</b> (dashed underline). A dependent named "Adam" is only unique within one employee.
      </p>
      <ERDiagram model={SMALL.weak} width={600} height={190} />
      <h3>Other things you'll see</h3>
      <ul>
        <li>
          <b>Attributes on relationships</b>: hours on WORKS_ON belongs to the pair (employee, project), not to either one.
        </li>
        <li>
          <b>Ternary (degree 3)</b>: SUPPLIES(supplier, part, project). Not the same as three binary relationships!
        </li>
        <li>
          <b>Associative entity</b>: an M:N relationship promoted to an entity because it has its own identity or relationships (e.g. ENROLLMENT).
        </li>
        <li>
          <b>Superclass / subclass</b>: EMPLOYEE with subclasses ENGINEER, SECRETARY. Subclasses inherit attributes.
        </li>
      </ul>
      <Quiz
        id="q-er-1"
        q="A hotel stores ROOMs. Each room belongs to exactly one HOTEL and room numbers repeat across hotels (both have room 101). How do you model ROOM?"
        options={['Strong entity with key room_no', 'Weak entity with partial key room_no, owned by HOTEL', 'Multivalued attribute of HOTEL', 'M:N relationship']}
        answer={1}
        explain="room_no alone is not unique, it only makes sense together with the hotel. That's a weak entity: key = (hotel_id, room_no)."
      />
      <Quiz
        id="q-er-2"
        q="Students take many courses and each course has many students. Where does the grade attribute belong?"
        options={['STUDENT', 'COURSE', 'On the TAKES relationship', 'Make it derived']}
        answer={2}
        explain="A grade describes one student in one course, so it lives on the M:N relationship (and later in the bridge table)."
      />
      <Quiz
        id="q-er-3"
        q="A double line between DEPARTMENT and the MANAGES diamond means…"
        options={['Every department must have a manager', 'A department has two managers', 'MANAGES is a weak relationship', 'The relationship is M:N']}
        answer={0}
        explain="Double line = total participation: every DEPARTMENT entity must participate in MANAGES."
      />
    </>
  );
}

export function ErMapping() {
  return (
    <>
      <p className="lead">There's a recipe for turning any ER diagram into tables. Learn the 7 steps once and you can do any exam question mechanically.</p>
      <MappingStepper />
      <h3>The rules on one card</h3>
      <MiniTable
        cols={['ER element', 'Relational result']}
        rows={[
          ['Strong entity', 'Table; key → PRIMARY KEY; composite → flatten; derived → skip'],
          ['Weak entity', 'Table with owner key as FK; PK = owner key + partial key'],
          ['1:1', 'FK on one side (prefer the total participation side), UNIQUE'],
          ['1:N', 'FK on the N side'],
          ['M:N', 'New table: both keys as FKs, together the PK, + relationship attributes'],
          ['Multivalued attribute', 'New table: owner key + value, both PK'],
          ['N-ary', 'New table: keys of all participants'],
        ]}
      />
      <h3>From schema to SQL</h3>
      <p>Here is part of the library mapped to real SQL. Run it, then try inserting a copy for a book that doesn't exist.</p>
      <SqlBlock
        db={null}
        height={260}
        code={`CREATE TABLE book (
  isbn  TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  year  INTEGER
);
CREATE TABLE branch (
  branch_id INTEGER PRIMARY KEY,
  b_name    TEXT NOT NULL
);
CREATE TABLE copy (
  isbn      TEXT REFERENCES book(isbn) ON DELETE CASCADE,
  copy_no   INTEGER,
  condition TEXT,
  branch_id INTEGER NOT NULL REFERENCES branch(branch_id),
  PRIMARY KEY (isbn, copy_no)      -- owner key + partial key
);
INSERT INTO book VALUES ('978-1', 'Database Systems', 2016);
INSERT INTO branch VALUES (1, 'Main');
INSERT INTO copy VALUES ('978-1', 1, 'good', 1), ('978-1', 2, 'worn', 1);
SELECT * FROM copy;
-- now try: INSERT INTO copy VALUES ('999-9', 1, 'new', 1);`}
      />
      <Quiz
        id="q-map-1"
        q="DEPARTMENT 1 —— N EMPLOYEE (WORKS_FOR). Where does the foreign key go?"
        options={['dept_id in EMPLOYEE', 'emp_id in DEPARTMENT', 'A new WORKS_FOR table', 'Both sides']}
        answer={0}
        explain="1:N → FK on the N side. Each employee row stores the one department it works for."
      />
      <Quiz
        id="q-map-2"
        q="STUDENT M —— N COURSE with attribute grade. How many tables do you get?"
        options={['2', '3', '4', '1']}
        answer={1}
        explain="STUDENT, COURSE, and the bridge table TAKES(student_id, course_id, grade) with PK (student_id, course_id)."
      />
      <Quiz
        id="q-map-3"
        q="PERSON has a multivalued attribute phone. What's the primary key of the PERSON_PHONE table?"
        options={['phone', 'person_id', '(person_id, phone)', 'A new surrogate id is required']}
        answer={2}
        explain="One person has many phones and the same phone could, in theory, be shared, so the pair is the key."
      />
    </>
  );
}

export function Constraints() {
  return (
    <>
      <p className="lead">Constraints are rules the DBMS enforces for you, so bad data never gets in. Your job is to know which rule each operation can break.</p>
      <h3>Keys, from loose to strict</h3>
      <ul>
        <li>
          <b>Superkey</b>: any set of attributes that uniquely identifies a row. (emp_id, first_name) is a superkey.
        </li>
        <li>
          <b>Candidate key</b>: a <i>minimal</i> superkey. Remove any attribute and it stops being unique. emp_id is one.
        </li>
        <li>
          <b>Primary key</b>: the candidate key you pick. Underlined in schemas.
        </li>
        <li>
          <b>Foreign key</b>: attribute(s) that reference the primary key of another (or the same) table.
        </li>
      </ul>
      <h3>The four integrity constraints</h3>
      <MiniTable
        cols={['Constraint', 'Rule', 'In SQL']}
        rows={[
          ['Domain', 'Value must come from the attribute\'s domain', 'data type, CHECK, NOT NULL'],
          ['Key', 'No two rows have the same key value', 'PRIMARY KEY, UNIQUE'],
          ['Entity integrity', 'Primary key can never be NULL', 'PRIMARY KEY implies NOT NULL*'],
          ['Referential integrity', 'A FK value must exist in the referenced table (or be NULL)', 'FOREIGN KEY ... REFERENCES'],
        ]}
      />
      <Callout type="warn" title="*SQLite quirk">
        Standard SQL (and MySQL) treats PRIMARY KEY as NOT NULL. Old SQLite allows NULL in non-integer primary keys for backward compatibility. That's why the sample tables spell out NOT NULL where it matters.
      </Callout>
      <h3>Break them on purpose</h3>
      <p>Each statement below violates a different constraint in the Company database. Run them one at a time (delete the others) and read the error.</p>
      <SqlBlock
        height={170}
        code={`-- 1. Key constraint: E101 already exists
INSERT INTO employee VALUES ('E101','Test','User','2000-01-01','Boston','M',50000,NULL,5);

-- 2. Referential integrity: there is no department 99
-- INSERT INTO employee VALUES ('E200','Test','User','2000-01-01','Boston','M',50000,NULL,99);

-- 3. Domain (CHECK): salary must be > 0
-- INSERT INTO employee VALUES ('E201','Test','User','2000-01-01','Boston','M',-5,NULL,5);

-- 4. Delete a department that employees still point to
-- DELETE FROM department WHERE dept_id = 5;`}
      />
      <h3>What can go wrong, per operation</h3>
      <MiniTable
        cols={['Operation', 'Can violate']}
        rows={[
          ['INSERT', 'all four: domain, key, entity integrity, referential (new FK points nowhere)'],
          ['DELETE', 'only referential integrity (other rows still point to the deleted one)'],
          ['UPDATE', 'all four, depending on which column changes (updating a PK is a delete + insert)'],
        ]}
      />
      <p>When a DELETE would break referential integrity, the FK decides what happens:</p>
      <ul>
        <li>
          <code>ON DELETE RESTRICT / NO ACTION</code> (default): reject the delete.
        </li>
        <li>
          <code>ON DELETE CASCADE</code>: delete the referencing rows too.
        </li>
        <li>
          <code>ON DELETE SET NULL</code>: set the FK to NULL.
        </li>
      </ul>
      <p>
        In the music DB, <code>joins.lesson_id</code> is declared <code>ON DELETE CASCADE</code>. Delete a lesson and watch the attendance rows that pointed to it disappear:
      </p>
      <SqlBlock
        db="music"
        height={90}
        code={`SELECT COUNT(*) AS joins_rows FROM joins;
DELETE FROM lesson WHERE lesson_id = 303;
SELECT COUNT(*) AS joins_rows_after FROM joins;`}
      />
      <Exercise
        id="ex-con-1"
        db={null}
        prompt={
          <>
            Create a table <code>room(hotel_id, room_no, type, rate)</code> where (hotel_id, room_no) is the primary key, <code>type</code> must be one of 'single', 'double', 'suite', and <code>rate</code> must be positive. Then insert one valid room: hotel 1, room 101, 'double', 120.
          </>
        }
        solution={`CREATE TABLE room (
  hotel_id INTEGER NOT NULL,
  room_no  INTEGER NOT NULL,
  type     TEXT CHECK (type IN ('single','double','suite')),
  rate     REAL CHECK (rate > 0),
  PRIMARY KEY (hotel_id, room_no)
);
INSERT INTO room VALUES (1, 101, 'double', 120);`}
        checkWith={`SELECT hotel_id, room_no, type, rate FROM room;
`}
        hint="CHECK (type IN (...)) and CHECK (rate > 0). The composite key goes in a separate PRIMARY KEY (a, b) line."
      />
      <Quiz
        id="q-con-1"
        q="Which operation can NEVER violate entity integrity?"
        options={['INSERT', 'UPDATE', 'DELETE', 'All of them can']}
        answer={2}
        explain="Deleting a row cannot create a NULL primary key. DELETE can only break referential integrity."
      />
      <Quiz
        id="q-con-2"
        q="employee.supervisor_id references employee.emp_id. Can supervisor_id be NULL?"
        options={['No, foreign keys can never be NULL', 'Yes, unless it is declared NOT NULL', 'Only if it is also a primary key', 'Only in MySQL']}
        answer={1}
        explain="A NULL foreign key means 'no reference' and is allowed by referential integrity. The big boss has no supervisor."
      />
    </>
  );
}
