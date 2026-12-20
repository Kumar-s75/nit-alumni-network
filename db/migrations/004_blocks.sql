CREATE TABLE blocks(actor text REFERENCES profiles ON DELETE CASCADE, target text REFERENCES profiles ON DELETE CASCADE, PRIMARY KEY(actor,target), CHECK(actor<>target));
CREATE INDEX blocked_by ON blocks(target,actor);
