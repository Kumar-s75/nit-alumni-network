CREATE TABLE reviewers(id text PRIMARY KEY REFERENCES "user" ON DELETE CASCADE);
CREATE TABLE reviews(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, reviewer text REFERENCES "user" ON DELETE SET NULL, member text REFERENCES profiles ON DELETE CASCADE, approved boolean NOT NULL, created timestamptz DEFAULT now());
CREATE INDEX reviews_recent ON reviews(created DESC);
