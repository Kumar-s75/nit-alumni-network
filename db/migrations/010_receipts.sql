CREATE TABLE referral_reads (
 member text REFERENCES profiles ON DELETE CASCADE,
 referral uuid REFERENCES referrals ON DELETE CASCADE,
 status text NOT NULL,
 seen timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(member,referral)
);
CREATE INDEX receipt_referral ON referral_reads(referral);
