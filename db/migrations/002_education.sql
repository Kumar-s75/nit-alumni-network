ALTER TABLE profiles ADD COLUMN branch text NOT NULL DEFAULT '', ADD COLUMN graduation integer CHECK(graduation BETWEEN 1950 AND 2100), ADD COLUMN bio text NOT NULL DEFAULT '';
CREATE INDEX directory_year ON profiles(graduation, name, id) WHERE verified AND listed;
