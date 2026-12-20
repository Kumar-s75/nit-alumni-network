CREATE VIEW hidden_pairs AS SELECT actor AS viewer,target AS hidden FROM blocks UNION ALL SELECT target,actor FROM blocks;
