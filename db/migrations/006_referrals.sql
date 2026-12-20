ALTER TABLE referrals ADD COLUMN decided timestamptz;
CREATE INDEX awaiting_reply ON referrals(recipient, created DESC) WHERE status='pending';
