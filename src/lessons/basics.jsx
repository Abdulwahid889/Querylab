import SqlBlock from '../components/SqlBlock';
import Exercise from '../components/Exercise';
import Quiz from '../components/Quiz';
import { Callout, KeyIdea, MiniTable } from '../components/Bits';
import { PATHS, setPref, usePrefs } from '../prefs';
import { PathIcon, StepIcon, ModuleStrip } from '../components/Welcome';

export function StartHere({ go }) {
  const prefs = usePrefs();
  return (
    <>
      <p className="lead">Welcome to QueryLab. You'll learn databases by actually using one: every example on this site runs for real, right here in your browser.</p>
      <h3>Pick where to start</h3>
      <p>No wrong answer. You can change it any time from the ? button at the top.</p>
      <div className="paths">
        {Object.entries(PATHS).map(([k, p]) => (
          <button
            key={k}
            className={`path-card ${prefs.path === k ? 'chosen' : ''}`}
            onClick={() => {
              setPref({ path: k, onePage: k !== 'new' && prefs.onePage });
              go(p.start);
            }}
          >
            <PathIcon k={k} />
            <b>{p.label}</b>
            <span>{p.blurb}</span>
            <span className="path-go">Start →</span>
          </button>
        ))}
      </div>
      <ModuleStrip go={go} />
      <h3>How this site works</h3>
      <ol className="how">
        <li>
          <StepIcon n={0} />
          <b>Read a short step.</b> Lessons are split into small pieces. Press <b>Next</b> at the bottom to move on.
        </li>
        <li>
          <StepIcon n={1} />
          <b>Run the example.</b> Grey boxes are live SQL. Press <kbd>▶ Run</kbd>. Change something and run again. Press <b>Reset</b> if you mess it up.
        </li>
        <li>
          <StepIcon n={2} />
          <b>Do the practice.</b> Orange "Practice" boxes check your answer automatically. Stuck? Press <b>Hint</b> first, then <b>Show solution</b>.
        </li>
        <li>
          <StepIcon n={3} />
          <b>Come back later.</b> Your progress is saved in this browser.
        </li>
      </ol>
      <p>Try it right now, press Run:</p>
      <SqlBlock db="shelter" code={`SELECT name, species, age FROM pet;`} />
      <KeyIdea>You just asked a database a question and got an answer. That's all SQL is. The rest of the course is learning to ask better questions, and designing databases that answer them well.</KeyIdea>
    </>
  );
}

const PETS = [
  [1, 'Biscuit', 'Dog', 3],
  [2, 'Mochi', 'Cat', 2],
  [3, 'Rocket', 'Dog', 5],
  [4, 'Pepper', 'Rabbit', 1],
];

export function BasicsTables() {
  return (
    <>
      <p className="lead">Before any SQL: a database is mostly just tables. If you've used a spreadsheet, you already know 80% of this.</p>
      <h3>A table is a list of similar things</h3>
      <p>Here is a tiny table called <b>pet</b>. Each row is one pet. Each column is one fact about a pet.</p>
      <MiniTable cols={['pet_id', 'name', 'species', 'age']} rows={PETS} pk={[0]} />
      <ul>
        <li>
          <b>Row</b> (also called a <i>record</i> or <i>tuple</i>): one pet, like Biscuit.
        </li>
        <li>
          <b>Column</b> (also called a <i>field</i> or <i>attribute</i>): one kind of fact, like age.
        </li>
        <li>
          <b>Cell</b>: one value, like Biscuit's age, 3.
        </li>
      </ul>
      <Quiz id="b-t-1" q="How many rows does the pet table above have?" options={['3', '4', '5', '16']} answer={1} explain="Four pets, so four rows. It has 4 columns too, which is a coincidence." />
      <h3>Every row needs an ID</h3>
      <p>
        Two pets could both be called "Luna". So every table has a column whose value is different in every row. It's called the <b>primary key</b> and it is usually underlined. In the pet table it's <code>pet_id</code>.
      </p>
      <Callout type="tip" title="Real life version">
        Your student ID, a passport number, an order number on a receipt: all primary keys. Names are bad keys because people share names.
      </Callout>
      <Quiz id="b-t-2" q="Which column is the best primary key for a STUDENT table?" options={['first_name', 'student_id', 'major', 'birthday']} answer={1} explain="Only student_id is guaranteed to be different for every student." />
      <h3>Tables point at each other</h3>
      <p>
        A shelter database also has a <b>shelter</b> table. Instead of copying the shelter's name and city into every pet row, each pet just stores the shelter's ID. That column is called a <b>foreign key</b>: it points at a row in another table.
      </p>
      <div className="two-tables">
        <MiniTable caption="pet" cols={['pet_id', 'name', 'shelter_id']} rows={[[1, 'Biscuit', 1], [2, 'Mochi', 1], [3, 'Rocket', 2]]} pk={[0]} />
        <MiniTable caption="shelter" cols={['shelter_id', 'name', 'city']} rows={[[1, 'Paws Haven', 'Corvallis'], [2, 'Second Chance', 'Portland']]} pk={[0]} />
      </div>
      <p>Biscuit has shelter_id 1, so Biscuit lives at Paws Haven in Corvallis. If Paws Haven moves, you change one row, not every pet.</p>
      <Quiz id="b-t-3" q="Which shelter is Rocket at?" options={['Paws Haven', 'Second Chance', 'Both', 'You can\'t tell']} answer={1} explain="Rocket's shelter_id is 2, and shelter 2 is Second Chance." />
      <h3>So what is a DBMS?</h3>
      <p>
        A <b>database</b> is the collection of tables. A <b>DBMS</b> (database management system) is the program that stores them and answers questions about them: MySQL, PostgreSQL, SQLite, Oracle. You talk to it in a language called <b>SQL</b>.
      </p>
      <KeyIdea>Tables hold the data. Keys connect the tables. SQL asks the questions. Next lesson: your first questions.</KeyIdea>
    </>
  );
}

export function BasicsFirstQuery() {
  return (
    <>
      <p className="lead">Time to write SQL. We'll use the Pet Shelter database and go one tiny step at a time.</p>
      <h3>Step 1: show everything</h3>
      <p>
        <code>SELECT *</code> means "all columns". <code>FROM pet</code> means "from the pet table". The semicolon <code>;</code> ends the statement, like a full stop.
      </p>
      <SqlBlock db="shelter" code={`SELECT * FROM pet;`} />
      <Exercise id="b-q-1" db="shelter" prompt="Your turn: show everything from the adopter table." solution={`SELECT * FROM adopter;`} hint="Same as the example, just change the table name: SELECT * FROM adopter;" />
      <h3>Step 2: pick columns</h3>
      <p>Instead of <code>*</code>, list the columns you want, separated by commas.</p>
      <SqlBlock db="shelter" code={`SELECT name, age FROM pet;`} />
      <Exercise id="b-q-2" db="shelter" prompt="Show only the name and species of every pet." solution={`SELECT name, species FROM pet;`} hint="SELECT name, species FROM ..." />
      <h3>Step 3: keep only some rows</h3>
      <p>
        <code>WHERE</code> filters rows. Text goes in single quotes: <code>'Dog'</code>. Numbers don't.
      </p>
      <SqlBlock db="shelter" code={`SELECT name, age FROM pet WHERE species = 'Dog';`} />
      <Exercise id="b-q-3" db="shelter" prompt="Show the name of every Cat." solution={`SELECT name FROM pet WHERE species = 'Cat';`} hint="WHERE species = 'Cat'  (capital C, single quotes)" />
      <Exercise id="b-q-4" db="shelter" prompt="Show the name and age of pets older than 4." solution={`SELECT name, age FROM pet WHERE age > 4;`} hint="Use > for 'greater than'. No quotes around numbers." />
      <h3>Step 4: sort the answer</h3>
      <p>
        <code>ORDER BY</code> sorts. Add <code>DESC</code> for biggest first.
      </p>
      <SqlBlock db="shelter" code={`SELECT name, age FROM pet ORDER BY age DESC;`} />
      <Exercise id="b-q-5" db="shelter" prompt="Show every pet's name and age, youngest first." solution={`SELECT name, age FROM pet ORDER BY age;`} hint="ORDER BY age  (ASC, smallest first, is the default)" />
      <h3>Common beginner mistakes</h3>
      <MiniTable
        cols={['You wrote', 'Problem', 'Fix']}
        rows={[
          ['WHERE species = Dog', 'Text without quotes looks like a column name', "WHERE species = 'Dog'"],
          ['SELECT name age FROM pet', 'Missing comma, so "age" becomes a nickname for name', 'SELECT name, age'],
          ['SELECT * FROM pets', 'Table is called pet, not pets', 'Check the table name'],
          ['WHERE species = "Dog"', 'Works here, but in strict SQL double quotes mean a column', "Use single quotes for text"],
        ]}
      />
      <KeyIdea>You now know the core: SELECT columns FROM table WHERE condition ORDER BY column. Everything else in SQL builds on these four words.</KeyIdea>
    </>
  );
}

const GLOSSARY = [
  ['Aggregate', 'A function that squashes many values into one: COUNT, SUM, AVG, MIN, MAX.'],
  ['Attribute', 'A column. One kind of fact about each row.'],
  ['BCNF', 'Strictest common normal form: every dependency X → Y has a superkey on the left.'],
  ['Candidate key', 'A smallest set of columns that uniquely identifies a row. A table can have several.'],
  ['Cardinality (ER)', 'How many on each side of a relationship: 1:1, 1:N, M:N.'],
  ['Cartesian product', 'Every row of one table paired with every row of another (×, or FROM a, b).'],
  ['Composite attribute', 'An attribute made of parts, like address = street + city + zip.'],
  ['Constraint', 'A rule the database enforces: PRIMARY KEY, FOREIGN KEY, NOT NULL, UNIQUE, CHECK.'],
  ['DBMS', 'Database management system: the software (MySQL, SQLite, ...) that stores data and runs SQL.'],
  ['DDL / DML', 'DDL defines structure (CREATE, ALTER, DROP). DML changes data (INSERT, UPDATE, DELETE).'],
  ['Derived attribute', 'A value you can calculate from others (age from birth date), so you don\'t store it.'],
  ['Entity', 'A thing you store data about (STUDENT, PET). Drawn as a rectangle in ER diagrams.'],
  ['Entity integrity', 'A primary key can never be NULL.'],
  ['Foreign key', 'A column that points to the primary key of another (or the same) table.'],
  ['Functional dependency', 'X → Y: if two rows agree on X, they must agree on Y.'],
  ['GROUP BY', 'Puts rows with the same value into buckets so aggregates work per bucket.'],
  ['HAVING', 'Like WHERE, but filters groups after GROUP BY.'],
  ['JOIN', 'Combines rows of two tables that match on some condition, usually a foreign key.'],
  ['LEFT JOIN', 'A join that keeps every row of the left table, even without a match (gaps become NULL).'],
  ['Multivalued attribute', 'An attribute with several values per entity, like several phone numbers.'],
  ['Normalization', 'Splitting tables so each fact is stored once, using 1NF, 2NF, 3NF, BCNF.'],
  ['NULL', 'Missing or unknown value. Not zero, not empty text. Test it with IS NULL.'],
  ['Primary key', 'The chosen candidate key. Unique and never NULL.'],
  ['Referential integrity', 'A foreign key must point at a row that exists (or be NULL).'],
  ['Relation', 'The formal name for a table.'],
  ['Relational algebra', 'The math of tables: σ (filter rows), π (pick columns), ⋈ (join), ∪, −, ÷ ...'],
  ['Schema', 'The structure of a table or database: names, columns, keys. Not the data itself.'],
  ['Subquery', 'A SELECT inside another SQL statement.'],
  ['Superkey', 'Any set of columns that uniquely identifies a row (may have extra columns).'],
  ['Trigger', 'SQL that runs automatically when a row is inserted, updated or deleted.'],
  ['Tuple', 'A row.'],
  ['View', 'A saved query you can use like a table.'],
  ['Weak entity', 'An entity that can only be identified together with its owner (a room inside a hotel).'],
];

export function Glossary() {
  return (
    <>
      <p className="lead">Every term used on this site, in plain English. Use Ctrl/⌘ + F to find one fast.</p>
      <dl className="glossary">
        {GLOSSARY.map(([t, d]) => (
          <div key={t} className="gl-row">
            <dt>{t}</dt>
            <dd>{d}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
