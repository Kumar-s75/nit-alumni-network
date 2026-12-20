CREATE TABLE jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner text NOT NULL REFERENCES profiles ON DELETE CASCADE,
 title text NOT NULL, company text NOT NULL, location text NOT NULL,
 kind text NOT NULL CHECK (kind IN ('Job','Internship')),
 mode text NOT NULL CHECK (mode IN ('Remote','Hybrid','On-site')),
 url text NOT NULL, description text NOT NULL,
 deadline date NOT NULL, closed boolean NOT NULL DEFAULT false,
 created timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jobs_feed ON jobs(created DESC,id) WHERE NOT closed;
CREATE INDEX jobs_by_owner ON jobs(owner,created DESC);
CREATE UNIQUE INDEX jobs_unique ON jobs(owner,url) WHERE NOT closed;
