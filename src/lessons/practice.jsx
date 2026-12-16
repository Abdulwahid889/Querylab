// Practice activities. Each one trains the same skill as a class activity,
// but with its own scenario, data and wording.
import { useState } from 'react';
import SqlBlock from '../components/SqlBlock';
import Exercise from '../components/Exercise';
import RAExercise from '../components/RAExercise';
import Quiz from '../components/Quiz';
import ERDiagram, { RelTables } from '../components/ERDiagram';
import FDLab from '../tools/FDLab';
import { Callout, MiniTable } from '../components/Bits';

function Reveal({ label = 'Show model answer', children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="reveal">
      <button className={open ? 'ghost' : 'primary'} onClick={() => setOpen(!open)}>
        {open ? 'Hide model answer' : label}
      </button>
      {open && <div className="reveal-body">{children}</div>}
    </div>
  );
}

function Checklist({ items }) {
  const [done, setDone] = useState({});
  const n = Object.values(done).filter(Boolean).length;
  return (
    <div className="checklist">
      <div className="muted small">
        Self-check: {n}/{items.length}
      </div>
      {items.map((it, i) => (
        <label key={i} className="check-row">
          <input type="checkbox" checked={!!done[i]} onChange={(e) => setDone({ ...done, [i]: e.target.checked })} /> {it}
        </label>
      ))}
    </div>
  );
}

function Scratch({ placeholder, rows = 8 }) {
  return <textarea className="scratch" rows={rows} placeholder={placeholder} spellCheck={false} />;
}

// ---------------------------------------------------------------- P1 + P2
const CARSHARE = {
  entities: [
    { id: 'HUB', name: 'HUB', x: 200, y: 260 },
    { id: 'STAFF', name: 'STAFF', x: 200, y: 460 },
    { id: 'VEHICLE', name: 'VEHICLE', x: 560, y: 260 },
    { id: 'OFFER', name: 'OFFER', x: 560, y: 460, weak: true },
    { id: 'INVESTOR', name: 'INVESTOR', x: 870, y: 260 },
  ],
  attributes: [
    { id: 'h1', name: 'hub_code', x: 60, y: 190, of: 'HUB', key: true },
    { id: 'h2', name: 'address', x: 215, y: 175, of: 'HUB' },
    { id: 'h3', name: 'street', x: 95, y: 105, of: 'h2' },
    { id: 'h4', name: 'city', x: 185, y: 85, of: 'h2' },
    { id: 'h5', name: 'province', x: 280, y: 85, of: 'h2' },
    { id: 'h6', name: 'postal_code', x: 375, y: 115, of: 'h2' },
    { id: 's1', name: 'staff_id', x: 60, y: 535, of: 'STAFF', key: true },
    { id: 's2', name: 'full_name', x: 165, y: 540, of: 'STAFF' },
    { id: 's3', name: 'email', x: 265, y: 540, of: 'STAFF' },
    { id: 's4', name: 'phone', x: 345, y: 510, of: 'STAFF' },
    { id: 'v1', name: 'vin', x: 500, y: 185, of: 'VEHICLE', key: true },
    { id: 'v2', name: 'model', x: 610, y: 180, of: 'VEHICLE' },
    { id: 'v3', name: 'category', x: 690, y: 330, of: 'VEHICLE' },
    { id: 'o1', name: 'offer_date', x: 490, y: 540, of: 'OFFER', partial: true },
    { id: 'o2', name: 'daily_rate', x: 640, y: 540, of: 'OFFER' },
    { id: 'i1', name: 'inv_email', x: 860, y: 180, of: 'INVESTOR', key: true },
    { id: 'i2', name: 'inv_name', x: 920, y: 345, of: 'INVESTOR' },
    { id: 'i3', name: 'inv_phone', x: 815, y: 345, of: 'INVESTOR', multi: true },
    { id: 'b1', name: 'share_pct', x: 720, y: 185, of: 'BACKS' },
  ],
  relationships: [
    { id: 'EMPLOYS', name: 'EMPLOYS', x: 110, y: 360, links: [{ to: 'HUB', card: '1', total: true }, { to: 'STAFF', card: 'N', total: true }] },
    { id: 'SUPERVISES', name: 'SUPERVISES', x: 295, y: 360, links: [{ to: 'STAFF', card: '1' }, { to: 'HUB', card: '1', total: true }] },
    { id: 'STOCKS', name: 'STOCKS', x: 380, y: 260, links: [{ to: 'HUB', card: '1' }, { to: 'VEHICLE', card: 'N', total: true }] },
    { id: 'HAS_OFFER', name: 'HAS_OFFER', x: 560, y: 360, identifying: true, links: [{ to: 'VEHICLE', card: '1' }, { to: 'OFFER', card: 'N', total: true }] },
    { id: 'BACKS', name: 'BACKS', x: 720, y: 260, links: [{ to: 'INVESTOR', card: 'M' }, { to: 'VEHICLE', card: 'N', total: true }] },
  ],
};

export function PracticeER() {
  return (
    <>
      <p className="lead">Design practice. Same skills as an ER design activity, new scenario. Sketch your diagram on paper or in ERDPlus first, then compare.</p>
      <Callout type="info" title="Scenario: CityWheels car-share">
        <ul>
          <li>CityWheels runs pickup <b>hubs</b> in several provinces. A hub is identified by a hub code and has an address made of street, city, province and postal code.</li>
          <li>Every hub has at least one <b>staff member</b>. Staff have a staff ID, full name, email and phone. A staff member belongs to exactly one hub.</li>
          <li>One staff member at each hub acts as its <b>supervisor</b>. Someone can only supervise the hub they work at.</li>
          <li>A hub keeps <b>vehicles</b>; a brand new hub may have none yet. Vehicles have a VIN, a model and a category (compact, SUV, van). Each vehicle is kept at one hub.</li>
          <li>A vehicle is put on <b>offer</b> from time to time. Each offer records the offer date and the daily rate. The same vehicle can be offered many times, but never twice on the same date.</li>
          <li>Every vehicle is financed by one or more <b>investors</b>. Investors are identified by email, have a name, and can give several phone numbers. For each investor and vehicle we store the percentage share they own.</li>
        </ul>
      </Callout>
      <Scratch placeholder="Optional notes: list your entities, keys, relationships and cardinalities here before peeking…" />
      <Reveal>
        <ERDiagram model={CARSHARE} />
        <MiniTable
          cols={['Decision', 'Why']}
          rows={[
            ['OFFER is a weak entity (partial key offer_date)', '"Never twice on the same date" for the same vehicle → identified by (vin, offer_date).'],
            ['address is composite', 'It is made of street, city, province, postal code.'],
            ['inv_phone is multivalued', '"Several phone numbers".'],
            ['Two relationships between HUB and STAFF', 'EMPLOYS (1:N, both total) and SUPERVISES (1:1, hub side total). They mean different things.'],
            ['share_pct lives on BACKS', 'A percentage belongs to one investor AND one vehicle, so it is an M:N relationship attribute.'],
            ['STOCKS: hub side partial', '"A brand new hub may have none yet."'],
          ]}
        />
        <Callout type="exam" title="Constraints the diagram can't show">
          "A supervisor must work at the hub they supervise" and "shares for one vehicle add up to 100%" cannot be drawn in Chen notation. Write them as assumptions/notes (in SQL they'd be a trigger or a CHECK in app code).
        </Callout>
      </Reveal>
      <Checklist
        items={[
          'I have 5 entity types, one of them weak',
          'Every strong entity has an underlined key',
          'I drew a composite and a multivalued attribute',
          'Every relationship has cardinality on both ends',
          'I marked total participation with double lines',
          'share_pct is on a relationship, not on an entity',
          'I wrote down at least one constraint I could not draw',
        ]}
      />
      <Quiz
        id="pr-er-1"
        q="Why is OFFER weak rather than just two attributes (offer_date, daily_rate) of VEHICLE?"
        options={['Because attributes cannot be dates', 'Because a vehicle has MANY offers, each with its own date and rate', 'Because daily_rate is derived', 'It should be a strong entity']}
        answer={1}
        explain="Many offers per vehicle = repeating group. You could also model it as a multivalued composite attribute; the weak entity makes the key (vin, offer_date) explicit. Both map to the same table."
      />
    </>
  );
}

export function PracticeMapping() {
  const answer = [
    { name: 'HUB', cols: [{ n: 'hub_code', pk: true }, { n: 'street' }, { n: 'city' }, { n: 'province' }, { n: 'postal_code' }, { n: 'supervisor_id', fk: 'STAFF' }], note: 'supervisor_id NOT NULL UNIQUE (1:1, total on HUB side)' },
    { name: 'STAFF', cols: [{ n: 'staff_id', pk: true }, { n: 'full_name' }, { n: 'email' }, { n: 'phone' }, { n: 'hub_code', fk: 'HUB' }], note: 'hub_code NOT NULL (1:N, FK on the N side)' },
    { name: 'VEHICLE', cols: [{ n: 'vin', pk: true }, { n: 'model' }, { n: 'category' }, { n: 'hub_code', fk: 'HUB' }] },
    { name: 'OFFER', cols: [{ n: 'vin', pk: true, fk: 'VEHICLE' }, { n: 'offer_date', pk: true }, { n: 'daily_rate' }], note: 'weak entity: owner key + partial key' },
    { name: 'INVESTOR', cols: [{ n: 'inv_email', pk: true }, { n: 'inv_name' }] },
    { name: 'INVESTOR_PHONE', cols: [{ n: 'inv_email', pk: true, fk: 'INVESTOR' }, { n: 'phone', pk: true }], note: 'multivalued attribute' },
    { name: 'BACKS', cols: [{ n: 'inv_email', pk: true, fk: 'INVESTOR' }, { n: 'vin', pk: true, fk: 'VEHICLE' }, { n: 'share_pct' }], note: 'M:N bridge table' },
  ];
  return (
    <>
      <p className="lead">Turn the CityWheels ER diagram into a relational schema. Underline primary keys and mark every foreign key with the table it points to.</p>
      <ERDiagram model={CARSHARE} />
      <Scratch rows={9} placeholder={'HUB(hub_code, ...)\nSTAFF(...)\n...'} />
      <Reveal>
        <RelTables tables={answer} />
        <p className="small muted">Underlined = primary key. Superscript arrow = foreign key target. 7 tables: 5 entities + 1 multivalued attribute + 1 M:N relationship.</p>
      </Reveal>
      <h3>Now build it</h3>
      <Exercise
        id="pr-map-sql"
        db={null}
        prompt={
          <>
            Write CREATE TABLE statements for <code>hub</code>, <code>staff</code>, <code>vehicle</code> and <code>offer</code> (columns as in the model answer, any reasonable types). Then insert hub <code>'H1'</code> supervised by staff <code>'S1'</code>, staff S1 working at H1, vehicle <code>'VIN100'</code> at H1, and one offer for VIN100 on <code>'2026-06-01'</code> at rate <code>45</code>. Hint: hub and staff point at each other, so either make one FK DEFERRABLE INITIALLY DEFERRED or add it after inserting.
          </>
        }
        solution={`PRAGMA foreign_keys = ON;
BEGIN;
CREATE TABLE hub (hub_code TEXT PRIMARY KEY, street TEXT, city TEXT, province TEXT, postal_code TEXT,
  supervisor_id TEXT NOT NULL UNIQUE REFERENCES staff(staff_id) DEFERRABLE INITIALLY DEFERRED);
CREATE TABLE staff (staff_id TEXT PRIMARY KEY, full_name TEXT, email TEXT, phone TEXT,
  hub_code TEXT NOT NULL REFERENCES hub(hub_code));
CREATE TABLE vehicle (vin TEXT PRIMARY KEY, model TEXT, category TEXT, hub_code TEXT NOT NULL REFERENCES hub(hub_code));
CREATE TABLE offer (vin TEXT REFERENCES vehicle(vin), offer_date TEXT, daily_rate REAL, PRIMARY KEY (vin, offer_date));
INSERT INTO hub VALUES ('H1','1 Main St','Boston','MA','02101','S1');
INSERT INTO staff VALUES ('S1','Alex Ross','ali@cw.com','0300','H1');
INSERT INTO vehicle VALUES ('VIN100','Civic','compact','H1');
INSERT INTO offer VALUES ('VIN100','2026-06-01',45);
COMMIT;`}
        checkWith={`SELECT h.hub_code, h.supervisor_id, s.staff_id, v.vin, o.offer_date, o.daily_rate
FROM hub h JOIN staff s ON s.hub_code = h.hub_code JOIN vehicle v ON v.hub_code = h.hub_code JOIN offer o ON o.vin = v.vin`}
      />
      <Quiz
        id="pr-map-1"
        q="Why does supervisor_id go in HUB and not a hub_supervised column in STAFF?"
        options={['Random choice', 'HUB has total participation in SUPERVISES, so the FK is never NULL there', 'STAFF already has too many columns', 'Foreign keys can only point at STAFF']}
        answer={1}
        explain="For 1:1, put the FK on the total participation side. In STAFF it would be NULL for almost every row."
      />
    </>
  );
}

// ---------------------------------------------------------------- P3
const GYM = `
PRAGMA foreign_keys = ON;
CREATE TABLE member (member_id TEXT NOT NULL PRIMARY KEY, name TEXT NOT NULL,
  plan TEXT CHECK (plan IN ('Basic','Plus','Elite')), join_date TEXT);
CREATE TABLE trainer (trainer_id TEXT NOT NULL PRIMARY KEY, name TEXT NOT NULL, specialty TEXT);
CREATE TABLE class (class_id TEXT NOT NULL PRIMARY KEY, title TEXT NOT NULL,
  trainer_id TEXT REFERENCES trainer(trainer_id),
  day TEXT CHECK (day IN ('Mon','Tue','Wed','Thu','Fri','Sat','Sun')));
CREATE TABLE booking (booking_id TEXT NOT NULL PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES member(member_id),
  class_id TEXT NOT NULL REFERENCES class(class_id), booked_on TEXT);
INSERT INTO member VALUES ('M10','Harry','Basic','2026-01-05'),('M11','Julia','Plus','2026-01-19'),('M12','Kate','Elite','2026-02-02'),('M13','Diego','Basic','2026-02-14');
INSERT INTO trainer VALUES ('T1','Sean','Strength'),('T2','Natalie','Cycling'),('T3','Owen','Yoga');
INSERT INTO class VALUES ('C1','Power Lift','T1','Mon'),('C2','Spin 45','T2','Wed'),('C3','Morning Flow','T3','Sat'),('C4','Core Blast','T1','Fri');
INSERT INTO booking VALUES ('B1','M10','C1','2026-03-01'),('B2','M11','C3','2026-03-01'),('B3','M12','C2','2026-03-02'),('B4','M11','C2','2026-03-03');
`;

const VIOLATIONS = ['No violation', 'Key constraint', 'Entity integrity', 'Domain constraint', 'Referential integrity'];
const OPS = [
  { sql: "INSERT INTO booking VALUES ('B3', 'M13', 'C4', '2026-03-05');", answer: 1, why: "B3 already exists, so the primary key would be duplicated." },
  { sql: "DELETE FROM trainer WHERE trainer_id = 'T3';", answer: 4, why: 'Class C3 still references T3. Fix: reassign C3 first, or declare ON DELETE SET NULL / CASCADE.' },
  { sql: "INSERT INTO member VALUES (NULL, 'Ryan', 'Plus', '2026-03-01');", answer: 2, why: 'A primary key value can never be NULL.' },
  { sql: "INSERT INTO class VALUES ('C5', 'HIIT', 'T2', 'Funday');", answer: 3, why: "'Funday' is not in the domain of day." },
  { sql: "INSERT INTO booking VALUES ('B5', 'M99', 'C1', '2026-03-04');", answer: 4, why: 'Member M99 does not exist.' },
  { sql: "UPDATE member SET plan = 'Elite' WHERE member_id = 'M13';", answer: 0, why: "Elite is a valid plan and nothing references plan." },
  { sql: "INSERT INTO class VALUES ('C6', 'Stretch', NULL, 'Sun');", answer: 0, why: 'trainer_id is a foreign key without NOT NULL, so NULL means "no trainer assigned yet". Allowed.' },
];

export function PracticeConstraints() {
  return (
    <>
      <p className="lead">Integrity constraint drill on a gym database. For each operation decide which constraint (if any) it breaks, then run it to confirm.</p>
      <SqlBlock db={null} setup={GYM} autoRun title="The data" height={40} code={`SELECT * FROM member; SELECT * FROM trainer; SELECT * FROM class; SELECT * FROM booking;`} />
      <MiniTable
        cols={['Table', 'Primary key', 'Foreign keys / rules']}
        rows={[
          ['member', 'member_id', "plan ∈ {Basic, Plus, Elite}"],
          ['trainer', 'trainer_id', ''],
          ['class', 'class_id', 'trainer_id → trainer; day ∈ {Mon..Sun}'],
          ['booking', 'booking_id', 'member_id → member, class_id → class (both NOT NULL)'],
        ]}
      />
      {OPS.map((op, i) => (
        <div key={i} className="drill">
          <Quiz id={`pr-con-${i + 1}`} q={<code>{op.sql}</code>} options={VIOLATIONS} answer={op.answer} explain={op.why} />
          <SqlBlock db={null} setup={GYM} title={`Run #${i + 1}`} height={30} code={op.sql} />
        </div>
      ))}
    </>
  );
}

// ---------------------------------------------------------------- P4-P6 SQL sets
export function PracticeSqlA() {
  return (
    <>
      <p className="lead">SQL set A: single-table queries, simple joins and counting. Music School database. One query per question.</p>
      <Exercise id="pa-1" db="music" prompt="1. Advanced players: list first_name and last_name of students whose level is Advanced." solution={`SELECT first_name, last_name FROM student WHERE level = 'Advanced';`} />
      <Exercise id="pa-2" db="music" prompt="2. Who taught it? Show the first_name and last_name of the teacher of lesson 305." solution={`SELECT t.first_name, t.last_name FROM teacher t, lesson l WHERE t.teacher_id = l.teacher_id AND l.lesson_id = 305;`} />
      <Exercise id="pa-3" db="music" prompt="3. Teachable instruments: list each instr_id that appears in can_teach, once." solution={`SELECT DISTINCT instr_id FROM can_teach;`} />
      <Exercise id="pa-4" db="music" prompt="4. Head count: how many students joined lesson 301? Name the column num_students." solution={`SELECT COUNT(student_id) AS num_students FROM joins WHERE lesson_id = 301;`} />
      <Exercise id="pa-5" db="music" prompt="5. Coverage: for each instr_id in can_teach, how many teachers can teach it?" solution={`SELECT instr_id, COUNT(teacher_id) FROM can_teach GROUP BY instr_id;`} />
      <Exercise id="pa-6" db="music" prompt="6. Busy lessons: list the lesson_id of lessons that at least 3 students joined." solution={`SELECT lesson_id FROM joins GROUP BY lesson_id HAVING COUNT(student_id) >= 3;`} />
    </>
  );
}

export function PracticeSqlB() {
  return (
    <>
      <p className="lead">SQL set B: JOINs, LEFT JOIN, GROUP BY / HAVING and a total row. Music School database.</p>
      <Exercise id="pb-1" db="music" prompt="1. List every lesson_id with its teacher's first_name and last_name (skip lessons with no teacher)." solution={`SELECT l.lesson_id, t.first_name, t.last_name FROM lesson l JOIN teacher t ON l.teacher_id = t.teacher_id;`} />
      <Exercise id="pb-2" db="music" prompt="2. List first_name and last_name of Intermediate students who joined at least one lesson, using JOIN. No duplicates." solution={`SELECT DISTINCT s.first_name, s.last_name FROM student s JOIN joins j ON s.student_id = j.student_id WHERE s.level = 'Intermediate';`} />
      <Exercise id="pb-3" db="music" prompt="3. List first_name and last_name of students who joined a Piano lesson. Each student once." solution={`SELECT DISTINCT s.first_name, s.last_name FROM student s JOIN joins j ON s.student_id = j.student_id JOIN lesson l ON l.lesson_id = j.lesson_id JOIN instrument i ON i.instr_id = l.instr_id WHERE i.name = 'Piano';`} hint="Four tables: student, joins, lesson, instrument." />
      <Exercise id="pb-4" db="music" prompt='4. List first_name and last_name of ALL students and the number of lessons each joined (0 for none). Call the count "Lessons Joined".' solution={`SELECT s.first_name, s.last_name, COUNT(j.lesson_id) AS "Lessons Joined" FROM student s LEFT JOIN joins j ON s.student_id = j.student_id GROUP BY s.student_id;`} />
      <Exercise id="pb-5" db="music" prompt="5. For lessons with more than 2 students, show the instrument name, the lesson_date and the number of students." solution={`SELECT i.name, l.lesson_date, COUNT(j.student_id) FROM lesson l JOIN instrument i ON l.instr_id = i.instr_id JOIN joins j ON j.lesson_id = l.lesson_id GROUP BY l.lesson_id HAVING COUNT(j.student_id) > 2;`} />
      <Exercise
        id="pb-6"
        db="music"
        prompt="6. Using a LEFT JOIN, list each instrument family and its number of lessons (families with 0 included). Then add a last row 'Total' with the total number of lessons."
        solution={`SELECT i.family, COUNT(l.lesson_id) FROM instrument i LEFT JOIN lesson l ON l.instr_id = i.instr_id GROUP BY i.family
UNION ALL
SELECT 'Total', COUNT(*) FROM lesson;`}
        hint="GROUP BY family, then UNION ALL a second SELECT."
      />
    </>
  );
}

export function PracticeSqlC() {
  return (
    <>
      <p className="lead">SQL set C: nested queries with IN, NOT IN, EXISTS and NOT EXISTS. Music School database.</p>
      <Exercise id="pc-1" db="music" prompt="1. List first_name and last_name of students who live in Boston, Austin or Phoenix. Use IN with a list." solution={`SELECT first_name, last_name FROM student WHERE city IN ('Boston', 'Austin', 'Phoenix');`} />
      <Exercise id="pc-2" db="music" prompt="2. List first_name and last_name of students who were in at least one lesson together with Mary Irving (don't list Mary herself). Each student once." solution={`SELECT DISTINCT s.first_name, s.last_name FROM student s JOIN joins j ON s.student_id = j.student_id WHERE j.lesson_id IN (SELECT j2.lesson_id FROM joins j2 JOIN student m ON m.student_id = j2.student_id WHERE m.first_name = 'Mary' AND m.last_name = 'Irving') AND NOT (s.first_name = 'Mary' AND s.last_name = 'Irving');`} hint="Inner query: lesson_ids Mary joined. Outer: students in those lessons, minus Mary." />
      <Exercise id="pc-3" db="music" prompt="3. Hiring gap: list instr_id and name of instruments that no teacher can teach. Use NOT EXISTS." solution={`SELECT i.instr_id, i.name FROM instrument i WHERE NOT EXISTS (SELECT 1 FROM can_teach c WHERE c.instr_id = i.instr_id);`} />
      <Exercise id="pc-4" db="music" prompt="4. List first_name and last_name of Beginner students who have never joined a lesson." solution={`SELECT first_name, last_name FROM student s WHERE level = 'Beginner' AND NOT EXISTS (SELECT 1 FROM joins j WHERE j.student_id = s.student_id);`} />
      <Exercise id="pc-5" db="music" prompt="5. List the names of instruments that have at least one lesson scheduled. Use IN or EXISTS, no JOIN." solution={`SELECT name FROM instrument WHERE instr_id IN (SELECT instr_id FROM lesson);`} />
      <Exercise id="pc-6" db="music" prompt="6. List first_name and hourly_rate of teachers who charge less than EVERY teacher who can teach Piano." solution={`SELECT first_name, hourly_rate FROM teacher WHERE hourly_rate < (SELECT MIN(t.hourly_rate) FROM teacher t JOIN can_teach c ON t.teacher_id = c.teacher_id JOIN instrument i ON i.instr_id = c.instr_id WHERE i.name = 'Piano');`} hint="MySQL: < ALL (subquery). Here: < (SELECT MIN(...))." />
    </>
  );
}

// ---------------------------------------------------------------- P7 RA
export function PracticeRA() {
  return (
    <>
      <p className="lead">Relational algebra set on the Music School. For each: write the RA, check it, then (on paper) write the SQL twin and the result table.</p>
      <RAExercise id="pr-ra-1" db="music" prompt="1. First name, last name and city of Beginner students." solution={"π[first_name, last_name, city](σ[level = 'Beginner'](student))"} />
      <RAExercise id="pr-ra-2" db="music" prompt="2. First and last names of students who joined lesson 301." solution={'π[first_name, last_name](σ[lesson_id = 301](joins) ⋈ student)'} />
      <RAExercise id="pr-ra-3" db="music" prompt="3. Names of the instruments Laura can teach." solution={"π[name](σ[first_name = 'Laura'](teacher) ⋈ can_teach ⋈ instrument)"} hint="teacher ⋈ can_teach ⋈ instrument (natural joins on teacher_id, then instr_id)." />
      <RAExercise id="pr-ra-4" db="music" prompt="4. student_id of students who joined both a Piano lesson and a Violin lesson." solution={"P ← π[student_id](joins ⋈ σ[instr_id = 2](lesson))\nV ← π[student_id](joins ⋈ σ[instr_id = 3](lesson))\nP ∩ V"} hint="Piano is instr_id 2, Violin is 3. Build both sets, then ∩." />
      <RAExercise id="pr-ra-5" db="music" prompt="5. First names of teachers who have not taught any lesson." solution={'π[first_name](teacher ⋈ (π[teacher_id](teacher) − π[teacher_id](lesson)))'} />
      <RAExercise id="pr-ra-6" db="music" prompt="6. For each lesson_id, the number of students who joined it. Output (lesson_id, n)." solution={'γ[lesson_id; COUNT(student_id) AS n](joins)'} />
      <RAExercise id="pr-ra-7" db="music" prompt="7. First names of students who joined EVERY Guitar lesson." solution={"GL ← π[lesson_id](σ[instr_id = 1](lesson))\nπ[first_name]((π[student_id, lesson_id](joins) ÷ GL) ⋈ student)"} hint="Division: (student, lesson) pairs ÷ all Guitar lesson ids." />
    </>
  );
}

// ---------------------------------------------------------------- P8 + P9 normalization
const RIDE_ROWS = [
  ['R201', 'Holly Archer', '555-0111', 7, 'Roadster', 'Basket,Bell', 6, 120, '5/2/2026', '5/3/2026'],
  ['R202', 'Caleb Ward', '555-0122', 7, 'Roadster', 'Basket,Bell', 6, 120, '5/4/2026', '5/4/2026'],
  ['R201', 'Holly Archer', '555-0111', 9, 'Trailblazer', 'Lights,Lock,Rack', 9, 140, '5/6/2026', '5/8/2026'],
  ['R203', 'Jack Kemp', '555-0133', 9, 'Trailblazer', 'Lights,Lock,Rack', 9, 140, '5/9/2026', '5/9/2026'],
  ['R204', 'Mia Stone', '555-0144', 12, 'Roadster', 'Bell', 6, 120, '5/9/2026', '5/10/2026'],
  ['R202', 'Caleb Ward', '555-0122', 15, 'CargoPro', 'Rack,Lock', 11, 200, '5/11/2026', '5/12/2026'],
  ['R201', 'Holly Archer', '555-0111', 7, 'Roadster', 'Basket,Bell', 6, 120, '5/14/2026', '5/15/2026'],
  ['R205', 'Zoe Irwin', '555-0155', 15, 'CargoPro', 'Rack,Lock', 11, 200, '5/16/2026', '5/18/2026'],
];

export function PracticeNormalize() {
  return (
    <>
      <p className="lead">Normalization practice: a bike rental shop kept everything in one spreadsheet. Find the key, the partial and transitive dependencies, and design 3NF tables.</p>
      <MiniTable cols={['RiderID', 'RiderName', 'RiderPhone', 'BikeNo', 'Model', 'Accessories', 'HourlyRate', 'MaxLoadKg', 'StartDate', 'ReturnDate']} rows={RIDE_ROWS} />
      <p>Functional dependencies (from the shop's rules):</p>
      <ol>
        <li>{'{RiderID, BikeNo, StartDate} → ReturnDate'}</li>
        <li>BikeNo → Model, Accessories</li>
        <li>Model → HourlyRate, MaxLoadKg</li>
        <li>RiderID → RiderName, RiderPhone</li>
      </ol>
      <Quiz id="pr-nf-1" q="1. Is the spreadsheet in 1NF?" options={['Yes', 'No, because Accessories holds lists like "Basket,Bell"', 'No, because there is no primary key column', 'No, because dates are not atomic']} answer={1} explain="A cell must hold one atomic value. Move accessories into BIKE_ACCESSORY(BikeNo, Accessory), one row per accessory." />
      <Quiz id="pr-nf-2" q="2. After fixing 1NF, what is the candidate key of the rental relation?" options={['RiderID', '{RiderID, BikeNo}', '{RiderID, BikeNo, StartDate}', '{BikeNo, StartDate, ReturnDate}']} answer={2} explain="Holly rented bike 7 twice (5/2 and 5/14), so {RiderID, BikeNo} repeats. Adding StartDate makes it unique, and the closure of {RiderID, BikeNo, StartDate} reaches every attribute." />
      <Quiz id="pr-nf-3" q="3. Which of these is a partial dependency?" options={['{RiderID, BikeNo, StartDate} → ReturnDate', 'BikeNo → Model', 'Model → HourlyRate', 'None']} answer={1} explain="BikeNo is part of the key and determines a non-prime attribute. RiderID → RiderName is the other one." />
      <Quiz id="pr-nf-4" q="4. Which dependency is transitive (blocks 3NF after the 2NF split)?" options={['RiderID → RiderPhone', 'BikeNo → Model', 'Model → HourlyRate, MaxLoadKg', '{RiderID, BikeNo, StartDate} → ReturnDate']} answer={2} explain="In BIKE(BikeNo, Model, HourlyRate, MaxLoadKg): BikeNo → Model → HourlyRate. Split off MODEL(Model, HourlyRate, MaxLoadKg)." />
      <h3>Verify with the lab</h3>
      <p>The lab below is preloaded with this relation (Accessories already moved out). Compare its 3NF synthesis with your own design.</p>
      <FDLab preset={4} />
      <Reveal>
        <MiniTable
          cols={['Relation', 'Primary key', 'Foreign keys']}
          rows={[
            ['RENTAL(RiderID, BikeNo, StartDate, ReturnDate)', 'RiderID, BikeNo, StartDate', 'RiderID → RIDER, BikeNo → BIKE'],
            ['RIDER(RiderID, RiderName, RiderPhone)', 'RiderID', ''],
            ['BIKE(BikeNo, Model)', 'BikeNo', 'Model → MODEL'],
            ['MODEL(Model, HourlyRate, MaxLoadKg)', 'Model', ''],
            ['BIKE_ACCESSORY(BikeNo, Accessory)', 'BikeNo, Accessory', 'BikeNo → BIKE'],
          ]}
        />
      </Reveal>
    </>
  );
}

const RAW = `CREATE TABLE rentals_raw (rider_id TEXT, rider_name TEXT, rider_phone TEXT, bike_no INT, model TEXT,
  hourly_rate INT, max_load INT, start_date TEXT, return_date TEXT);
INSERT INTO rentals_raw VALUES
${RIDE_ROWS.map((r) => `('${r[0]}','${r[1]}','${r[2]}',${r[3]},'${r[4]}',${r[6]},${r[7]},'${r[8]}','${r[9]}')`).join(',\n')};
CREATE TABLE accessories_raw (bike_no INT, accessory TEXT);
INSERT INTO accessories_raw VALUES (7,'Basket'),(7,'Bell'),(9,'Lights'),(9,'Lock'),(9,'Rack'),(12,'Bell'),(15,'Rack'),(15,'Lock');`;

export function PracticeBuild() {
  return (
    <>
      <p className="lead">Implement the 3NF bike shop design for real: create the tables, fill them from the raw import with INSERT ... SELECT DISTINCT, then rebuild the original sheet with joins.</p>
      <p>
        The raw data is already loaded as <code>rentals_raw</code> (accessories were split for you into <code>accessories_raw</code>):
      </p>
      <SqlBlock db={null} setup={RAW} autoRun height={40} code={`SELECT * FROM rentals_raw;`} />
      <Callout type="tip" title="The pattern">
        <code>INSERT INTO rider SELECT DISTINCT rider_id, rider_name, rider_phone FROM rentals_raw;</code> Create the parent tables (model, rider) first, then the children (bike, rental), so foreign keys always have something to point to.
      </Callout>
      <Exercise
        id="pr-build-1"
        db={null}
        setup={RAW}
        prompt={
          <>
            Create and populate <code>model(model PK, hourly_rate, max_load)</code>, <code>rider(rider_id PK, rider_name, rider_phone)</code>, <code>bike(bike_no PK, model FK)</code>, <code>bike_accessory(bike_no FK, accessory, PK both)</code> and <code>rental(rider_id FK, bike_no FK, start_date, return_date, PK (rider_id, bike_no, start_date))</code>.
          </>
        }
        solution={`CREATE TABLE model (model TEXT PRIMARY KEY, hourly_rate INT, max_load INT);
CREATE TABLE rider (rider_id TEXT PRIMARY KEY, rider_name TEXT, rider_phone TEXT);
CREATE TABLE bike (bike_no INT PRIMARY KEY, model TEXT REFERENCES model(model));
CREATE TABLE bike_accessory (bike_no INT REFERENCES bike(bike_no), accessory TEXT, PRIMARY KEY (bike_no, accessory));
CREATE TABLE rental (rider_id TEXT REFERENCES rider(rider_id), bike_no INT REFERENCES bike(bike_no),
  start_date TEXT, return_date TEXT, PRIMARY KEY (rider_id, bike_no, start_date));
INSERT INTO model SELECT DISTINCT model, hourly_rate, max_load FROM rentals_raw;
INSERT INTO rider SELECT DISTINCT rider_id, rider_name, rider_phone FROM rentals_raw;
INSERT INTO bike SELECT DISTINCT bike_no, model FROM rentals_raw;
INSERT INTO bike_accessory SELECT bike_no, accessory FROM accessories_raw;
INSERT INTO rental SELECT rider_id, bike_no, start_date, return_date FROM rentals_raw;`}
        checkWith={`SELECT (SELECT COUNT(*) FROM model), (SELECT COUNT(*) FROM rider), (SELECT COUNT(*) FROM bike), (SELECT COUNT(*) FROM bike_accessory), (SELECT COUNT(*) FROM rental);
SELECT r.rider_id, ri.rider_name, r.bike_no, b.model, m.hourly_rate, r.start_date, r.return_date
FROM rental r JOIN rider ri ON ri.rider_id = r.rider_id JOIN bike b ON b.bike_no = r.bike_no JOIN model m ON m.model = b.model`}
        hint="Order matters: model, rider, bike, bike_accessory, rental."
      />
      <Exercise
        id="pr-build-2"
        db={null}
        setup={`${RAW}
CREATE TABLE model (model TEXT PRIMARY KEY, hourly_rate INT, max_load INT);
CREATE TABLE rider (rider_id TEXT PRIMARY KEY, rider_name TEXT, rider_phone TEXT);
CREATE TABLE bike (bike_no INT PRIMARY KEY, model TEXT REFERENCES model(model));
CREATE TABLE rental (rider_id TEXT, bike_no INT, start_date TEXT, return_date TEXT, PRIMARY KEY (rider_id, bike_no, start_date));
INSERT INTO model SELECT DISTINCT model, hourly_rate, max_load FROM rentals_raw;
INSERT INTO rider SELECT DISTINCT rider_id, rider_name, rider_phone FROM rentals_raw;
INSERT INTO bike SELECT DISTINCT bike_no, model FROM rentals_raw;
INSERT INTO rental SELECT rider_id, bike_no, start_date, return_date FROM rentals_raw;`}
        prompt="The normalized tables model, rider, bike and rental are now filled. Rebuild the original sheet with joins: rider_id, rider_name, rider_phone, bike_no, model, hourly_rate, max_load, start_date, return_date (one row per rental)."
        solution={`SELECT r.rider_id, ri.rider_name, ri.rider_phone, r.bike_no, b.model, m.hourly_rate, m.max_load, r.start_date, r.return_date
FROM rental r JOIN rider ri ON ri.rider_id = r.rider_id JOIN bike b ON b.bike_no = r.bike_no JOIN model m ON m.model = b.model;`}
      />
      <Quiz id="pr-build-q" q="Your rebuild returns 8 rows, the raw table has 8 rows. What does that tell you about the decomposition?" options={['It is lossless (no rows lost, no fake rows)', 'It is dependency-preserving', 'It is in BCNF', 'Nothing']} answer={0} explain="Joining the pieces back gave exactly the original rows: that's the definition of a lossless join decomposition." />
    </>
  );
}

// ---------------------------------------------------------------- P10 mock quizzes
export function MockQuiz1() {
  return (
    <>
      <p className="lead">Mock quiz on ER modeling, mapping and integrity constraints. No time limit, but try to answer before reading the explanation.</p>
      <Quiz id="mq1-1" q="A FLIGHT has many SEATs; seat numbers (12A) repeat across flights. SEAT should be…" options={['a strong entity', 'a weak entity with partial key seat_no', 'a multivalued attribute of FLIGHT only', 'an M:N relationship']} answer={1} explain="seat_no is only unique within one flight, so key = (flight_no, seat_no)." />
      <Quiz id="mq1-2" q="AUTHOR M:N BOOK with attribute royalty_pct. Where does royalty_pct go after mapping?" options={['AUTHOR', 'BOOK', 'The bridge table WRITES(author_id, isbn, royalty_pct)', 'Nowhere, it is derived']} answer={2} explain="Relationship attributes of an M:N go into the new bridge table." />
      <Quiz id="mq1-3" q="COUNTRY 1:1 CAPITAL_CITY, every country has a capital, not every city is a capital. Best place for the FK?" options={['capital_city_id in COUNTRY', 'country_id in CITY', 'A separate table', 'Both']} answer={0} explain="Put it on the total participation side (COUNTRY), so it's never NULL. Add UNIQUE." />
      <Quiz id="mq1-4" q="Deleting a parent row that has children, with no ON DELETE clause, will…" options={['delete the children too', 'set the children FK to NULL', 'be rejected (referential integrity)', 'succeed silently']} answer={2} explain="Default is RESTRICT / NO ACTION: the delete is refused." />
      <Quiz id="mq1-5" q="Insert <NULL, 'Bio', 3> into COURSE(course_id PK, title, credits). Violation?" options={['Key constraint', 'Entity integrity', 'Domain', 'Referential']} answer={1} explain="A NULL primary key violates entity integrity." />
      <Quiz id="mq1-6" q="A record label stores which musicians play which instruments (many to many) and which ONE musician produced each album. How many relationship types at minimum?" options={['1', '2', '3', '4']} answer={1} explain="PLAYS (M:N, MUSICIAN–INSTRUMENT) and PRODUCES (1:N, MUSICIAN–ALBUM)." />
      <Quiz id="mq1-7" q="Which constraint can't be expressed in a basic ER diagram?" options={['Each order has exactly one customer', 'An employee has many phone numbers', 'An employee cannot supervise themselves', 'A dependent is identified through an employee']} answer={2} explain="Value-based rules like 'not themselves' need a CHECK/trigger. The others are cardinality, multivalued attribute, weak entity." />
      <Quiz id="mq1-8" q="Which is a superkey but NOT a candidate key of STUDENT(student_id, email, name), where student_id and email are each unique?" options={['student_id', 'email', '{student_id, name}', 'name']} answer={2} explain="{student_id, name} is unique but not minimal: drop name and it's still unique." />
    </>
  );
}

export function MockQuiz2() {
  return (
    <>
      <p className="lead">Mock quiz on SQL using the Pet Shelter database. Run anything you like in the box first.</p>
      <SqlBlock db="shelter" height={60} code={`SELECT * FROM pet;\nSELECT * FROM adoption;`} />
      <Quiz id="mq2-1" q="Which attribute alone identifies an adopter?" options={['first_name', 'last_name', 'city', 'adopter_id']} answer={3} explain="The primary key. email is also unique, so it's a candidate key too, but it's not listed." />
      <Quiz id="mq2-2" q="You want pets that had more than one vet visit. What do you definitely need?" options={['ORDER BY', 'GROUP BY + HAVING', 'DISTINCT', 'LIKE']} answer={1} explain="Group visits per pet and keep groups with COUNT(*) > 1." />
      <Quiz id="mq2-3" q="Which query lists each adopted pet's name with the fee paid?" options={['SELECT name, fee FROM pet;', 'SELECT name, fee FROM adoption;', 'SELECT p.name, a.fee FROM pet p JOIN adoption a ON p.pet_id = a.pet_id;', 'SELECT pet.name, adoption.fee FROM pet, adoption;']} answer={2} explain="D is a Cartesian product with no join condition. A and B reference columns from the wrong table." />
      <Quiz id="mq2-4" q="What does SELECT COUNT(*) FROM pet p LEFT JOIN adoption a ON p.pet_id = a.pet_id; return?" options={['6', '10', '16', '60']} answer={1} explain="LEFT JOIN keeps all 10 pets; each pet has at most one adoption (pet_id is UNIQUE in adoption), so 10 rows." />
      <Quiz id="mq2-5" q="To guarantee every vet_visit.pet_id exists in pet, you need…" options={['PRIMARY KEY', 'UNIQUE', 'FOREIGN KEY ... REFERENCES pet(pet_id)', 'CHECK']} answer={2} explain="Referential integrity is enforced by a foreign key." />
      <Quiz id="mq2-6" q="Which finds pets never adopted?" options={['... WHERE pet_id NOT IN (SELECT pet_id FROM adoption)', '... WHERE pet_id <> (SELECT pet_id FROM adoption)', '... WHERE NOT pet_id', '... HAVING COUNT(*) = 0']} answer={0} explain="NOT IN (or NOT EXISTS). Option B fails because the subquery returns many rows." />
      <Exercise id="mq2-ex1" db="shelter" prompt="Write it: list the name of every Dog that has been adopted, together with the adopter's first_name." solution={`SELECT p.name, ad.first_name FROM pet p JOIN adoption a ON p.pet_id = a.pet_id JOIN adopter ad ON ad.adopter_id = a.adopter_id WHERE p.species = 'Dog';`} />
      <Exercise id="mq2-ex2" db="shelter" prompt="Write it: for each shelter name, the number of pets it has and how many of them are adopted." solution={`SELECT s.name, COUNT(p.pet_id), COUNT(a.adoption_id) FROM shelter s LEFT JOIN pet p ON p.shelter_id = s.shelter_id LEFT JOIN adoption a ON a.pet_id = p.pet_id GROUP BY s.shelter_id;`} hint="Two LEFT JOINs, then COUNT a column from each side." />
    </>
  );
}
