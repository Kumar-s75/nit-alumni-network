CREATE TABLE IF NOT EXISTS profiles (
 id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
 name text NOT NULL, campus text NOT NULL, kind text NOT NULL CHECK(kind IN ('student','alumni')),
 company text NOT NULL, role text NOT NULL, linkedin text NOT NULL, github text NOT NULL,
 listed boolean NOT NULL DEFAULT false, accepting boolean NOT NULL DEFAULT false,
 verified boolean NOT NULL DEFAULT false,
 CHECK (kind='alumni' OR (NOT listed AND NOT accepting))
);
CREATE INDEX IF NOT EXISTS directory_idx ON profiles(campus,name,id) WHERE verified AND listed;
CREATE TABLE IF NOT EXISTS referrals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 sender text NOT NULL REFERENCES profiles ON DELETE CASCADE,
 recipient text NOT NULL REFERENCES profiles ON DELETE CASCADE,
 job text NOT NULL, note text NOT NULL CHECK(length(note) BETWEEN 1 AND 700),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','withdrawn')),
 created timestamptz NOT NULL DEFAULT now(), CHECK(sender<>recipient)
);
CREATE UNIQUE INDEX IF NOT EXISTS pending_pair ON referrals(sender,recipient) WHERE status='pending';
CREATE INDEX IF NOT EXISTS sender_idx ON referrals(sender,created DESC);
CREATE INDEX IF NOT EXISTS recipient_idx ON referrals(recipient,created DESC);
