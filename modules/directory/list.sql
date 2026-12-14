-- Bind authenticated member ID, optional campus ID, then offset.
SELECT p.member_id,p.display_name,p.company,p.role,p.accepting
FROM profiles p JOIN members m ON m.id=p.member_id
WHERE p.listed=1 AND m.suspended=0
AND EXISTS (SELECT 1 FROM members v JOIN affiliations a ON v.id=a.member_id
 WHERE v.id=?1 AND v.suspended=0 AND a.status='verified')
AND EXISTS (SELECT 1 FROM affiliations a WHERE a.member_id=p.member_id
 AND a.status='verified' AND a.kind='alumnus' AND (?2 IS NULL OR a.institute_id=?2))
AND NOT EXISTS (SELECT 1 FROM blocks WHERE (actor=?1 AND target=p.member_id)
 OR (target=?1 AND actor=p.member_id))
ORDER BY p.display_name,p.member_id LIMIT 24 OFFSET ?3;
