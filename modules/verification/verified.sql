SELECT 1 FROM members m JOIN affiliations a ON m.id=a.member_id
WHERE m.id=? AND m.suspended=0 AND a.status='verified' LIMIT 1;
