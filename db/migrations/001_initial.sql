CREATE TABLE members (
 id TEXT PRIMARY KEY NOT NULL, auth_subject TEXT UNIQUE NOT NULL,
 suspended INTEGER NOT NULL DEFAULT 0 CHECK(suspended IN(0,1))
);
CREATE TABLE institutes (
 id TEXT PRIMARY KEY NOT NULL, name TEXT UNIQUE NOT NULL, city TEXT NOT NULL
);
CREATE TABLE affiliations (
 member_id TEXT NOT NULL REFERENCES members ON DELETE CASCADE,
 institute_id TEXT NOT NULL REFERENCES institutes,
 kind TEXT NOT NULL CHECK(kind IN ('student','alumnus')),
 branch TEXT NOT NULL, graduation_year INTEGER NOT NULL CHECK(graduation_year BETWEEN 1900 AND 2200),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','verified','rejected','revoked')),
 PRIMARY KEY(member_id,institute_id)
);
CREATE INDEX campus_search ON affiliations(institute_id,status,kind,graduation_year);
CREATE TABLE profiles (
 member_id TEXT PRIMARY KEY NOT NULL REFERENCES members ON DELETE CASCADE,
 display_name TEXT NOT NULL, company TEXT NOT NULL, role TEXT NOT NULL,
 listed INTEGER NOT NULL DEFAULT 0 CHECK(listed IN(0,1)),
 accepting INTEGER NOT NULL DEFAULT 0 CHECK(accepting IN(0,1))
);
CREATE INDEX company_search ON profiles(company COLLATE NOCASE);
CREATE TABLE links (
 member_id TEXT NOT NULL REFERENCES profiles(member_id) ON DELETE CASCADE,
 platform TEXT NOT NULL CHECK(platform IN ('linkedin','github')), url TEXT NOT NULL,
 PRIMARY KEY(member_id,platform)
);
CREATE TABLE blocks (
 actor TEXT NOT NULL REFERENCES members ON DELETE CASCADE,
 target TEXT NOT NULL REFERENCES members ON DELETE CASCADE,
 PRIMARY KEY(actor,target), CHECK(actor<>target)
);
CREATE TABLE requests (
 id TEXT PRIMARY KEY NOT NULL,
 sender TEXT NOT NULL REFERENCES members ON DELETE CASCADE,
 recipient TEXT NOT NULL REFERENCES members ON DELETE CASCADE,
 job_url TEXT NOT NULL, note TEXT NOT NULL CHECK(length(note) BETWEEN 1 AND 700),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','withdrawn')),
 created_at INTEGER NOT NULL DEFAULT(unixepoch()), CHECK(sender<>recipient)
);
CREATE UNIQUE INDEX one_pending ON requests(sender,recipient) WHERE status='pending';
CREATE INDEX inbox ON requests(recipient,status,created_at);
CREATE INDEX outbox ON requests(sender,created_at);
