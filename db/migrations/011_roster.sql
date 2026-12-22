CREATE TABLE roster_drafts (
 lookup text PRIMARY KEY,
 name text NOT NULL, campus text NOT NULL, branch text NOT NULL,
 graduation integer NOT NULL CHECK(graduation BETWEEN 1950 AND 2100),
 consent_ref text NOT NULL, imported timestamptz NOT NULL DEFAULT now()
);
