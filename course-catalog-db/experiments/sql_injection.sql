-- Unsafe string interpolation lets input change the SQL expression.
SELECT id, title FROM courses WHERE id = 'x' OR '1'='1';

-- A parameter stays a value, even when it contains SQL-looking characters.
PREPARE by_id (text) AS
  SELECT id, title FROM courses WHERE id = $1;
EXECUTE by_id('x'' OR ''1''=''1');
EXECUTE by_id('api-design');
DEALLOCATE by_id;

