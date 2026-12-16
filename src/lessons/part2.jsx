import SqlBlock from '../components/SqlBlock';
import JoinExplainer from '../components/JoinExplainer';
import Exercise from '../components/Exercise';
import Quiz from '../components/Quiz';
import Visualizer from '../tools/Visualizer';
import { Callout, Code, KeyIdea, MiniTable } from '../components/Bits';

export function SqlDdl() {
  return (
    <>
      <p className="lead">SQL has two halves: DDL defines structure (CREATE, ALTER, DROP) and DML changes data (INSERT, UPDATE, DELETE). SELECT gets its own lessons.</p>
      <h3>CREATE TABLE</h3>
      <SqlBlock
        db={null}
        height={230}
        code={`CREATE TABLE course (
  course_id  INTEGER PRIMARY KEY,
  code       TEXT NOT NULL UNIQUE,
  title      TEXT NOT NULL,
  credits    INTEGER DEFAULT 4 CHECK (credits BETWEEN 1 AND 6)
);
CREATE TABLE enrollment (
  student_id INTEGER NOT NULL,
  course_id  INTEGER NOT NULL REFERENCES course(course_id),
  grade      TEXT,
  PRIMARY KEY (student_id, course_id)
);
INSERT INTO course (course_id, code, title) VALUES (1, 'CS340', 'Databases');
INSERT INTO course VALUES (2, 'CS261', 'Data Structures', 4);
SELECT * FROM course;`}
      />
      <Callout type="mysql" title="MySQL version of the same thing">
        <Code>{`CREATE TABLE course (
  course_id INT(11) NOT NULL AUTO_INCREMENT,
  code      VARCHAR(10) NOT NULL UNIQUE,
  title     VARCHAR(100) NOT NULL,
  credits   INT DEFAULT 4 CHECK (credits BETWEEN 1 AND 6),
  PRIMARY KEY (course_id)
) ENGINE = InnoDB;`}</Code>
        MySQL wants sizes on VARCHAR and uses AUTO_INCREMENT. In SQLite, an <code>INTEGER PRIMARY KEY</code> auto-numbers by itself.
      </Callout>
      <h3>INSERT, UPDATE, DELETE</h3>
      <SqlBlock
        height={200}
        code={`-- give everyone in Operations (dept 4) a 5% raise
UPDATE employee
SET salary = salary * 1.05
WHERE dept_id = 4;

-- remove all hours rows with NULL hours
DELETE FROM works_on WHERE hours IS NULL;

-- add a new project
INSERT INTO project (proj_id, name, location, dept_id)
VALUES (50, 'Horizon', 'Denver', 5);

SELECT emp_id, first_name, salary FROM employee WHERE dept_id = 4;`}
      />
      <Callout type="warn" title="The classic disaster">
        <code>UPDATE employee SET salary = 0;</code> with no WHERE updates <b>every</b> row. Same for DELETE. Write the WHERE first, then the rest.
      </Callout>
      <h3>ALTER and DROP</h3>
      <SqlBlock
        height={90}
        code={`ALTER TABLE employee ADD COLUMN email TEXT;
UPDATE employee SET email = lower(first_name) || '@company.com';
SELECT emp_id, first_name, email FROM employee LIMIT 4;`}
      />
      <Exercise
        id="ex-ddl-1"
        prompt={
          <>
            Move every employee who lives in <b>Austin</b> to department <b>7</b> and set their salary to <b>50000</b>.
          </>
        }
        solution={`UPDATE employee SET dept_id = 7, salary = 50000 WHERE city = 'Austin';`}
        checkWith={`SELECT emp_id, dept_id, salary FROM employee`}
        hint="One UPDATE can set two columns: SET a = ..., b = ..."
      />
      <Exercise
        id="ex-ddl-2"
        prompt={
          <>
            Delete every <code>works_on</code> row with fewer than <b>10</b> hours (NULL hours should stay).
          </>
        }
        solution={`DELETE FROM works_on WHERE hours < 10;`}
        checkWith={`SELECT * FROM works_on`}
      />
    </>
  );
}

export function SqlSelect() {
  return (
    <>
      <p className="lead">
        Every query is the same shape: <code>SELECT</code> what columns, <code>FROM</code> which tables, <code>WHERE</code> which rows. Everything else is extra.
      </p>
      <Code>{`SELECT   [DISTINCT] columns / expressions
FROM     tables
WHERE    row condition
GROUP BY grouping columns
HAVING   group condition
ORDER BY sort columns [ASC|DESC]
LIMIT    n;`}</Code>
      <h3>Filtering with WHERE</h3>
      <MiniTable
        cols={['Operator', 'Example']}
        rows={[
          ['=  <>  <  >  <=  >=', "salary >= 60000, city <> 'Boston'"],
          ['AND / OR / NOT', "dept_id = 5 AND city = 'Boston'"],
          ['BETWEEN a AND b (inclusive)', 'salary BETWEEN 40000 AND 60000'],
          ['IN (list)', "city IN ('Seattle', 'Denver')"],
          ['LIKE pattern', "last_name LIKE 'S%'  (% = any chars, _ = one char)"],
          ['IS NULL / IS NOT NULL', 'supervisor_id IS NULL  (never = NULL!)'],
        ]}
      />
      <SqlBlock
        height={90}
        code={`SELECT first_name, last_name, city, salary
FROM employee
WHERE city IN ('Seattle', 'Denver')
  AND salary BETWEEN 50000 AND 90000;`}
      />
      <h3>Expressions, aliases, DISTINCT, ORDER BY, LIMIT</h3>
      <SqlBlock
        height={110}
        code={`SELECT first_name || ' ' || last_name AS full_name,
       salary,
       salary * 1.10 AS after_raise
FROM employee
ORDER BY salary DESC
LIMIT 5;`}
      />
      <Callout type="mysql" title="String concat">
        SQLite uses <code>a || b</code>. MySQL uses <code>CONCAT(a, b)</code> (newer SQLite understands <code>concat()</code> too).
      </Callout>
      <SqlBlock
        height={50}
        code={`SELECT DISTINCT city FROM employee ORDER BY city;`}
      />
      <h3>See the execution order</h3>
      <p>
        You <i>write</i> SELECT first, but the database <i>runs</i> FROM first. Step through it. Green rows survive WHERE, red ones die.
      </p>
      <Visualizer
        compact
        initialSql={`SELECT first_name, salary * 1.1 AS raised
FROM employee
WHERE city = 'Boston' AND salary > 45000
ORDER BY raised DESC
LIMIT 3;`}
      />
      <h3>Practice</h3>
      <Exercise
        id="ex-sel-1"
        prompt="List first_name and last_name of employees who live in Seattle and earn more than 50000."
        solution={`SELECT first_name, last_name FROM employee WHERE city = 'Seattle' AND salary > 50000;`}
      />
      <Exercise
        id="ex-sel-2"
        prompt="List each different city employees live in, alphabetically, without duplicates."
        solution={`SELECT DISTINCT city FROM employee ORDER BY city;`}
        hint="DISTINCT + ORDER BY."
      />
      <Exercise
        id="ex-sel-3"
        prompt="Find first_name and last_name of employees whose last name starts with S."
        solution={`SELECT first_name, last_name FROM employee WHERE last_name LIKE 'S%';`}
      />
      <Exercise
        id="ex-sel-4"
        prompt="For department 4, show first_name, salary, and the salary after a 10% raise. Sort by the raised salary, highest first."
        solution={`SELECT first_name, salary, salary * 1.1 AS raised FROM employee WHERE dept_id = 4 ORDER BY raised DESC;`}
      />
      <Exercise
        id="ex-sel-5"
        prompt="Show the first_name of the 3 lowest paid employees, lowest first."
        solution={`SELECT first_name FROM employee ORDER BY salary ASC LIMIT 3;`}
      />
      <Quiz
        id="q-sel-1"
        q="Why does WHERE raised > 60000 fail when raised is an alias defined in SELECT?"
        options={['Aliases are not allowed in SQL', 'WHERE runs before SELECT, so the alias does not exist yet', 'You need double quotes', 'It works fine']}
        answer={1}
        explain="Logical order is FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY. WHERE runs before the alias is created. ORDER BY runs after, so it can use it. (SQLite is lenient and sometimes allows it; MySQL and the exam do not.)"
      />
    </>
  );
}

export function SqlJoins() {
  return (
    <>
      <p className="lead">Data is split across tables on purpose (that's normalization). Joins glue it back together using the foreign keys.</p>
      <h3>Implicit join (comma + WHERE)</h3>
      <p>
        <code>FROM employee, department</code> makes every possible pair (Cartesian product: 13 × 5 = 65 rows). The WHERE clause then keeps only matching pairs. Step through it:
      </p>
      <Visualizer
        compact
        initialSql={`SELECT e.first_name, d.name
FROM employee e, department d
WHERE e.dept_id = d.dept_id;`}
      />
      <h3>Explicit JOIN ... ON</h3>
      <p>Same result, clearer intent. Join conditions live in ON, filters live in WHERE.</p>
      <SqlBlock
        height={90}
        code={`SELECT e.first_name, d.name AS department, p.name AS project, w.hours
FROM employee e
JOIN department d ON e.dept_id = d.dept_id
JOIN works_on  w ON w.emp_id = e.emp_id
JOIN project   p ON p.proj_id = w.proj_id
WHERE d.name = 'Engineering';`}
      />
      <h3>Join types</h3>
      <MiniTable
        cols={['Join', 'Keeps']}
        rows={[
          ['[INNER] JOIN', 'only rows that match on both sides'],
          ['LEFT [OUTER] JOIN', 'every row of the left table; NULLs where the right has no match'],
          ['RIGHT [OUTER] JOIN', 'every row of the right table'],
          ['FULL [OUTER] JOIN', 'everything from both (MySQL has no FULL JOIN: use LEFT UNION RIGHT)'],
          ['NATURAL JOIN', 'joins on all same-named columns automatically (dangerous!)'],
          ['CROSS JOIN', 'every pair, no condition'],
        ]}
      />
      <JoinExplainer />
      <h3>LEFT JOIN: don't lose the lonely rows</h3>
      <p>Which departments have how many employees? With an inner join, Legal (no employees) vanishes. LEFT JOIN keeps it.</p>
      <SqlBlock
        height={90}
        code={`SELECT d.name, COUNT(e.emp_id) AS staff
FROM department d
LEFT JOIN employee e ON e.dept_id = d.dept_id
GROUP BY d.dept_id;`}
      />
      <Callout type="exam" title="COUNT(*) vs COUNT(column) with LEFT JOIN">
        Use <code>COUNT(e.emp_id)</code>, not <code>COUNT(*)</code>. The padded row for Legal is one row full of NULLs, so COUNT(*) would say 1. COUNT(column) skips NULLs and correctly says 0.
      </Callout>
      <h3>Self join</h3>
      <p>Join a table to itself with two aliases. Here: each employee and their supervisor.</p>
      <SqlBlock
        height={70}
        code={`SELECT e.first_name AS employee, s.first_name AS supervisor
FROM employee e
LEFT JOIN employee s ON e.supervisor_id = s.emp_id;`}
      />
      <h3>Practice</h3>
      <Exercise
        id="ex-join-1"
        prompt="List each employee's first_name together with the name of their department."
        solution={`SELECT e.first_name, d.name FROM employee e JOIN department d ON e.dept_id = d.dept_id;`}
      />
      <Exercise
        id="ex-join-2"
        prompt="List the first_name of every employee who works on the project named 'Apollo'."
        solution={`SELECT e.first_name FROM employee e JOIN works_on w ON e.emp_id = w.emp_id JOIN project p ON p.proj_id = w.proj_id WHERE p.name = 'Apollo';`}
      />
      <Exercise
        id="ex-join-3"
        db="music"
        prompt="List the first_name and last_name of students from Boston who joined at least one Guitar lesson. Each student once."
        solution={`SELECT DISTINCT s.first_name, s.last_name FROM student s JOIN joins j ON s.student_id = j.student_id JOIN lesson l ON l.lesson_id = j.lesson_id JOIN instrument i ON i.instr_id = l.instr_id WHERE s.city = 'Boston' AND i.name = 'Guitar';`}
        hint="student → joins → lesson → instrument. Then DISTINCT."
      />
      <Exercise
        id="ex-join-4"
        db="music"
        prompt="Show every teacher's first_name and how many lessons they have taught. Teachers with no lessons must appear with 0."
        solution={`SELECT t.first_name, COUNT(l.lesson_id) FROM teacher t LEFT JOIN lesson l ON l.teacher_id = t.teacher_id GROUP BY t.teacher_id;`}
        hint="LEFT JOIN from teacher, and count a column from the right side."
      />
      <Exercise
        id="ex-join-5"
        db="music"
        prompt="For each lesson show lesson_id, the instrument name, and the teacher's last_name. A lesson with no teacher assigned must still show up."
        solution={`SELECT l.lesson_id, i.name, t.last_name FROM lesson l JOIN instrument i ON l.instr_id = i.instr_id LEFT JOIN teacher t ON l.teacher_id = t.teacher_id;`}
      />
      <Quiz
        id="q-join-1"
        q="employee has 13 rows, department has 5. How many rows does SELECT * FROM employee, department return?"
        options={['13', '5', '18', '65']}
        answer={3}
        explain="No WHERE means Cartesian product: 13 × 5 = 65."
      />
    </>
  );
}

export function SqlGroup() {
  return (
    <>
      <p className="lead">Aggregates squash many rows into one number. GROUP BY decides which rows get squashed together; HAVING filters the squashed groups.</p>
      <MiniTable
        cols={['Function', 'Returns', 'NULLs?']}
        rows={[
          ['COUNT(*)', 'number of rows', 'counts them'],
          ['COUNT(col)', 'number of non-NULL values', 'skips'],
          ['COUNT(DISTINCT col)', 'number of different values', 'skips'],
          ['SUM / AVG', 'total / average', 'skips (AVG divides by non-NULL count)'],
          ['MIN / MAX', 'smallest / largest', 'skips'],
        ]}
      />
      <SqlBlock
        height={60}
        code={`SELECT COUNT(*) AS people, SUM(salary) AS payroll, AVG(salary) AS avg_sal, MAX(salary) AS top
FROM employee;`}
      />
      <h3>GROUP BY</h3>
      <p>Step through and watch the buckets form (each color = one group), then HAVING throw groups away.</p>
      <Visualizer
        compact
        initialSql={`SELECT dept_id, COUNT(*) AS staff, AVG(salary) AS avg_salary
FROM employee
WHERE salary > 40000
GROUP BY dept_id
HAVING COUNT(*) >= 2
ORDER BY avg_salary DESC;`}
      />
      <KeyIdea>
        Golden rule: after GROUP BY, every column in SELECT must either be in the GROUP BY or be inside an aggregate. Each group becomes ONE row, so "first_name" of a group of five people makes no sense.
      </KeyIdea>
      <Callout type="warn" title="SQLite and old MySQL let you break the golden rule">
        <code>SELECT dept_id, first_name, AVG(salary) FROM employee GROUP BY dept_id</code> runs here and picks a random first_name. MySQL with ONLY_FULL_GROUP_BY (the default) rejects it. On an exam it's wrong.
      </Callout>
      <h3>WHERE vs HAVING</h3>
      <MiniTable
        cols={['', 'WHERE', 'HAVING']}
        rows={[
          ['Filters', 'rows', 'groups'],
          ['Runs', 'before grouping', 'after grouping'],
          ['Can use aggregates?', 'no', 'yes'],
        ]}
      />
      <h3>Adding a "Total" row with UNION</h3>
      <SqlBlock
        height={110}
        code={`SELECT p.name AS project, SUM(w.hours) AS hours
FROM project p JOIN works_on w ON p.proj_id = w.proj_id
GROUP BY p.name
UNION ALL
SELECT 'Total', SUM(hours) FROM works_on;`}
      />
      <h3>Practice</h3>
      <Exercise
        id="ex-grp-1"
        prompt="For each dept_id, show the number of employees and their average salary."
        solution={`SELECT dept_id, COUNT(*), AVG(salary) FROM employee GROUP BY dept_id;`}
      />
      <Exercise
        id="ex-grp-2"
        prompt="Show the name of each project and its total hours, only for projects with more than 40 total hours."
        solution={`SELECT p.name, SUM(w.hours) FROM project p JOIN works_on w ON p.proj_id = w.proj_id GROUP BY p.proj_id HAVING SUM(w.hours) > 40;`}
      />
      <Exercise
        id="ex-grp-3"
        db="music"
        prompt="For each studio, show the studio and the average rating students gave to lessons held there. Only keep studios whose average rating is higher than 4."
        solution={`SELECT l.studio, AVG(j.rating) FROM lesson l JOIN joins j ON j.lesson_id = l.lesson_id GROUP BY l.studio HAVING AVG(j.rating) > 4;`}
      />
      <Exercise
        id="ex-grp-4"
        db="shelter"
        prompt="For each species, show the species, how many pets there are, and the average age. Sort by count, highest first."
        solution={`SELECT species, COUNT(*) AS n, AVG(age) FROM pet GROUP BY species ORDER BY n DESC, species;`}
        hint="If two species tie on count, sort them by species name as a tie-breaker."
      />
      <Exercise
        id="ex-grp-5"
        db="music"
        prompt="List every instrument name and how many lessons use it, including instruments with 0 lessons."
        solution={`SELECT i.name, COUNT(l.lesson_id) FROM instrument i LEFT JOIN lesson l ON l.instr_id = i.instr_id GROUP BY i.instr_id;`}
        hint="Start FROM instrument and LEFT JOIN lesson."
      />
      <Quiz
        id="q-grp-1"
        q="hours has values 10, 20, NULL. What does AVG(hours) return?"
        options={['10', '15', 'NULL', '30']}
        answer={1}
        explain="Aggregates skip NULL. AVG = (10 + 20) / 2 = 15, not / 3."
      />
    </>
  );
}
