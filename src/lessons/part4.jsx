import RALab from '../tools/RALab';
import FDLab from '../tools/FDLab';
import RAExercise from '../components/RAExercise';
import Quiz from '../components/Quiz';
import SqlBlock from '../components/SqlBlock';
import { Callout, Code, KeyIdea, MiniTable } from '../components/Bits';

export function RaBasic() {
  return (
    <>
      <p className="lead">Relational algebra (RA) is the math under SQL. Each operator takes relations in and gives a relation out, so you can stack them like functions.</p>
      <KeyIdea>RA works on SETS: no duplicate rows, ever. SQL works on bags unless you say DISTINCT. That's why π in RA = SELECT DISTINCT in SQL.</KeyIdea>
      <MiniTable
        cols={['Operator', 'Symbol', 'Does', 'SQL twin']}
        rows={[
          ['Select', 'σ[cond](R)', 'keeps rows that satisfy cond', 'WHERE'],
          ['Project', 'π[a, b](R)', 'keeps columns a, b (removes dupes)', 'SELECT DISTINCT a, b'],
          ['Rename', 'ρ[S(x, y)](R)', 'renames the relation and/or columns', 'AS'],
          ['Cartesian product', 'R × S', 'every pair of rows', 'FROM R, S'],
          ['Theta join', 'R ⋈[cond] S', '× then σ[cond]', 'JOIN ... ON cond'],
          ['Natural join', 'R ⋈ S (or R * S)', 'joins on equal same-named columns, keeps one copy', 'NATURAL JOIN'],
        ]}
      />
      <h3>Writing it here</h3>
      <p>
        Parameters go in square brackets right after the operator, and the input relation in parentheses: <code>σ[salary &gt; 50000](employee)</code>. Use the buttons to insert symbols, or type ASCII words like <code>select</code>, <code>project</code>, <code>join</code>. Break big queries into steps with <code>Temp ← expression</code>, one per line.
      </p>
      <RALab compact initialExpr={"Rich ← σ[salary > 60000 ∧ city = 'Boston'](employee)\nπ[first_name, name](Rich ⋈[Rich.dept_id = department.dept_id] department)"} />
      <Callout type="tip" title="Click the tree">
        Every node of the expression tree is clickable. Click the leaves and the inner nodes to see how the relation shrinks and grows step by step. Tick "Show the SQL it becomes" to see the translation.
      </Callout>
      <h3>Natural join gotcha</h3>
      <p>
        Natural join matches on <i>every</i> column with the same name. employee and department both have <code>dept_id</code> (good) but if both also had <code>name</code>, it would also require employee.name = department.name (bad, empty result). When in doubt use a theta join.
      </p>
      <h3>Practice</h3>
      <RAExercise
        id="ra-1"
        prompt="First and last names of employees who work in department 4."
        solution={'π[first_name, last_name](σ[dept_id = 4](employee))'}
        sql="SELECT DISTINCT first_name, last_name FROM employee WHERE dept_id = 4;"
      />
      <RAExercise
        id="ra-2"
        prompt="Names of projects located in Seattle together with the name of the department that controls them. Output (project name, department name), give them distinct names."
        solution={"P ← ρ[P(pid, pname, ploc, pdept)](project)\nπ[pname, name](σ[ploc = 'Seattle'](P) ⋈[P.pdept = department.dept_id] department)"}
        hint="Both tables have a column called name. Rename one side with ρ[P(pid, pname, ploc, pdept)](project) first."
      />
      <RAExercise
        id="ra-3"
        prompt="emp_id and first name of employees who work more than 20 hours on project 10."
        solution={'π[emp_id, first_name](σ[hours > 20 ∧ proj_id = 10](works_on) ⋈ employee)'}
        sql="SELECT DISTINCT e.emp_id, e.first_name FROM works_on w JOIN employee e ON w.emp_id = e.emp_id WHERE w.hours > 20 AND w.proj_id = 10;"
      />
      <RAExercise
        id="ra-4"
        db="music"
        prompt="First names of students who joined a lesson taught by teacher 2."
        solution={'π[first_name](σ[teacher_id = 2](lesson) ⋈ joins ⋈ student)'}
        hint="lesson ⋈ joins ⋈ student. Careful: natural join here is safe because the shared names are lesson_id and student_id only."
      />
      <Quiz
        id="q-ra-1"
        q="R has 5 rows, S has 4 rows. How many rows does R × S have?"
        options={['9', '20', '5', 'Depends on the data']}
        answer={1}
        explain="Cartesian product pairs every row with every row: 5 × 4 = 20."
      />
      <Quiz
        id="q-ra-2"
        q="Which is true about σ?"
        options={['It removes columns', 'It is commutative: σ[a](σ[b](R)) = σ[b](σ[a](R))', 'It can change the number of columns', 'It needs two relations']}
        answer={1}
        explain="Selections can be reordered and merged: σ[a](σ[b](R)) = σ[a ∧ b](R). σ never changes the columns."
      />
    </>
  );
}

export function RaAdvanced() {
  return (
    <>
      <p className="lead">Set operators, division, aggregation and outer joins finish the toolbox.</p>
      <h3>Set operators</h3>
      <p>
        ∪, ∩ and − need <b>union-compatible</b> inputs: same number of columns with matching domains. Usually you π both sides down to the same columns first.
      </p>
      <MiniTable
        cols={['Operator', 'Result', 'SQL']}
        rows={[
          ['R ∪ S', 'rows in R or S', 'UNION'],
          ['R ∩ S', 'rows in both', 'INTERSECT (MySQL 8.0.31+), or IN / EXISTS'],
          ['R − S', 'rows in R but not S', 'EXCEPT, or NOT IN / NOT EXISTS'],
        ]}
      />
      <h3>Division: the "for all" operator</h3>
      <p>
        R(A, B) ÷ S(B) gives every A that is paired in R with <b>every</b> B in S. Think: "suppliers that supply all parts", "students who took all required courses".
      </p>
      <RALab compact initialDb="supply" initialExpr={"SupPart ← π[sid, pid](supplies)\nAllParts ← π[pid](part)\nπ[sname]((SupPart ÷ AllParts) ⋈ supplier)"} />
      <Callout type="exam" title="Division recipe">
        1) π the "who + what" pairs: <code>π[who, what](R)</code>. 2) π the full list of "what" you must cover: <code>π[what](...)</code>. 3) Divide. 4) Join back for names. The column names of the divisor must match the column names in the dividend, rename with ρ if they don't.
      </Callout>
      <p>Division is not a primitive: R ÷ S = π<sub>A</sub>(R) − π<sub>A</sub>((π<sub>A</sub>(R) × S) − R). In words: all candidates, minus the ones missing at least one required item.</p>
      <h3>Aggregation γ</h3>
      <p>
        <code>γ[group cols; AGG(x) AS name, ...](R)</code>. Your textbook may write it as <sub>dept</sub>ℱ<sub>COUNT emp</sub>(EMPLOYEE).
      </p>
      <RALab compact initialExpr={'γ[dept_id; COUNT(*) AS staff, MAX(salary) AS top](employee)'} />
      <h3>Outer joins</h3>
      <MiniTable
        cols={['Symbol', 'Keeps unmatched rows from']}
        rows={[
          ['R ⟕ S', 'left side (R)'],
          ['R ⟖ S', 'right side (S)'],
          ['R ⟗ S', 'both sides'],
        ]}
      />
      <RALab compact initialExpr={'π[first_name, name](employee ⟕[employee.emp_id = dependent.emp_id] dependent)'} />
      <h3>Practice</h3>
      <RAExercise
        id="ra-5"
        prompt="emp_id of employees who work on BOTH project 10 and project 11."
        solution={'π[emp_id](σ[proj_id = 10](works_on)) ∩ π[emp_id](σ[proj_id = 11](works_on))'}
      />
      <RAExercise
        id="ra-6"
        prompt="emp_id of employees who have no dependents."
        solution={'π[emp_id](employee) − π[emp_id](dependent)'}
      />
      <RAExercise
        id="ra-7"
        prompt="Last names of employees who work on every project controlled by department 4."
        solution={"D4 ← π[proj_id](σ[dept_id = 4](project))\nπ[last_name]((π[emp_id, proj_id](works_on) ÷ D4) ⋈ employee)"}
        hint="Department 4 controls projects 12 and 20. Divide (emp_id, proj_id) pairs by that list."
      />
      <RAExercise
        id="ra-8"
        prompt="For each project number, the number of employees working on it. Output (proj_id, n)."
        solution={'γ[proj_id; COUNT(emp_id) AS n](works_on)'}
      />
      <RAExercise
        id="ra-9"
        db="music"
        prompt="first_name of teachers who can teach every Strings instrument."
        solution={"S ← π[instr_id](σ[family = 'Strings'](instrument))\nπ[first_name]((π[teacher_id, instr_id](can_teach) ÷ S) ⋈ teacher)"}
      />
      <Quiz
        id="q-ra-3"
        q="R(a, b) has 3 rows and S(c) has 2 rows. Which expression is NOT valid?"
        options={['R × S', 'π[a](R) ∪ S', 'R ∪ S', 'σ[a > 1](R)']}
        answer={2}
        explain="R has 2 columns and S has 1, so they are not union-compatible. π[a](R) ∪ S works because both have one column."
      />
    </>
  );
}

export function Anomalies() {
  return (
    <>
      <p className="lead">A badly designed table stores the same fact many times. That wastes space, but worse, it lets the copies disagree.</p>
      <p>Here's a single "everything" table for a bike rental shop. Look at how often each fact repeats:</p>
      <SqlBlock
        db={null}
        autoRun
        height={60}
        setup={`CREATE TABLE rentals (rider_id TEXT, rider_name TEXT, bike_no INT, model TEXT, hourly_rate INT, start_date TEXT, hours INT);
INSERT INTO rentals VALUES
 ('R1','Holly',  7,'Roadster',  6,'2026-05-01',2),
 ('R2','Caleb', 7,'Roadster',  6,'2026-05-02',3),
 ('R1','Holly',  9,'Trailblazer',9,'2026-05-03',1),
 ('R3','Jack', 9,'Trailblazer',9,'2026-05-03',4),
 ('R2','Caleb',12,'Roadster',  6,'2026-05-06',2);`}
        code={`SELECT * FROM rentals;`}
      />
      <MiniTable
        cols={['Anomaly', 'What goes wrong here']}
        rows={[
          ['Update', 'Raise the Roadster rate to 7: you must change 3 rows. Miss one and the database contradicts itself.'],
          ['Insert', 'You buy a new bike #15. You can\'t record it until somebody rents it (rider_id would be NULL in the key).'],
          ['Delete', 'Cancel the two Trailblazer rentals and the fact that Trailblazers cost 9 per hour disappears with them. Jack vanishes from the shop entirely too.'],
        ]}
      />
      <p>Try the update anomaly yourself: change only one row and see the contradiction.</p>
      <SqlBlock
        db={null}
        height={60}
        setup={`CREATE TABLE rentals (rider_id TEXT, rider_name TEXT, bike_no INT, model TEXT, hourly_rate INT, start_date TEXT, hours INT);
INSERT INTO rentals VALUES ('R1','Holly',7,'Roadster',6,'2026-05-01',2),('R2','Caleb',7,'Roadster',6,'2026-05-02',3),('R1','Holly',9,'Trailblazer',9,'2026-05-03',1),('R3','Jack',9,'Trailblazer',9,'2026-05-03',4),('R2','Caleb',12,'Roadster',6,'2026-05-06',2);`}
        code={`UPDATE rentals SET hourly_rate = 7 WHERE bike_no = 7;
SELECT DISTINCT model, hourly_rate FROM rentals;   -- Roadster now has two prices!`}
      />
      <KeyIdea>Normalization = split tables so each fact is stored exactly once. Functional dependencies tell you where to cut.</KeyIdea>
    </>
  );
}

export function FunctionalDeps() {
  return (
    <>
      <p className="lead">
        A functional dependency X → Y means: if two rows agree on X, they must agree on Y. "bike_no determines model."
      </p>
      <h3>Reading FDs from data (carefully)</h3>
      <p>
        Data can <b>disprove</b> an FD (two rows with the same X but different Y), but it can never <b>prove</b> one. FDs come from the meaning of the data, the business rules. On exams you are usually given them.
      </p>
      <h3>Closure X⁺</h3>
      <p>
        X⁺ is everything X determines. Start with X, then keep applying FDs whose left side is inside your set, until nothing changes. If X⁺ contains every attribute, X is a <b>superkey</b>. If no smaller subset of X is a superkey, X is a <b>candidate key</b>.
      </p>
      <Callout type="tip" title="Shortcut for finding keys">
        An attribute that never appears on the right side of any FD must be in every key. Start from those and add attributes until the closure covers everything.
      </Callout>
      <h3>The normal forms, in one breath</h3>
      <MiniTable
        cols={['Form', 'Rule', 'Violation looks like']}
        rows={[
          ['1NF', 'every cell holds one atomic value', 'amenities = "AC, Balcony"; repeating groups'],
          ['2NF', '1NF + no non-prime attribute depends on PART of a key', 'key (rider, bike), but bike → model'],
          ['3NF', '2NF + no non-prime depends on a non-key (no transitive deps)', 'bike → model, model → rate'],
          ['BCNF', 'for every FD X → Y, X is a superkey', '3NF but a prime attribute depends on a non-key'],
        ]}
      />
      <p>
        <b>Prime</b> attribute = part of some candidate key. <b>Non-prime</b> = not in any candidate key.
      </p>
      <h3>The normalization lab</h3>
      <p>Type any relation and its FDs. The lab finds candidate keys, checks every FD against 2NF/3NF/BCNF, computes closures step by step, and decomposes.</p>
      <FDLab />
      <h3>Decomposition rules of thumb</h3>
      <ul>
        <li>
          <b>2NF fix</b>: pull each partial dependency X → Y into its own table (X, Y), keep X in the original.
        </li>
        <li>
          <b>3NF fix</b>: pull each transitive dependency X → Y into its own table (X, Y), keep X as a foreign key.
        </li>
        <li>
          Every decomposition must be <b>lossless</b>: joining the pieces back gives exactly the original. Splitting on a dependency X → Y where X becomes a key of one piece guarantees that.
        </li>
        <li>3NF synthesis always preserves dependencies. BCNF sometimes can't, which is why 3NF is the usual target.</li>
      </ul>
      <Quiz
        id="q-fd-1"
        q="R(A, B, C, D) with AB → C and B → D. Key is AB. Which normal form does R violate first?"
        options={['1NF', '2NF', '3NF', 'None, it is BCNF']}
        answer={1}
        explain="B → D: D is non-prime and depends on B, which is only part of the key AB. That's a partial dependency, a 2NF violation."
      />
      <Quiz
        id="q-fd-2"
        q="R(A, B, C) with A → B and B → C. What is A⁺?"
        options={['{A}', '{A, B}', '{A, B, C}', '{B, C}']}
        answer={2}
        explain="Start {A}. A → B adds B. B → C adds C. So A⁺ = {A, B, C} and A is a key."
      />
      <Quiz
        id="q-fd-3"
        q="R(student, course, instructor) with {student, course} → instructor and instructor → course. Highest normal form?"
        options={['1NF', '2NF', '3NF', 'BCNF']}
        answer={2}
        explain="instructor → course: instructor is not a superkey, so not BCNF. But course is prime (part of key {student, course}), so 3NF allows it. Classic 3NF-but-not-BCNF."
      />
    </>
  );
}
