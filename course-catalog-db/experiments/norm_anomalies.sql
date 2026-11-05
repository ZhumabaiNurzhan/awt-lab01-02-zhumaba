-- Demonstrate update, delete, and insert anomalies in the flat registrations table.

-- Update anomaly: one course title now disagrees with the other row.
BEGIN;
UPDATE registrations
SET course_title = 'Modern Frontend: React 19 & Next.js 16'
WHERE student_name = 'Daniyar Bekov' AND course_id = 'modern-frontend';
SELECT DISTINCT course_id, course_title
FROM registrations
WHERE course_id = 'modern-frontend';
ROLLBACK;

-- Delete anomaly: deleting one enrollment also loses the only course record.
BEGIN;
DELETE FROM registrations
WHERE student_name = 'Daniyar Bekov' AND course_id = 'backend-fastapi';
SELECT * FROM registrations WHERE course_id = 'backend-fastapi';
ROLLBACK;

-- Insert anomaly: an unselected course needs a row with no student details.
BEGIN;
INSERT INTO registrations (course_id, course_title, credits)
VALUES ('web-security', 'Web Security Essentials', 4);
SELECT student_name, course_id
FROM registrations
WHERE course_id = 'web-security';
ROLLBACK;

