CREATE TABLE saved(owner text REFERENCES profiles ON DELETE CASCADE, target text REFERENCES profiles ON DELETE CASCADE, created timestamptz DEFAULT now(), PRIMARY KEY(owner,target), CHECK(owner<>target));
CREATE INDEX saved_target ON saved(target);
