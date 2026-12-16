import SqlBlock from '../components/SqlBlock';
import Exercise from '../components/Exercise';
import Quiz from '../components/Quiz';
import { Callout, Code, KeyIdea, MiniTable } from '../components/Bits';

export function SqlSubqueries() {
  return (
    <>
      <p className="lead">A subquery is a SELECT inside another statement. It lets you ask questions in steps: "employees who earn more than (the average salary)".</p>
      <h3>Scalar subquery: returns one value</h3>
      <SqlBlock
        height={60}
        code={`SELECT first_name, salary
FROM employee
WHERE salary > (SELECT AVG(salary) FROM employee);`}
      />
      <h3>IN / NOT IN: returns a list</h3>
      <SqlBlock
        height={80}
        code={`-- projects that employee E109 works on
SELECT proj_id, name
FROM project
WHERE proj_id IN (SELECT proj_id FROM works_on WHERE emp_id = 'E109');`}
      />
      <h3>ALL / ANY</h3>
      <p>
        <code>salary &gt; ALL (subquery)</code> means bigger than every value; <code>&gt; ANY</code> means bigger than at least one. MySQL supports these, SQLite doesn't, but they always have a MAX/MIN twin:
      </p>
      <MiniTable
        cols={['MySQL', 'Equivalent everywhere']}
        rows={[
          ['x > ALL (SELECT v ...)', 'x > (SELECT MAX(v) ...)'],
          ['x > ANY (SELECT v ...)', 'x > (SELECT MIN(v) ...)'],
          ['x < ALL (SELECT v ...)', 'x < (SELECT MIN(v) ...)'],
          ['x = ANY (SELECT v ...)', 'x IN (SELECT v ...)'],
        ]}
      />
      <Callout type="warn" title="Edge case examiners love">
        If the subquery returns NO rows, <code>&gt; ALL</code> is TRUE for everyone, but <code>&gt; (SELECT MAX ...)</code> compares to NULL and returns nobody.
      </Callout>
      <h3>Correlated subqueries</h3>
      <p>The inner query refers to the outer row, so it re-runs for every outer row. "Employees who earn more than the average <i>of their own department</i>":</p>
      <SqlBlock
        height={80}
        code={`SELECT e.first_name, e.dept_id, e.salary
FROM employee e
WHERE e.salary > (SELECT AVG(x.salary)
                  FROM employee x
                  WHERE x.dept_id = e.dept_id);`}
      />
      <h3>EXISTS / NOT EXISTS</h3>
      <p>EXISTS is true if the subquery returns at least one row. Columns don't matter, so people write SELECT 1 or SELECT *.</p>
      <SqlBlock
        height={80}
        code={`-- employees with at least one dependent
SELECT e.first_name
FROM employee e
WHERE EXISTS (SELECT 1 FROM dependent d WHERE d.emp_id = e.emp_id);`}
      />
      <h3>"For all" = double NOT EXISTS</h3>
      <p>
        SQL has no FOR ALL. Rewrite "employee works on <b>all</b> Engineering projects" as "there is <b>no</b> Engineering project that the employee does <b>not</b> work on". This is relational algebra division (÷).
      </p>
      <SqlBlock
        height={130}
        code={`SELECT e.first_name
FROM employee e
WHERE NOT EXISTS (
  SELECT * FROM project p
  WHERE p.dept_id = 5            -- every Engineering project...
    AND NOT EXISTS (
      SELECT * FROM works_on w
      WHERE w.emp_id = e.emp_id   -- ...that this employee
        AND w.proj_id = p.proj_id -- does NOT work on
    )
);`}
      />
      <p>Another common way: count matches and compare with the total.</p>
      <SqlBlock
        height={100}
        code={`SELECT e.first_name
FROM employee e
JOIN works_on w ON w.emp_id = e.emp_id
JOIN project p  ON p.proj_id = w.proj_id AND p.dept_id = 5
GROUP BY e.emp_id
HAVING COUNT(*) = (SELECT COUNT(*) FROM project WHERE dept_id = 5);`}
      />
      <h3>NULL and three-valued logic</h3>
      <p>
        Any comparison with NULL gives <b>UNKNOWN</b>, not true or false. WHERE only keeps TRUE rows.
      </p>
      <MiniTable
        cols={['AND', 'TRUE', 'FALSE', 'UNKNOWN']}
        rows={[
          ['TRUE', 'TRUE', 'FALSE', 'UNKNOWN'],
          ['FALSE', 'FALSE', 'FALSE', 'FALSE'],
          ['UNKNOWN', 'UNKNOWN', 'FALSE', 'UNKNOWN'],
        ]}
      />
      <MiniTable
        cols={['OR', 'TRUE', 'FALSE', 'UNKNOWN']}
        rows={[
          ['TRUE', 'TRUE', 'TRUE', 'TRUE'],
          ['FALSE', 'TRUE', 'FALSE', 'UNKNOWN'],
          ['UNKNOWN', 'TRUE', 'UNKNOWN', 'UNKNOWN'],
        ]}
      />
      <SqlBlock
        height={110}
        code={`SELECT COUNT(*) AS eq_null      FROM employee WHERE supervisor_id = NULL;   -- always 0!
SELECT COUNT(*) AS is_null      FROM employee WHERE supervisor_id IS NULL;
-- NOT IN + NULL trap: works_on.hours has a NULL, so this returns nothing
SELECT COUNT(*) AS not_in_trap  FROM works_on WHERE 5 NOT IN (SELECT hours FROM works_on);`}
      />
      <Callout type="exam" title="The NOT IN trap">
        <code>x NOT IN (1, 2, NULL)</code> means x≠1 AND x≠2 AND x≠NULL. The last part is UNKNOWN, so the whole thing is never TRUE. If the subquery can contain NULLs, use NOT EXISTS.
      </Callout>
      <h3>Practice</h3>
      <Exercise
        id="ex-sub-1"
        prompt="List first_name and salary of employees who earn more than the company's average salary."
        solution={`SELECT first_name, salary FROM employee WHERE salary > (SELECT AVG(salary) FROM employee);`}
      />
      <Exercise
        id="ex-sub-2"
        prompt="List first_name of employees who do not work on any project."
        solution={`SELECT first_name FROM employee e WHERE NOT EXISTS (SELECT 1 FROM works_on w WHERE w.emp_id = e.emp_id);`}
      />
      <Exercise
        id="ex-sub-3"
        prompt="List first_name and salary of employees who earn more than EVERY employee in department 4 (the '> ALL' question, without ALL)."
        solution={`SELECT first_name, salary FROM employee WHERE salary > (SELECT MAX(salary) FROM employee WHERE dept_id = 4);`}
      />
      <Exercise
        id="ex-sub-4"
        db="supply"
        prompt="List the sname of suppliers who supply EVERY part."
        solution={`SELECT s.sname FROM supplier s WHERE NOT EXISTS (SELECT * FROM part p WHERE NOT EXISTS (SELECT * FROM supplies x WHERE x.sid = s.sid AND x.pid = p.pid));`}
        hint="Double NOT EXISTS: there is no part that this supplier does not supply."
      />
      <Exercise
        id="ex-sub-5"
        db="shelter"
        prompt="List the name and species of pets that have NOT been adopted yet."
        solution={`SELECT name, species FROM pet WHERE pet_id NOT IN (SELECT pet_id FROM adoption);`}
      />
      <Exercise
        id="ex-sub-6"
        prompt="List first_name of employees who have no supervisor."
        solution={`SELECT first_name FROM employee WHERE supervisor_id IS NULL;`}
      />
      <Quiz
        id="q-sub-1"
        q="What does NULL = NULL evaluate to in SQL?"
        options={['TRUE', 'FALSE', 'UNKNOWN (NULL)', 'Error']}
        answer={2}
        explain="NULL means 'unknown value'. Two unknowns might or might not be equal, so the answer is UNKNOWN. Use IS NULL."
      />
    </>
  );
}

export function SqlViews() {
  return (
    <>
      <p className="lead">Views, CTEs, triggers and stored routines let you name and reuse logic inside the database.</p>
      <h3>Views: saved queries that act like tables</h3>
      <SqlBlock
        height={130}
        code={`CREATE VIEW dept_summary AS
SELECT d.name AS department, COUNT(e.emp_id) AS staff, SUM(e.salary) AS payroll
FROM department d LEFT JOIN employee e ON e.dept_id = d.dept_id
GROUP BY d.dept_id;

SELECT * FROM dept_summary WHERE staff > 0 ORDER BY payroll DESC;`}
      />
      <ul>
        <li>A view stores the <b>query</b>, not the data. It's always up to date.</li>
        <li>Used for simplicity (hide joins), security (expose only some columns) and consistency.</li>
        <li>
          Updating through a view only works for simple views (one table, no aggregates, no DISTINCT). Views with GROUP BY are read-only.
        </li>
      </ul>
      <h3>WITH (common table expressions)</h3>
      <p>A CTE is a view that lives for one query. Great for breaking a hard query into named steps.</p>
      <SqlBlock
        height={130}
        code={`WITH proj_hours AS (
  SELECT proj_id, SUM(hours) AS total
  FROM works_on
  GROUP BY proj_id
)
SELECT p.name, ph.total
FROM project p JOIN proj_hours ph ON p.proj_id = ph.proj_id
WHERE ph.total > (SELECT AVG(total) FROM proj_hours);`}
      />
      <h3>Triggers: code that runs automatically</h3>
      <p>
        A trigger fires BEFORE or AFTER an INSERT, UPDATE or DELETE. Inside it, <code>OLD</code> is the row before and <code>NEW</code> is the row after. Two classic uses: audit logs and business rules.
      </p>
      <SqlBlock
        height={260}
        code={`CREATE TABLE salary_log (emp_id TEXT, old_salary INT, new_salary INT, changed_at TEXT);

-- 1. Audit: remember every salary change
CREATE TRIGGER log_salary
AFTER UPDATE OF salary ON employee
FOR EACH ROW
BEGIN
  INSERT INTO salary_log VALUES (OLD.emp_id, OLD.salary, NEW.salary, datetime('now'));
END;

-- 2. Rule: nobody can earn more than the CEO (E100)
CREATE TRIGGER cap_salary
BEFORE UPDATE OF salary ON employee
FOR EACH ROW
WHEN NEW.salary > (SELECT salary FROM employee WHERE emp_id = 'E100') AND NEW.emp_id <> 'E100'
BEGIN
  SELECT RAISE(ABORT, 'Salary cannot exceed the CEO salary');
END;

UPDATE employee SET salary = salary + 5000 WHERE dept_id = 7;
SELECT * FROM salary_log;
-- then try: UPDATE employee SET salary = 999999 WHERE emp_id = 'E101';`}
      />
      <Callout type="mysql" title="The same triggers in MySQL">
        <Code>{`DELIMITER $$
CREATE TRIGGER cap_salary
BEFORE UPDATE ON employee
FOR EACH ROW
BEGIN
  IF NEW.salary > (SELECT salary FROM employee WHERE emp_id = 'E100')
     AND NEW.emp_id <> 'E100' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Salary cannot exceed the CEO salary';
  END IF;
END $$
DELIMITER ;`}</Code>
        Differences: MySQL uses <code>IF ... THEN ... END IF</code> and <code>SIGNAL SQLSTATE '45000'</code> to reject; SQLite uses a <code>WHEN</code> clause and <code>RAISE(ABORT, ...)</code>. <code>DELIMITER</code> is only there so the client doesn't stop at the inner semicolons.
      </Callout>
      <h3>Stored procedures and functions (MySQL)</h3>
      <p>
        SQLite has no stored procedures (it's an embedded database, your app code plays that role), so these can't run here. You still need to read and write them for class:
      </p>
      <Code>{`-- Procedure: does work, called with CALL, can have IN/OUT params
DELIMITER $$
CREATE PROCEDURE give_raise(IN p_dept INT, IN p_pct DECIMAL(5,2))
BEGIN
  UPDATE employee
  SET salary = salary * (1 + p_pct / 100)
  WHERE dept_id = p_dept;
END $$
DELIMITER ;

CALL give_raise(4, 5);

-- Function: returns ONE value, usable inside SELECT
DELIMITER $$
CREATE FUNCTION dept_payroll(p_dept INT)
RETURNS DECIMAL(12,2)
DETERMINISTIC
READS SQL DATA
BEGIN
  DECLARE total DECIMAL(12,2);
  SELECT SUM(salary) INTO total FROM employee WHERE dept_id = p_dept;
  RETURN IFNULL(total, 0);
END $$
DELIMITER ;

SELECT name, dept_payroll(dept_id) FROM department;`}</Code>
      <MiniTable
        cols={['', 'Procedure', 'Function', 'Trigger']}
        rows={[
          ['How it runs', 'CALL proc(...)', 'inside a query', 'automatically on INSERT/UPDATE/DELETE'],
          ['Returns', 'nothing (or OUT params / result sets)', 'exactly one value', 'nothing'],
          ['Typical use', 'multi-step business operations', 'reusable calculations', 'auditing, enforcing rules'],
        ]}
      />
      <h3>Practice</h3>
      <Exercise
        id="ex-view-1"
        prompt={
          <>
            Create a view <code>lahore_staff</code> with columns <code>first_name</code> and <code>salary</code> for employees who live in Boston.
          </>
        }
        solution={`CREATE VIEW lahore_staff AS SELECT first_name, salary FROM employee WHERE city = 'Boston';`}
        checkWith={`SELECT * FROM lahore_staff`}
      />
      <Exercise
        id="ex-trg-1"
        setup={`CREATE TABLE salary_log (emp_id TEXT, old_salary INT, new_salary INT);`}
        prompt={
          <>
            A table <code>salary_log(emp_id, old_salary, new_salary)</code> already exists. Write a trigger that adds a row to it every time an employee's salary is updated.
          </>
        }
        solution={`CREATE TRIGGER t_log AFTER UPDATE OF salary ON employee
FOR EACH ROW
BEGIN
  INSERT INTO salary_log VALUES (OLD.emp_id, OLD.salary, NEW.salary);
END;`}
        checkWith={`UPDATE employee SET salary = salary + 1000 WHERE dept_id = 7;
SELECT emp_id, old_salary, new_salary FROM salary_log`}
        hint="AFTER UPDATE OF salary ON employee FOR EACH ROW BEGIN INSERT ... (OLD.emp_id, OLD.salary, NEW.salary); END;"
      />
      <Exercise
        id="ex-cte-1"
        db="music"
        prompt="Using WITH, find the first_name and last_name of teachers who taught more lessons than the average teacher (average taken over teachers who taught at least one lesson)."
        solution={`WITH c AS (SELECT teacher_id, COUNT(*) AS n FROM lesson WHERE teacher_id IS NOT NULL GROUP BY teacher_id)
SELECT t.first_name, t.last_name FROM teacher t JOIN c ON t.teacher_id = c.teacher_id WHERE c.n > (SELECT AVG(n) FROM c);`}
      />
      <Quiz
        id="q-view-1"
        q="You need a reusable calculation you can call inside SELECT, like SELECT name, tax(salary) FROM employee. What do you write?"
        options={['A stored procedure', 'A function', 'A trigger', 'A view']}
        answer={1}
        explain="Functions return one value and can be used inside expressions. Procedures are called with CALL."
      />
      <Quiz
        id="q-view-2"
        q="Inside a BEFORE UPDATE trigger, how do you read the salary value that is about to be written?"
        options={['OLD.salary', 'NEW.salary', 'employee.salary', 'INSERTED.salary']}
        answer={1}
        explain="NEW is the incoming row, OLD is the row as it was. INSERT triggers only have NEW, DELETE triggers only have OLD."
      />
    </>
  );
}
