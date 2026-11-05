-- Simulate two clients that both read the same initial likes value before writing.
-- Both stale reads are saved before either UPDATE runs.
BEGIN;
SELECT likes AS read_a FROM courses WHERE id = 'api-design' \gset
SELECT likes AS read_b FROM courses WHERE id = 'api-design' \gset
UPDATE courses SET likes = :read_a + 1 WHERE id = 'api-design';
UPDATE courses SET likes = :read_b + 1 WHERE id = 'api-design';
SELECT likes AS likes_after_stale_writes FROM courses WHERE id = 'api-design';
ROLLBACK;

-- Updating the counter in SQL applies both increments to the current row value.
BEGIN;
UPDATE courses SET likes = likes + 1
WHERE id = 'api-design' RETURNING likes;
UPDATE courses SET likes = likes + 1
WHERE id = 'api-design' RETURNING likes;
ROLLBACK;

