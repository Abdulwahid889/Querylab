// Sample databases used across the site. All data is made up.
// Every dataset is plain SQLite SQL so it runs inside sql.js.

const company = `
PRAGMA foreign_keys = ON;
BEGIN;
CREATE TABLE department (
  dept_id     INTEGER PRIMARY KEY CHECK (dept_id BETWEEN 1 AND 20),
  name        TEXT NOT NULL UNIQUE,
  manager_id  TEXT REFERENCES employee(emp_id) DEFERRABLE INITIALLY DEFERRED,
  mgr_start   TEXT
);
CREATE TABLE employee (
  emp_id        TEXT PRIMARY KEY,
  first_name    TEXT NOT NULL,
  last_name     TEXT NOT NULL,
  birth_date    TEXT,
  city          TEXT,
  gender        TEXT CHECK (gender IN ('M','F')),
  salary        INTEGER NOT NULL CHECK (salary > 0),
  supervisor_id TEXT REFERENCES employee(emp_id) DEFERRABLE INITIALLY DEFERRED,
  dept_id       INTEGER NOT NULL REFERENCES department(dept_id) DEFERRABLE INITIALLY DEFERRED
);
CREATE TABLE dept_location (
  dept_id  INTEGER REFERENCES department(dept_id),
  location TEXT,
  PRIMARY KEY (dept_id, location)
);
CREATE TABLE project (
  proj_id   INTEGER PRIMARY KEY,
  name      TEXT NOT NULL UNIQUE,
  location  TEXT,
  dept_id   INTEGER NOT NULL REFERENCES department(dept_id)
);
CREATE TABLE works_on (
  emp_id  TEXT REFERENCES employee(emp_id),
  proj_id INTEGER REFERENCES project(proj_id),
  hours   REAL,
  PRIMARY KEY (emp_id, proj_id)
);
CREATE TABLE dependent (
  emp_id       TEXT REFERENCES employee(emp_id),
  name         TEXT,
  gender       TEXT,
  birth_date   TEXT,
  relationship TEXT,
  PRIMARY KEY (emp_id, name)
);

INSERT INTO department VALUES
 (1, 'Headquarters', 'E100', '2015-03-01'),
 (4, 'Operations',   'E104', '2019-07-15'),
 (5, 'Engineering',  'E102', '2018-01-10'),
 (7, 'Marketing',    'E110', '2022-09-01'),
 (9, 'Legal',        NULL,   NULL);

INSERT INTO employee VALUES
 ('E100','Sarah','Collins','1968-02-11','Boston','F',155000,NULL,1),
 ('E101','Oliver','Hayes','1985-06-30','Boston','M',72000,'E102',5),
 ('E102','Ben','Reynolds','1979-12-08','Seattle','M',98000,'E100',5),
 ('E103','Hannah','Mills','1990-04-19','Denver','F',61000,'E102',5),
 ('E104','Daniel','Okafor','1975-09-02','Seattle','M',90000,'E100',4),
 ('E105','Amy','Sullivan','1993-01-25','Boston','F',48000,'E104',4),
 ('E106','Lucas','Moreno','1988-07-14','Denver','M',52000,'E104',4),
 ('E107','Zoe','Adams','1996-11-03','Seattle','F',39000,'E104',4),
 ('E108','Henry','Baker','1991-05-17','Boston','M',67000,'E102',5),
 ('E109','Megan','Lewis','1987-08-21','Denver','F',83000,'E102',5),
 ('E110','Fiona','James','1984-03-09','Seattle','F',76000,'E100',7),
 ('E111','Noah','Fischer','1998-10-12','Boston','M',41000,'E110',7),
 ('E112','Ian','Shaw','1994-06-06','Austin','M',45000,NULL,4);

INSERT INTO dept_location VALUES
 (1,'Boston'),(4,'Seattle'),(4,'Boston'),(5,'Boston'),(5,'Denver'),(5,'Seattle'),(7,'Seattle');

INSERT INTO project VALUES
 (10,'Apollo','Boston',5),
 (11,'Beacon','Denver',5),
 (12,'Cargo','Seattle',4),
 (20,'Delta','Seattle',4),
 (30,'Echo','Boston',7),
 (31,'Falcon','Seattle',7),
 (40,'Granite','Boston',1);

INSERT INTO works_on VALUES
 ('E101',10,32.5),('E101',11,7.5),
 ('E102',10,10),('E102',11,10),('E102',40,5),
 ('E103',11,40),
 ('E104',12,20),('E104',20,15),
 ('E105',12,30),('E105',20,10),
 ('E106',12,40),
 ('E107',20,35),('E107',12,5),
 ('E108',10,20),('E108',11,20),
 ('E109',10,15),('E109',11,15),('E109',40,10),
 ('E110',30,25),('E110',31,15),
 ('E111',30,40),
 ('E100',40,NULL);

INSERT INTO dependent VALUES
 ('E102','Alice','F','2010-04-05','Daughter'),
 ('E102','Rachel','F','1981-02-14','Spouse'),
 ('E104','Grace','F','1977-11-30','Spouse'),
 ('E104','Samuel','M','2005-06-01','Son'),
 ('E104','Ruth','F','2008-09-12','Daughter'),
 ('E109','William','M','1986-01-22','Spouse'),
 ('E101','Adam','M','2019-03-03','Son');
COMMIT;
`;

const music = `
PRAGMA foreign_keys = ON;
CREATE TABLE student (
  student_id INTEGER PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name  TEXT NOT NULL,
  level      TEXT CHECK (level IN ('Beginner','Intermediate','Advanced')),
  city       TEXT
);
CREATE TABLE teacher (
  teacher_id  INTEGER PRIMARY KEY,
  first_name  TEXT NOT NULL,
  last_name   TEXT NOT NULL,
  email       TEXT UNIQUE,
  hourly_rate INTEGER CHECK (hourly_rate > 0)
);
CREATE TABLE instrument (
  instr_id INTEGER PRIMARY KEY,
  name     TEXT NOT NULL UNIQUE,
  family   TEXT NOT NULL
);
CREATE TABLE can_teach (
  teacher_id INTEGER REFERENCES teacher(teacher_id),
  instr_id   INTEGER REFERENCES instrument(instr_id),
  PRIMARY KEY (teacher_id, instr_id)
);
CREATE TABLE lesson (
  lesson_id   INTEGER PRIMARY KEY,
  teacher_id  INTEGER REFERENCES teacher(teacher_id),
  instr_id    INTEGER NOT NULL REFERENCES instrument(instr_id),
  lesson_date TEXT NOT NULL,
  studio      TEXT
);
CREATE TABLE joins (
  lesson_id  INTEGER REFERENCES lesson(lesson_id) ON DELETE CASCADE,
  student_id INTEGER REFERENCES student(student_id),
  rating     INTEGER CHECK (rating BETWEEN 1 AND 5),
  PRIMARY KEY (lesson_id, student_id)
);

INSERT INTO student VALUES
 (1,'Ava','King','Beginner','Boston'),
 (2,'Jonah','Price','Intermediate','Seattle'),
 (3,'Mary','Irving','Advanced','Boston'),
 (4,'Tom','Atkins','Beginner','Denver'),
 (5,'Elena','Rossi','Intermediate','Boston'),
 (6,'Owen','Grant','Advanced','Seattle'),
 (7,'Paige','Norris','Beginner','Boston'),
 (8,'Kevin','Brooks','Intermediate','Denver'),
 (9,'Nina','Scott','Beginner','Seattle'),
 (10,'Oscar','Ford','Advanced','Boston'),
 (11,'Sophie','Jones','Beginner','Austin'),
 (12,'Leo','Martin','Intermediate','Seattle');

INSERT INTO teacher VALUES
 (1,'Sam','Reed','sam@notes.edu',25),
 (2,'Laura','Chen','laura@notes.edu',35),
 (3,'Frank','Morgan','frank@notes.edu',22),
 (4,'Grace','Allen','grace@notes.edu',30),
 (5,'Brian','Hughes','brian@notes.edu',28);

INSERT INTO instrument VALUES
 (1,'Guitar','Strings'),
 (2,'Piano','Keys'),
 (3,'Violin','Strings'),
 (4,'Tabla','Percussion'),
 (5,'Flute','Wind'),
 (6,'Cello','Strings'),
 (7,'Sitar','Folk');

INSERT INTO can_teach VALUES
 (1,1),(1,3),(1,6),(2,2),(2,3),(3,4),(3,1),(4,5),(4,2),(5,1),(5,3);

INSERT INTO lesson VALUES
 (301,1,1,'2026-02-02','Studio A'),
 (302,1,3,'2026-02-03','Studio A'),
 (303,2,2,'2026-02-03','Studio B'),
 (304,2,3,'2026-02-05','Studio B'),
 (305,3,4,'2026-02-06','Studio C'),
 (306,3,1,'2026-02-09','Studio A'),
 (307,4,5,'2026-02-10','Studio C'),
 (308,2,2,'2026-02-12','Studio B'),
 (309,NULL,6,'2026-02-14','Studio C');

INSERT INTO joins VALUES
 (301,1,5),(301,4,4),(301,7,5),(301,9,3),
 (302,3,4),(302,5,5),
 (303,2,4),(303,3,5),(303,10,4),
 (304,5,3),
 (305,6,5),(305,10,4),
 (306,1,4),(306,7,4),(306,8,2),
 (307,4,5),
 (308,2,5),(308,6,4);
`;

const shelter = `
PRAGMA foreign_keys = ON;
CREATE TABLE shelter (
  shelter_id INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  city       TEXT NOT NULL,
  phone      TEXT
);
CREATE TABLE pet (
  pet_id     INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  species    TEXT NOT NULL CHECK (species IN ('Dog','Cat','Rabbit','Bird')),
  breed      TEXT,
  age        INTEGER CHECK (age >= 0),
  shelter_id INTEGER NOT NULL REFERENCES shelter(shelter_id),
  intake_date TEXT
);
CREATE TABLE adopter (
  adopter_id INTEGER PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name  TEXT NOT NULL,
  email      TEXT UNIQUE,
  city       TEXT
);
CREATE TABLE adoption (
  adoption_id INTEGER PRIMARY KEY,
  pet_id      INTEGER NOT NULL UNIQUE REFERENCES pet(pet_id),
  adopter_id  INTEGER NOT NULL REFERENCES adopter(adopter_id),
  adopt_date  TEXT NOT NULL,
  fee         INTEGER CHECK (fee >= 0)
);
CREATE TABLE vet_visit (
  pet_id     INTEGER REFERENCES pet(pet_id),
  visit_date TEXT,
  reason     TEXT,
  cost       INTEGER,
  PRIMARY KEY (pet_id, visit_date)
);

INSERT INTO shelter VALUES
 (1,'Paws Haven','Corvallis','541-555-0101'),
 (2,'Second Chance','Portland','503-555-0144'),
 (3,'Furry Friends','Salem','971-555-0190');

INSERT INTO pet VALUES
 (1,'Biscuit','Dog','Beagle',3,1,'2025-10-02'),
 (2,'Mochi','Cat','Siamese',2,1,'2025-11-14'),
 (3,'Rocket','Dog','Husky',5,2,'2025-08-20'),
 (4,'Pepper','Rabbit','Lop',1,3,'2026-01-03'),
 (5,'Luna','Cat','Tabby',4,2,'2025-09-09'),
 (6,'Kiwi','Bird','Parakeet',1,3,'2026-01-20'),
 (7,'Bruno','Dog','Labrador',7,1,'2025-06-30'),
 (8,'Oreo','Cat','Tuxedo',6,3,'2025-12-11'),
 (9,'Daisy','Dog','Poodle',2,2,'2026-02-01'),
 (10,'Ziggy','Rabbit','Rex',3,1,'2026-02-10');

INSERT INTO adopter VALUES
 (1,'Hannah','Lee','hannah@mail.com','Corvallis'),
 (2,'Andrew','Russell','andrew@mail.com','Portland'),
 (3,'Sofia','Gomez','sofia@mail.com','Salem'),
 (4,'Ben','Carter','ben@mail.com','Portland'),
 (5,'Ethan','Cole','ethan@mail.com','Eugene');

INSERT INTO adoption VALUES
 (1,1,1,'2025-12-01',150),
 (2,3,2,'2025-11-15',175),
 (3,5,2,'2025-12-20',90),
 (4,7,4,'2026-01-05',120),
 (5,2,3,'2026-01-18',100),
 (6,8,3,'2026-02-02',80);

INSERT INTO vet_visit VALUES
 (1,'2025-10-05','Vaccination',60),
 (1,'2025-11-20','Checkup',45),
 (3,'2025-08-25','Vaccination',60),
 (5,'2025-09-15','Dental',220),
 (7,'2025-07-02','Surgery',640),
 (7,'2025-12-28','Checkup',45),
 (8,'2025-12-15','Vaccination',55),
 (9,'2026-02-04','Checkup',45);
`;

const supply = `
PRAGMA foreign_keys = ON;
CREATE TABLE supplier (
  sid    INTEGER PRIMARY KEY,
  sname  TEXT NOT NULL,
  city   TEXT,
  rating INTEGER
);
CREATE TABLE part (
  pid    INTEGER PRIMARY KEY,
  pname  TEXT NOT NULL,
  color  TEXT,
  weight REAL
);
CREATE TABLE supplies (
  sid   INTEGER REFERENCES supplier(sid),
  pid   INTEGER REFERENCES part(pid),
  price REAL,
  PRIMARY KEY (sid, pid)
);

INSERT INTO supplier VALUES
 (1,'Acme Bolts','Boston',4),
 (2,'Northwind Metals','Seattle',5),
 (3,'Pioneer Parts','Boston',3),
 (4,'Zenith Supply','Denver',2),
 (5,'Orbit Industrial','Seattle',4);

INSERT INTO part VALUES
 (1,'bolt','red',2.5),
 (2,'nut','red',1.0),
 (3,'gear','green',12.0),
 (4,'spring','blue',3.5),
 (5,'cog','green',8.0);

INSERT INTO supplies VALUES
 (1,1,0.30),(1,2,0.10),(1,3,4.50),(1,4,1.20),(1,5,3.10),
 (2,1,0.35),(2,2,0.12),(2,3,4.20),
 (3,3,4.80),(3,5,2.90),
 (4,1,0.28),(4,2,0.15),
 (5,1,0.33),(5,2,0.11),(5,3,4.40),(5,4,1.10),(5,5,3.00);
`;

export const DATASETS = {
  company: {
    id: 'company',
    name: 'Company',
    blurb: 'Employees, departments, projects and who works on what. Has a self-referencing supervisor and a circular manager link.',
    sql: company,
  },
  music: {
    id: 'music',
    name: 'Music School',
    blurb: 'Students, teachers, instruments, lessons, who joined which lesson, and who can teach what. Some students never joined a lesson and one lesson has no teacher yet.',
    sql: music,
  },
  shelter: {
    id: 'shelter',
    name: 'Pet Shelter',
    blurb: 'Shelters, pets, adopters, adoptions and vet visits. Not every pet is adopted yet.',
    sql: shelter,
  },
  supply: {
    id: 'supply',
    name: 'Suppliers & Parts',
    blurb: 'The classic division playground: which suppliers supply ALL the parts?',
    sql: supply,
  },
};

export const DATASET_LIST = Object.values(DATASETS);
