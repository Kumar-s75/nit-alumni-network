CREATE TABLE job_saves (
 member text REFERENCES profiles ON DELETE CASCADE,
 job uuid REFERENCES jobs ON DELETE CASCADE,
 applied boolean NOT NULL DEFAULT false,
 created timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(member,job)
);
CREATE INDEX saves_job ON job_saves(job);
