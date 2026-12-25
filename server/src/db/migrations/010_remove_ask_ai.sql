-- Ask AI was removed, and nothing else used these
DROP TABLE file_passages, ai_usage;
DELETE FROM file_jobs WHERE kind = 'text';
